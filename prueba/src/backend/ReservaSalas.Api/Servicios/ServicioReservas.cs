using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Comun;
using ReservaSalas.Api.Datos;
using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Api.Servicios;

public class ServicioReservas(ReservaSalasDbContext db, HoraLocal horaLocal)
{
    public async Task<ReservaDto> CrearAsync(int organizadorId, CrearReservaDto solicitud, CancellationToken ct)
    {
        var reserva = new Reserva
        {
            SalaId = solicitud.SalaId!.Value,
            OrganizadorId = organizadorId,
            Titulo = solicitud.Titulo!.Trim(),
            Fecha = solicitud.Fecha!.Value,
            HoraInicio = solicitud.HoraInicio!.Value,
            HoraFin = solicitud.HoraFin!.Value,
        };
        Validar(reserva);

        // Los bloqueos se mantienen hasta confirmar y se toman siempre en el mismo orden
        // (usuario y después sala) para que dos peticiones no se bloqueen mutuamente.
        await using var transaccion = await db.Database.BeginTransactionAsync(ct);
        await BloquearUsuarioAsync(organizadorId, ct);
        await BloquearSalaAsync(reserva.SalaId, ct);

        await ComprobarLimiteAsync(organizadorId, ct);
        await ComprobarSolapeAsync(reserva, ct);

        db.Reservas.Add(reserva);
        await db.SaveChangesAsync(ct);
        await transaccion.CommitAsync(ct);

        var creada = await ConDetalle().SingleAsync(r => r.Id == reserva.Id, ct);
        return ReservaDto.Desde(creada, horaLocal.Ahora);
    }

    public async Task CancelarAsync(int usuarioId, int reservaId, CancellationToken ct)
    {
        await using var transaccion = await db.Database.BeginTransactionAsync(ct);
        var reserva = await db.Reservas
            .FromSql($"SELECT * FROM Reservas WITH (UPDLOCK, HOLDLOCK) WHERE Id = {reservaId}")
            .SingleOrDefaultAsync(ct)
            ?? throw new NegocioException(
                StatusCodes.Status404NotFound, CodigosError.ReservaNoEncontrada, "La reserva no existe.");

        if (reserva.OrganizadorId != usuarioId)
            throw new NegocioException(
                StatusCodes.Status403Forbidden, CodigosError.NoEsOrganizador, "Solo el organizador puede cancelar la reserva.");
        if (reserva.CanceladaEn is not null)
            throw Conflicto(CodigosError.ReservaYaCancelada, "La reserva ya estaba cancelada.");
        if (!reserva.EstaEnPlazoDeCancelacion(horaLocal.Ahora))
            throw Conflicto(
                CodigosError.CancelacionFueraDePlazo, "Solo se puede cancelar con al menos 2 horas de antelación al inicio.");

        reserva.CanceladaEn = horaLocal.AhoraUtc;
        await db.SaveChangesAsync(ct);
        await transaccion.CommitAsync(ct);
    }

    public async Task<List<ReservaDto>> ListarAsync(int organizadorId, bool pasadas, CancellationToken ct)
    {
        var ahora = horaLocal.Ahora;
        var consulta = ConDetalle().Where(r => r.OrganizadorId == organizadorId && r.CanceladaEn == null);
        consulta = pasadas
            ? Terminadas(consulta, ahora).OrderByDescending(r => r.Fecha).ThenByDescending(r => r.HoraInicio)
            : SinTerminar(consulta, ahora).OrderBy(r => r.Fecha).ThenBy(r => r.HoraInicio);

        var reservas = await consulta.ToListAsync(ct);
        return reservas.ConvertAll(r => ReservaDto.Desde(r, ahora));
    }

    private void Validar(Reserva reserva)
    {
        var errores = HorarioReserva.Validar(reserva.HoraInicio, reserva.HoraFin);
        if (!Reserva.TieneTextoVisible(reserva.Titulo))
            errores["titulo"] = ["Escribe un título."];
        else if (reserva.Titulo.Length > Reserva.LongitudMaximaTitulo)
            errores["titulo"] = [$"El título admite hasta {Reserva.LongitudMaximaTitulo} caracteres."];
        if (reserva.Fecha.ToDateTime(reserva.HoraInicio) < horaLocal.Ahora)
            errores.TryAdd("horaInicio", ["La reserva no puede empezar en el pasado."]);

        if (errores.Count > 0)
            throw new ValidacionException(errores);
    }

    private Task BloquearUsuarioAsync(int id, CancellationToken ct) =>
        db.Usuarios.FromSql($"SELECT * FROM Usuarios WITH (UPDLOCK, HOLDLOCK) WHERE Id = {id}")
            .AsNoTracking().SingleAsync(ct);

    private async Task BloquearSalaAsync(int id, CancellationToken ct)
    {
        _ = await db.Salas.FromSql($"SELECT * FROM Salas WITH (UPDLOCK, HOLDLOCK) WHERE Id = {id}")
            .AsNoTracking().SingleOrDefaultAsync(ct)
            ?? throw ServicioSalas.SalaNoEncontrada();
    }

    private async Task ComprobarLimiteAsync(int organizadorId, CancellationToken ct)
    {
        var activas = await SinTerminar(db.Reservas, horaLocal.Ahora)
            .CountAsync(r => r.OrganizadorId == organizadorId && r.CanceladaEn == null, ct);
        if (activas >= Reserva.MaximoActivas)
            throw Conflicto(
                CodigosError.LimiteReservasActivas, $"Ya tienes {Reserva.MaximoActivas} reservas activas, el máximo permitido.");
    }

    private async Task ComprobarSolapeAsync(Reserva nueva, CancellationToken ct)
    {
        var haySolape = await db.Reservas.AnyAsync(
            r => r.SalaId == nueva.SalaId
                && r.Fecha == nueva.Fecha
                && r.CanceladaEn == null
                && r.HoraInicio < nueva.HoraFin
                && nueva.HoraInicio < r.HoraFin,
            ct);
        if (haySolape)
            throw Conflicto(CodigosError.ReservaSolapada, "La sala ya está reservada en ese horario.");
    }

    private IQueryable<Reserva> ConDetalle() =>
        db.Reservas.AsNoTracking().Include(r => r.Organizador).Include(r => r.Sala!.Sede);

    private static IQueryable<Reserva> SinTerminar(IQueryable<Reserva> reservas, DateTime ahora)
    {
        var (hoy, hora) = (DateOnly.FromDateTime(ahora), TimeOnly.FromDateTime(ahora));
        return reservas.Where(r => r.Fecha > hoy || (r.Fecha == hoy && r.HoraFin > hora));
    }

    private static IQueryable<Reserva> Terminadas(IQueryable<Reserva> reservas, DateTime ahora)
    {
        var (hoy, hora) = (DateOnly.FromDateTime(ahora), TimeOnly.FromDateTime(ahora));
        return reservas.Where(r => r.Fecha < hoy || (r.Fecha == hoy && r.HoraFin <= hora));
    }

    private static NegocioException Conflicto(string codigo, string mensaje) =>
        new(StatusCodes.Status409Conflict, codigo, mensaje);
}

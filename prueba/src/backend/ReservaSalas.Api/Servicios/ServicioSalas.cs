using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Comun;
using ReservaSalas.Api.Datos;
using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Api.Servicios;

public class ServicioSalas(ReservaSalasDbContext db, HoraLocal horaLocal)
{
    public async Task<List<SalaDto>> ListarAsync(int? sedeId, int? capacidadMinima, CancellationToken ct)
    {
        var consulta = db.Salas.AsNoTracking().Include(s => s.Sede).AsQueryable();
        if (sedeId is not null)
            consulta = consulta.Where(s => s.SedeId == sedeId);
        if (capacidadMinima is not null)
            consulta = consulta.Where(s => s.Capacidad >= capacidadMinima);

        var salas = await consulta.OrderBy(s => s.Sede!.Nombre).ThenBy(s => s.Nombre).ToListAsync(ct);
        return salas.ConvertAll(SalaDto.Desde);
    }

    public async Task<DisponibilidadDto> ConsultarDisponibilidadAsync(int salaId, DateOnly fecha, CancellationToken ct)
    {
        if (!await db.Salas.AnyAsync(s => s.Id == salaId, ct))
            throw SalaNoEncontrada();

        var reservas = await db.Reservas.AsNoTracking()
            .Where(r => r.SalaId == salaId && r.Fecha == fecha && r.CanceladaEn == null)
            .ToListAsync(ct);

        return new DisponibilidadDto(salaId, fecha, DisponibilidadDiaria.Calcular(fecha, reservas, horaLocal.Ahora));
    }

    public static NegocioException SalaNoEncontrada() =>
        new(StatusCodes.Status404NotFound, CodigosError.SalaNoEncontrada, "La sala no existe.");
}

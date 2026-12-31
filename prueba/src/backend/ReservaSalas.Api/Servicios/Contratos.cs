using System.ComponentModel.DataAnnotations;
using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Api.Servicios;

public record UsuarioDto(int Id, string Nombre);

public record SedeDto(int Id, string Nombre);

public record SalaDto(int Id, string Nombre, SedeDto Sede, int Capacidad, IReadOnlyList<string> Equipamiento)
{
    public static SalaDto Desde(Sala sala) =>
        new(sala.Id, sala.Nombre, new SedeDto(sala.Sede!.Id, sala.Sede.Nombre), sala.Capacidad, sala.Equipamiento);
}

public record DisponibilidadDto(int SalaId, DateOnly Fecha, IReadOnlyList<Franja> Franjas);

public record ReservaDto(
    int Id,
    string Titulo,
    SalaDto Sala,
    DateOnly Fecha,
    TimeOnly HoraInicio,
    TimeOnly HoraFin,
    UsuarioDto Organizador,
    bool PuedeCancelar)
{
    public static ReservaDto Desde(Reserva reserva, DateTime ahora) => new(
        reserva.Id,
        reserva.Titulo,
        SalaDto.Desde(reserva.Sala!),
        reserva.Fecha,
        reserva.HoraInicio,
        reserva.HoraFin,
        new UsuarioDto(reserva.Organizador!.Id, reserva.Organizador.Nombre),
        reserva.CanceladaEn is null && reserva.EstaEnPlazoDeCancelacion(ahora));
}

/// <summary>Las propiedades admiten nulos para distinguir un campo ausente de un valor por defecto.</summary>
public class CrearReservaDto
{
    [Required(ErrorMessage = "Selecciona una sala.")]
    public int? SalaId { get; init; }

    [Required(ErrorMessage = "Indica la fecha.")]
    public DateOnly? Fecha { get; init; }

    [Required(ErrorMessage = "Indica la hora de inicio.")]
    public TimeOnly? HoraInicio { get; init; }

    [Required(ErrorMessage = "Indica la hora de fin.")]
    public TimeOnly? HoraFin { get; init; }

    [Required(ErrorMessage = "Escribe un título.")]
    public string? Titulo { get; init; }
}

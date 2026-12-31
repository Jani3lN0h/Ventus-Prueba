namespace ReservaSalas.Api.Dominio;

public enum EstadoFranja
{
    Libre,
    Ocupada,
    Pasada,
}

public record Franja(TimeOnly HoraInicio, TimeOnly HoraFin, EstadoFranja Estado);

public static class DisponibilidadDiaria
{
    /// <param name="fecha">Día consultado.</param>
    /// <param name="reservas">Reservas no canceladas de la sala en ese día.</param>
    /// <param name="ahora">Hora local de las sedes.</param>
    public static List<Franja> Calcular(DateOnly fecha, IReadOnlyCollection<Reserva> reservas, DateTime ahora)
    {
        var franjas = new List<Franja>();
        for (var inicio = HorarioReserva.Apertura; inicio < HorarioReserva.Cierre; inicio = inicio.Add(HorarioReserva.DuracionFranja))
        {
            var fin = inicio.Add(HorarioReserva.DuracionFranja);
            franjas.Add(new Franja(inicio, fin, ObtenerEstado(inicio, fin)));
        }

        return franjas;

        EstadoFranja ObtenerEstado(TimeOnly inicio, TimeOnly fin)
        {
            if (reservas.Any(r => r.HoraInicio < fin && inicio < r.HoraFin))
                return EstadoFranja.Ocupada;

            return fecha.ToDateTime(inicio) < ahora ? EstadoFranja.Pasada : EstadoFranja.Libre;
        }
    }
}

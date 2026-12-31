namespace ReservaSalas.Api.Comun;

/// <summary>Convierte la hora del servidor a la zona horaria de las sedes.</summary>
public class HoraLocal(TimeProvider reloj, IConfiguration configuracion)
{
    private readonly TimeZoneInfo _zona = TimeZoneInfo.FindSystemTimeZoneById(
        configuracion["ZonaHoraria"] ?? throw new InvalidOperationException("Falta la configuración ZonaHoraria."));

    public DateTimeOffset AhoraUtc => reloj.GetUtcNow();

    /// <summary>Hora local sin fracciones de segundo, la misma precisión que guarda la base.</summary>
    public DateTime Ahora
    {
        get
        {
            var local = TimeZoneInfo.ConvertTime(reloj.GetUtcNow(), _zona).DateTime;
            return local.AddTicks(-(local.Ticks % TimeSpan.TicksPerSecond));
        }
    }
}

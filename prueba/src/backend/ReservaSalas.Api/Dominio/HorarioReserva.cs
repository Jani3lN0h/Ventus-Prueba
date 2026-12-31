namespace ReservaSalas.Api.Dominio;

/// <summary>Reglas de horario de una reserva (R02 y R03).</summary>
public static class HorarioReserva
{
    public static readonly TimeOnly Apertura = new(8, 0);
    public static readonly TimeOnly Cierre = new(20, 0);
    public static readonly TimeSpan DuracionFranja = TimeSpan.FromMinutes(30);
    public static readonly TimeSpan DuracionMaxima = TimeSpan.FromHours(4);

    /// <summary>Devuelve los mensajes por campo; vacío si el horario es válido.</summary>
    public static Dictionary<string, string[]> Validar(TimeOnly inicio, TimeOnly fin)
    {
        var errores = new Dictionary<string, string[]>();

        if (!EsMultiploDeFranja(inicio))
            errores["horaInicio"] = ["La hora de inicio debe ser un múltiplo de 30 minutos."];
        else if (inicio < Apertura || inicio >= Cierre)
            errores["horaInicio"] = ["La hora de inicio debe estar entre las 08:00 y las 19:30."];

        if (!EsMultiploDeFranja(fin))
            errores["horaFin"] = ["La hora de fin debe ser un múltiplo de 30 minutos."];
        else if (fin <= inicio)
            errores["horaFin"] = ["La hora de fin debe ser posterior a la de inicio."];
        else if (fin > Cierre)
            errores["horaFin"] = ["La hora de fin no puede ser posterior a las 20:00."];
        else if (fin - inicio > DuracionMaxima)
            errores["horaFin"] = ["La duración máxima es de 4 horas."];

        return errores;
    }

    private static bool EsMultiploDeFranja(TimeOnly hora) => hora.Ticks % DuracionFranja.Ticks == 0;
}

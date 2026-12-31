namespace ReservaSalas.Api.Comun;

/// <summary>Códigos estables del contrato; el frontend puede depender de ellos.</summary>
public static class CodigosError
{
    public const string Validacion = "VALIDACION";
    public const string UsuarioNoIdentificado = "USUARIO_NO_IDENTIFICADO";
    public const string NoEsOrganizador = "NO_ES_ORGANIZADOR";
    public const string SalaNoEncontrada = "SALA_NO_ENCONTRADA";
    public const string ReservaNoEncontrada = "RESERVA_NO_ENCONTRADA";
    public const string RutaNoEncontrada = "RUTA_NO_ENCONTRADA";
    public const string ReservaSolapada = "RESERVA_SOLAPADA";
    public const string LimiteReservasActivas = "LIMITE_RESERVAS_ACTIVAS";
    public const string CancelacionFueraDePlazo = "CANCELACION_FUERA_DE_PLAZO";
    public const string ReservaYaCancelada = "RESERVA_YA_CANCELADA";
    public const string ErrorInterno = "ERROR_INTERNO";
}

/// <summary>Incumplimiento de una regla que se comunica al cliente.</summary>
public class NegocioException(int estado, string codigo, string mensaje) : Exception(mensaje)
{
    public int Estado { get; } = estado;
    public string Codigo { get; } = codigo;
}

public class ValidacionException(IDictionary<string, string[]> errores)
    : NegocioException(StatusCodes.Status400BadRequest, CodigosError.Validacion, "Revisa los campos indicados.")
{
    public ValidacionException(string campo, string mensaje)
        : this(new Dictionary<string, string[]> { [campo] = [mensaje] })
    {
    }

    public IDictionary<string, string[]> Errores { get; } = errores;
}

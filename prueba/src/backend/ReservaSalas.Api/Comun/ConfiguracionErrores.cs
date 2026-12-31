using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace ReservaSalas.Api.Comun;

/// <summary>Hace que todos los errores salgan como problem+json con un código estable (N01).</summary>
public static class ConfiguracionErrores
{
    private const string ExtensionCodigo = "codigo";
    private const string ExtensionErrores = "errores";
    private const string MensajeValorNoValido = "El valor no es válido.";

    public static void AddErroresConsistentes(this IServiceCollection services)
    {
        services.AddProblemDetails(options => options.CustomizeProblemDetails = Personalizar);
        services.Configure<ApiBehaviorOptions>(options => options.InvalidModelStateResponseFactory = contexto =>
        {
            // El manejador global da formato a la excepción, igual que con las reglas de negocio.
            throw new ValidacionException(ObtenerErrores(contexto.ModelState));
        });
        services.Configure<MvcOptions>(options =>
        {
            // Los campos obligatorios se declaran con [Required] y mensaje propio; el implícito está en inglés.
            options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
            var mensajes = options.ModelBindingMessageProvider;
            mensajes.SetMissingRequestBodyRequiredValueAccessor(() => "Envía los datos en el cuerpo de la solicitud.");
            mensajes.SetAttemptedValueIsInvalidAccessor((_, _) => MensajeValorNoValido);
            mensajes.SetNonPropertyAttemptedValueIsInvalidAccessor(_ => MensajeValorNoValido);
            mensajes.SetValueIsInvalidAccessor(_ => MensajeValorNoValido);
        });
    }

    /// <summary>
    /// Da cuerpo a las respuestas de error vacías, como una ruta inexistente. Se escribe sin
    /// IProblemDetailsService porque este responde en texto plano si el cliente no acepta JSON.
    /// </summary>
    public static Task EscribirEstadoAsync(HttpContext http)
    {
        var problema = new ProblemDetails { Status = http.Response.StatusCode };
        Personalizar(new ProblemDetailsContext { HttpContext = http, ProblemDetails = problema });
        return http.Response.WriteAsJsonAsync(problema, options: null, contentType: "application/problem+json");
    }

    private static void Personalizar(ProblemDetailsContext contexto)
    {
        var problema = contexto.ProblemDetails;
        var excepcion = contexto.HttpContext.Features.Get<IExceptionHandlerFeature>()?.Error;

        if (excepcion is NegocioException negocio)
        {
            problema.Detail = negocio.Message;
            problema.Extensions[ExtensionCodigo] = negocio.Codigo;
            if (negocio is ValidacionException validacion)
                problema.Extensions[ExtensionErrores] = validacion.Errores;
        }
        else
        {
            (problema.Detail, problema.Extensions[ExtensionCodigo]) = problema.Status switch
            {
                StatusCodes.Status404NotFound => ("La ruta solicitada no existe.", CodigosError.RutaNoEncontrada),
                >= 400 and < 500 => ("La solicitud no es válida.", CodigosError.Validacion),
                _ => ("Ocurrió un error inesperado. Inténtalo de nuevo.", CodigosError.ErrorInterno),
            };
        }

        problema.Title = problema.Status switch
        {
            StatusCodes.Status400BadRequest => "Datos no válidos",
            StatusCodes.Status401Unauthorized => "Usuario no identificado",
            StatusCodes.Status403Forbidden => "Operación no permitida",
            StatusCodes.Status404NotFound => "No encontrado",
            StatusCodes.Status409Conflict => "Conflicto",
            >= 400 and < 500 => "Solicitud no válida",
            _ => "Error interno",
        };
    }

    private static Dictionary<string, string[]> ObtenerErrores(ModelStateDictionary modelo)
    {
        // Si el JSON no se puede leer, MVC añade además un error por el parámetro del cuerpo que no aporta nada.
        var erroresJson = modelo.Where(e => e.Key.StartsWith('$')).ToList();
        var entradas = erroresJson.Count > 0 ? erroresJson : modelo.ToList();

        return entradas
            .Where(e => e.Value?.Errors.Count > 0)
            .GroupBy(e => NombreCampo(e.Key))
            .ToDictionary(
                g => g.Key,
                g => erroresJson.Count > 0
                    ? [MensajeValorNoValido]
                    : g.SelectMany(e => e.Value!.Errors).Select(e => e.ErrorMessage).ToArray());
    }

    private static string NombreCampo(string clave)
    {
        var campo = JsonNamingPolicy.CamelCase.ConvertName(clave.TrimStart('$', '.'));
        return campo.Length == 0 ? "solicitud" : campo;
    }
}

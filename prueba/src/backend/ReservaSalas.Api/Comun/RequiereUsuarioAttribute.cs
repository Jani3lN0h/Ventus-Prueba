using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Datos;

namespace ReservaSalas.Api.Comun;

/// <summary>
/// Autenticación simulada: exige que la cabecera X-Usuario-Id corresponda a un usuario existente.
/// Con autenticación real, el identificador saldría del token.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class RequiereUsuarioAttribute : Attribute, IAsyncAuthorizationFilter
{
    private const string Cabecera = "X-Usuario-Id";
    private static readonly object Clave = new();

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var http = context.HttpContext;
        var db = http.RequestServices.GetRequiredService<ReservaSalasDbContext>();

        if (!int.TryParse(http.Request.Headers[Cabecera], out var id)
            || !await db.Usuarios.AnyAsync(u => u.Id == id, http.RequestAborted))
        {
            throw new NegocioException(
                StatusCodes.Status401Unauthorized, CodigosError.UsuarioNoIdentificado, "Selecciona un usuario para continuar.");
        }

        http.Items[Clave] = id;
    }

    public static int ObtenerUsuarioId(HttpContext http) => (int)http.Items[Clave]!;
}

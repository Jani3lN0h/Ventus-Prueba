using Microsoft.AspNetCore.Mvc;
using ReservaSalas.Api.Comun;
using ReservaSalas.Api.Servicios;

namespace ReservaSalas.Api.Controllers;

[ApiController]
[Route("api/reservas")]
[RequiereUsuario]
public class ReservasController(ServicioReservas servicio) : ControllerBase
{
    private int UsuarioId => RequiereUsuarioAttribute.ObtenerUsuarioId(HttpContext);

    [HttpGet]
    public Task<List<ReservaDto>> Listar(CancellationToken ct, string periodo = "proximas")
    {
        var pasadas = periodo switch
        {
            "proximas" => false,
            "pasadas" => true,
            _ => throw new ValidacionException("periodo", "El periodo debe ser proximas o pasadas."),
        };

        return servicio.ListarAsync(UsuarioId, pasadas, ct);
    }

    [HttpPost]
    public async Task<ActionResult<ReservaDto>> Crear(CrearReservaDto solicitud, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await servicio.CrearAsync(UsuarioId, solicitud, ct));

    [HttpPost("{reservaId:int}/cancelacion")]
    public async Task<IActionResult> Cancelar(int reservaId, CancellationToken ct)
    {
        await servicio.CancelarAsync(UsuarioId, reservaId, ct);
        return NoContent();
    }
}

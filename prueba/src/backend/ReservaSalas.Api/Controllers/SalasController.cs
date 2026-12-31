using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using ReservaSalas.Api.Comun;
using ReservaSalas.Api.Servicios;

namespace ReservaSalas.Api.Controllers;

[ApiController]
[Route("api/salas")]
public class SalasController(ServicioSalas servicio) : ControllerBase
{
    [HttpGet]
    public Task<List<SalaDto>> Listar(
        int? sedeId,
        [Range(1, int.MaxValue, ErrorMessage = "La capacidad mínima debe ser al menos 1.")] int? capacidadMinima,
        CancellationToken ct) =>
        servicio.ListarAsync(sedeId, capacidadMinima, ct);

    [HttpGet("{salaId:int}/disponibilidad")]
    public Task<DisponibilidadDto> ConsultarDisponibilidad(int salaId, string? fecha, CancellationToken ct)
    {
        // Se interpreta aquí porque el enlace de modelos aceptaría otros formatos, como 03/15/2027.
        if (!DateOnly.TryParseExact(fecha, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dia))
            throw new ValidacionException("fecha", "Indica una fecha válida con el formato aaaa-mm-dd.");

        return servicio.ConsultarDisponibilidadAsync(salaId, dia, ct);
    }
}

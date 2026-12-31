using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Datos;
using ReservaSalas.Api.Servicios;

namespace ReservaSalas.Api.Controllers;

[ApiController]
[Route("api")]
public class CatalogosController(ReservaSalasDbContext db) : ControllerBase
{
    [HttpGet("usuarios")]
    public Task<List<UsuarioDto>> ListarUsuarios(CancellationToken ct) =>
        db.Usuarios.OrderBy(u => u.Nombre).Select(u => new UsuarioDto(u.Id, u.Nombre)).ToListAsync(ct);

    [HttpGet("sedes")]
    public Task<List<SedeDto>> ListarSedes(CancellationToken ct) =>
        db.Sedes.OrderBy(s => s.Nombre).Select(s => new SedeDto(s.Id, s.Nombre)).ToListAsync(ct);
}

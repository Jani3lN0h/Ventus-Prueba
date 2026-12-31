using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Api.Datos;

/// <summary>Datos ficticios que se insertan con las migraciones.</summary>
public static class DatosIniciales
{
    private const int TotalSalas = 40;
    private static readonly int[] Capacidades = [4, 6, 8, 10, 12, 20];

    private static readonly string[][] Equipamientos =
    [
        ["Pizarra"],
        ["Pantalla", "Pizarra"],
        ["Pantalla", "Videoconferencia"],
        ["Proyector", "Videoconferencia", "Pizarra"],
        [],
    ];

    public static Sede[] Sedes { get; } =
    [
        new() { Id = 1, Nombre = "Centro" },
        new() { Id = 2, Nombre = "Norte" },
        new() { Id = 3, Nombre = "Sur" },
    ];

    public static Usuario[] Usuarios { get; } =
    [
        new() { Id = 1, Nombre = "Ana Ejemplo" },
        new() { Id = 2, Nombre = "Bruno Prueba" },
        new() { Id = 3, Nombre = "Carla Demo" },
        new() { Id = 4, Nombre = "Diego Muestra" },
        new() { Id = 5, Nombre = "Elena Ficticia" },
    ];

    public static Sala[] Salas { get; } = Enumerable.Range(0, TotalSalas).Select(CrearSala).ToArray();

    private static Sala CrearSala(int indice)
    {
        var sede = Sedes[indice % Sedes.Length];
        return new Sala
        {
            Id = indice + 1,
            SedeId = sede.Id,
            Nombre = $"{sede.Nombre} {indice / Sedes.Length + 1:00}",
            Capacidad = Capacidades[(indice / Sedes.Length + sede.Id) % Capacidades.Length],
            Equipamiento = [.. Equipamientos[indice % Equipamientos.Length]],
        };
    }
}

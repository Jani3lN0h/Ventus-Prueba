using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ReservaSalas.Api.Datos;

namespace ReservaSalas.Tests.Integracion;

/// <summary>Levanta la API sobre una base SQL Server propia, creada solo con las migraciones.</summary>
public class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string ServidorPorDefecto =
        @"Server=(localdb)\MSSQLLocalDB;Trusted_Connection=True;TrustServerCertificate=True";

    private readonly string _cadenaConexion = new SqlConnectionStringBuilder(
        Environment.GetEnvironmentVariable("RESERVASALAS_PRUEBAS_SQL") ?? ServidorPorDefecto)
    {
        InitialCatalog = $"ReservaSalasPruebas_{Guid.NewGuid():N}",
    }.ConnectionString;

    public RelojFijo Reloj { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Pruebas");
        builder.UseSetting("ConnectionStrings:ReservaSalas", _cadenaConexion);
        builder.UseSetting("ZonaHoraria", "America/Mexico_City");
        builder.ConfigureTestServices(services => services.AddSingleton<TimeProvider>(Reloj));
    }

    public Task InitializeAsync() => ConBaseAsync(db => db.Database.MigrateAsync());

    async Task IAsyncLifetime.DisposeAsync()
    {
        await ConBaseAsync(db => db.Database.EnsureDeletedAsync());
        await base.DisposeAsync();
    }

    public async Task ConBaseAsync(Func<ReservaSalasDbContext, Task> accion)
    {
        await using var scope = Services.CreateAsyncScope();
        await accion(scope.ServiceProvider.GetRequiredService<ReservaSalasDbContext>());
    }
}

public class RelojFijo : TimeProvider
{
    private DateTimeOffset _utc;

    /// <summary>Fija la hora local de Ciudad de México (UTC-6, sin horario de verano).</summary>
    public void Fijar(DateTime horaLocal) => _utc = new DateTimeOffset(horaLocal, TimeSpan.FromHours(-6)).ToUniversalTime();

    public override DateTimeOffset GetUtcNow() => _utc;
}

[CollectionDefinition(Nombre)]
public class ColeccionApi : ICollectionFixture<ApiFixture>
{
    public const string Nombre = "Api";
}

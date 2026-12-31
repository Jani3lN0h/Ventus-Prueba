using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Comun;
using ReservaSalas.Api.Datos;
using ReservaSalas.Api.Servicios;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    // El contrato exige números: "1" no es un identificador válido.
    options.JsonSerializerOptions.NumberHandling = JsonNumberHandling.Strict;
    options.JsonSerializerOptions.Converters.Add(new HoraJsonConverter());
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
});
builder.Services.AddErroresConsistentes();
builder.Services.AddDbContext<ReservaSalasDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("ReservaSalas")));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<HoraLocal>();
builder.Services.AddScoped<ServicioSalas>();
builder.Services.AddScoped<ServicioReservas>();

var app = builder.Build();

app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = excepcion => (excepcion as NegocioException)?.Estado ?? StatusCodes.Status500InternalServerError,
    // Un incumplimiento de reglas es un resultado esperado y no se registra como fallo.
    SuppressDiagnosticsCallback = contexto => contexto.Exception is NegocioException,
});
app.UseStatusCodePages(contexto => ConfiguracionErrores.EscribirEstadoAsync(contexto.HttpContext));
app.MapControllers();

if (app.Environment.IsDevelopment())
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<ReservaSalasDbContext>().Database.MigrateAsync();
}

app.Run();

using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Datos;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddDbContext<ReservaSalasDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("ReservaSalas")));

var app = builder.Build();

app.MapControllers();
app.Run();

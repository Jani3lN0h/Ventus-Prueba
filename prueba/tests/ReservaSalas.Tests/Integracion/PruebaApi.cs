using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace ReservaSalas.Tests.Integracion;

[Collection(ColeccionApi.Nombre)]
public abstract class PruebaApi(ApiFixture api) : IAsyncLifetime
{
    protected const int Ana = 1;
    protected const int Bruno = 2;
    protected const string Hoy = "2027-03-15";
    protected const string Manana = "2027-03-16";

    protected ApiFixture Api { get; } = api;

    public Task InitializeAsync()
    {
        FijarHora("2027-03-15T09:00:00");
        return Api.ConBaseAsync(db => db.Reservas.ExecuteDeleteAsync());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    protected void FijarHora(string horaLocal) => Api.Reloj.Fijar(DateTime.Parse(horaLocal));

    protected HttpClient Cliente(int? usuarioId = null)
    {
        var cliente = Api.CreateClient();
        if (usuarioId is not null)
            cliente.DefaultRequestHeaders.Add("X-Usuario-Id", usuarioId.ToString());
        return cliente;
    }

    protected Task<HttpResponseMessage> ReservarAsync(
        int usuarioId, string inicio, string fin, string fecha = Manana, int salaId = 1, string titulo = "Reunión") =>
        Cliente(usuarioId).PostAsJsonAsync("/api/reservas",
            new { salaId, fecha, horaInicio = inicio, horaFin = fin, titulo });

    protected async Task<int> ReservarConExitoAsync(
        int usuarioId, string inicio, string fin, string fecha = Manana, int salaId = 1)
    {
        var respuesta = await ReservarAsync(usuarioId, inicio, fin, fecha, salaId);
        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        return (await LeerAsync(respuesta)).GetProperty("id").GetInt32();
    }

    /// <summary>
    /// Lanza las peticiones a la vez. Antes abre las conexiones a la base: si no, su coste
    /// escalona las peticiones y la prueba pasaría aunque faltaran los bloqueos.
    /// </summary>
    protected async Task<HttpResponseMessage[]> EnParaleloAsync(int total, Func<int, Task<HttpResponseMessage>> peticion)
    {
        await Task.WhenAll(Enumerable.Range(0, total).Select(_ => Cliente(Ana).GetAsync("/api/reservas")));
        return await Task.WhenAll(Enumerable.Range(0, total).Select(peticion));
    }

    protected Task<HttpResponseMessage> CancelarAsync(int usuarioId, int reservaId) =>
        Cliente(usuarioId).PostAsync($"/api/reservas/{reservaId}/cancelacion", null);

    protected static async Task<JsonElement> LeerAsync(HttpResponseMessage respuesta) =>
        await respuesta.Content.ReadFromJsonAsync<JsonElement>();

    protected static async Task<JsonElement> AfirmarProblemaAsync(
        HttpResponseMessage respuesta, HttpStatusCode estado, string codigo)
    {
        Assert.Equal(estado, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        var problema = await LeerAsync(respuesta);
        Assert.Equal(codigo, problema.GetProperty("codigo").GetString());
        Assert.Equal((int)estado, problema.GetProperty("status").GetInt32());
        Assert.False(string.IsNullOrWhiteSpace(problema.GetProperty("title").GetString()));
        Assert.False(string.IsNullOrWhiteSpace(problema.GetProperty("detail").GetString()));
        return problema;
    }
}

using System.Net;

namespace ReservaSalas.Tests.Integracion;

public class MisReservasTests(ApiFixture api) : PruebaApi(api)
{
    [Fact]
    public async Task Cancelar_libera_la_franja_y_quita_la_reserva_de_la_lista()
    {
        var id = await ReservarConExitoAsync(Ana, "10:00", "11:00");

        Assert.Equal(HttpStatusCode.NoContent, (await CancelarAsync(Ana, id)).StatusCode);

        Assert.Empty(await ListarAsync(Ana, "proximas"));
        await ReservarConExitoAsync(Bruno, "10:00", "11:00");
    }

    [Fact]
    public async Task Permite_cancelar_con_exactamente_2_horas()
    {
        var id = await ReservarConExitoAsync(Ana, "12:00", "13:00", Hoy);
        FijarHora("2027-03-15T10:00:00");

        Assert.Equal(HttpStatusCode.NoContent, (await CancelarAsync(Ana, id)).StatusCode);
    }

    [Fact]
    public async Task Rechaza_cancelar_con_menos_de_2_horas()
    {
        var id = await ReservarConExitoAsync(Ana, "12:00", "13:00", Hoy);
        FijarHora("2027-03-15T10:00:01");

        await AfirmarProblemaAsync(await CancelarAsync(Ana, id), HttpStatusCode.Conflict, "CANCELACION_FUERA_DE_PLAZO");
        var reserva = Assert.Single(await ListarAsync(Ana, "proximas"));
        Assert.False(reserva.PuedeCancelar);
    }

    [Fact]
    public async Task Otro_usuario_no_puede_cancelar()
    {
        var id = await ReservarConExitoAsync(Ana, "10:00", "11:00");

        await AfirmarProblemaAsync(await CancelarAsync(Bruno, id), HttpStatusCode.Forbidden, "NO_ES_ORGANIZADOR");
        Assert.Single(await ListarAsync(Ana, "proximas"));
    }

    [Fact]
    public async Task Cancelar_una_reserva_inexistente_devuelve_404()
    {
        await AfirmarProblemaAsync(await CancelarAsync(Ana, 999_999), HttpStatusCode.NotFound, "RESERVA_NO_ENCONTRADA");
    }

    [Fact]
    public async Task Cancelaciones_simultaneas_solo_tienen_exito_una_vez()
    {
        var id = await ReservarConExitoAsync(Ana, "10:00", "11:00");

        var respuestas = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => CancelarAsync(Ana, id)));

        Assert.Single(respuestas, r => r.StatusCode == HttpStatusCode.NoContent);
        foreach (var respuesta in respuestas.Where(r => r.StatusCode != HttpStatusCode.NoContent))
            await AfirmarProblemaAsync(respuesta, HttpStatusCode.Conflict, "RESERVA_YA_CANCELADA");
    }

    [Fact]
    public async Task Separa_proximas_y_pasadas_del_usuario_en_orden()
    {
        var primera = await ReservarConExitoAsync(Ana, "09:00", "10:00", Hoy);
        var segunda = await ReservarConExitoAsync(Ana, "10:00", "11:00", Hoy);
        var tercera = await ReservarConExitoAsync(Ana, "12:00", "13:00", Hoy);
        await ReservarConExitoAsync(Bruno, "14:00", "15:00", Hoy);

        Assert.Equal([primera, segunda, tercera], (await ListarAsync(Ana, "proximas")).Select(r => r.Id));

        FijarHora("2027-03-15T11:00:00");
        Assert.Equal([tercera], (await ListarAsync(Ana, "proximas")).Select(r => r.Id));
        Assert.Equal([segunda, primera], (await ListarAsync(Ana, "pasadas")).Select(r => r.Id));
    }

    [Fact]
    public async Task Rechaza_un_periodo_desconocido()
    {
        await AfirmarProblemaAsync(
            await Cliente(Ana).GetAsync("/api/reservas?periodo=todas"), HttpStatusCode.BadRequest, "VALIDACION");
    }

    private async Task<List<(int Id, bool PuedeCancelar)>> ListarAsync(int usuarioId, string periodo)
    {
        var respuesta = await Cliente(usuarioId).GetAsync($"/api/reservas?periodo={periodo}");
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        return (await LeerAsync(respuesta)).EnumerateArray()
            .Select(r => (r.GetProperty("id").GetInt32(), r.GetProperty("puedeCancelar").GetBoolean()))
            .ToList();
    }
}

using System.Net;
using System.Net.Http.Json;
using System.Text;
using Microsoft.EntityFrameworkCore;

namespace ReservaSalas.Tests.Integracion;

public class CrearReservaTests(ApiFixture api) : PruebaApi(api)
{
    [Fact]
    public async Task Crea_la_reserva_a_nombre_del_usuario_actual()
    {
        var respuesta = await ReservarAsync(Ana, "10:00", "14:00", titulo: "  Planeación  ");

        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        var reserva = await LeerAsync(respuesta);
        Assert.Equal("Planeación", reserva.GetProperty("titulo").GetString());
        Assert.Equal(Manana, reserva.GetProperty("fecha").GetString());
        Assert.Equal("10:00", reserva.GetProperty("horaInicio").GetString());
        Assert.Equal("14:00", reserva.GetProperty("horaFin").GetString());
        Assert.Equal(Ana, reserva.GetProperty("organizador").GetProperty("id").GetInt32());
        Assert.Equal("Centro", reserva.GetProperty("sala").GetProperty("sede").GetProperty("nombre").GetString());
        Assert.True(reserva.GetProperty("puedeCancelar").GetBoolean());
    }

    [Theory]
    [InlineData("10:15", "11:00", "horaInicio")]
    [InlineData("10:00", "14:30", "horaFin")]
    [InlineData("11:00", "10:00", "horaFin")]
    public async Task Rechaza_un_horario_no_valido(string inicio, string fin, string campo)
    {
        var problema = await AfirmarProblemaAsync(
            await ReservarAsync(Ana, inicio, fin), HttpStatusCode.BadRequest, "VALIDACION");

        Assert.True(problema.GetProperty("errores").TryGetProperty(campo, out _));
    }

    [Fact]
    public async Task Valida_el_titulo()
    {
        foreach (var titulo in new[] { "", "   ", "\0", "\u200b", new string('a', 121) })
        {
            var problema = await AfirmarProblemaAsync(
                await ReservarAsync(Ana, "10:00", "11:00", titulo: titulo), HttpStatusCode.BadRequest, "VALIDACION");
            Assert.True(problema.GetProperty("errores").TryGetProperty("titulo", out _));
        }

        var respuesta = await ReservarAsync(Ana, "10:00", "11:00", titulo: new string('a', 120));
        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
    }

    [Fact]
    public async Task Rechaza_un_inicio_en_el_pasado()
    {
        FijarHora("2027-03-15T09:00:01");

        await AfirmarProblemaAsync(
            await ReservarAsync(Ana, "09:00", "10:00", Hoy), HttpStatusCode.BadRequest, "VALIDACION");
        await ReservarConExitoAsync(Ana, "09:30", "10:00", Hoy);
    }

    [Theory]
    [InlineData("{}", "salaId")]
    [InlineData("""{"salaId":"1","fecha":"2027-03-16","horaInicio":"10:00","horaFin":"11:00","titulo":"x"}""", "salaId")]
    [InlineData("""{"salaId":1,"fecha":"2027-02-30","horaInicio":"10:00","horaFin":"11:00","titulo":"x"}""", "fecha")]
    [InlineData("""{"salaId":1,"fecha":"2027-03-16","horaInicio":"10:00:00","horaFin":"11:00","titulo":"x"}""", "horaInicio")]
    public async Task Un_cuerpo_mal_formado_indica_el_campo(string json, string campo)
    {
        var respuesta = await Cliente(Ana).PostAsync("/api/reservas", new StringContent(json, Encoding.UTF8, "application/json"));

        var problema = await AfirmarProblemaAsync(respuesta, HttpStatusCode.BadRequest, "VALIDACION");
        Assert.True(problema.GetProperty("errores").TryGetProperty(campo, out _));
    }

    [Theory]
    [InlineData("")]
    [InlineData("null")]
    public async Task Un_cuerpo_vacio_se_explica_en_espanol(string json)
    {
        var respuesta = await Cliente(Ana).PostAsync("/api/reservas", new StringContent(json, Encoding.UTF8, "application/json"));

        var problema = await AfirmarProblemaAsync(respuesta, HttpStatusCode.BadRequest, "VALIDACION");
        var mensajes = problema.GetProperty("errores").GetProperty("solicitud").EnumerateArray().Select(m => m.GetString());
        Assert.Equal(["Envía los datos en el cuerpo de la solicitud."], mensajes);
    }

    [Theory]
    [InlineData("application/json", HttpStatusCode.BadRequest)]
    [InlineData("text/plain", HttpStatusCode.UnsupportedMediaType)]
    public async Task Un_contenido_ilegible_usa_el_formato_de_error(string tipo, HttpStatusCode estado)
    {
        var respuesta = await Cliente(Ana).PostAsync("/api/reservas", new StringContent("{no es json", Encoding.UTF8, tipo));

        await AfirmarProblemaAsync(respuesta, estado, "VALIDACION");
    }

    [Fact]
    public async Task Una_sala_inexistente_devuelve_404()
    {
        await AfirmarProblemaAsync(
            await ReservarAsync(Ana, "10:00", "11:00", salaId: 999), HttpStatusCode.NotFound, "SALA_NO_ENCONTRADA");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("999")]
    [InlineData("abc")]
    public async Task Sin_un_usuario_valido_devuelve_401(string? usuario)
    {
        var cliente = Cliente();
        if (usuario is not null)
            cliente.DefaultRequestHeaders.Add("X-Usuario-Id", usuario);

        await AfirmarProblemaAsync(
            await cliente.PostAsJsonAsync("/api/reservas", new { }), HttpStatusCode.Unauthorized, "USUARIO_NO_IDENTIFICADO");
        await AfirmarProblemaAsync(
            await cliente.GetAsync("/api/reservas"), HttpStatusCode.Unauthorized, "USUARIO_NO_IDENTIFICADO");
    }

    [Theory]
    [InlineData("10:30", "11:30")]
    [InlineData("09:30", "10:30")]
    [InlineData("10:00", "11:00")]
    [InlineData("10:00", "10:30")]
    [InlineData("09:00", "12:00")]
    public async Task Rechaza_un_solape(string inicio, string fin)
    {
        await ReservarConExitoAsync(Ana, "10:00", "11:00");

        await AfirmarProblemaAsync(
            await ReservarAsync(Bruno, inicio, fin), HttpStatusCode.Conflict, "RESERVA_SOLAPADA");
    }

    [Theory]
    [InlineData("11:00", "12:00", Manana, 1)]
    [InlineData("09:00", "10:00", Manana, 1)]
    [InlineData("10:00", "11:00", Manana, 2)]
    [InlineData("10:00", "11:00", "2027-03-17", 1)]
    public async Task Acepta_reservas_contiguas_en_otra_sala_o_en_otra_fecha(string inicio, string fin, string fecha, int salaId)
    {
        await ReservarConExitoAsync(Ana, "10:00", "11:00");

        await ReservarConExitoAsync(Bruno, inicio, fin, fecha, salaId);
    }

    [Fact]
    public async Task Rechaza_la_cuarta_reserva_activa()
    {
        await ReservarConExitoAsync(Ana, "10:00", "11:00", Hoy);
        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 2);
        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 3);

        FijarHora("2027-03-15T10:59:59");
        await AfirmarProblemaAsync(
            await ReservarAsync(Ana, "10:00", "11:00", salaId: 4), HttpStatusCode.Conflict, "LIMITE_RESERVAS_ACTIVAS");

        FijarHora("2027-03-15T11:00:00");
        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 4);
    }

    [Fact]
    public async Task Las_canceladas_no_cuentan_para_el_limite()
    {
        var id = await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 1);
        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 2);
        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 3);

        Assert.Equal(HttpStatusCode.NoContent, (await CancelarAsync(Ana, id)).StatusCode);

        await ReservarConExitoAsync(Ana, "10:00", "11:00", salaId: 4);
    }

    [Fact]
    public async Task Peticiones_simultaneas_por_la_misma_sala_crean_una_sola_reserva()
    {
        var respuestas = await EnParaleloAsync(20, i => ReservarAsync(i % 5 + 1, "10:00", "11:00"));

        Assert.Single(respuestas, r => r.StatusCode == HttpStatusCode.Created);
        Assert.Equal(19, respuestas.Count(r => r.StatusCode == HttpStatusCode.Conflict));
        await Api.ConBaseAsync(async db => Assert.Equal(1, await db.Reservas.CountAsync()));
    }

    [Fact]
    public async Task Peticiones_simultaneas_en_salas_distintas_no_superan_el_limite()
    {
        var respuestas = await EnParaleloAsync(20, i => ReservarAsync(Ana, "10:00", "11:00", salaId: i + 1));

        Assert.Equal(3, respuestas.Count(r => r.StatusCode == HttpStatusCode.Created));
        Assert.Equal(17, respuestas.Count(r => r.StatusCode == HttpStatusCode.Conflict));
    }
}

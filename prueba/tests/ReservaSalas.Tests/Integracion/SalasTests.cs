using System.Net;

namespace ReservaSalas.Tests.Integracion;

public class SalasTests(ApiFixture api) : PruebaApi(api)
{
    [Fact]
    public async Task Sin_filtros_devuelve_las_40_salas_con_sus_datos()
    {
        var salas = await LeerAsync(await Cliente().GetAsync("/api/salas"));

        Assert.Equal(40, salas.GetArrayLength());
        var sala = salas.EnumerateArray().Single(s => s.GetProperty("id").GetInt32() == 2);
        Assert.Equal("Norte 01", sala.GetProperty("nombre").GetString());
        Assert.Equal("Norte", sala.GetProperty("sede").GetProperty("nombre").GetString());
        Assert.True(sala.GetProperty("capacidad").GetInt32() > 0);
        Assert.Equal(["Pantalla", "Pizarra"], sala.GetProperty("equipamiento").EnumerateArray().Select(e => e.GetString()!));
    }

    [Fact]
    public async Task Combina_los_filtros_de_sede_y_capacidad_minima()
    {
        var salas = await LeerAsync(await Cliente().GetAsync("/api/salas?sedeId=2&capacidadMinima=8"));

        var lista = salas.EnumerateArray().ToList();
        Assert.All(lista, s => Assert.Equal(2, s.GetProperty("sede").GetProperty("id").GetInt32()));
        Assert.All(lista, s => Assert.True(s.GetProperty("capacidad").GetInt32() >= 8));
        Assert.Contains(lista, s => s.GetProperty("capacidad").GetInt32() == 8);
    }

    [Fact]
    public async Task Sin_coincidencias_devuelve_una_lista_vacia()
    {
        var salas = await LeerAsync(await Cliente().GetAsync("/api/salas?capacidadMinima=500"));

        Assert.Equal(0, salas.GetArrayLength());
    }

    [Theory]
    [InlineData("0")]
    [InlineData("abc")]
    public async Task Rechaza_una_capacidad_no_valida(string capacidad)
    {
        var respuesta = await Cliente().GetAsync($"/api/salas?capacidadMinima={capacidad}");

        var problema = await AfirmarProblemaAsync(respuesta, HttpStatusCode.BadRequest, "VALIDACION");
        Assert.True(problema.GetProperty("errores").TryGetProperty("capacidadMinima", out _));
    }

    [Theory]
    [InlineData("/api/sedes", 3)]
    [InlineData("/api/usuarios", 5)]
    public async Task Devuelve_los_catalogos(string ruta, int total)
    {
        Assert.Equal(total, (await LeerAsync(await Cliente().GetAsync(ruta))).GetArrayLength());
    }

    [Fact]
    public async Task La_disponibilidad_refleja_las_reservas_sin_revelar_sus_datos()
    {
        await ReservarConExitoAsync(Ana, "10:00", "11:00");

        var respuesta = await Cliente().GetAsync($"/api/salas/1/disponibilidad?fecha={Manana}");

        var franjas = (await LeerAsync(respuesta)).GetProperty("franjas").EnumerateArray().ToList();
        Assert.Equal(24, franjas.Count);
        Assert.Equal(
            ["10:00-10:30 Ocupada", "10:30-11:00 Ocupada"],
            franjas.Where(f => f.GetProperty("estado").GetString() != "Libre")
                .Select(f => $"{f.GetProperty("horaInicio")}-{f.GetProperty("horaFin")} {f.GetProperty("estado")}"));
        var texto = await respuesta.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Reuni", texto);
        Assert.DoesNotContain("Ana", texto);
    }

    [Fact]
    public async Task Usa_la_hora_de_Mexico_para_las_franjas_pasadas()
    {
        FijarHora("2027-03-15T19:00:00");

        var disponibilidad = await LeerAsync(await Cliente().GetAsync($"/api/salas/1/disponibilidad?fecha={Hoy}"));

        var estados = disponibilidad.GetProperty("franjas").EnumerateArray().Select(f => f.GetProperty("estado").GetString()).ToList();
        Assert.Equal(22, estados.Count(e => e == "Pasada"));
        Assert.Equal(["Libre", "Libre"], estados[^2..]);
    }

    [Fact]
    public async Task La_disponibilidad_de_una_sala_inexistente_devuelve_404()
    {
        var respuesta = await Cliente().GetAsync($"/api/salas/999/disponibilidad?fecha={Hoy}");

        await AfirmarProblemaAsync(respuesta, HttpStatusCode.NotFound, "SALA_NO_ENCONTRADA");
    }

    [Theory]
    [InlineData("")]
    [InlineData("?fecha=2027-02-30")]
    [InlineData("?fecha=03/15/2027")]
    public async Task Rechaza_una_fecha_ausente_o_mal_formada(string consulta)
    {
        var respuesta = await Cliente().GetAsync($"/api/salas/1/disponibilidad{consulta}");

        var problema = await AfirmarProblemaAsync(respuesta, HttpStatusCode.BadRequest, "VALIDACION");
        Assert.True(problema.GetProperty("errores").TryGetProperty("fecha", out _));
    }

    [Theory]
    [InlineData("application/json")]
    [InlineData("text/html")]
    public async Task Una_ruta_inexistente_usa_el_mismo_formato_de_error(string acepta)
    {
        var cliente = Cliente();
        cliente.DefaultRequestHeaders.Add("Accept", acepta);

        await AfirmarProblemaAsync(await cliente.GetAsync("/api/nada"), HttpStatusCode.NotFound, "RUTA_NO_ENCONTRADA");
    }
}

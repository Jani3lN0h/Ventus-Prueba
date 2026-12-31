using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Tests.Dominio;

public class HorarioReservaTests
{
    [Theory]
    [InlineData("08:00", "08:30")]
    [InlineData("19:30", "20:00")]
    [InlineData("10:00", "14:00")]
    public void Un_horario_valido_no_tiene_errores(string inicio, string fin)
    {
        Assert.Empty(HorarioReserva.Validar(TimeOnly.Parse(inicio), TimeOnly.Parse(fin)));
    }

    [Theory]
    [InlineData("10:15", "11:00", "horaInicio")]
    [InlineData("10:00", "10:45", "horaFin")]
    [InlineData("07:30", "09:00", "horaInicio")]
    [InlineData("19:30", "20:30", "horaFin")]
    [InlineData("10:00", "10:00", "horaFin")]
    [InlineData("11:00", "10:00", "horaFin")]
    [InlineData("10:00", "14:30", "horaFin")]
    public void Un_horario_no_valido_indica_el_campo(string inicio, string fin, string campo)
    {
        var errores = HorarioReserva.Validar(TimeOnly.Parse(inicio), TimeOnly.Parse(fin));

        Assert.Equal([campo], errores.Keys);
    }

    [Fact]
    public void Los_segundos_no_se_aceptan_como_multiplo_de_30_minutos()
    {
        var errores = HorarioReserva.Validar(new TimeOnly(10, 0, 1), new TimeOnly(11, 0));

        Assert.Contains("horaInicio", errores.Keys);
    }
}

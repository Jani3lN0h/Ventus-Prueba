using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Tests.Dominio;

public class ReservaTests
{
    [Theory]
    [InlineData("07:59:59", true)]
    [InlineData("08:00:00", true)]
    [InlineData("08:00:01", false)]
    [InlineData("11:00:00", false)]
    public void Solo_se_cancela_con_al_menos_2_horas(string ahora, bool esperado)
    {
        var fecha = new DateOnly(2027, 3, 15);
        var reserva = new Reserva
        {
            Titulo = "Prueba",
            Fecha = fecha,
            HoraInicio = new TimeOnly(10, 0),
            HoraFin = new TimeOnly(11, 0),
        };

        Assert.Equal(esperado, reserva.EstaEnPlazoDeCancelacion(fecha.ToDateTime(TimeOnly.Parse(ahora))));
    }
}

using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Tests.Dominio;

public class DisponibilidadDiariaTests
{
    private static readonly DateOnly Fecha = new(2027, 3, 15);
    private static readonly DateTime DiaAnterior = new(2027, 3, 14, 12, 0, 0);

    [Fact]
    public void Devuelve_24_franjas_consecutivas_de_08_a_20()
    {
        var franjas = DisponibilidadDiaria.Calcular(Fecha, [], DiaAnterior);

        Assert.Equal(24, franjas.Count);
        Assert.Equal(new TimeOnly(8, 0), franjas[0].HoraInicio);
        Assert.Equal(new TimeOnly(20, 0), franjas[^1].HoraFin);
        Assert.All(franjas.Zip(franjas.Skip(1)), par => Assert.Equal(par.First.HoraFin, par.Second.HoraInicio));
        Assert.All(franjas, franja => Assert.Equal(EstadoFranja.Libre, franja.Estado));
    }

    [Fact]
    public void Solo_ocupa_las_franjas_dentro_de_la_reserva()
    {
        var franjas = DisponibilidadDiaria.Calcular(Fecha, [Reserva(10, 11)], DiaAnterior);

        var ocupadas = franjas.Where(f => f.Estado == EstadoFranja.Ocupada).Select(f => f.HoraInicio);
        Assert.Equal([new TimeOnly(10, 0), new TimeOnly(10, 30)], ocupadas);
    }

    [Fact]
    public void Marca_como_pasadas_las_franjas_ya_iniciadas()
    {
        var franjas = DisponibilidadDiaria.Calcular(Fecha, [Reserva(8, 9)], Fecha.ToDateTime(new TimeOnly(10, 0)));

        Assert.Equal(EstadoFranja.Ocupada, franjas[0].Estado);
        Assert.Equal(EstadoFranja.Pasada, franjas[3].Estado);
        Assert.Equal(EstadoFranja.Libre, franjas[4].Estado);
    }

    private static Reserva Reserva(int inicio, int fin) => new()
    {
        Titulo = "Prueba",
        Fecha = Fecha,
        HoraInicio = new TimeOnly(inicio, 0),
        HoraFin = new TimeOnly(fin, 0),
    };
}

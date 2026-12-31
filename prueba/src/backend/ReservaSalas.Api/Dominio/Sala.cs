namespace ReservaSalas.Api.Dominio;

public class Sala
{
    public int Id { get; set; }
    public int SedeId { get; set; }
    public Sede? Sede { get; set; }
    public required string Nombre { get; set; }
    public int Capacidad { get; set; }
    public List<string> Equipamiento { get; set; } = [];
}

using System.Globalization;
using System.Text;

namespace ReservaSalas.Api.Dominio;

public class Reserva
{
    public const int LongitudMaximaTitulo = 120;
    public const int MaximoActivas = 3;
    public static readonly TimeSpan AntelacionMinimaCancelacion = TimeSpan.FromHours(2);

    public int Id { get; set; }
    public int SalaId { get; set; }
    public Sala? Sala { get; set; }
    public int OrganizadorId { get; set; }
    public Usuario? Organizador { get; set; }
    public required string Titulo { get; set; }
    public DateOnly Fecha { get; set; }
    public TimeOnly HoraInicio { get; set; }
    public TimeOnly HoraFin { get; set; }
    public DateTimeOffset? CanceladaEn { get; set; }

    public bool EstaEnPlazoDeCancelacion(DateTime ahora) =>
        Fecha.ToDateTime(HoraInicio) - ahora >= AntelacionMinimaCancelacion;

    /// <summary>Falso si solo hay espacios o caracteres invisibles, como el espacio de ancho cero.</summary>
    public static bool TieneTextoVisible(string titulo) => titulo.EnumerateRunes().Any(caracter =>
        !Rune.IsWhiteSpace(caracter)
        && Rune.GetUnicodeCategory(caracter) is not (UnicodeCategory.Control or UnicodeCategory.Format));
}

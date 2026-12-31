using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace ReservaSalas.Api.Comun;

/// <summary>Lee y escribe las horas como <c>HH:mm</c>, según el contrato.</summary>
public class HoraJsonConverter : JsonConverter<TimeOnly>
{
    private const string Formato = "HH:mm";

    public override TimeOnly Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
        reader.TokenType == JsonTokenType.String
        && TimeOnly.TryParseExact(reader.GetString(), Formato, CultureInfo.InvariantCulture, DateTimeStyles.None, out var hora)
            ? hora
            : throw new JsonException();

    public override void Write(Utf8JsonWriter writer, TimeOnly value, JsonSerializerOptions options) =>
        writer.WriteStringValue(value.ToString(Formato, CultureInfo.InvariantCulture));
}

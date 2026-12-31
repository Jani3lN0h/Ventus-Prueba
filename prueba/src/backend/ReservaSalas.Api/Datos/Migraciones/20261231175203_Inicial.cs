using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace ReservaSalas.Api.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class Inicial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Sedes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Sedes", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Usuarios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Usuarios", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Salas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SedeId = table.Column<int>(type: "int", nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Capacidad = table.Column<int>(type: "int", nullable: false),
                    Equipamiento = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Salas", x => x.Id);
                    table.CheckConstraint("CK_Salas_Capacidad", "[Capacidad] > 0");
                    table.ForeignKey(
                        name: "FK_Salas_Sedes_SedeId",
                        column: x => x.SedeId,
                        principalTable: "Sedes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Reservas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SalaId = table.Column<int>(type: "int", nullable: false),
                    OrganizadorId = table.Column<int>(type: "int", nullable: false),
                    Titulo = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Fecha = table.Column<DateOnly>(type: "date", nullable: false),
                    HoraInicio = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    HoraFin = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    CanceladaEn = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reservas", x => x.Id);
                    table.CheckConstraint("CK_Reservas_Horario", "[HoraFin] > [HoraInicio]");
                    table.ForeignKey(
                        name: "FK_Reservas_Salas_SalaId",
                        column: x => x.SalaId,
                        principalTable: "Salas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Reservas_Usuarios_OrganizadorId",
                        column: x => x.OrganizadorId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "Sedes",
                columns: new[] { "Id", "Nombre" },
                values: new object[,]
                {
                    { 1, "Centro" },
                    { 2, "Norte" },
                    { 3, "Sur" }
                });

            migrationBuilder.InsertData(
                table: "Usuarios",
                columns: new[] { "Id", "Nombre" },
                values: new object[,]
                {
                    { 1, "Ana Ejemplo" },
                    { 2, "Bruno Prueba" },
                    { 3, "Carla Demo" },
                    { 4, "Diego Muestra" },
                    { 5, "Elena Ficticia" }
                });

            migrationBuilder.InsertData(
                table: "Salas",
                columns: new[] { "Id", "Capacidad", "Equipamiento", "Nombre", "SedeId" },
                values: new object[,]
                {
                    { 1, 6, "[\"Pizarra\"]", "Centro 01", 1 },
                    { 2, 8, "[\"Pantalla\",\"Pizarra\"]", "Norte 01", 2 },
                    { 3, 10, "[\"Pantalla\",\"Videoconferencia\"]", "Sur 01", 3 },
                    { 4, 8, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Centro 02", 1 },
                    { 5, 10, "[]", "Norte 02", 2 },
                    { 6, 12, "[\"Pizarra\"]", "Sur 02", 3 },
                    { 7, 10, "[\"Pantalla\",\"Pizarra\"]", "Centro 03", 1 },
                    { 8, 12, "[\"Pantalla\",\"Videoconferencia\"]", "Norte 03", 2 },
                    { 9, 20, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Sur 03", 3 },
                    { 10, 12, "[]", "Centro 04", 1 },
                    { 11, 20, "[\"Pizarra\"]", "Norte 04", 2 },
                    { 12, 4, "[\"Pantalla\",\"Pizarra\"]", "Sur 04", 3 },
                    { 13, 20, "[\"Pantalla\",\"Videoconferencia\"]", "Centro 05", 1 },
                    { 14, 4, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Norte 05", 2 },
                    { 15, 6, "[]", "Sur 05", 3 },
                    { 16, 4, "[\"Pizarra\"]", "Centro 06", 1 },
                    { 17, 6, "[\"Pantalla\",\"Pizarra\"]", "Norte 06", 2 },
                    { 18, 8, "[\"Pantalla\",\"Videoconferencia\"]", "Sur 06", 3 },
                    { 19, 6, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Centro 07", 1 },
                    { 20, 8, "[]", "Norte 07", 2 },
                    { 21, 10, "[\"Pizarra\"]", "Sur 07", 3 },
                    { 22, 8, "[\"Pantalla\",\"Pizarra\"]", "Centro 08", 1 },
                    { 23, 10, "[\"Pantalla\",\"Videoconferencia\"]", "Norte 08", 2 },
                    { 24, 12, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Sur 08", 3 },
                    { 25, 10, "[]", "Centro 09", 1 },
                    { 26, 12, "[\"Pizarra\"]", "Norte 09", 2 },
                    { 27, 20, "[\"Pantalla\",\"Pizarra\"]", "Sur 09", 3 },
                    { 28, 12, "[\"Pantalla\",\"Videoconferencia\"]", "Centro 10", 1 },
                    { 29, 20, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Norte 10", 2 },
                    { 30, 4, "[]", "Sur 10", 3 },
                    { 31, 20, "[\"Pizarra\"]", "Centro 11", 1 },
                    { 32, 4, "[\"Pantalla\",\"Pizarra\"]", "Norte 11", 2 },
                    { 33, 6, "[\"Pantalla\",\"Videoconferencia\"]", "Sur 11", 3 },
                    { 34, 4, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Centro 12", 1 },
                    { 35, 6, "[]", "Norte 12", 2 },
                    { 36, 8, "[\"Pizarra\"]", "Sur 12", 3 },
                    { 37, 6, "[\"Pantalla\",\"Pizarra\"]", "Centro 13", 1 },
                    { 38, 8, "[\"Pantalla\",\"Videoconferencia\"]", "Norte 13", 2 },
                    { 39, 10, "[\"Proyector\",\"Videoconferencia\",\"Pizarra\"]", "Sur 13", 3 },
                    { 40, 8, "[]", "Centro 14", 1 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Reservas_OrganizadorId_Fecha",
                table: "Reservas",
                columns: new[] { "OrganizadorId", "Fecha" });

            migrationBuilder.CreateIndex(
                name: "IX_Reservas_SalaId_Fecha",
                table: "Reservas",
                columns: new[] { "SalaId", "Fecha" });

            migrationBuilder.CreateIndex(
                name: "IX_Salas_SedeId_Nombre",
                table: "Salas",
                columns: new[] { "SedeId", "Nombre" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Sedes_Nombre",
                table: "Sedes",
                column: "Nombre",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Reservas");

            migrationBuilder.DropTable(
                name: "Salas");

            migrationBuilder.DropTable(
                name: "Usuarios");

            migrationBuilder.DropTable(
                name: "Sedes");
        }
    }
}

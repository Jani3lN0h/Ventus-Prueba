using Microsoft.EntityFrameworkCore;
using ReservaSalas.Api.Dominio;

namespace ReservaSalas.Api.Datos;

public class ReservaSalasDbContext(DbContextOptions<ReservaSalasDbContext> options) : DbContext(options)
{
    public DbSet<Sede> Sedes => Set<Sede>();
    public DbSet<Sala> Salas => Set<Sala>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Reserva> Reservas => Set<Reserva>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Sede>(sede =>
        {
            sede.Property(s => s.Nombre).HasMaxLength(100);
            sede.HasIndex(s => s.Nombre).IsUnique();
            sede.HasData(DatosIniciales.Sedes);
        });

        modelBuilder.Entity<Sala>(sala =>
        {
            sala.ToTable(t => t.HasCheckConstraint("CK_Salas_Capacidad", "[Capacidad] > 0"));
            sala.Property(s => s.Nombre).HasMaxLength(100);
            sala.HasIndex(s => new { s.SedeId, s.Nombre }).IsUnique();
            sala.HasOne(s => s.Sede).WithMany().OnDelete(DeleteBehavior.Restrict);
            sala.HasData(DatosIniciales.Salas);
        });

        modelBuilder.Entity<Usuario>(usuario =>
        {
            usuario.Property(u => u.Nombre).HasMaxLength(100);
            usuario.HasData(DatosIniciales.Usuarios);
        });

        modelBuilder.Entity<Reserva>(reserva =>
        {
            reserva.ToTable(t => t.HasCheckConstraint("CK_Reservas_Horario", "[HoraFin] > [HoraInicio]"));
            reserva.Property(r => r.Titulo).HasMaxLength(Reserva.LongitudMaximaTitulo);
            reserva.Property(r => r.HoraInicio).HasPrecision(0);
            reserva.Property(r => r.HoraFin).HasPrecision(0);
            reserva.HasIndex(r => new { r.SalaId, r.Fecha });
            reserva.HasIndex(r => new { r.OrganizadorId, r.Fecha });
            reserva.HasOne(r => r.Sala).WithMany().OnDelete(DeleteBehavior.Restrict);
            reserva.HasOne(r => r.Organizador).WithMany().OnDelete(DeleteBehavior.Restrict);
        });
    }
}

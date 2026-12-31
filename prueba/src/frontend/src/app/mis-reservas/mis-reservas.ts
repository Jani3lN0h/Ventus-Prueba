import { DatePipe } from '@angular/common';
import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Api } from '../nucleo/api';
import { interpretarError } from '../nucleo/errores';
import { trasPintar } from '../nucleo/foco';
import { Icono } from '../nucleo/icono';
import { Periodo, Reserva } from '../nucleo/modelos';
import { UsuarioActual } from '../nucleo/usuario-actual';

@Component({
  selector: 'app-mis-reservas',
  imports: [DatePipe, Icono],
  templateUrl: './mis-reservas.html',
})
export class MisReservas {
  private readonly api = inject(Api);
  private readonly destruccion = inject(DestroyRef);
  private readonly trasPintar = trasPintar();
  protected readonly usuario = inject(UsuarioActual).usuario;

  protected readonly interpretarError = interpretarError;
  protected readonly periodo = signal<Periodo>('proximas');
  protected readonly porConfirmar = signal<number | null>(null);
  protected readonly cancelando = signal(false);
  protected readonly aviso = signal<{ tipo: 'exito' | 'error'; mensaje: string } | null>(null);

  protected readonly reservas = rxResource({
    params: () => {
      const usuario = this.usuario();
      return usuario ? { usuarioId: usuario.id, periodo: this.periodo() } : undefined;
    },
    stream: ({ params }) => this.api.listarMisReservas(params.periodo),
  });

  constructor() {
    effect(() => {
      this.usuario();
      this.periodo();
      untracked(() => {
        this.porConfirmar.set(null);
        this.aviso.set(null);
      });
    });
  }

  protected pedirConfirmacion(id: number): void {
    this.porConfirmar.set(id);
    this.enfocar(`#confirmar-${id}`);
  }

  protected descartar(id: number): void {
    this.porConfirmar.set(null);
    this.enfocar(`#cancelar-${id}`);
  }

  protected cancelar({ id, organizador }: Reserva): void {
    if (this.cancelando()) return;

    this.cancelando.set(true);
    this.aviso.set(null);
    this.api.cancelarReserva(id).subscribe({
      next: () =>
        this.terminar(organizador.id, 'exito', 'Reserva cancelada. La franja quedó libre.'),
      error: (fallo) => this.terminar(organizador.id, 'error', interpretarError(fallo).mensajes[0]),
    });
  }

  private enfocar(selector: string): void {
    this.trasPintar(selector, (elemento) => elemento.focus());
  }

  private terminar(usuarioId: number, tipo: 'exito' | 'error', mensaje: string): void {
    if (this.destruccion.destroyed) return;
    this.cancelando.set(false);
    // La respuesta llegó cuando ya se muestran las reservas de otro usuario.
    if (this.usuario()?.id !== usuarioId) return;

    this.porConfirmar.set(null);
    this.aviso.set({ tipo, mensaje });
    this.enfocar('#aviso');
    // También tras un error: la reserva pudo cambiar desde que se cargó la lista.
    this.reservas.reload();
  }
}

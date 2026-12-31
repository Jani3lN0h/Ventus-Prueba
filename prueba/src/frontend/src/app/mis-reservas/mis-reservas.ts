import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Api } from '../nucleo/api';
import { interpretarError } from '../nucleo/errores';
import { Periodo } from '../nucleo/modelos';
import { UsuarioActual } from '../nucleo/usuario-actual';

@Component({
  selector: 'app-mis-reservas',
  imports: [DatePipe],
  templateUrl: './mis-reservas.html',
})
export class MisReservas {
  private readonly api = inject(Api);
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

  protected cancelar(id: number): void {
    if (this.cancelando()) return;

    this.cancelando.set(true);
    this.aviso.set(null);
    this.api.cancelarReserva(id).subscribe({
      next: () => this.terminar('exito', 'Reserva cancelada. La franja quedó libre.'),
      error: (fallo) => this.terminar('error', interpretarError(fallo).mensajes[0]),
    });
  }

  private terminar(tipo: 'exito' | 'error', mensaje: string): void {
    this.cancelando.set(false);
    this.porConfirmar.set(null);
    this.aviso.set({ tipo, mensaje });
    // También tras un error: la reserva pudo cambiar desde que se cargó la lista.
    this.reservas.reload();
  }
}

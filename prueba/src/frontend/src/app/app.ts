import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Api } from './nucleo/api';
import { BorradorReserva } from './nucleo/borrador-reserva';
import { Usuario } from './nucleo/modelos';
import { UsuarioActual } from './nucleo/usuario-actual';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(Api);
  private readonly usuarioActual = inject(UsuarioActual);

  protected readonly usuario = this.usuarioActual.usuario;
  protected readonly usuarios = rxResource({ stream: () => this.api.listarUsuarios() });

  protected readonly hayBorrador = inject(BorradorReserva).pendiente;
  /** Usuario elegido que espera confirmación; nulo si se eligió quedarse sin usuario. */
  protected readonly nuevoUsuario = signal<Usuario | null>(null);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected solicitarCambio(selector: HTMLSelectElement): void {
    const usuarios = this.usuarios.hasValue() ? this.usuarios.value() : [];
    const nuevo = usuarios.find((u) => u.id === Number(selector.value)) ?? null;
    const actual = this.usuario();
    if (!actual) {
      this.usuarioActual.elegir(nuevo);
      return;
    }

    // El selector sigue mostrando al usuario actual hasta que se confirme.
    selector.value = String(actual.id);
    this.nuevoUsuario.set(nuevo);
    this.dialogo().nativeElement.showModal();
  }

  protected confirmarCambio(): void {
    this.usuarioActual.elegir(this.nuevoUsuario());
    this.dialogo().nativeElement.close();
  }
}

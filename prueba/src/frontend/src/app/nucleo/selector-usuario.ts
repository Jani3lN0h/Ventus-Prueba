import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { CatalogoUsuarios } from './catalogo-usuarios';
import { Icono } from './icono';
import { Usuario } from './modelos';
import { UsuarioActual } from './usuario-actual';

/** Elige el usuario actual y pide confirmación al cambiar de uno a otro. */
@Component({
  selector: 'app-selector-usuario',
  imports: [Icono],
  templateUrl: './selector-usuario.html',
})
export class SelectorUsuario {
  readonly idCampo = input.required<string>();
  readonly etiqueta = input.required<string>();
  /** Si se está capturando una reserva, el aviso explica que cambiará su organizador. */
  readonly enReserva = input(false);
  readonly deshabilitado = input(false);
  readonly error = input<string | null>(null);

  private readonly usuarioActual = inject(UsuarioActual);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly usuario = this.usuarioActual.usuario;
  protected readonly usuarios = inject(CatalogoUsuarios).usuarios;
  /** Usuario elegido que espera confirmación; nulo si se eligió quedarse sin usuario. */
  protected readonly nuevoUsuario = signal<Usuario | null>(null);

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

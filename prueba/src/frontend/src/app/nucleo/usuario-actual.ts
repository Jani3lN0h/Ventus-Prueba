import { Injectable, signal } from '@angular/core';
import { Usuario } from './modelos';

const CLAVE = 'reserva-salas.usuario';

/** Autenticación simulada: recuerda en el navegador el usuario elegido. */
@Injectable({ providedIn: 'root' })
export class UsuarioActual {
  private readonly _usuario = signal<Usuario | null>(leer());
  readonly usuario = this._usuario.asReadonly();

  elegir(usuario: Usuario | null): void {
    this._usuario.set(usuario);
    if (usuario) localStorage.setItem(CLAVE, JSON.stringify(usuario));
    else localStorage.removeItem(CLAVE);
  }
}

function leer(): Usuario | null {
  try {
    const usuario = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    return typeof usuario?.id === 'number' && typeof usuario?.nombre === 'string' ? usuario : null;
  } catch {
    return null;
  }
}

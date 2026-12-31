import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Api } from './nucleo/api';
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

  protected cambiarUsuario(id: string): void {
    const usuarios = this.usuarios.hasValue() ? this.usuarios.value() : [];
    this.usuarioActual.elegir(usuarios.find((u) => u.id === Number(id)) ?? null);
  }
}

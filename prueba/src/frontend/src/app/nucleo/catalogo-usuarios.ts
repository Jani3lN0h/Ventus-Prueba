import { inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Api } from './api';

/** Lista compartida por los selectores de usuario, para consultarla una sola vez. */
@Injectable({ providedIn: 'root' })
export class CatalogoUsuarios {
  private readonly api = inject(Api);
  readonly usuarios = rxResource({ stream: () => this.api.listarUsuarios() });
}

import { Injectable, signal } from '@angular/core';

/** Indica si hay una reserva a medio capturar, para avisar antes de cambiar de usuario. */
@Injectable({ providedIn: 'root' })
export class BorradorReserva {
  readonly pendiente = signal(false);
}

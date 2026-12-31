/** Datos de ejemplo para las pruebas. */
import { Reserva, Sala, Usuario } from './modelos';

export const ANA: Usuario = { id: 1, nombre: 'Ana Ejemplo' };
export const BRUNO: Usuario = { id: 2, nombre: 'Bruno Prueba' };

export const SALA: Sala = {
  id: 1,
  nombre: 'Centro 01',
  sede: { id: 1, nombre: 'Centro' },
  capacidad: 6,
  equipamiento: ['Pizarra'],
};

export const RESERVA: Reserva = {
  id: 7,
  titulo: 'Planeación',
  sala: SALA,
  fecha: '2027-03-16',
  horaInicio: '10:00',
  horaFin: '11:00',
  organizador: ANA,
  puedeCancelar: true,
};

/** jsdom no implementa los diálogos modales; se simula lo que usan los componentes. */
export function simularDialogos(): void {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

export function problema(status: number, codigo: string, detail: string, errores?: object) {
  return [
    { title: 'Error', status, detail, codigo, errores },
    { status, statusText: 'Error' },
  ] as const;
}

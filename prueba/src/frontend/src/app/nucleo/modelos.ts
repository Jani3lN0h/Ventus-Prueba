/** Tipos del contrato `especificacion/openapi.yaml`. */

export interface Usuario {
  id: number;
  nombre: string;
}

export interface Sede {
  id: number;
  nombre: string;
}

export interface Sala {
  id: number;
  nombre: string;
  sede: Sede;
  capacidad: number;
  equipamiento: string[];
}

export interface Franja {
  horaInicio: string;
  horaFin: string;
  estado: 'Libre' | 'Ocupada' | 'Pasada';
}

export interface Disponibilidad {
  salaId: number;
  fecha: string;
  franjas: Franja[];
}

export interface CrearReserva {
  salaId: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  titulo: string;
}

export interface Reserva {
  id: number;
  titulo: string;
  sala: Sala;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  organizador: Usuario;
  puedeCancelar: boolean;
}

export type Periodo = 'proximas' | 'pasadas';

export interface Problema {
  title: string;
  status: number;
  detail: string;
  codigo: string;
  errores?: Record<string, string[]>;
}

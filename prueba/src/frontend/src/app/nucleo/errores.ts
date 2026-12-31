import { HttpErrorResponse } from '@angular/common/http';
import { Problema } from './modelos';

export interface ErrorApi {
  codigo: string;
  mensajes: string[];
}

const SIN_CONEXION: ErrorApi = {
  codigo: 'SIN_CONEXION',
  mensajes: ['No se pudo conectar con el servidor. Inténtalo de nuevo.'],
};

/** Traduce cualquier fallo HTTP a mensajes que se pueden mostrar. */
export function interpretarError(error: unknown): ErrorApi {
  // Los recursos de Angular pueden envolver el error original en `cause`.
  const original = error instanceof Error && error.cause ? error.cause : error;
  const problema =
    original instanceof HttpErrorResponse ? (original.error as Partial<Problema> | null) : null;
  // Sin `codigo` la respuesta no viene de la API, sino de la red o del proxy.
  if (!problema?.codigo) return SIN_CONEXION;

  const porCampo = Object.values(problema.errores ?? {}).flat();
  return {
    codigo: problema.codigo,
    mensajes: porCampo.length > 0 ? porCampo : [problema.detail ?? 'Ocurrió un error inesperado.'],
  };
}

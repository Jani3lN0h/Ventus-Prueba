/** Debe coincidir con `ZonaHoraria` del backend. */
const ZONA_SEDES = 'America/Mexico_City';

/** Fecha actual en las sedes como `yyyy-MM-dd`, sea cual sea la zona del navegador. */
export function hoyEnSedes(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_SEDES,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

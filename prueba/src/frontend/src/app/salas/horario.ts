import { AbstractControl, ValidationErrors } from '@angular/forms';

const APERTURA = 8 * 60;
const CIERRE = 20 * 60;
const FRANJA = 30;
const DURACION_MAXIMA = 4 * 60;

/** Horas de 08:00 a 20:00 cada 30 minutos. */
export const HORAS = Array.from({ length: (CIERRE - APERTURA) / FRANJA + 1 }, (_, i) =>
  aHora(APERTURA + i * FRANJA),
);
export const HORAS_INICIO = HORAS.slice(0, -1);
export const HORAS_FIN = HORAS.slice(1);

function aMinutos(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

/** Por ejemplo, `1 h 30 min`. */
export function describirDuracion(inicio: string, fin: string): string {
  const total = aMinutos(fin) - aMinutos(inicio);
  const horas = Math.floor(total / 60);
  const minutos = total % 60;
  return [horas && `${horas} h`, minutos && `${minutos} min`].filter(Boolean).join(' ');
}

function aHora(minutos: number): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(Math.floor(minutos / 60))}:${dos(minutos % 60)}`;
}

/** Valida el orden y la duración máxima entre `horaInicio` y `horaFin`. */
export function validarHorario(grupo: AbstractControl): ValidationErrors | null {
  const { horaInicio, horaFin } = grupo.value as { horaInicio: string; horaFin: string };
  if (!horaInicio || !horaFin) return null;

  const duracion = aMinutos(horaFin) - aMinutos(horaInicio);
  if (duracion <= 0) return { orden: true };
  return duracion > DURACION_MAXIMA ? { duracion: true } : null;
}

export function validarTitulo(control: AbstractControl<string>): ValidationErrors | null {
  // Un título con solo caracteres invisibles, como el espacio de ancho cero, también está vacío.
  if (!/[^\s\p{Cc}\p{Cf}]/u.test(control.value)) return { vacio: true };
  return control.value.trim().length > 120 ? { largo: true } : null;
}

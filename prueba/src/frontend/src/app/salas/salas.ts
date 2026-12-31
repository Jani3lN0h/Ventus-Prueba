import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Api } from '../nucleo/api';
import { interpretarError } from '../nucleo/errores';
import { hoyEnSedes } from '../nucleo/fechas';
import { trasPintar } from '../nucleo/foco';
import { Franja, Sala } from '../nucleo/modelos';
import { FormularioReserva } from './formulario-reserva';

@Component({
  selector: 'app-salas',
  imports: [FormularioReserva],
  templateUrl: './salas.html',
})
export class Salas {
  private readonly api = inject(Api);
  private readonly formulario = viewChild(FormularioReserva);
  private readonly trasPintar = trasPintar();

  /** Mientras se envía una reserva no se cambia de sala ni de fecha, para no mezclar respuestas. */
  protected readonly enviando = computed(() => this.formulario()?.enviando() ?? false);

  protected readonly interpretarError = interpretarError;
  protected readonly hoy = hoyEnSedes();
  protected readonly sedeId = signal<number | null>(null);
  protected readonly capacidad = signal('');
  protected readonly capacidadValida = computed(() => /^([1-9]\d{0,3})?$/.test(this.capacidad()));
  protected readonly sala = signal<Sala | null>(null);
  protected readonly fecha = signal(this.hoy);

  protected readonly sedes = rxResource({ stream: () => this.api.listarSedes() });

  protected readonly salas = rxResource({
    params: () =>
      this.capacidadValida()
        ? { sedeId: this.sedeId(), capacidadMinima: Number(this.capacidad()) || null }
        : undefined,
    stream: ({ params }) => this.api.listarSalas(params),
  });

  protected readonly disponibilidad = rxResource({
    params: () => {
      const sala = this.sala();
      return sala && this.fecha() ? { salaId: sala.id, fecha: this.fecha() } : undefined;
    },
    stream: ({ params }) => this.api.consultarDisponibilidad(params.salaId, params.fecha),
  });

  protected cambiarSede(valor: string): void {
    this.sedeId.set(valor ? Number(valor) : null);
  }

  protected elegirSala(sala: Sala): void {
    this.sala.set(sala);
    // En pantallas estrechas el panel queda debajo de la lista de salas.
    this.trasPintar('#titulo-disponibilidad', (titulo) => {
      const { top } = titulo.getBoundingClientRect();
      if (top < 0 || top > window.innerHeight / 2) titulo.scrollIntoView();
    });
  }

  protected usarFranja(franja: Franja): void {
    this.formulario()?.usarFranja(franja);
  }
}

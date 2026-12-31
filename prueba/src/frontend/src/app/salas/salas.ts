import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Api } from '../nucleo/api';
import { interpretarError } from '../nucleo/errores';
import { hoyEnSedes } from '../nucleo/fechas';
import { trasPintar } from '../nucleo/foco';
import { Icono, NombreIcono } from '../nucleo/icono';
import { Franja, Reserva, Sala } from '../nucleo/modelos';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { ModalReserva } from './modal-reserva';

const ICONOS_EQUIPAMIENTO: Record<string, NombreIcono> = {
  Pantalla: 'pantalla',
  Pizarra: 'pizarra',
  Proyector: 'proyector',
  Videoconferencia: 'video',
};

const ICONOS_FRANJA: Record<Franja['estado'], NombreIcono> = {
  Libre: 'exito',
  Ocupada: 'bloqueado',
  Pasada: 'hora',
};

@Component({
  selector: 'app-salas',
  imports: [DatePipe, Icono, ModalReserva],
  templateUrl: './salas.html',
})
export class Salas {
  private readonly api = inject(Api);
  private readonly trasPintar = trasPintar();
  private readonly usuario = inject(UsuarioActual).usuario;

  protected readonly interpretarError = interpretarError;
  protected readonly hoy = hoyEnSedes();
  protected readonly sedeId = signal<number | null>(null);
  protected readonly capacidad = signal('');
  protected readonly capacidadValida = computed(() => /^([1-9]\d{0,3})?$/.test(this.capacidad()));
  protected readonly sala = signal<Sala | null>(null);
  protected readonly fecha = signal(this.hoy);
  /** Captura en curso, con la franja elegida si se abrió desde una; nulo si el modal está cerrado. */
  protected readonly captura = signal<{ franja: Franja | null } | null>(null);
  protected readonly reservaCreada = signal<Reserva | null>(null);
  protected readonly iconosFranja = ICONOS_FRANJA;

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

  protected readonly hayFranjasLibres = computed(
    () =>
      this.disponibilidad.hasValue() &&
      this.disponibilidad.value().franjas.some((f) => f.estado === 'Libre'),
  );

  constructor() {
    // El aviso de éxito deja de tener sentido al cambiar de sala, de fecha o de usuario.
    effect(() => {
      this.sala();
      this.fecha();
      this.usuario();
      untracked(() => this.reservaCreada.set(null));
    });
  }

  protected iconoEquipamiento(nombre: string): NombreIcono {
    return ICONOS_EQUIPAMIENTO[nombre] ?? 'informacion';
  }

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

  protected abrirCaptura(franja: Franja | null): void {
    this.reservaCreada.set(null);
    this.captura.set({ franja });
  }

  protected alCrear(reserva: Reserva): void {
    this.reservaCreada.set(reserva);
    this.disponibilidad.reload();
    this.trasPintar('#reserva-creada', (aviso) => aviso.focus());
  }
}

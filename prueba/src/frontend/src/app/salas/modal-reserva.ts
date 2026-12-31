import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api } from '../nucleo/api';
import { ErrorApi, interpretarError } from '../nucleo/errores';
import { Icono } from '../nucleo/icono';
import { Franja, Reserva, Sala } from '../nucleo/modelos';
import { SelectorUsuario } from '../nucleo/selector-usuario';
import { UsuarioActual } from '../nucleo/usuario-actual';
import {
  describirDuracion,
  HORAS_FIN,
  HORAS_INICIO,
  validarHorario,
  validarTitulo,
} from './horario';

/** Captura una reserva. Se abre al crearse y avisa con `cerrada` cuando se puede quitar. */
@Component({
  selector: 'app-modal-reserva',
  imports: [DatePipe, Icono, ReactiveFormsModule, SelectorUsuario],
  templateUrl: './modal-reserva.html',
})
export class ModalReserva implements OnInit {
  readonly sala = input.required<Sala>();
  readonly fecha = input.required<string>();
  readonly franjas = input<Franja[]>([]);
  /** Franja con la que se rellena el horario al abrir. */
  readonly franjaInicial = input<Franja | null>(null);

  readonly creada = output<Reserva>();
  readonly solapada = output<void>();
  readonly cerrada = output<void>();

  private readonly api = inject(Api);
  private readonly destruccion = inject(DestroyRef);
  private readonly raiz: HTMLElement = inject(ElementRef).nativeElement;
  private readonly usuario = inject(UsuarioActual).usuario;
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly intentoEnviar = signal(false);

  protected readonly enviando = signal(false);
  protected readonly error = signal<ErrorApi | null>(null);
  protected readonly horasFin = HORAS_FIN;
  protected readonly horasInicio = computed(() =>
    HORAS_INICIO.map((hora) => {
      const estado = this.franjas().find((f) => f.horaInicio === hora)?.estado ?? 'Libre';
      return {
        hora,
        libre: estado === 'Libre',
        texto: estado === 'Libre' ? hora : `${hora} (${estado.toLowerCase()})`,
      };
    }),
  );
  protected readonly errorOrganizador = computed(() =>
    this.intentoEnviar() && !this.usuario() ? 'Elige quién organiza la reserva.' : null,
  );

  protected readonly formulario = inject(FormBuilder).nonNullable.group(
    {
      horaInicio: ['', Validators.required],
      horaFin: ['', Validators.required],
      titulo: ['', validarTitulo],
    },
    { validators: validarHorario },
  );

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }

  ngOnInit(): void {
    const franja = this.franjaInicial();
    if (franja)
      this.formulario.patchValue({ horaInicio: franja.horaInicio, horaFin: franja.horaFin });
  }

  protected cancelar(): void {
    this.dialogo().nativeElement.close();
  }

  protected alCerrar(): void {
    // El navegador puede forzar el cierre con Escape aunque se esté esperando la respuesta.
    if (this.enviando()) this.dialogo().nativeElement.showModal();
    else this.cerrada.emit();
  }

  protected enviar(): void {
    if (this.enviando()) return;

    this.intentoEnviar.set(true);
    this.formulario.markAllAsTouched();
    const campo = this.primerCampoConError();
    if (campo) {
      this.raiz.querySelector<HTMLElement>(`#${campo}`)?.focus();
      return;
    }

    const { horaInicio, horaFin, titulo } = this.formulario.getRawValue();
    this.error.set(null);
    this.enviando.set(true);
    this.formulario.disable();
    this.api
      .crearReserva({
        salaId: this.sala().id,
        fecha: this.fecha(),
        horaInicio,
        horaFin,
        titulo: titulo.trim(),
      })
      .subscribe({
        next: (reserva) => {
          if (!this.terminarEnvio()) return;
          this.creada.emit(reserva);
          this.dialogo().nativeElement.close();
        },
        error: (fallo) => {
          if (!this.terminarEnvio()) return;
          const error = interpretarError(fallo);
          this.error.set(error);
          if (error.codigo === 'RESERVA_SOLAPADA') this.solapada.emit();
        },
      });
  }

  protected duracion(): string | null {
    const { horaInicio, horaFin } = this.formulario.getRawValue();
    return horaInicio && horaFin && !this.errorFin()
      ? describirDuracion(horaInicio, horaFin)
      : null;
  }

  protected errorInicio(): string | null {
    const { horaInicio } = this.formulario.controls;
    if (horaInicio.touched && !horaInicio.value) return 'Indica la hora de inicio.';
    const yaPaso = this.franjas().some(
      (f) => f.horaInicio === horaInicio.value && f.estado === 'Pasada',
    );
    return yaPaso ? 'Esa hora ya pasó.' : null;
  }

  protected errorFin(): string | null {
    const { horaFin } = this.formulario.controls;
    if (horaFin.touched && !horaFin.value) return 'Indica la hora de fin.';
    if (this.formulario.hasError('orden'))
      return 'La hora de fin debe ser posterior a la de inicio.';
    return this.formulario.hasError('duracion') ? 'La duración máxima es de 4 horas.' : null;
  }

  protected errorTitulo(): string | null {
    const { titulo } = this.formulario.controls;
    if (!titulo.touched) return null;
    if (titulo.hasError('vacio')) return 'Escribe un título.';
    return titulo.hasError('largo') ? 'El título admite hasta 120 caracteres.' : null;
  }

  private primerCampoConError(): string | null {
    if (this.errorOrganizador()) return 'organizador';
    if (this.errorInicio()) return 'horaInicio';
    if (this.errorFin()) return 'horaFin';
    return this.errorTitulo() ? 'titulo' : null;
  }

  /** Devuelve falso si ya se salió de la pantalla y no hay nada que actualizar. */
  private terminarEnvio(): boolean {
    if (this.destruccion.destroyed) return false;
    this.enviando.set(false);
    this.formulario.enable();
    return true;
  }
}

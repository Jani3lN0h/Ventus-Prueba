import { DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api } from '../nucleo/api';
import { BorradorReserva } from '../nucleo/borrador-reserva';
import { ErrorApi, interpretarError } from '../nucleo/errores';
import { Franja, Reserva, Sala, Usuario } from '../nucleo/modelos';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { aMinutos, HORAS_FIN, HORAS_INICIO, validarHorario, validarTitulo } from './horario';

@Component({
  selector: 'app-formulario-reserva',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './formulario-reserva.html',
})
export class FormularioReserva {
  readonly sala = input.required<Sala>();
  readonly fecha = input.required<string>();

  readonly franjas = input<Franja[]>([]);

  readonly creada = output<void>();
  readonly solapada = output<void>();

  private readonly api = inject(Api);
  private readonly borrador = inject(BorradorReserva);
  private readonly destruccion = inject(DestroyRef);
  private readonly raiz: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly usuario = inject(UsuarioActual).usuario;
  protected readonly horasInicio = HORAS_INICIO;
  protected readonly horasFin = HORAS_FIN;
  readonly enviando = signal(false);
  protected readonly error = signal<ErrorApi | null>(null);
  protected readonly reservaCreada = signal<Reserva | null>(null);

  protected readonly formulario = inject(FormBuilder).nonNullable.group(
    {
      horaInicio: ['', Validators.required],
      horaFin: ['', Validators.required],
      titulo: ['', validarTitulo],
    },
    { validators: validarHorario },
  );

  constructor() {
    // Una reserva ya enviada no es un borrador: conserva el organizador con el que se envió.
    this.formulario.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const { horaInicio, horaFin, titulo } = this.formulario.getRawValue();
      this.borrador.pendiente.set(!this.enviando() && !!(horaInicio || horaFin || titulo.trim()));
    });
    this.destruccion.onDestroy(() => this.borrador.pendiente.set(false));

    // Las horas elegidas dejan de tener sentido al cambiar de sala o de fecha; el título se conserva.
    effect(() => {
      this.sala();
      this.fecha();
      untracked(() => {
        this.formulario.controls.horaInicio.reset();
        this.formulario.controls.horaFin.reset();
      });
    });
    // Los avisos se refieren a un intento concreto: caducan si cambia la sala, la fecha o el usuario.
    effect(() => {
      this.sala();
      this.fecha();
      this.usuario();
      untracked(() => this.limpiarAvisos());
    });
  }

  usarFranja(franja: Franja): void {
    const { horaInicio, horaFin } = this.formulario.controls;
    horaInicio.setValue(franja.horaInicio);
    if (!horaFin.value || aMinutos(horaFin.value) <= aMinutos(franja.horaInicio)) {
      horaFin.setValue(franja.horaFin);
    }
  }

  protected enviar(): void {
    this.formulario.markAllAsTouched();
    const usuario = this.usuario();
    if (!usuario || this.enviando()) return;

    const campo = this.primerCampoConError();
    if (campo) {
      this.raiz.querySelector<HTMLElement>(`#${campo}`)?.focus();
      return;
    }

    const { horaInicio, horaFin, titulo } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.formulario.disable();
    this.limpiarAvisos();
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
          if (!this.terminarEnvio(usuario)) return;
          this.formulario.reset();
          this.reservaCreada.set(reserva);
          this.creada.emit();
        },
        error: (fallo) => {
          if (!this.terminarEnvio(usuario)) return;
          const error = interpretarError(fallo);
          this.error.set(error);
          if (error.codigo === 'RESERVA_SOLAPADA') this.solapada.emit();
        },
      });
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
    if (this.errorInicio()) return 'horaInicio';
    if (this.errorFin()) return 'horaFin';
    return this.errorTitulo() ? 'titulo' : null;
  }

  /** Indica si la respuesta aún corresponde a la pantalla: el usuario pudo cambiar o salir de ella. */
  private terminarEnvio(usuario: Usuario): boolean {
    if (this.destruccion.destroyed) return false;
    this.enviando.set(false);
    this.formulario.enable();
    if (this.usuario()?.id === usuario.id) return true;
    this.creada.emit();
    return false;
  }

  private limpiarAvisos(): void {
    this.error.set(null);
    this.reservaCreada.set(null);
  }
}

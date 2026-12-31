import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api } from '../nucleo/api';
import { ErrorApi, interpretarError } from '../nucleo/errores';
import { Franja, Reserva, Sala } from '../nucleo/modelos';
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

  readonly creada = output<void>();
  readonly solapada = output<void>();

  private readonly api = inject(Api);
  protected readonly usuario = inject(UsuarioActual).usuario;
  protected readonly horasInicio = HORAS_INICIO;
  protected readonly horasFin = HORAS_FIN;
  protected readonly enviando = signal(false);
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
    if (this.formulario.invalid || !this.usuario() || this.enviando()) return;

    const { horaInicio, horaFin, titulo } = this.formulario.getRawValue();
    this.enviando.set(true);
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
          this.enviando.set(false);
          this.formulario.reset();
          this.reservaCreada.set(reserva);
          this.creada.emit();
        },
        error: (fallo) => {
          this.enviando.set(false);
          const error = interpretarError(fallo);
          this.error.set(error);
          if (error.codigo === 'RESERVA_SOLAPADA') this.solapada.emit();
        },
      });
  }

  private limpiarAvisos(): void {
    this.error.set(null);
    this.reservaCreada.set(null);
  }
}

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BorradorReserva } from '../nucleo/borrador-reserva';
import { ANA, BRUNO, problema, RESERVA, SALA } from '../nucleo/pruebas';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { FormularioReserva } from './formulario-reserva';

describe('FormularioReserva', () => {
  let fixture: ComponentFixture<FormularioReserva>;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(UsuarioActual).elegir(ANA);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormularioReserva);
    fixture.componentRef.setInput('sala', SALA);
    fixture.componentRef.setInput('fecha', '2027-03-16');
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const elemento = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;
  const texto = () => (fixture.nativeElement as HTMLElement).textContent;

  async function rellenar(horaInicio: string, horaFin: string, titulo: string) {
    for (const [id, valor, evento] of [
      ['horaInicio', horaInicio, 'change'],
      ['horaFin', horaFin, 'change'],
      ['titulo', titulo, 'input'],
    ]) {
      const control = elemento<HTMLInputElement>(`#${id}`);
      control.value = valor;
      control.dispatchEvent(new Event(evento));
    }
    await fixture.whenStable();
  }

  async function enviar() {
    elemento('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it.each([
    ['', '', 'Reunión', 'Indica la hora de inicio.'],
    ['11:00', '10:00', 'Reunión', 'debe ser posterior'],
    ['10:00', '14:30', 'Reunión', 'La duración máxima es de 4 horas.'],
    ['10:00', '11:00', '   ', 'Escribe un título.'],
    ['10:00', '11:00', '\u200b', 'Escribe un título.'],
    ['10:00', '11:00', 'a'.repeat(121), 'hasta 120 caracteres'],
  ])('no envía %s-%s con el título "%s"', async (inicio, fin, titulo, mensaje) => {
    await rellenar(inicio, fin, titulo);
    await enviar();

    expect(texto()).toContain(mensaje);
    http.expectNone('/api/reservas');
  });

  it('envía la reserva, avisa y limpia el formulario', async () => {
    const creada = vi.fn();
    fixture.componentInstance.creada.subscribe(creada);
    await rellenar('10:00', '14:00', '  Planeación ');
    await enviar();
    await enviar(); // Un doble clic no debe duplicar la petición.

    const peticion = http.expectOne('/api/reservas');
    expect(peticion.request.body).toEqual({
      salaId: 1,
      fecha: '2027-03-16',
      horaInicio: '10:00',
      horaFin: '14:00',
      titulo: 'Planeación',
    });
    peticion.flush(RESERVA);
    await fixture.whenStable();

    expect(creada).toHaveBeenCalled();
    expect(elemento<HTMLInputElement>('#titulo').value).toBe('');
    expect(texto()).toContain('Reserva creada');

    await rellenar('10:00', '11:00', 'Otra');
    await enviar();
    http.expectOne('/api/reservas').flush(...problema(409, 'RESERVA_SOLAPADA', 'Ocupada.'));
    await fixture.whenStable();
    expect(texto()).not.toContain('Reserva creada');
  });

  it('muestra el error del backend, conserva los datos y avisa del solape', async () => {
    const solapada = vi.fn();
    fixture.componentInstance.solapada.subscribe(solapada);
    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();
    http
      .expectOne('/api/reservas')
      .flush(...problema(409, 'RESERVA_SOLAPADA', 'La sala ya está reservada en ese horario.'));
    await fixture.whenStable();

    expect(elemento('[role=alert]').textContent).toContain('ya está reservada');
    expect(elemento<HTMLInputElement>('#titulo').value).toBe('Planeación');
    expect(elemento<HTMLSelectElement>('#horaInicio').value).toBe('10:00');
    expect(solapada).toHaveBeenCalled();
  });

  it('informa de que hay un borrador solo mientras se captura', async () => {
    const pendiente = TestBed.inject(BorradorReserva).pendiente;
    expect(pendiente()).toBe(false);
    await rellenar('', '', 'Planeación');
    expect(pendiente()).toBe(true);

    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();
    expect(pendiente()).toBe(false);
    http.expectOne('/api/reservas').flush(...problema(409, 'RESERVA_SOLAPADA', 'Ocupada.'));
    expect(pendiente()).toBe(true);

    fixture.destroy();
    expect(pendiente()).toBe(false);
  });

  it('no aplica una respuesta tardía al usuario nuevo', async () => {
    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();
    expect(elemento<HTMLInputElement>('#titulo').disabled).toBe(true);
    TestBed.inject(UsuarioActual).elegir(BRUNO);
    http.expectOne('/api/reservas').flush(RESERVA);
    await fixture.whenStable();

    expect(texto()).not.toContain('Reserva creada');
    expect(elemento<HTMLInputElement>('#titulo').value).toBe('Planeación');
    expect(elemento<HTMLInputElement>('#titulo').disabled).toBe(false);
  });

  it('una respuesta posterior a salir de la pantalla no provoca errores', async () => {
    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();
    fixture.destroy();

    expect(() => http.expectOne('/api/reservas').flush(RESERVA)).not.toThrow();
  });

  it('rechaza una hora pasada junto al campo y lleva el foco a él', async () => {
    fixture.componentRef.setInput('franjas', [
      { horaInicio: '08:00', horaFin: '08:30', estado: 'Pasada' },
    ]);
    document.body.append(fixture.nativeElement);
    await rellenar('08:00', '09:00', 'Planeación');
    await enviar();

    expect(elemento('#error-inicio').textContent).toContain('Esa hora ya pasó.');
    expect(elemento('#horaInicio').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement?.id).toBe('horaInicio');
    http.expectNone('/api/reservas');
  });

  it('no permite reservar sin usuario', async () => {
    TestBed.inject(UsuarioActual).elegir(null);
    await fixture.whenStable();

    expect(elemento<HTMLButtonElement>('button[type=submit]').disabled).toBe(true);
    expect(texto()).toContain('elige un usuario');
  });

  it('al cambiar de fecha borra las horas y conserva el título', async () => {
    await rellenar('10:00', '11:00', 'Planeación');
    fixture.componentRef.setInput('fecha', '2027-03-17');
    await fixture.whenStable();

    expect(elemento<HTMLSelectElement>('#horaInicio').value).toBe('');
    expect(elemento<HTMLInputElement>('#titulo').value).toBe('Planeación');
  });
});

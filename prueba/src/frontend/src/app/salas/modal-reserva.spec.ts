import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ANA, BRUNO, problema, RESERVA, SALA, simularDialogos } from '../nucleo/pruebas';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { ModalReserva } from './modal-reserva';

describe('ModalReserva', () => {
  let fixture: ComponentFixture<ModalReserva>;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(UsuarioActual).elegir(ANA);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ModalReserva);
    fixture.componentRef.setInput('sala', SALA);
    fixture.componentRef.setInput('fecha', '2027-03-16');
    fixture.componentRef.setInput('franjaInicial', {
      horaInicio: '09:00',
      horaFin: '09:30',
      estado: 'Libre',
    });
    fixture.detectChanges();
    http.expectOne('/api/usuarios').flush([ANA, BRUNO]);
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

  it('se abre con la sala, el organizador y el horario de la franja elegida', () => {
    expect(elemento<HTMLDialogElement>('.modal-reserva').open).toBe(true);
    expect(texto()).toContain('Centro 01');
    expect(elemento<HTMLSelectElement>('#organizador').value).toBe('1');
    expect(elemento<HTMLSelectElement>('#horaInicio').value).toBe('09:00');
    expect(elemento<HTMLSelectElement>('#horaFin').value).toBe('09:30');
    expect(texto()).toContain('Duración: 30 min');
  });

  it('guarda una sola vez, avisa y se cierra', async () => {
    const creada = vi.fn();
    const cerrada = vi.fn();
    fixture.componentInstance.creada.subscribe(creada);
    fixture.componentInstance.cerrada.subscribe(cerrada);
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
    expect(elemento<HTMLSelectElement>('#organizador').disabled).toBe(true);
    peticion.flush(RESERVA);

    expect(creada).toHaveBeenCalledWith(RESERVA);
    expect(cerrada).toHaveBeenCalledOnce();
  });

  it('cancelar cierra sin guardar', async () => {
    const cerrada = vi.fn();
    fixture.componentInstance.cerrada.subscribe(cerrada);
    await rellenar('10:00', '11:00', 'Planeación');
    [...fixture.nativeElement.querySelectorAll('.modal-reserva > form > .acciones button')]
      .find((b) => b.textContent.trim() === 'Cancelar')
      .click();

    expect(cerrada).toHaveBeenCalledOnce();
    http.expectNone('/api/reservas');
  });

  it('no se cierra mientras espera la respuesta', async () => {
    const cerrada = vi.fn();
    fixture.componentInstance.cerrada.subscribe(cerrada);
    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();
    const modal = elemento<HTMLDialogElement>('.modal-reserva');
    modal.close();

    expect(modal.open).toBe(true);
    expect(cerrada).not.toHaveBeenCalled();
    http.expectOne('/api/reservas').flush(RESERVA);
  });

  it('exige un organizador', async () => {
    TestBed.inject(UsuarioActual).elegir(null);
    await rellenar('10:00', '11:00', 'Planeación');
    await enviar();

    expect(texto()).toContain('Elige quién organiza la reserva.');
    http.expectNone('/api/reservas');
  });

  it('cambiar el organizador conserva lo escrito', async () => {
    await rellenar('10:00', '11:00', 'Planeación');
    TestBed.inject(UsuarioActual).elegir(BRUNO);
    await fixture.whenStable();

    expect(elemento<HTMLSelectElement>('#organizador').value).toBe('2');
    expect(elemento<HTMLInputElement>('#titulo').value).toBe('Planeación');
  });

  it('no ofrece como inicio las franjas que no están libres', async () => {
    fixture.componentRef.setInput('franjas', [
      { horaInicio: '08:00', horaFin: '08:30', estado: 'Ocupada' },
    ]);
    await fixture.whenStable();

    const opcion = elemento<HTMLOptionElement>('#horaInicio option[value="08:00"]');
    expect(opcion.disabled).toBe(true);
    expect(opcion.textContent).toContain('ocupada');
  });
});

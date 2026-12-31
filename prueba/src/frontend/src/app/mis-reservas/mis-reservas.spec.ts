import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Reserva } from '../nucleo/modelos';
import { ANA, BRUNO, problema, RESERVA } from '../nucleo/pruebas';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { MisReservas } from './mis-reservas';

describe('MisReservas', () => {
  let fixture: ComponentFixture<MisReservas>;
  let http: HttpTestingController;
  let raiz: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(UsuarioActual).elegir(ANA);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MisReservas);
    raiz = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  async function responder(periodo: string, reservas: Reserva[]) {
    http.expectOne(`/api/reservas?periodo=${periodo}`).flush(reservas);
    await fixture.whenStable();
  }

  function pulsar(nombre: string) {
    const boton = [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === nombre);
    expect(boton, `botón "${nombre}"`).toBeDefined();
    boton!.click();
    fixture.detectChanges();
  }

  it('cancela solo después de confirmar y recarga la lista', async () => {
    await responder('proximas', [RESERVA]);
    expect(raiz.textContent.split('Centro 01')).toHaveLength(2);
    pulsar('Cancelar');
    http.expectNone('/api/reservas/7/cancelacion');

    pulsar('Sí, cancelar');
    http.expectOne('/api/reservas/7/cancelacion').flush(null);
    fixture.detectChanges();
    await responder('proximas', []);

    expect(raiz.textContent).toContain('Reserva cancelada');
    expect(raiz.textContent).toContain('No tienes reservas próximas.');
  });

  it('muestra el error del backend al cancelar', async () => {
    await responder('proximas', [RESERVA]);
    pulsar('Cancelar');
    pulsar('Sí, cancelar');
    http
      .expectOne('/api/reservas/7/cancelacion')
      .flush(...problema(409, 'CANCELACION_FUERA_DE_PLAZO', 'Al menos 2 horas de antelación.'));
    fixture.detectChanges();
    await responder('proximas', [{ ...RESERVA, puedeCancelar: false }]);

    expect(raiz.querySelector('[role=alert]')!.textContent).toContain('2 horas de antelación');
    expect(raiz.textContent).toContain('Ya no se puede cancelar');
  });

  it('no muestra al usuario nuevo el resultado de una cancelación ajena', async () => {
    await responder('proximas', [RESERVA]);
    pulsar('Cancelar');
    pulsar('Sí, cancelar');
    TestBed.inject(UsuarioActual).elegir(BRUNO);
    fixture.detectChanges();
    http.expectOne('/api/reservas/7/cancelacion').flush(null);
    fixture.detectChanges();
    await responder('proximas', []);

    expect(raiz.textContent).not.toContain('Reserva cancelada');
  });

  it('mueve el foco al pedir y al descartar la confirmación', async () => {
    document.body.append(raiz);
    await responder('proximas', [RESERVA]);
    pulsar('Cancelar');
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('confirmar-7');

    pulsar('No');
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('cancelar-7');
  });

  it('las pasadas no ofrecen cancelar', async () => {
    await responder('proximas', []);
    pulsar('Pasadas');
    await responder('pasadas', [RESERVA]);

    expect(raiz.textContent).toContain('Planeación');
    expect([...raiz.querySelectorAll('button')].map((b) => b.textContent.trim())).toEqual([
      'Próximas',
      'Pasadas',
    ]);
  });

  it('al cambiar de usuario consulta sus reservas', async () => {
    await responder('proximas', [RESERVA]);
    TestBed.inject(UsuarioActual).elegir(BRUNO);
    fixture.detectChanges();
    await responder('proximas', []);

    expect(raiz.textContent).not.toContain('Planeación');
  });

  it('muestra el fallo de conexión y permite reintentar', async () => {
    http
      .expectOne('/api/reservas?periodo=proximas')
      .error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();
    expect(raiz.textContent).toContain('No se pudo conectar');

    pulsar('Reintentar');
    await responder('proximas', [RESERVA]);
    expect(raiz.textContent).toContain('Planeación');
  });
});

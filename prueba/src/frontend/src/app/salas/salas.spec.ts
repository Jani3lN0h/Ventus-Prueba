import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Disponibilidad } from '../nucleo/modelos';
import { ANA, problema, RESERVA, SALA, simularDialogos } from '../nucleo/pruebas';
import { UsuarioActual } from '../nucleo/usuario-actual';
import { Salas } from './salas';

describe('Salas', () => {
  let fixture: ComponentFixture<Salas>;
  let http: HttpTestingController;
  let raiz: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Salas);
    raiz = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/sedes').flush([SALA.sede]);
    http.expectOne('/api/salas').flush([SALA]);
    await fixture.whenStable();
  });

  function escribirCapacidad(valor: string) {
    const campo = raiz.querySelector<HTMLInputElement>('#capacidad')!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('muestra los datos de la sala y aplica los filtros', async () => {
    expect(raiz.textContent).toContain('Centro 01');
    expect(raiz.textContent).toContain('6 personas');
    expect(raiz.textContent).toContain('Pizarra');

    const sede = raiz.querySelector<HTMLSelectElement>('#sede')!;
    sede.value = '1';
    sede.dispatchEvent(new Event('change'));
    escribirCapacidad('8');
    http.expectOne('/api/salas?sedeId=1&capacidadMinima=8').flush([]);
    await fixture.whenStable();

    expect(raiz.textContent).toContain('Ninguna sala cumple los filtros.');
  });

  it.each([
    ['crear', () => [RESERVA] as const],
    ['un solape', () => problema(409, 'RESERVA_SOLAPADA', 'Ocupada.')],
  ])('vuelve a consultar la disponibilidad tras %s', async (_, respuesta) => {
    TestBed.inject(UsuarioActual).elegir(ANA);
    const sala = raiz.querySelector<HTMLButtonElement>('.lista-salas button')!;
    sala.click();
    fixture.detectChanges();
    const esDisponibilidad = (p: { url: string }) => p.url === '/api/salas/1/disponibilidad';
    const franjas = [{ horaInicio: '10:00', horaFin: '10:30', estado: 'Libre' }];
    http.expectOne(esDisponibilidad).flush({ salaId: 1, fecha: '2027-03-16', franjas });
    await fixture.whenStable();
    raiz.querySelector<HTMLButtonElement>('.franja')!.click();
    fixture.detectChanges();
    http.expectOne('/api/usuarios').flush([ANA]);
    await fixture.whenStable();
    const titulo = raiz.querySelector<HTMLInputElement>('#titulo')!;
    titulo.value = 'Planeación';
    titulo.dispatchEvent(new Event('input'));
    raiz.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const [cuerpo, opciones] = respuesta();
    http.expectOne('/api/reservas').flush(cuerpo, opciones);
    fixture.detectChanges();

    http.expectOne(esDisponibilidad);
    const creada = cuerpo === RESERVA;
    expect(!!raiz.querySelector('app-modal-reserva')).toBe(!creada);
    expect(raiz.textContent.includes('Reserva creada')).toBe(creada);
  });

  it('avisa si fallan solo las sedes y permite reintentar', async () => {
    const otra = TestBed.createComponent(Salas);
    otra.detectChanges();
    http.expectOne('/api/sedes').flush(...problema(500, 'ERROR_INTERNO', 'Fallo.'));
    http.expectOne('/api/salas').flush([SALA]);
    await otra.whenStable();

    const aviso = otra.nativeElement.querySelector('[role=alert]') as HTMLElement;
    expect(aviso.textContent).toContain('No se pudieron cargar las sedes');
    aviso.querySelector('button')!.click();
    otra.detectChanges();
    http.expectOne('/api/sedes');
  });

  it('no consulta con una capacidad no válida', () => {
    escribirCapacidad('-1');

    expect(raiz.textContent).toContain('Escribe un número entero');
    http.expectNone((peticion) => peticion.url === '/api/salas');
  });

  it('muestra las franjas y abre el modal con la elegida', async () => {
    raiz.querySelector<HTMLButtonElement>('.lista-salas button')!.click();
    fixture.detectChanges();
    const respuesta: Disponibilidad = {
      salaId: 1,
      fecha: '2027-03-16',
      franjas: [
        { horaInicio: '10:00', horaFin: '10:30', estado: 'Ocupada' },
        { horaInicio: '10:30', horaFin: '11:00', estado: 'Libre' },
      ],
    };
    http.expectOne((p) => p.url === '/api/salas/1/disponibilidad').flush(respuesta);
    await fixture.whenStable();

    const [ocupada, libre] = raiz.querySelectorAll<HTMLButtonElement>('.franja');
    expect(ocupada.disabled).toBe(true);
    expect(ocupada.textContent).toContain('Ocupada');
    expect(raiz.querySelector('app-modal-reserva')).toBeNull();
    libre.click();
    fixture.detectChanges();
    http.expectOne('/api/usuarios').flush([ANA]);
    await fixture.whenStable();

    expect(raiz.querySelector<HTMLSelectElement>('#horaInicio')!.value).toBe('10:30');
    expect(raiz.querySelector<HTMLSelectElement>('#horaFin')!.value).toBe('11:00');
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { BorradorReserva } from './nucleo/borrador-reserva';
import { Usuario } from './nucleo/modelos';
import { ANA, BRUNO } from './nucleo/pruebas';
import { UsuarioActual } from './nucleo/usuario-actual';

describe('Cambio de usuario', () => {
  let fixture: ComponentFixture<App>;
  let raiz: HTMLElement;
  let selector: HTMLSelectElement;
  let dialogo: HTMLDialogElement;

  async function preparar(usuario: Usuario | null) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(UsuarioActual).elegir(usuario);
    fixture = TestBed.createComponent(App);
    raiz = fixture.nativeElement;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/usuarios').flush([ANA, BRUNO]);
    await fixture.whenStable();
    selector = raiz.querySelector('#usuario')!;
    dialogo = raiz.querySelector('dialog')!;
    // jsdom no implementa los diálogos modales.
    dialogo.showModal = () => (dialogo.open = true);
    dialogo.close = () => (dialogo.open = false);
  }

  async function elegir(valor: string) {
    selector.value = valor;
    selector.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function pulsar(nombre: string) {
    [...dialogo.querySelectorAll('button')].find((b) => b.textContent.trim() === nombre)!.click();
    await fixture.whenStable();
  }

  const actual = () => TestBed.inject(UsuarioActual).usuario();

  it('la primera elección no pide confirmación', async () => {
    await preparar(null);
    await elegir('2');

    expect(dialogo.open).toBe(false);
    expect(actual()).toEqual(BRUNO);
  });

  it('avisa del cambio y solo lo aplica al confirmar', async () => {
    await preparar(ANA);
    await elegir('2');

    expect(dialogo.open).toBe(true);
    expect(dialogo.textContent).toMatch(/de\s+Ana Ejemplo\s+a\s+Bruno Prueba/);
    expect(dialogo.textContent).not.toContain('reserva sin terminar');
    expect(actual()).toEqual(ANA);

    await pulsar('Cambiar usuario');
    expect(dialogo.open).toBe(false);
    expect(actual()).toEqual(BRUNO);
    expect(selector.value).toBe('2');
  });

  it('al rechazar el cambio conserva el usuario y el selector', async () => {
    await preparar(ANA);
    await elegir('2');
    await pulsar('No cambiar');

    expect(actual()).toEqual(ANA);
    expect(selector.value).toBe('1');
  });

  it('con una reserva sin terminar indica a nombre de quién se hará', async () => {
    await preparar(ANA);
    TestBed.inject(BorradorReserva).pendiente.set(true);
    await elegir('2');

    expect(dialogo.textContent).toMatch(/la reserva se hará a\s+nombre de\s+Bruno Prueba/);
  });
});

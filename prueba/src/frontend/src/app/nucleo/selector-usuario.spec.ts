import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Usuario } from './modelos';
import { ANA, BRUNO, simularDialogos } from './pruebas';
import { SelectorUsuario } from './selector-usuario';
import { UsuarioActual } from './usuario-actual';

describe('SelectorUsuario', () => {
  let fixture: ComponentFixture<SelectorUsuario>;
  let raiz: HTMLElement;
  let selector: HTMLSelectElement;
  let dialogo: HTMLDialogElement;

  async function preparar(usuario: Usuario | null) {
    localStorage.clear();
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(UsuarioActual).elegir(usuario);
    fixture = TestBed.createComponent(SelectorUsuario);
    fixture.componentRef.setInput('idCampo', 'usuario');
    fixture.componentRef.setInput('etiqueta', 'Usuario');
    raiz = fixture.nativeElement;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/usuarios').flush([ANA, BRUNO]);
    await fixture.whenStable();
    selector = raiz.querySelector('#usuario')!;
    dialogo = raiz.querySelector('dialog')!;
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
    expect(dialogo.textContent).not.toContain('capturando una reserva');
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

  it('mientras se captura una reserva indica a nombre de quién se hará', async () => {
    await preparar(ANA);
    fixture.componentRef.setInput('enReserva', true);
    await elegir('2');

    expect(dialogo.textContent).toMatch(/la reserva se hará a\s+nombre de\s+Bruno Prueba/);
  });
});

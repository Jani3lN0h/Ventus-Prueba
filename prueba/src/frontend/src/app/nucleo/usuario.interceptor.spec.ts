import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ANA } from './pruebas';
import { UsuarioActual } from './usuario-actual';
import { usuarioInterceptor } from './usuario.interceptor';

describe('usuarioInterceptor', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([usuarioInterceptor])),
        provideHttpClientTesting(),
      ],
    });
  });

  function cabeceraEnviada(url: string): string | null {
    TestBed.inject(HttpClient).get(url).subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne(url);
    return peticion.request.headers.get('X-Usuario-Id');
  }

  it('envía el usuario elegido solo a la API', () => {
    TestBed.inject(UsuarioActual).elegir(ANA);

    expect(cabeceraEnviada('/api/reservas')).toBe('1');
    expect(cabeceraEnviada('https://ejemplo.test/')).toBeNull();
  });

  it('no envía la cabecera sin usuario', () => {
    expect(cabeceraEnviada('/api/salas')).toBeNull();
  });
});

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { UsuarioActual } from './usuario-actual';

export const usuarioInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const usuario = inject(UsuarioActual).usuario();
  if (!usuario || !peticion.url.startsWith('/api/')) return siguiente(peticion);

  return siguiente(peticion.clone({ setHeaders: { 'X-Usuario-Id': String(usuario.id) } }));
};

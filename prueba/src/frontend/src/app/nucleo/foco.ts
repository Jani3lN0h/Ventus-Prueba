import { afterNextRender, ElementRef, inject, Injector } from '@angular/core';

/** Devuelve una función que ejecuta una acción sobre un elemento del componente tras pintar los cambios. */
export function trasPintar() {
  const raiz: HTMLElement = inject(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (selector: string, accion: (elemento: HTMLElement) => void): void => {
    afterNextRender(
      () => {
        const elemento = raiz.querySelector<HTMLElement>(selector);
        if (elemento) accion(elemento);
      },
      { injector },
    );
  };
}

import { HttpErrorResponse } from '@angular/common/http';
import { interpretarError } from './errores';

describe('interpretarError', () => {
  it('usa el detalle del backend', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { codigo: 'RESERVA_SOLAPADA', detail: 'La sala ya está reservada.' },
    });

    expect(interpretarError(error)).toEqual({
      codigo: 'RESERVA_SOLAPADA',
      mensajes: ['La sala ya está reservada.'],
    });
  });

  it('prefiere los mensajes por campo', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { codigo: 'VALIDACION', detail: 'Revisa.', errores: { horaFin: ['Máximo 4 horas.'] } },
    });

    expect(interpretarError(error).mensajes).toEqual(['Máximo 4 horas.']);
  });

  it.each([
    new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }),
    new HttpErrorResponse({ status: 500, error: '' }),
    new Error('otro'),
  ])('informa de un fallo de conexión si la respuesta no es de la API', (error) => {
    expect(interpretarError(error).codigo).toBe('SIN_CONEXION');
  });
});

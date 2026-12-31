import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { CrearReserva, Disponibilidad, Periodo, Reserva, Sala, Sede, Usuario } from './modelos';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  listarUsuarios() {
    return this.http.get<Usuario[]>('/api/usuarios');
  }

  listarSedes() {
    return this.http.get<Sede[]>('/api/sedes');
  }

  listarSalas(filtros: { sedeId: number | null; capacidadMinima: number | null }) {
    let params = new HttpParams();
    if (filtros.sedeId !== null) params = params.set('sedeId', filtros.sedeId);
    if (filtros.capacidadMinima !== null) {
      params = params.set('capacidadMinima', filtros.capacidadMinima);
    }
    return this.http.get<Sala[]>('/api/salas', { params });
  }

  consultarDisponibilidad(salaId: number, fecha: string) {
    return this.http.get<Disponibilidad>(`/api/salas/${salaId}/disponibilidad`, {
      params: { fecha },
    });
  }

  crearReserva(reserva: CrearReserva) {
    return this.http.post<Reserva>('/api/reservas', reserva);
  }

  listarMisReservas(periodo: Periodo) {
    return this.http.get<Reserva[]>('/api/reservas', { params: { periodo } });
  }

  cancelarReserva(id: number) {
    return this.http.post<void>(`/api/reservas/${id}/cancelacion`, null);
  }
}

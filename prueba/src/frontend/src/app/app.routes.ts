import { Routes } from '@angular/router';
import { MisReservas } from './mis-reservas/mis-reservas';
import { Salas } from './salas/salas';

export const routes: Routes = [
  { path: 'salas', component: Salas, title: 'Salas' },
  { path: 'mis-reservas', component: MisReservas, title: 'Mis reservas' },
  { path: '**', redirectTo: 'salas' },
];

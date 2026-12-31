import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icono } from './nucleo/icono';
import { SelectorUsuario } from './nucleo/selector-usuario';

@Component({
  imports: [Icono, RouterLink, RouterLinkActive, RouterOutlet, SelectorUsuario],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}

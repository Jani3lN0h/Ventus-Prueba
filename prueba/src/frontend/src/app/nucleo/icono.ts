import { Component, computed, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import {
  Alert02Icon,
  Building03Icon,
  Calendar03Icon,
  CalendarAdd01Icon,
  CalendarCheckIn01Icon,
  CalendarRemove01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  FloppyDiskIcon,
  InformationCircleIcon,
  Location01Icon,
  MeetingRoomIcon,
  PencilEdit02Icon,
  Presentation01Icon,
  Projector01Icon,
  RefreshIcon,
  SquareLock02Icon,
  Tv01Icon,
  UserCircleIcon,
  UserGroupIcon,
  Video01Icon,
} from '@hugeicons/core-free-icons';

const ICONOS = {
  agregar: CalendarAdd01Icon,
  atencion: Alert02Icon,
  bloqueado: SquareLock02Icon,
  calendario: Calendar03Icon,
  cancelarReserva: CalendarRemove01Icon,
  cerrar: Cancel01Icon,
  exito: CheckmarkCircle02Icon,
  guardar: FloppyDiskIcon,
  hora: Clock01Icon,
  informacion: InformationCircleIcon,
  misReservas: CalendarCheckIn01Icon,
  pantalla: Tv01Icon,
  personas: UserGroupIcon,
  pizarra: Presentation01Icon,
  proyector: Projector01Icon,
  reintentar: RefreshIcon,
  sala: MeetingRoomIcon,
  sede: Building03Icon,
  titulo: PencilEdit02Icon,
  ubicacion: Location01Icon,
  usuario: UserCircleIcon,
  video: Video01Icon,
};

export type NombreIcono = keyof typeof ICONOS;

/** Icono decorativo de HugeIcons. Siempre acompaña a un texto, por eso se oculta a los lectores. */
@Component({
  selector: 'app-icono',
  imports: [HugeiconsIconComponent],
  template: `<hugeicons-icon [icon]="icono()" [size]="tamano()" [strokeWidth]="1.75" />`,
  host: { 'aria-hidden': 'true' },
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);
  protected readonly icono = computed(() => ICONOS[this.nombre()]);
}

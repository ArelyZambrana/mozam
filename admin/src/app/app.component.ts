import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoService } from './services/aviso.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div class="avisos" aria-live="polite">
      @for (a of avisos.lista(); track a.id) {
        <div class="aviso" [class.aviso--error]="a.tipo === 'error'" role="status">
          <span>{{ a.texto }}</span>
          <button type="button" (click)="avisos.cerrar(a.id)" aria-label="Cerrar aviso">✕</button>
        </div>
      }
    </div>
  `,
})
export class AppComponent {
  protected readonly avisos = inject(AvisoService);
}

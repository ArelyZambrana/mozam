import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirmar',
  template: `
    <div class="modal" role="presentation" (click)="cancelar.emit()">
      <div class="modal__caja modal__caja--chica" role="alertdialog" aria-modal="true" [attr.aria-label]="titulo()" (click)="$event.stopPropagation()">
        <h2>{{ titulo() }}</h2>
        <p>{{ texto() }}</p>
        <div class="modal__acciones">
          <button type="button" class="btn" (click)="cancelar.emit()">No, volver</button>
          <button type="button" class="btn" [class.btn--peligro]="peligro()" [class.btn--primario]="!peligro()" (click)="confirmar.emit()">
            {{ boton() }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmarComponent {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
  readonly boton = input('Sí, confirmar');
  readonly peligro = input(true);
  readonly confirmar = output<void>();
  readonly cancelar = output<void>();
}

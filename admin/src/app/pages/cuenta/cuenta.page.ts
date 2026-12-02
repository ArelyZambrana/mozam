import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AvisoService } from '../../services/aviso.service';

@Component({
  selector: 'app-cuenta',
  imports: [FormsModule],
  template: `
    <header class="cabecera">
      <div>
        <h1>Mi cuenta</h1>
        <p class="ayuda">{{ auth.usuario()?.nombre }} · {{ auth.usuario()?.email }} · {{ auth.usuario()?.rol === 'admin' ? 'Administrador' : 'Editor' }}</p>
      </div>
    </header>

    <form class="panel panel--angosto" (submit)="$event.preventDefault(); cambiar()">
      <h2>Cambiar mi contraseña</h2>
      <label class="campo">
        <span>Contraseña actual</span>
        <input type="password" name="actual" [(ngModel)]="actual" autocomplete="current-password" />
      </label>
      <label class="campo">
        <span>Contraseña nueva</span>
        <input type="password" name="nueva" [(ngModel)]="nueva" autocomplete="new-password" />
        <small class="chico">Mínimo 8 caracteres.</small>
      </label>
      <label class="campo">
        <span>Repite la contraseña nueva</span>
        <input type="password" name="repetida" [(ngModel)]="repetida" autocomplete="new-password" />
      </label>
      @if (error()) {
        <p class="alerta alerta--error" role="alert">{{ error() }}</p>
      }
      <button type="submit" class="btn btn--primario" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Cambiar contraseña' }}</button>
    </form>
  `,
})
export class CuentaPage {
  protected readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisoService);

  protected actual = '';
  protected nueva = '';
  protected repetida = '';
  protected readonly error = signal('');
  protected readonly guardando = signal(false);

  protected async cambiar(): Promise<void> {
    this.error.set('');
    if (!this.actual) return this.error.set('Escribe tu contraseña actual.');
    if (this.nueva.length < 8) return this.error.set('La contraseña nueva debe tener al menos 8 caracteres.');
    if (this.nueva !== this.repetida) return this.error.set('Las contraseñas nuevas no son iguales.');
    this.guardando.set(true);
    try {
      await this.auth.cambiarPassword(this.actual, this.nueva);
      this.actual = this.nueva = this.repetida = '';
      this.avisos.ok('Contraseña cambiada.');
    } catch (e) {
      const err = e as { error?: { mensaje?: string } };
      this.error.set(err.error?.mensaje ?? 'No se pudo cambiar la contraseña.');
    } finally {
      this.guardando.set(false);
    }
  }
}

import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="login">
      <form class="login__caja" (submit)="$event.preventDefault(); entrar()">
        <img src="images/logo.png" alt="Mozam" width="72" height="72" />
        <h1>Administración de Mozam</h1>
        <p class="ayuda">Ingresa con tu correo y tu contraseña para manejar la tienda.</p>

        <label class="campo">
          <span>Correo</span>
          <input type="email" name="email" [(ngModel)]="email" autocomplete="username" required />
        </label>
        <label class="campo">
          <span>Contraseña</span>
          <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" required />
        </label>

        @if (error()) {
          <p class="alerta alerta--error" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="btn btn--primario btn--grande" [disabled]="cargando()">
          {{ cargando() ? 'Ingresando…' : 'Ingresar' }}
        </button>
      </form>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected email = '';
  protected password = '';
  protected readonly error = signal('');
  protected readonly cargando = signal(false);

  protected async entrar(): Promise<void> {
    if (!this.email.trim() || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    try {
      await this.auth.iniciarSesion(this.email.trim(), this.password);
      await this.router.navigateByUrl('/');
    } catch (e) {
      const err = e as { status?: number; error?: { mensaje?: string } };
      this.error.set(
        err.status === 0
          ? 'No se pudo conectar con el servidor. Revisa que el backend esté encendido.'
          : (err.error?.mensaje ?? 'No se pudo ingresar.'),
      );
    } finally {
      this.cargando.set(false);
    }
  }
}

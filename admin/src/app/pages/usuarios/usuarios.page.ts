import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Rol, Usuario } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { AvisoService } from '../../services/aviso.service';
import { ConfirmarComponent } from '../../shared/confirmar.component';
import { IconoComponent } from '../../shared/icono.component';

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule, IconoComponent, ConfirmarComponent],
  template: `
    <header class="cabecera">
      <div>
        <h1>Usuarios</h1>
        <p class="ayuda">Las personas que pueden entrar a esta administración. Un administrador puede hacer todo; un editor maneja productos, pedidos y el asistente, pero no puede crear usuarios.</p>
      </div>
      <button type="button" class="btn btn--primario btn--grande" (click)="nuevo()"><app-icono nombre="plus" /> Agregar usuario</button>
    </header>

    @if (cargando()) {
      <p class="vacio">Cargando…</p>
    } @else {
      <div class="tabla-caja">
        <table class="tabla">
          <thead>
            <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            @for (u of usuarios(); track u.id) {
              <tr>
                <td data-etiqueta="Nombre"><strong>{{ u.nombre }}</strong>@if (u.id === auth.usuario()?.id) { <span class="etiqueta">Tú</span> }</td>
                <td data-etiqueta="Correo">{{ u.email }}</td>
                <td data-etiqueta="Rol">{{ u.rol === 'admin' ? 'Administrador' : 'Editor' }}</td>
                <td data-etiqueta="Estado"><span class="etiqueta" [class.etiqueta--roja]="!u.activo">{{ u.activo ? 'Puede entrar' : 'Sin acceso' }}</span></td>
                <td class="acciones">
                  <button type="button" class="btn btn--chico" (click)="editar(u)"><app-icono nombre="edit" /> Editar</button>
                  @if (u.id !== auth.usuario()?.id) {
                    <button type="button" class="btn btn--chico btn--peligro-suave" (click)="porEliminar.set(u)"><app-icono nombre="trash" /> Eliminar</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (formAbierto()) {
      <div class="modal" role="presentation" (click)="cerrar()">
        <form class="modal__caja modal__caja--chica" role="dialog" aria-modal="true" aria-label="Usuario" (click)="$event.stopPropagation()" (submit)="$event.preventDefault(); guardar()">
          <h2>{{ editandoId() ? 'Editar usuario' : 'Agregar usuario' }}</h2>
          <label class="campo">
            <span>Nombre</span>
            <input type="text" name="nombre" [(ngModel)]="form.nombre" maxlength="80" />
          </label>
          <label class="campo">
            <span>Correo (con este ingresa)</span>
            <input type="email" name="email" [(ngModel)]="form.email" maxlength="120" autocomplete="off" />
          </label>
          <label class="campo">
            <span>{{ editandoId() ? 'Contraseña nueva (déjala vacía para no cambiarla)' : 'Contraseña' }}</span>
            <input type="password" name="password" [(ngModel)]="form.password" autocomplete="new-password" />
            <small class="chico">Mínimo 8 caracteres.</small>
          </label>
          <label class="campo">
            <span>Rol</span>
            <select name="rol" [(ngModel)]="form.rol">
              <option value="editor">Editor (productos, pedidos y asistente)</option>
              <option value="admin">Administrador (todo, incluido usuarios)</option>
            </select>
          </label>
          <label class="casilla">
            <input type="checkbox" name="activo" [(ngModel)]="form.activo" />
            <span>Puede entrar al sistema</span>
          </label>
          @if (errorForm()) {
            <p class="alerta alerta--error" role="alert">{{ errorForm() }}</p>
          }
          <div class="modal__acciones">
            <button type="button" class="btn" (click)="cerrar()">Cancelar</button>
            <button type="submit" class="btn btn--primario" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      </div>
    }

    @if (porEliminar(); as u) {
      <app-confirmar
        titulo="¿Eliminar este usuario?"
        [texto]="u.nombre + ' ya no podrá entrar a la administración.'"
        boton="Sí, eliminar"
        (confirmar)="eliminar(u)"
        (cancelar)="porEliminar.set(null)"
      />
    }
  `,
})
export class UsuariosPage {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);
  protected readonly auth = inject(AuthService);

  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly formAbierto = signal(false);
  protected readonly editandoId = signal<number | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal('');
  protected readonly porEliminar = signal<Usuario | null>(null);
  protected form: { nombre: string; email: string; password: string; rol: Rol; activo: boolean } = this.vacio();

  constructor() {
    void this.cargar();
  }

  private vacio() {
    return { nombre: '', email: '', password: '', rol: 'editor' as Rol, activo: true };
  }

  private async cargar(): Promise<void> {
    try {
      this.usuarios.set(await this.api.usuarios());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }

  protected nuevo(): void {
    this.form = this.vacio();
    this.editandoId.set(null);
    this.errorForm.set('');
    this.formAbierto.set(true);
  }

  protected editar(u: Usuario): void {
    this.form = { nombre: u.nombre, email: u.email, password: '', rol: u.rol, activo: u.activo };
    this.editandoId.set(u.id);
    this.errorForm.set('');
    this.formAbierto.set(true);
  }

  protected cerrar(): void {
    if (!this.guardando()) this.formAbierto.set(false);
  }

  protected async guardar(): Promise<void> {
    const f = this.form;
    const id = this.editandoId();
    if (f.nombre.trim().length < 2) return this.errorForm.set('Escribe el nombre.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return this.errorForm.set('Escribe un correo válido.');
    if ((!id || f.password) && f.password.length < 8) return this.errorForm.set('La contraseña debe tener al menos 8 caracteres.');
    this.guardando.set(true);
    const datos = { nombre: f.nombre.trim(), email: f.email.trim(), rol: f.rol, activo: f.activo, ...(f.password ? { password: f.password } : {}) };
    try {
      if (id) {
        const u = await this.api.editarUsuario(id, datos);
        this.usuarios.update((l) => l.map((x) => (x.id === id ? u : x)));
        this.avisos.ok('Usuario actualizado.');
      } else {
        const u = await this.api.crearUsuario(datos);
        this.usuarios.update((l) => [...l, u]);
        this.avisos.ok('Usuario agregado. Ya puede entrar con su correo y contraseña.');
      }
      this.formAbierto.set(false);
    } catch (e) {
      const err = e as { error?: { mensaje?: string } };
      this.errorForm.set(err.error?.mensaje ?? 'No se pudo guardar.');
    } finally {
      this.guardando.set(false);
    }
  }

  protected async eliminar(u: Usuario): Promise<void> {
    try {
      await this.api.eliminarUsuario(u.id);
      this.usuarios.update((l) => l.filter((x) => x.id !== u.id));
      this.avisos.ok('Usuario eliminado.');
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.porEliminar.set(null);
    }
  }
}

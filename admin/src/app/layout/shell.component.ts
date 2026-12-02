import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TIENDA_URL } from '../config/api';
import { AuthService } from '../services/auth.service';
import { IconoComponent } from '../shared/icono.component';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconoComponent],
  template: `
    <div class="app" [class.app--menu]="menu()">
      <aside class="side" id="menu-lateral">
        <a routerLink="/" class="side__marca" (click)="menu.set(false)">
          <img src="images/logo.png" alt="Mozam" width="44" height="44" />
          <span><strong>Mozam</strong><small>Administración</small></span>
        </a>

        <nav class="side__nav" aria-label="Secciones">
          <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }" (click)="menu.set(false)">
            <app-icono nombre="home" /> Resumen
          </a>
          <a routerLink="/productos" routerLinkActive="on" (click)="menu.set(false)"><app-icono nombre="box" /> Productos</a>
          <a routerLink="/pedidos" routerLinkActive="on" (click)="menu.set(false)"><app-icono nombre="bag" /> Pedidos</a>
          <a routerLink="/asistente" routerLinkActive="on" (click)="menu.set(false)"><app-icono nombre="chat" /> Asistente (chatbot)</a>
          <a routerLink="/conversaciones" routerLinkActive="on" (click)="menu.set(false)"><app-icono nombre="list" /> Conversaciones</a>
          @if (auth.esAdmin()) {
            <a routerLink="/usuarios" routerLinkActive="on" (click)="menu.set(false)"><app-icono nombre="users" /> Usuarios</a>
          }
        </nav>

        <div class="side__pie">
          <a [href]="tienda" target="_blank" rel="noopener"><app-icono nombre="external" /> Ver la tienda</a>
          <a routerLink="/cuenta" routerLinkActive="on" (click)="menu.set(false)" class="side__yo">
            <app-icono nombre="user" />
            <span>
              <strong>{{ auth.usuario()?.nombre }}</strong>
              <small>{{ auth.usuario()?.rol === 'admin' ? 'Administrador' : 'Editor' }}</small>
            </span>
          </a>
          <button type="button" (click)="auth.cerrarSesion()"><app-icono nombre="logout" /> Cerrar sesión</button>
        </div>
      </aside>

      <div class="main">
        <header class="top">
          <button type="button" class="top__menu" (click)="menu.set(!menu())" aria-controls="menu-lateral" [attr.aria-expanded]="menu()" aria-label="Abrir o cerrar el menú">
            <app-icono nombre="menu" />
          </button>
          <strong>Mozam · Administración</strong>
        </header>
        <main class="contenido">
          <router-outlet />
        </main>
      </div>
      <div class="velo" (click)="menu.set(false)"></div>
    </div>
  `,
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly menu = signal(false);
  protected readonly tienda = TIENDA_URL;
}

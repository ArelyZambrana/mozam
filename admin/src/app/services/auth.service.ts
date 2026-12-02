import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../config/api';
import { Usuario } from '../models/modelos';

const CLAVE_TOKEN = 'mozam-admin-token';
const CLAVE_USUARIO = 'mozam-admin-usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.leer(CLAVE_TOKEN));
  private readonly _usuario = signal<Usuario | null>(this.leerUsuario());

  readonly token = this._token.asReadonly();
  readonly usuario = this._usuario.asReadonly();
  readonly activo = computed(() => this._token() !== null);
  readonly esAdmin = computed(() => this._usuario()?.rol === 'admin');

  async iniciarSesion(email: string, password: string): Promise<void> {
    const r = await firstValueFrom(
      this.http.post<{ token: string; usuario: Usuario }>(`${API_URL}/auth/login`, { email, password }),
    );
    this._token.set(r.token);
    this._usuario.set(r.usuario);
    this.guardar(CLAVE_TOKEN, r.token);
    this.guardar(CLAVE_USUARIO, JSON.stringify(r.usuario));
  }

  async cambiarPassword(actual: string, nueva: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_URL}/auth/password`, { actual, nueva }));
  }

  cerrarSesion(): void {
    this._token.set(null);
    this._usuario.set(null);
    this.borrar(CLAVE_TOKEN);
    this.borrar(CLAVE_USUARIO);
    void this.router.navigateByUrl('/login');
  }

  private leer(clave: string): string | null {
    try {
      return sessionStorage.getItem(clave);
    } catch {
      return null;
    }
  }

  private leerUsuario(): Usuario | null {
    try {
      const crudo = this.leer(CLAVE_USUARIO);
      return crudo ? (JSON.parse(crudo) as Usuario) : null;
    } catch {
      return null;
    }
  }

  private guardar(clave: string, valor: string): void {
    try {
      sessionStorage.setItem(clave, valor);
    } catch {
    }
  }

  private borrar(clave: string): void {
    try {
      sessionStorage.removeItem(clave);
    } catch {
    }
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const propia = req.url.startsWith(API_URL);
  if (token && propia) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(req).pipe(
    catchError((error) => {
      if (propia && error?.status === 401 && !req.url.endsWith('/auth/login') && auth.activo()) auth.cerrarSesion();
      return throwError(() => error);
    }),
  );
};

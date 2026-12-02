import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Producto } from '../models/product.model';
import { API_URL } from '../config/api';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  private readonly _lista = signal<Producto[]>([]);
  private readonly _cargando = signal(true);
  private readonly _error = signal(false);

  readonly lista = this._lista.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();

  readonly destacados = computed(() => this.lista().filter((p) => p.destacado));

  readonly materiales = computed(() =>
    [...new Set(this.lista().map((p) => p.material).filter((m): m is string => !!m))].sort(),
  );

  readonly precioTope = computed(() => Math.max(0, ...this.lista().map((p) => p.precio)));

  constructor() {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this._cargando.set(true);
    try {
      this._lista.set(await firstValueFrom(this.http.get<Producto[]>(`${API_URL}/productos`)));
      this._error.set(false);
    } catch {
      this._error.set(true);
    } finally {
      this._cargando.set(false);
    }
  }

  porId(id: string): Producto | undefined {
    return this.lista().find((p) => p.id === id);
  }

  relacionados(producto: Producto, max = 4): Producto[] {
    return this.lista()
      .filter((p) => p.categoria === producto.categoria && p.id !== producto.id)
      .slice(0, max);
  }
}

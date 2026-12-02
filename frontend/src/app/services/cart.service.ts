import { Injectable, computed, effect, signal } from '@angular/core';
import { CartItem, Producto } from '../models/product.model';

const STORAGE_KEY = 'mozam-carrito-v1';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>(this.cargar());

  readonly items = this._items.asReadonly();
  readonly cantidad = computed(() => this._items().reduce((n, i) => n + i.cantidad, 0));
  readonly total = computed(() =>
    this._items().reduce((suma, i) => suma + i.cantidad * i.producto.precio, 0),
  );

  constructor() {
    effect(() => {
      const datos = this._items();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
      } catch {
      }
    });
  }

  agregar(producto: Producto, color: string, cantidad = 1): void {
    if (producto.stock <= 0) return;
    const clave = `${producto.id}|${color}`;
    this._items.update((items) => {
      const existe = items.find((i) => i.clave === clave);
      if (existe) {
        return items.map((i) =>
          i.clave === clave ? { ...i, producto, cantidad: Math.min(i.cantidad + cantidad, producto.stock) } : i,
        );
      }
      return [...items, { clave, producto, color, cantidad: Math.min(cantidad, producto.stock) }];
    });
  }

  cambiarCantidad(clave: string, delta: number): void {
    this._items.update((items) =>
      items
        .map((i) =>
          i.clave === clave ? { ...i, cantidad: Math.min(i.cantidad + delta, Math.max(i.producto.stock ?? 1, 1)) } : i,
        )
        .filter((i) => i.cantidad > 0),
    );
  }

  sincronizar(catalogo: Producto[]): void {
    if (!catalogo.length) return;
    const porId = new Map(catalogo.map((p) => [p.id, p]));
    this._items.update((items) =>
      items
        .map((i) => {
          const actual = porId.get(i.producto.id);
          return actual ? { ...i, producto: actual, cantidad: Math.min(i.cantidad, actual.stock) } : i;
        })
        .filter((i) => i.cantidad > 0),
    );
  }

  quitar(clave: string): void {
    this._items.update((items) => items.filter((i) => i.clave !== clave));
  }

  vaciar(): void {
    this._items.set([]);
  }

  private cargar(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const datos = raw ? JSON.parse(raw) : [];
      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
  }
}

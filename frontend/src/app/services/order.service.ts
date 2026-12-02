import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../config/api';
import { CartItem } from '../models/product.model';
import { TipoEntrega } from './whatsapp.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  crear(
    datos: { cliente: string; entrega: TipoEntrega; ciudad: string; notas: string },
    items: CartItem[],
  ): Promise<{ id: number; total: number }> {
    return firstValueFrom(
      this.http.post<{ id: number; total: number }>(`${API_URL}/pedidos`, {
        ...datos,
        items: items.map((i) => ({ producto_id: i.producto.id, color: i.color, cantidad: i.cantidad })),
      }),
    );
  }
}

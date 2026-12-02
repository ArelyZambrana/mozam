import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../config/api';
import {
  DatosProducto,
  Estadisticas,
  EstadoPedido,
  MensajeChat,
  Pedido,
  Producto,
  Rol,
  Tema,
  Usuario,
} from '../models/modelos';

export interface DatosUsuario {
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  estadisticas = () => firstValueFrom(this.http.get<Estadisticas>(`${API_URL}/estadisticas`));

  productos = () => firstValueFrom(this.http.get<Producto[]>(`${API_URL}/productos`));
  crearProducto = (d: DatosProducto) => firstValueFrom(this.http.post<Producto>(`${API_URL}/productos`, d));
  editarProducto = (id: string, d: DatosProducto) =>
    firstValueFrom(this.http.put<Producto>(`${API_URL}/productos/${encodeURIComponent(id)}`, d));
  cambiarProducto = (id: string, campos: Partial<Pick<Producto, 'precio' | 'stock' | 'destacado'>>) =>
    firstValueFrom(this.http.patch<Producto>(`${API_URL}/productos/${encodeURIComponent(id)}`, campos));
  eliminarProducto = (id: string) => firstValueFrom(this.http.delete<void>(`${API_URL}/productos/${encodeURIComponent(id)}`));
  subirFoto(archivo: File): Promise<{ ruta: string }> {
    const datos = new FormData();
    datos.append('imagen', archivo);
    return firstValueFrom(this.http.post<{ ruta: string }>(`${API_URL}/imagenes`, datos));
  }

  pedidos = () => firstValueFrom(this.http.get<Pedido[]>(`${API_URL}/pedidos`));
  cambiarEstado = (id: number, estado: EstadoPedido) => firstValueFrom(this.http.patch(`${API_URL}/pedidos/${id}`, { estado }));
  eliminarPedido = (id: number) => firstValueFrom(this.http.delete<void>(`${API_URL}/pedidos/${id}`));

  temas = () => firstValueFrom(this.http.get<Tema[]>(`${API_URL}/conocimiento`));
  crearTema = (d: Pick<Tema, 'tema' | 'contenido' | 'activo'>) => firstValueFrom(this.http.post<Tema>(`${API_URL}/conocimiento`, d));
  editarTema = (id: number, d: Pick<Tema, 'tema' | 'contenido' | 'activo'>) =>
    firstValueFrom(this.http.put<Tema>(`${API_URL}/conocimiento/${id}`, d));
  eliminarTema = (id: number) => firstValueFrom(this.http.delete<void>(`${API_URL}/conocimiento/${id}`));

  mensajes = () => firstValueFrom(this.http.get<MensajeChat[]>(`${API_URL}/chat/mensajes`));

  usuarios = () => firstValueFrom(this.http.get<Usuario[]>(`${API_URL}/usuarios`));
  crearUsuario = (d: DatosUsuario) => firstValueFrom(this.http.post<Usuario>(`${API_URL}/usuarios`, d));
  editarUsuario = (id: number, d: DatosUsuario) => firstValueFrom(this.http.put<Usuario>(`${API_URL}/usuarios/${id}`, d));
  eliminarUsuario = (id: number) => firstValueFrom(this.http.delete<void>(`${API_URL}/usuarios/${id}`));
}

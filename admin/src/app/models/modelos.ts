export type Categoria = 'faldas' | 'vestidos' | 'tops' | 'complementos';
export type EstadoPedido = 'nuevo' | 'confirmado' | 'entregado' | 'cancelado';
export type Rol = 'admin' | 'editor';

export const CATEGORIAS: { id: Categoria; nombre: string }[] = [
  { id: 'faldas', nombre: 'Faldas' },
  { id: 'vestidos', nombre: 'Vestidos' },
  { id: 'tops', nombre: 'Tops y blusas' },
  { id: 'complementos', nombre: 'Complementos' },
];

export const ESTADOS: { id: EstadoPedido; nombre: string }[] = [
  { id: 'nuevo', nombre: 'Nuevo' },
  { id: 'confirmado', nombre: 'Confirmado' },
  { id: 'entregado', nombre: 'Entregado' },
  { id: 'cancelado', nombre: 'Cancelado' },
];

export const ENTREGAS: Record<string, string> = {
  delivery: 'Delivery',
  correo: 'Entrega en el correo',
  envio: 'Envío a otro departamento',
};

export interface Producto {
  id: string;
  nombre: string;
  categoria: Categoria;
  precio: number;
  stock: number;
  talla: string;
  material?: string;
  colores: string[];
  imagen: string;
  destacado?: boolean;
  nota?: string;
}

export interface DatosProducto {
  nombre: string;
  categoria: Categoria;
  precio: number;
  stock: number;
  talla: string;
  material: string;
  colores: string[];
  imagen: string;
  destacado: boolean;
  nota: string;
}

export interface ItemPedido {
  producto_id: string;
  nombre: string;
  color: string;
  cantidad: number;
  precio_unitario: number;
}

export interface Pedido {
  id: number;
  cliente: string;
  entrega: string;
  ciudad: string;
  notas: string;
  total: number;
  estado: EstadoPedido;
  creado_en: string;
  items: ItemPedido[];
}

export interface Tema {
  id: number;
  tema: string;
  contenido: string;
  activo: boolean;
}

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creado_en: string;
}

export interface MensajeChat {
  id: number;
  sesion: string;
  rol: 'user' | 'assistant';
  contenido: string;
  creado_en: string;
}

export interface Estadisticas {
  ingresos: number;
  pedidos: number;
  ticket_promedio: number;
  pedidos_por_estado: Record<EstadoPedido, number>;
  productos: number;
  agotados: number;
  pocas_unidades: number;
  stock_bajo: { id: string; nombre: string; stock: number }[];
  mas_pedidos: { id: string; nombre: string; unidades: number; ingresos: number }[];
  ventas_por_dia: { dia: string; pedidos: number; ingresos: number }[];
  chat: { preguntas: number; conversaciones: number };
}

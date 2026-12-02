import { pool } from '../config/database.js';

const DIAS = 14;

function ultimosDias() {
  const lista = [];
  const hoy = new Date();
  for (let i = DIAS - 1; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    lista.push(`${d.getFullYear()}-${mes}-${dia}`);
  }
  return lista;
}

export async function resumen() {
  const [[ventas]] = await pool.query(
    "SELECT COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS ingresos FROM pedidos WHERE estado <> 'cancelado'",
  );
  const [porEstado] = await pool.query('SELECT estado, COUNT(*) AS n FROM pedidos GROUP BY estado');
  const [[catalogo]] = await pool.query(
    'SELECT COUNT(*) AS productos, COALESCE(SUM(stock = 0), 0) AS agotados, COALESCE(SUM(stock BETWEEN 1 AND 3), 0) AS pocos FROM productos',
  );
  const [stockBajo] = await pool.query('SELECT id, nombre, stock FROM productos WHERE stock <= 3 ORDER BY stock, nombre LIMIT 8');
  const [masPedidos] = await pool.query(
    `SELECT i.producto_id AS id, i.nombre, SUM(i.cantidad) AS unidades, SUM(i.cantidad * i.precio_unitario) AS ingresos
     FROM pedido_items i JOIN pedidos p ON p.id = i.pedido_id
     WHERE p.estado <> 'cancelado'
     GROUP BY i.producto_id, i.nombre ORDER BY unidades DESC, ingresos DESC LIMIT 5`,
  );
  const [porDia] = await pool.query(
    `SELECT DATE_FORMAT(creado_en, '%Y-%m-%d') AS dia, COUNT(*) AS pedidos, SUM(total) AS ingresos
     FROM pedidos WHERE estado <> 'cancelado' AND creado_en >= (CURDATE() - INTERVAL ${DIAS - 1} DAY)
     GROUP BY dia`,
  );
  const [[chat]] = await pool.query(
    "SELECT COUNT(*) AS mensajes, COUNT(DISTINCT sesion) AS conversaciones FROM chat_mensajes WHERE rol = 'user'",
  );

  const ventasDia = new Map(porDia.map((f) => [f.dia, f]));
  const estados = { nuevo: 0, confirmado: 0, entregado: 0, cancelado: 0 };
  for (const f of porEstado) estados[f.estado] = Number(f.n);

  return {
    ingresos: Number(ventas.ingresos),
    pedidos: Number(ventas.pedidos),
    ticket_promedio: ventas.pedidos ? Math.round(Number(ventas.ingresos) / Number(ventas.pedidos)) : 0,
    pedidos_por_estado: estados,
    productos: Number(catalogo.productos),
    agotados: Number(catalogo.agotados),
    pocas_unidades: Number(catalogo.pocos),
    stock_bajo: stockBajo.map((p) => ({ id: p.id, nombre: p.nombre, stock: Number(p.stock) })),
    mas_pedidos: masPedidos.map((p) => ({ id: p.id, nombre: p.nombre, unidades: Number(p.unidades), ingresos: Number(p.ingresos) })),
    ventas_por_dia: ultimosDias().map((dia) => ({
      dia,
      pedidos: Number(ventasDia.get(dia)?.pedidos ?? 0),
      ingresos: Number(ventasDia.get(dia)?.ingresos ?? 0),
    })),
    chat: { preguntas: Number(chat.mensajes), conversaciones: Number(chat.conversaciones) },
  };
}

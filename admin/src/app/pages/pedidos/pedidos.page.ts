import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ENTREGAS, ESTADOS, EstadoPedido, Pedido } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AvisoService } from '../../services/aviso.service';
import { ConfirmarComponent } from '../../shared/confirmar.component';
import { IconoComponent } from '../../shared/icono.component';
import { bs, fecha } from '../../shared/utilidades';

type Filtro = 'todos' | EstadoPedido;

const SIGUIENTE: Partial<Record<EstadoPedido, { estado: EstadoPedido; texto: string }>> = {
  nuevo: { estado: 'confirmado', texto: 'Confirmar pedido' },
  confirmado: { estado: 'entregado', texto: 'Marcar como entregado' },
};

@Component({
  selector: 'app-pedidos',
  imports: [FormsModule, IconoComponent, ConfirmarComponent],
  template: `
    <header class="cabecera">
      <div>
        <h1>Pedidos</h1>
        <p class="ayuda">Los pedidos que hacen los clientes desde la tienda. Confirma, marca como entregado o cancela desde aquí.</p>
      </div>
      <button type="button" class="btn" (click)="exportar()" [disabled]="filtrados().length === 0"><app-icono nombre="download" /> Descargar en Excel</button>
    </header>

    <section class="filtros" aria-label="Filtros">
      <label class="buscador">
        <app-icono nombre="search" />
        <input type="search" placeholder="Buscar por cliente, ciudad o número…" [ngModel]="buscar()" (ngModelChange)="buscar.set($event)" aria-label="Buscar pedido" />
      </label>
      <div class="pildoras" role="group" aria-label="Estado del pedido">
        <button type="button" [class.on]="filtro() === 'todos'" (click)="filtro.set('todos')">Todos ({{ pedidos().length }})</button>
        @for (e of estados; track e.id) {
          <button type="button" [class.on]="filtro() === e.id" (click)="filtro.set(e.id)">{{ e.nombre }} ({{ conteo()[e.id] }})</button>
        }
      </div>
    </section>

    @if (cargando()) {
      <p class="vacio">Cargando pedidos…</p>
    } @else if (filtrados().length === 0) {
      <p class="vacio">No hay pedidos para mostrar.</p>
    } @else {
      <div class="pedidos">
        @for (p of filtrados(); track p.id) {
          <article class="pedido">
            <header class="pedido__cabecera">
              <div>
                <strong>Pedido #{{ p.id }}</strong>
                <span class="chico">{{ fecha(p.creado_en) }}</span>
              </div>
              <span class="estado estado--{{ p.estado }}">{{ nombreEstado(p.estado) }}</span>
            </header>

            <dl class="pedido__datos">
              <div><dt>Cliente</dt><dd>{{ p.cliente }}</dd></div>
              <div><dt>Ciudad o zona</dt><dd>{{ p.ciudad }}</dd></div>
              <div><dt>Entrega</dt><dd>{{ entrega(p.entrega) }}</dd></div>
              @if (p.notas) {
                <div class="ancho"><dt>Notas del cliente</dt><dd>{{ p.notas }}</dd></div>
              }
            </dl>

            <ul class="pedido__items">
              @for (i of p.items; track $index) {
                <li>
                  <span>{{ i.cantidad }} × {{ i.nombre }} <em>({{ i.color }})</em></span>
                  <strong>{{ bs(i.cantidad * i.precio_unitario) }}</strong>
                </li>
              }
            </ul>

            <footer class="pedido__pie">
              <p class="pedido__total">Total <strong>{{ bs(p.total) }}</strong> <span class="chico">sin el costo de envío</span></p>
              <div class="pedido__acciones">
                @if (siguiente(p.estado); as s) {
                  <button type="button" class="btn btn--primario" (click)="cambiar(p, s.estado)" [disabled]="ocupado() === p.id">{{ s.texto }}</button>
                }
                @if (p.estado !== 'cancelado' && p.estado !== 'entregado') {
                  <button type="button" class="btn" (click)="porCancelar.set(p)">Cancelar pedido</button>
                }
                @if (p.estado === 'cancelado') {
                  <button type="button" class="btn" (click)="cambiar(p, 'nuevo')" [disabled]="ocupado() === p.id">Reactivar</button>
                }
                <button type="button" class="btn btn--peligro-suave" (click)="porEliminar.set(p)"><app-icono nombre="trash" /> Eliminar</button>
              </div>
            </footer>
          </article>
        }
      </div>
    }

    @if (porCancelar(); as p) {
      <app-confirmar
        titulo="¿Cancelar este pedido?"
        [texto]="'El pedido #' + p.id + ' de ' + p.cliente + ' quedará cancelado y sus productos vuelven al stock.'"
        boton="Sí, cancelar pedido"
        (confirmar)="cancelar(p)"
        (cancelar)="porCancelar.set(null)"
      />
    }
    @if (porEliminar(); as p) {
      <app-confirmar
        titulo="¿Eliminar este pedido?"
        [texto]="'El pedido #' + p.id + ' se borra para siempre. Si estaba nuevo o confirmado, sus productos vuelven al stock.'"
        boton="Sí, eliminar"
        (confirmar)="eliminar(p)"
        (cancelar)="porEliminar.set(null)"
      />
    }
  `,
})
export class PedidosPage {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);

  protected readonly estados = ESTADOS;
  protected readonly bs = bs;
  protected readonly fecha = fecha;

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly buscar = signal('');
  protected readonly filtro = signal<Filtro>('todos');
  protected readonly ocupado = signal<number | null>(null);
  protected readonly porCancelar = signal<Pedido | null>(null);
  protected readonly porEliminar = signal<Pedido | null>(null);

  protected readonly conteo = computed(() => {
    const c: Record<EstadoPedido, number> = { nuevo: 0, confirmado: 0, entregado: 0, cancelado: 0 };
    for (const p of this.pedidos()) c[p.estado]++;
    return c;
  });

  protected readonly filtrados = computed(() => {
    const texto = this.buscar().trim().toLowerCase().replace(/^#/, '');
    return this.pedidos().filter((p) => {
      if (this.filtro() !== 'todos' && p.estado !== this.filtro()) return false;
      if (!texto) return true;
      return String(p.id) === texto || p.cliente.toLowerCase().includes(texto) || p.ciudad.toLowerCase().includes(texto);
    });
  });

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    try {
      this.pedidos.set(await this.api.pedidos());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }

  protected siguiente(estado: EstadoPedido) {
    return SIGUIENTE[estado];
  }

  protected nombreEstado(estado: EstadoPedido): string {
    return ESTADOS.find((e) => e.id === estado)?.nombre ?? estado;
  }

  protected entrega(valor: string): string {
    return ENTREGAS[valor] ?? valor;
  }

  protected async cambiar(p: Pedido, estado: EstadoPedido): Promise<void> {
    this.ocupado.set(p.id);
    try {
      await this.api.cambiarEstado(p.id, estado);
      this.pedidos.update((l) => l.map((x) => (x.id === p.id ? { ...x, estado } : x)));
      this.avisos.ok(`Pedido #${p.id}: ${this.nombreEstado(estado).toLowerCase()}.`);
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.ocupado.set(null);
    }
  }

  protected async cancelar(p: Pedido): Promise<void> {
    this.porCancelar.set(null);
    await this.cambiar(p, 'cancelado');
  }

  protected async eliminar(p: Pedido): Promise<void> {
    try {
      await this.api.eliminarPedido(p.id);
      this.pedidos.update((l) => l.filter((x) => x.id !== p.id));
      this.avisos.ok(`Pedido #${p.id} eliminado.`);
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.porEliminar.set(null);
    }
  }

  protected exportar(): void {
    const celda = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const filas = [
      ['Pedido', 'Fecha', 'Cliente', 'Ciudad', 'Entrega', 'Estado', 'Total (Bs)', 'Productos', 'Notas'],
      ...this.filtrados().map((p) => [
        p.id,
        new Date(p.creado_en).toLocaleString('es-BO'),
        p.cliente,
        p.ciudad,
        this.entrega(p.entrega),
        this.nombreEstado(p.estado),
        p.total,
        p.items.map((i) => `${i.cantidad}x ${i.nombre} (${i.color})`).join(' | '),
        p.notas,
      ]),
    ];
    const csv = '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    enlace.download = `pedidos-mozam-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }
}

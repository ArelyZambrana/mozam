import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Estadisticas, ESTADOS } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { AvisoService } from '../../services/aviso.service';
import { IconoComponent } from '../../shared/icono.component';
import { bs, diaCorto } from '../../shared/utilidades';

@Component({
  selector: 'app-resumen',
  imports: [RouterLink, IconoComponent],
  template: `
    <header class="cabecera">
      <div>
        <h1>Hola, {{ auth.usuario()?.nombre }}</h1>
        <p class="ayuda">Así va tu tienda. Los números se actualizan cada vez que entras a esta pantalla.</p>
      </div>
      <button type="button" class="btn" (click)="cargar()" [disabled]="cargando()">Actualizar</button>
    </header>

    @if (cargando() && !datos()) {
      <p class="vacio">Cargando…</p>
    } @else if (datos()) {
      @let d = datos()!;
      @if (d.pedidos_por_estado.nuevo > 0 || d.agotados > 0 || d.pocas_unidades > 0) {
        <section class="avisos-panel" aria-label="Cosas que necesitan atención">
          @if (d.pedidos_por_estado.nuevo > 0) {
            <a routerLink="/pedidos" class="atencion">
              <app-icono nombre="bag" />
              <span><strong>{{ d.pedidos_por_estado.nuevo }}</strong> {{ d.pedidos_por_estado.nuevo === 1 ? 'pedido nuevo espera' : 'pedidos nuevos esperan' }} confirmación</span>
            </a>
          }
          @if (d.agotados > 0) {
            <a routerLink="/productos" [queryParams]="{ filtro: 'agotado' }" class="atencion atencion--roja">
              <app-icono nombre="alert" />
              <span><strong>{{ d.agotados }}</strong> {{ d.agotados === 1 ? 'producto agotado' : 'productos agotados' }}</span>
            </a>
          }
          @if (d.pocas_unidades > 0) {
            <a routerLink="/productos" [queryParams]="{ filtro: 'poco' }" class="atencion atencion--amarilla">
              <app-icono nombre="alert" />
              <span><strong>{{ d.pocas_unidades }}</strong> {{ d.pocas_unidades === 1 ? 'producto con' : 'productos con' }} 3 unidades o menos</span>
            </a>
          }
        </section>
      }

      <section class="tarjetas" aria-label="Números principales">
        <article class="tarjeta">
          <span class="tarjeta__titulo">Ventas totales</span>
          <strong class="tarjeta__valor">{{ bs(d.ingresos) }}</strong>
          <span class="tarjeta__nota">Sin contar pedidos cancelados</span>
        </article>
        <article class="tarjeta">
          <span class="tarjeta__titulo">Pedidos</span>
          <strong class="tarjeta__valor">{{ d.pedidos }}</strong>
          <span class="tarjeta__nota">Promedio por pedido: {{ bs(d.ticket_promedio) }}</span>
        </article>
        <article class="tarjeta">
          <span class="tarjeta__titulo">Productos en la tienda</span>
          <strong class="tarjeta__valor">{{ d.productos }}</strong>
          <span class="tarjeta__nota">{{ d.agotados }} agotados</span>
        </article>
        <article class="tarjeta">
          <span class="tarjeta__titulo">Preguntas al asistente</span>
          <strong class="tarjeta__valor">{{ d.chat.preguntas }}</strong>
          <span class="tarjeta__nota">En {{ d.chat.conversaciones }} conversaciones</span>
        </article>
      </section>

      <section class="panel">
        <h2>Ventas de los últimos 14 días</h2>
        @if (maximoDia() === 0) {
          <p class="vacio">Todavía no hay ventas en estos días.</p>
        } @else {
          <div class="grafico" role="img" [attr.aria-label]="'Ventas por día, máximo ' + bs(maximoDia())">
            @for (v of d.ventas_por_dia; track v.dia) {
              <div class="grafico__col" [title]="diaCorto(v.dia) + ': ' + bs(v.ingresos) + ' (' + v.pedidos + ' pedidos)'">
                <span class="grafico__monto">{{ v.ingresos ? v.ingresos : '' }}</span>
                <div class="grafico__barra" [style.height.%]="(v.ingresos / maximoDia()) * 100"></div>
                <span class="grafico__dia">{{ diaCorto(v.dia) }}</span>
              </div>
            }
          </div>
        }
      </section>

      <div class="dos-columnas">
        <section class="panel">
          <h2>Pedidos por estado</h2>
          <ul class="barras">
            @for (e of estados; track e.id) {
              <li>
                <span>{{ e.nombre }}</span>
                <div class="barras__fondo"><div class="barras__relleno barras__relleno--{{ e.id }}" [style.width.%]="porcentajeEstado(e.id)"></div></div>
                <strong>{{ d.pedidos_por_estado[e.id] }}</strong>
              </li>
            }
          </ul>
        </section>

        <section class="panel">
          <h2>Lo más pedido</h2>
          @if (d.mas_pedidos.length === 0) {
            <p class="vacio">Cuando haya pedidos, aquí verás los productos que más se piden.</p>
          } @else {
            <ol class="ranking">
              @for (p of d.mas_pedidos; track p.id) {
                <li>
                  <span>{{ p.nombre }}</span>
                  <strong>{{ p.unidades }} {{ p.unidades === 1 ? 'unidad' : 'unidades' }}</strong>
                </li>
              }
            </ol>
          }
        </section>
      </div>

      <section class="panel">
        <div class="panel__cabecera">
          <h2>Productos con poco stock</h2>
          <a routerLink="/productos" [queryParams]="{ filtro: 'poco' }" class="enlace">Ver y reponer</a>
        </div>
        @if (d.stock_bajo.length === 0) {
          <p class="vacio">Todos los productos tienen stock suficiente.</p>
        } @else {
          <ul class="lista-simple">
            @for (p of d.stock_bajo; track p.id) {
              <li>
                <span>{{ p.nombre }}</span>
                <span class="etiqueta" [class.etiqueta--roja]="p.stock === 0" [class.etiqueta--amarilla]="p.stock > 0">
                  {{ p.stock === 0 ? 'Agotado' : 'Quedan ' + p.stock }}
                </span>
              </li>
            }
          </ul>
        }
      </section>
    }
  `,
})
export class ResumenPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);

  protected readonly datos = signal<Estadisticas | null>(null);
  protected readonly cargando = signal(true);
  protected readonly estados = ESTADOS;
  protected readonly bs = bs;
  protected readonly diaCorto = diaCorto;

  protected readonly maximoDia = computed(() => Math.max(0, ...(this.datos()?.ventas_por_dia.map((v) => v.ingresos) ?? [0])));

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.datos.set(await this.api.estadisticas());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }

  protected porcentajeEstado(estado: keyof Estadisticas['pedidos_por_estado']): number {
    const d = this.datos();
    if (!d) return 0;
    const total = Object.values(d.pedidos_por_estado).reduce((s, n) => s + n, 0);
    return total ? (d.pedidos_por_estado[estado] / total) * 100 : 0;
  }
}

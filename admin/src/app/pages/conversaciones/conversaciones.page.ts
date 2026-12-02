import { Component, computed, inject, signal } from '@angular/core';
import { MensajeChat } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AvisoService } from '../../services/aviso.service';
import { fecha } from '../../shared/utilidades';

interface Conversacion {
  sesion: string;
  mensajes: MensajeChat[];
  inicio: string;
  resumen: string;
}

@Component({
  selector: 'app-conversaciones',
  template: `
    <header class="cabecera">
      <div>
        <h1>Conversaciones</h1>
        <p class="ayuda">Lo que los clientes le han preguntado al asistente. Sirve para saber qué dudas tienen y qué temas faltan agregar.</p>
      </div>
      <button type="button" class="btn" (click)="cargar()" [disabled]="cargando()">Actualizar</button>
    </header>

    @if (cargando() && conversaciones().length === 0) {
      <p class="vacio">Cargando…</p>
    } @else if (conversaciones().length === 0) {
      <p class="vacio">Todavía nadie ha usado el asistente.</p>
    } @else {
      <div class="conversaciones">
        <ul class="conversaciones__lista" aria-label="Conversaciones">
          @for (c of conversaciones(); track c.sesion) {
            <li>
              <button type="button" [class.on]="elegida()?.sesion === c.sesion" (click)="elegir(c.sesion)">
                <strong>{{ c.resumen }}</strong>
                <span class="chico">{{ fecha(c.inicio) }} · {{ c.mensajes.length }} mensajes</span>
              </button>
            </li>
          }
        </ul>
        <section class="conversaciones__hilo" aria-live="polite">
          @if (elegida(); as c) {
            @for (m of c.mensajes; track m.id) {
              <div class="burbuja" [class.burbuja--yo]="m.rol === 'user'">
                {{ m.contenido }}
                <span class="burbuja__hora">{{ m.rol === 'user' ? 'Cliente' : 'Asistente' }} · {{ fecha(m.creado_en) }}</span>
              </div>
            }
          } @else {
            <p class="vacio">Elige una conversación de la lista.</p>
          }
        </section>
      </div>
    }
  `,
})
export class ConversacionesPage {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);

  protected readonly fecha = fecha;
  protected readonly mensajes = signal<MensajeChat[]>([]);
  protected readonly cargando = signal(true);
  private readonly sesionElegida = signal<string | null>(null);

  protected readonly conversaciones = computed<Conversacion[]>(() => {
    const porSesion = new Map<string, MensajeChat[]>();
    for (const m of [...this.mensajes()].sort((a, b) => a.id - b.id)) {
      porSesion.set(m.sesion, [...(porSesion.get(m.sesion) ?? []), m]);
    }
    return [...porSesion.entries()]
      .map(([sesion, mensajes]) => ({
        sesion,
        mensajes,
        inicio: mensajes[0].creado_en,
        resumen: (mensajes.find((m) => m.rol === 'user')?.contenido ?? 'Conversación').slice(0, 60),
      }))
      .sort((a, b) => b.mensajes[b.mensajes.length - 1].id - a.mensajes[a.mensajes.length - 1].id);
  });

  protected readonly elegida = computed<Conversacion | null>(() => {
    const lista = this.conversaciones();
    return lista.find((c) => c.sesion === this.sesionElegida()) ?? lista[0] ?? null;
  });

  constructor() {
    void this.cargar();
  }

  protected elegir(sesion: string): void {
    this.sesionElegida.set(sesion);
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.mensajes.set(await this.api.mensajes());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }
}

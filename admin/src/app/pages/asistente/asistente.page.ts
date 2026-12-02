import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../../config/api';
import { Tema } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AvisoService } from '../../services/aviso.service';
import { ConfirmarComponent } from '../../shared/confirmar.component';
import { IconoComponent } from '../../shared/icono.component';

interface Burbuja {
  rol: 'user' | 'assistant';
  contenido: string;
}

@Component({
  selector: 'app-asistente',
  imports: [FormsModule, IconoComponent, ConfirmarComponent],
  template: `
    <header class="cabecera">
      <div>
        <h1>Asistente (chatbot)</h1>
        <p class="ayuda">Lo que escribas aquí es lo que el asistente de la tienda sabe sobre Mozam. Los productos, precios y stock los toma solo de la tienda.</p>
      </div>
      <button type="button" class="btn btn--primario btn--grande" (click)="nuevo()"><app-icono nombre="plus" /> Agregar tema</button>
    </header>

    <div class="dos-columnas dos-columnas--asistente">
      <section>
        <h2 class="subtitulo">Lo que sabe el asistente</h2>
        @if (cargando()) {
          <p class="vacio">Cargando…</p>
        } @else if (temas().length === 0) {
          <p class="vacio">Todavía no hay temas. Agrega el primero.</p>
        } @else {
          <ul class="temas">
            @for (t of temas(); track t.id) {
              <li class="tema" [class.tema--apagado]="!t.activo">
                <div class="tema__texto">
                  <strong>{{ t.tema }}</strong>
                  <p>{{ t.contenido }}</p>
                </div>
                <div class="tema__acciones">
                  <label class="interruptor" [title]="t.activo ? 'El asistente lo usa' : 'El asistente no lo usa'">
                    <input type="checkbox" [checked]="t.activo" (change)="alternar(t)" [attr.aria-label]="'Usar el tema ' + t.tema" />
                    <span>{{ t.activo ? 'Activo' : 'Apagado' }}</span>
                  </label>
                  <button type="button" class="btn btn--chico" (click)="editar(t)"><app-icono nombre="edit" /> Editar</button>
                  <button type="button" class="btn btn--chico btn--peligro-suave" (click)="porEliminar.set(t)"><app-icono nombre="trash" /> Eliminar</button>
                </div>
              </li>
            }
          </ul>
        }
      </section>

      <section class="probador">
        <h2 class="subtitulo">Probar el asistente</h2>
        <p class="ayuda">Haz una pregunta como si fueras un cliente. La primera respuesta puede tardar un poco.</p>
        <div #lista class="probador__mensajes" aria-live="polite">
          @if (mensajes().length === 0) {
            <p class="vacio">Escribe una pregunta, por ejemplo: «¿Qué es Mozam?» o «¿Qué faldas tienen en negro?»</p>
          }
          @for (m of mensajes(); track $index) {
            <div class="burbuja" [class.burbuja--yo]="m.rol === 'user'">{{ m.contenido || '…' }}</div>
          }
        </div>
        <form class="probador__form" (submit)="$event.preventDefault(); enviar()">
          <input type="text" name="pregunta" [(ngModel)]="pregunta" placeholder="Escribe tu pregunta…" maxlength="300" autocomplete="off" [disabled]="escribiendo()" aria-label="Pregunta de prueba" />
          <button type="submit" class="btn btn--primario" [disabled]="escribiendo() || !pregunta.trim()"><app-icono nombre="send" /> Enviar</button>
          <button type="button" class="btn" (click)="mensajes.set([])" [disabled]="escribiendo() || mensajes().length === 0">Limpiar</button>
        </form>
      </section>
    </div>

    @if (formAbierto()) {
      <div class="modal" role="presentation" (click)="cerrar()">
        <form class="modal__caja" role="dialog" aria-modal="true" aria-label="Tema del asistente" (click)="$event.stopPropagation()" (submit)="$event.preventDefault(); guardar()">
          <h2>{{ editandoId() ? 'Editar tema' : 'Agregar tema' }}</h2>
          <label class="campo">
            <span>Tema</span>
            <input type="text" name="tema" [(ngModel)]="form.tema" maxlength="80" placeholder="Ej: Promoción del mes" />
          </label>
          <label class="campo">
            <span>Lo que debe saber el asistente</span>
            <textarea name="contenido" rows="6" [(ngModel)]="form.contenido" maxlength="700" placeholder="Ej: Este mes hay 10% de descuento en faldas."></textarea>
            <small class="chico">{{ form.contenido.length }} / 700 letras. Escribe frases claras y completas.</small>
          </label>
          <label class="casilla">
            <input type="checkbox" name="activo" [(ngModel)]="form.activo" />
            <span>El asistente usa este tema</span>
          </label>
          @if (errorForm()) {
            <p class="alerta alerta--error" role="alert">{{ errorForm() }}</p>
          }
          <div class="modal__acciones">
            <button type="button" class="btn" (click)="cerrar()">Cancelar</button>
            <button type="submit" class="btn btn--primario" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar tema' }}</button>
          </div>
        </form>
      </div>
    }

    @if (porEliminar(); as t) {
      <app-confirmar
        titulo="¿Eliminar este tema?"
        [texto]="'El asistente olvidará «' + t.tema + '». Si solo quieres que no lo use por ahora, mejor apágalo.'"
        boton="Sí, eliminar"
        (confirmar)="eliminar(t)"
        (cancelar)="porEliminar.set(null)"
      />
    }
  `,
})
export class AsistentePage {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);

  protected readonly temas = signal<Tema[]>([]);
  protected readonly cargando = signal(true);
  protected readonly formAbierto = signal(false);
  protected readonly editandoId = signal<number | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal('');
  protected readonly porEliminar = signal<Tema | null>(null);
  protected form = { tema: '', contenido: '', activo: true };

  protected readonly mensajes = signal<Burbuja[]>([]);
  protected readonly escribiendo = signal(false);
  protected pregunta = '';
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');
  private readonly sesion = `panel-${Math.random().toString(36).slice(2, 10)}`;

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    try {
      this.temas.set(await this.api.temas());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }

  protected nuevo(): void {
    this.form = { tema: '', contenido: '', activo: true };
    this.editandoId.set(null);
    this.errorForm.set('');
    this.formAbierto.set(true);
  }

  protected editar(t: Tema): void {
    this.form = { tema: t.tema, contenido: t.contenido, activo: t.activo };
    this.editandoId.set(t.id);
    this.errorForm.set('');
    this.formAbierto.set(true);
  }

  protected cerrar(): void {
    if (!this.guardando()) this.formAbierto.set(false);
  }

  protected async guardar(): Promise<void> {
    if (this.form.tema.trim().length < 3) {
      this.errorForm.set('Escribe el tema (mínimo 3 letras).');
      return;
    }
    if (this.form.contenido.trim().length < 5) {
      this.errorForm.set('Escribe lo que debe saber el asistente.');
      return;
    }
    this.guardando.set(true);
    try {
      const id = this.editandoId();
      if (id) {
        const t = await this.api.editarTema(id, this.form);
        this.temas.update((l) => l.map((x) => (x.id === id ? t : x)));
        this.avisos.ok('Tema actualizado. El asistente ya lo usa.');
      } else {
        const t = await this.api.crearTema(this.form);
        this.temas.update((l) => [...l, t]);
        this.avisos.ok('Tema agregado. El asistente ya lo sabe.');
      }
      this.formAbierto.set(false);
    } catch (e) {
      const err = e as { error?: { mensaje?: string } };
      this.errorForm.set(err.error?.mensaje ?? 'No se pudo guardar.');
    } finally {
      this.guardando.set(false);
    }
  }

  protected async alternar(t: Tema): Promise<void> {
    try {
      const nuevo = await this.api.editarTema(t.id, { tema: t.tema, contenido: t.contenido, activo: !t.activo });
      this.temas.update((l) => l.map((x) => (x.id === t.id ? nuevo : x)));
      this.avisos.ok(nuevo.activo ? `El asistente vuelve a usar «${t.tema}».` : `El asistente ya no usa «${t.tema}».`);
    } catch (e) {
      this.avisos.fallo(e);
      await this.cargar();
    }
  }

  protected async eliminar(t: Tema): Promise<void> {
    try {
      await this.api.eliminarTema(t.id);
      this.temas.update((l) => l.filter((x) => x.id !== t.id));
      this.avisos.ok(`El asistente olvidó «${t.tema}».`);
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.porEliminar.set(null);
    }
  }

  private bajar(): void {
    setTimeout(() => {
      const el = this.lista()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  protected async enviar(): Promise<void> {
    const texto = this.pregunta.trim();
    if (!texto || this.escribiendo()) return;
    this.pregunta = '';
    const historial = [...this.mensajes(), { rol: 'user' as const, contenido: texto }].slice(-8);
    this.mensajes.set([...historial, { rol: 'assistant', contenido: '' }]);
    this.escribiendo.set(true);
    this.bajar();
    const poner = (contenido: string) =>
      this.mensajes.update((l) => [...l.slice(0, -1), { rol: 'assistant', contenido }]);

    try {
      const r = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sesion: this.sesion, mensajes: historial }),
      });
      if (!r.ok || !r.body) {
        const cuerpo = await r.json().catch(() => null);
        poner(cuerpo?.mensaje ?? 'El asistente no pudo responder.');
        return;
      }
      const lector = r.body.getReader();
      const decodificador = new TextDecoder();
      let acumulado = '';
      while (true) {
        const { done, value } = await lector.read();
        if (done) break;
        acumulado += decodificador.decode(value, { stream: true });
        poner(acumulado);
        this.bajar();
      }
    } catch {
      poner('No se pudo conectar con el servidor.');
    } finally {
      this.escribiendo.set(false);
    }
  }
}

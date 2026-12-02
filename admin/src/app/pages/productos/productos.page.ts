import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { urlImagen } from '../../config/api';
import { CATEGORIAS, Categoria, DatosProducto, Producto } from '../../models/modelos';
import { ApiService } from '../../services/api.service';
import { AvisoService } from '../../services/aviso.service';
import { ConfirmarComponent } from '../../shared/confirmar.component';
import { IconoComponent } from '../../shared/icono.component';

type FiltroStock = 'todos' | 'poco' | 'agotado' | 'destacados';

const VACIO: DatosProducto = {
  nombre: '',
  categoria: 'faldas',
  precio: 0,
  stock: 1,
  talla: 'Estándar S/M',
  material: '',
  colores: [],
  imagen: '',
  destacado: false,
  nota: '',
};

@Component({
  selector: 'app-productos',
  imports: [FormsModule, IconoComponent, ConfirmarComponent],
  template: `
    <header class="cabecera">
      <div>
        <h1>Productos</h1>
        <p class="ayuda">Aquí agregas, editas y quitas la ropa de la tienda. Los cambios se ven al instante en la web.</p>
      </div>
      <button type="button" class="btn btn--primario btn--grande" (click)="nuevo()"><app-icono nombre="plus" /> Agregar producto</button>
    </header>

    <section class="filtros" aria-label="Filtros">
      <label class="buscador">
        <app-icono nombre="search" />
        <input type="search" placeholder="Buscar por nombre…" [ngModel]="buscar()" (ngModelChange)="buscar.set($event)" aria-label="Buscar producto" />
      </label>
      <select [ngModel]="categoria()" (ngModelChange)="categoria.set($event)" aria-label="Categoría">
        <option value="">Todas las categorías</option>
        @for (c of categorias; track c.id) {
          <option [value]="c.id">{{ c.nombre }}</option>
        }
      </select>
      <div class="pildoras" role="group" aria-label="Disponibilidad">
        <button type="button" [class.on]="stock() === 'todos'" (click)="stock.set('todos')">Todos</button>
        <button type="button" [class.on]="stock() === 'poco'" (click)="stock.set('poco')">Poco stock ({{ conteo().poco }})</button>
        <button type="button" [class.on]="stock() === 'agotado'" (click)="stock.set('agotado')">Agotados ({{ conteo().agotado }})</button>
        <button type="button" [class.on]="stock() === 'destacados'" (click)="stock.set('destacados')">Destacados ({{ conteo().destacados }})</button>
      </div>
    </section>

    @if (cargando()) {
      <p class="vacio">Cargando productos…</p>
    } @else if (filtrados().length === 0) {
      <p class="vacio">No hay productos con esos filtros.</p>
    } @else {
      <p class="ayuda">{{ filtrados().length }} {{ filtrados().length === 1 ? 'producto' : 'productos' }}. Puedes cambiar el precio y el stock directamente en la lista.</p>
      <div class="tabla-caja">
        <table class="tabla tabla--productos">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Producto</th>
              <th>Precio (Bs)</th>
              <th>Stock</th>
              <th>Inicio</th>
              <th><span class="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            @for (p of filtrados(); track p.id) {
              <tr>
                <td data-etiqueta="Foto"><img class="miniatura" [src]="imagen(p.imagen)" [alt]="p.nombre" loading="lazy" /></td>
                <td data-etiqueta="Producto">
                  <div>
                    <strong>{{ p.nombre }}</strong>
                    <span class="chico">{{ nombreCategoria(p.categoria) }} · {{ p.colores.join(', ') }}</span>
                  </div>
                </td>
                <td data-etiqueta="Precio (Bs)">
                  <input class="num" type="number" min="1" step="1" [value]="p.precio" (change)="cambiarPrecio(p, $event)" [attr.aria-label]="'Precio de ' + p.nombre" />
                </td>
                <td data-etiqueta="Stock">
                  <div class="contador">
                    <button type="button" (click)="sumarStock(p, -1)" [disabled]="p.stock === 0" aria-label="Quitar una unidad">−</button>
                    <input class="num num--chico" type="number" min="0" step="1" [value]="p.stock" (change)="cambiarStock(p, $event)" [attr.aria-label]="'Stock de ' + p.nombre" />
                    <button type="button" (click)="sumarStock(p, 1)" aria-label="Agregar una unidad">+</button>
                  </div>
                  @if (p.stock === 0) {
                    <span class="etiqueta etiqueta--roja">Agotado</span>
                  } @else if (p.stock <= 3) {
                    <span class="etiqueta etiqueta--amarilla">Poco stock</span>
                  }
                </td>
                <td data-etiqueta="Inicio">
                  <button type="button" class="estrella" [class.on]="p.destacado" (click)="alternarDestacado(p)" [attr.aria-pressed]="!!p.destacado" [attr.aria-label]="p.destacado ? 'Quitar de destacados' : 'Poner en destacados'">
                    <app-icono nombre="star" />
                  </button>
                </td>
                <td class="acciones">
                  <button type="button" class="btn btn--chico" (click)="editar(p)"><app-icono nombre="edit" /> Editar</button>
                  <button type="button" class="btn btn--chico btn--peligro-suave" (click)="porEliminar.set(p)"><app-icono nombre="trash" /> Eliminar</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (formAbierto()) {
      <div class="modal" role="presentation" (click)="cerrarForm()">
        <form class="modal__caja" role="dialog" aria-modal="true" [attr.aria-label]="editandoId() ? 'Editar producto' : 'Agregar producto'" (click)="$event.stopPropagation()" (submit)="$event.preventDefault(); guardar()">
          <h2>{{ editandoId() ? 'Editar producto' : 'Agregar producto' }}</h2>

          <div class="form-foto">
            <div class="form-foto__vista">
              @if (form.imagen) {
                <img [src]="imagen(form.imagen)" alt="Foto del producto" />
              } @else {
                <span>Sin foto</span>
              }
            </div>
            <div>
              <label class="btn btn--primario">
                <app-icono nombre="upload" /> {{ subiendo() ? 'Subiendo…' : form.imagen ? 'Cambiar foto' : 'Elegir foto' }}
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" (change)="subirFoto($event)" [disabled]="subiendo()" />
              </label>
              <p class="ayuda">Foto del producto en JPG, PNG o WEBP, de hasta 4 MB. Se ve mejor si es vertical.</p>
            </div>
          </div>

          <label class="campo">
            <span>Nombre del producto</span>
            <input type="text" name="nombre" [(ngModel)]="form.nombre" maxlength="150" placeholder="Ej: Falda larga de encaje" />
          </label>

          <div class="fila">
            <label class="campo">
              <span>Categoría</span>
              <select name="categoria" [(ngModel)]="form.categoria">
                @for (c of categorias; track c.id) {
                  <option [value]="c.id">{{ c.nombre }}</option>
                }
              </select>
            </label>
            <label class="campo">
              <span>Precio (Bs)</span>
              <input type="number" name="precio" min="1" step="1" [(ngModel)]="form.precio" />
            </label>
            <label class="campo">
              <span>Unidades disponibles</span>
              <input type="number" name="stock" min="0" step="1" [(ngModel)]="form.stock" />
            </label>
          </div>

          <div class="fila">
            <label class="campo">
              <span>Talla</span>
              <input type="text" name="talla" [(ngModel)]="form.talla" maxlength="40" />
            </label>
            <label class="campo">
              <span>Material (opcional)</span>
              <input type="text" name="material" [(ngModel)]="form.material" maxlength="80" list="materiales" placeholder="Ej: Encaje" />
              <datalist id="materiales">
                @for (m of materiales(); track m) {
                  <option [value]="m"></option>
                }
              </datalist>
            </label>
          </div>

          <div class="campo">
            <span>Colores</span>
            <div class="colores">
              @for (c of form.colores; track c) {
                <span class="color-chip">{{ c }} <button type="button" (click)="quitarColor(c)" [attr.aria-label]="'Quitar ' + c"><app-icono nombre="close" /></button></span>
              }
            </div>
            <div class="fila fila--pegada">
              <input type="text" name="colorNuevo" [(ngModel)]="colorNuevo" list="colores-usados" placeholder="Escribe un color y toca Agregar" (keydown.enter)="$event.preventDefault(); agregarColor()" maxlength="60" />
              <datalist id="colores-usados">
                @for (c of coloresUsados(); track c) {
                  <option [value]="c"></option>
                }
              </datalist>
              <button type="button" class="btn" (click)="agregarColor()">Agregar color</button>
            </div>
          </div>

          <label class="campo">
            <span>Aviso para los clientes (opcional)</span>
            <input type="text" name="nota" [(ngModel)]="form.nota" maxlength="255" placeholder="Ej: El color guindo está agotado." />
          </label>

          <label class="casilla">
            <input type="checkbox" name="destacado" [(ngModel)]="form.destacado" />
            <span>Mostrar en “Destacados” de la página de inicio</span>
          </label>

          @if (errorForm()) {
            <p class="alerta alerta--error" role="alert">{{ errorForm() }}</p>
          }

          <div class="modal__acciones">
            <button type="button" class="btn" (click)="cerrarForm()">Cancelar</button>
            <button type="submit" class="btn btn--primario" [disabled]="guardando() || subiendo()">{{ guardando() ? 'Guardando…' : 'Guardar producto' }}</button>
          </div>
        </form>
      </div>
    }

    @if (porEliminar(); as p) {
      <app-confirmar
        titulo="¿Eliminar este producto?"
        [texto]="'«' + p.nombre + '» dejará de verse en la tienda. Los pedidos que ya se hicieron con él se conservan.'"
        boton="Sí, eliminar"
        (confirmar)="eliminar(p)"
        (cancelar)="porEliminar.set(null)"
      />
    }
  `,
})
export class ProductosPage {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisoService);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly categorias = CATEGORIAS;
  protected readonly imagen = urlImagen;

  protected readonly lista = signal<Producto[]>([]);
  protected readonly cargando = signal(true);
  protected readonly buscar = signal('');
  protected readonly categoria = signal<'' | Categoria>('');
  protected readonly stock = signal<FiltroStock>('todos');

  protected readonly formAbierto = signal(false);
  protected readonly editandoId = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly subiendo = signal(false);
  protected readonly errorForm = signal('');
  protected readonly porEliminar = signal<Producto | null>(null);
  protected form: DatosProducto = { ...VACIO, colores: [] };
  protected colorNuevo = '';

  protected readonly conteo = computed(() => {
    const l = this.lista();
    return {
      poco: l.filter((p) => p.stock > 0 && p.stock <= 3).length,
      agotado: l.filter((p) => p.stock === 0).length,
      destacados: l.filter((p) => p.destacado).length,
    };
  });

  protected readonly materiales = computed(() => [...new Set(this.lista().map((p) => p.material).filter((m): m is string => !!m))].sort());
  protected readonly coloresUsados = computed(() => [...new Set(this.lista().flatMap((p) => p.colores))].sort());

  protected readonly filtrados = computed(() => {
    const texto = this.normalizar(this.buscar());
    return this.lista().filter((p) => {
      if (texto && !this.normalizar(p.nombre).includes(texto)) return false;
      if (this.categoria() && p.categoria !== this.categoria()) return false;
      switch (this.stock()) {
        case 'poco':
          return p.stock <= 3;
        case 'agotado':
          return p.stock === 0;
        case 'destacados':
          return !!p.destacado;
        default:
          return true;
      }
    });
  });

  constructor() {
    const filtro = this.ruta.snapshot.queryParamMap.get('filtro');
    if (filtro === 'poco' || filtro === 'agotado' || filtro === 'destacados') this.stock.set(filtro);
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    try {
      this.lista.set(await this.api.productos());
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.cargando.set(false);
    }
  }

  protected nombreCategoria(id: Categoria): string {
    return CATEGORIAS.find((c) => c.id === id)?.nombre ?? id;
  }

  private reemplazar(p: Producto): void {
    this.lista.update((l) => l.map((x) => (x.id === p.id ? p : x)));
  }

  protected async cambiarPrecio(p: Producto, evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const precio = Number(campo.value);
    if (!Number.isInteger(precio) || precio < 1) {
      campo.value = String(p.precio);
      this.avisos.error('El precio debe ser un número entero mayor a 0.');
      return;
    }
    if (precio === p.precio) return;
    try {
      this.reemplazar(await this.api.cambiarProducto(p.id, { precio }));
      this.avisos.ok(`Precio de «${p.nombre}» actualizado: ${precio} Bs.`);
    } catch (e) {
      campo.value = String(p.precio);
      this.avisos.fallo(e);
    }
  }

  private async guardarStock(p: Producto, stock: number, campo?: HTMLInputElement): Promise<void> {
    if (!Number.isInteger(stock) || stock < 0) {
      if (campo) campo.value = String(p.stock);
      this.avisos.error('El stock debe ser un número entero, 0 o más.');
      return;
    }
    if (stock === p.stock) return;
    try {
      this.reemplazar(await this.api.cambiarProducto(p.id, { stock }));
      this.avisos.ok(`Stock de «${p.nombre}»: ${stock}.`);
    } catch (e) {
      if (campo) campo.value = String(p.stock);
      this.avisos.fallo(e);
    }
  }

  protected cambiarStock(p: Producto, evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    return this.guardarStock(p, Number(campo.value), campo);
  }

  protected sumarStock(p: Producto, delta: number): Promise<void> {
    return this.guardarStock(p, p.stock + delta);
  }

  protected async alternarDestacado(p: Producto): Promise<void> {
    try {
      this.reemplazar(await this.api.cambiarProducto(p.id, { destacado: !p.destacado }));
      this.avisos.ok(p.destacado ? `«${p.nombre}» ya no está en destacados.` : `«${p.nombre}» ahora es destacado.`);
    } catch (e) {
      this.avisos.fallo(e);
    }
  }

  protected nuevo(): void {
    this.form = { ...VACIO, colores: [] };
    this.editandoId.set(null);
    this.abrirForm();
  }

  protected editar(p: Producto): void {
    this.form = {
      nombre: p.nombre,
      categoria: p.categoria,
      precio: p.precio,
      stock: p.stock,
      talla: p.talla,
      material: p.material ?? '',
      colores: [...p.colores],
      imagen: p.imagen,
      destacado: !!p.destacado,
      nota: p.nota ?? '',
    };
    this.editandoId.set(p.id);
    this.abrirForm();
  }

  private abrirForm(): void {
    this.colorNuevo = '';
    this.errorForm.set('');
    this.formAbierto.set(true);
  }

  protected cerrarForm(): void {
    if (this.guardando()) return;
    this.formAbierto.set(false);
  }

  protected agregarColor(): void {
    const color = this.colorNuevo.trim();
    if (!color) return;
    if (!this.form.colores.some((c) => c.toLowerCase() === color.toLowerCase())) this.form.colores = [...this.form.colores, color];
    this.colorNuevo = '';
  }

  protected quitarColor(color: string): void {
    this.form.colores = this.form.colores.filter((c) => c !== color);
  }

  protected async subirFoto(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const archivo = campo.files?.[0];
    campo.value = '';
    if (!archivo) return;
    this.errorForm.set('');
    this.subiendo.set(true);
    try {
      this.form.imagen = (await this.api.subirFoto(archivo)).ruta;
    } catch (e) {
      const err = e as { error?: { mensaje?: string } };
      this.errorForm.set(err.error?.mensaje ?? 'No se pudo subir la foto.');
    } finally {
      this.subiendo.set(false);
    }
  }

  private validar(): string {
    const f = this.form;
    if (!f.imagen) return 'Sube una foto del producto.';
    if (f.nombre.trim().length < 3) return 'Escribe el nombre del producto (mínimo 3 letras).';
    if (!Number.isInteger(Number(f.precio)) || Number(f.precio) < 1) return 'El precio debe ser un número entero mayor a 0.';
    if (!Number.isInteger(Number(f.stock)) || Number(f.stock) < 0) return 'Las unidades disponibles deben ser un número entero, 0 o más.';
    if (!f.talla.trim()) return 'Indica la talla.';
    if (this.colorNuevo.trim()) this.agregarColor();
    if (f.colores.length === 0) return 'Agrega al menos un color.';
    return '';
  }

  protected async guardar(): Promise<void> {
    const error = this.validar();
    if (error) {
      this.errorForm.set(error);
      return;
    }
    this.guardando.set(true);
    const datos: DatosProducto = { ...this.form, precio: Number(this.form.precio), stock: Number(this.form.stock) };
    try {
      const id = this.editandoId();
      if (id) {
        this.reemplazar(await this.api.editarProducto(id, datos));
        this.avisos.ok('Producto actualizado.');
      } else {
        await this.api.crearProducto(datos);
        await this.cargar();
        this.avisos.ok('Producto agregado. Ya se ve en la tienda.');
      }
      this.formAbierto.set(false);
    } catch (e) {
      const err = e as { error?: { mensaje?: string } };
      this.errorForm.set(err.error?.mensaje ?? 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  protected async eliminar(p: Producto): Promise<void> {
    try {
      await this.api.eliminarProducto(p.id);
      this.lista.update((l) => l.filter((x) => x.id !== p.id));
      this.avisos.ok(`«${p.nombre}» se eliminó.`);
    } catch (e) {
      this.avisos.fallo(e);
    } finally {
      this.porEliminar.set(null);
    }
  }

  private normalizar(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  }
}

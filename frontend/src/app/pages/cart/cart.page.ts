import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { urlImagen } from '../../config/api';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { OPCIONES_ENTREGA, TipoEntrega, WhatsappService } from '../../services/whatsapp.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, ReactiveFormsModule],
  template: `
    <section class="container section">
      <h1 class="page-title">Tu carrito</h1>

      @if (carrito.items().length === 0) {
        <div class="empty">
          <p>Tu carrito está vacío.</p>
          <a routerLink="/catalogo" class="btn btn--primary">Ir al catálogo</a>
        </div>
      } @else {
        <div class="cart">
          <ul class="cart__list">
            @for (item of carrito.items(); track item.clave) {
              <li class="cart-line">
                <img [src]="imagen(item.producto.imagen)" [alt]="item.producto.nombre" width="80" height="106" />
                <div class="cart-line__info">
                  <a [routerLink]="['/producto', item.producto.id]"><strong>{{ item.producto.nombre }}</strong></a>
                  <span class="muted small">{{ item.color }} · {{ item.producto.talla }}</span>
                  <span>{{ item.producto.precio }} Bs c/u</span>
                </div>
                <div class="qty" role="group" [attr.aria-label]="'Cantidad de ' + item.producto.nombre">
                  <button type="button" (click)="carrito.cambiarCantidad(item.clave, -1)" aria-label="Menos">−</button>
                  <output>{{ item.cantidad }}</output>
                  <button type="button" [disabled]="item.cantidad >= item.producto.stock" (click)="carrito.cambiarCantidad(item.clave, 1)" aria-label="Más">+</button>
                </div>
                <p class="cart-line__total">{{ item.cantidad * item.producto.precio }} Bs</p>
                <button type="button" class="link-danger" (click)="carrito.quitar(item.clave)">Quitar</button>
              </li>
            }
          </ul>

          <form class="checkout" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
            <h2>Datos del pedido</h2>

            <label class="field">
              <span>Tu nombre</span>
              <input type="text" formControlName="nombre" autocomplete="name" />
              @if (invalido('nombre')) { <small class="error">Escribe tu nombre.</small> }
            </label>

            <label class="field">
              <span>Tipo de entrega</span>
              <select formControlName="entrega">
                @for (o of opciones; track o.valor) {
                  <option [value]="o.valor">{{ o.texto }}</option>
                }
              </select>
            </label>

            <label class="field">
              <span>Ciudad / zona</span>
              <input type="text" formControlName="ciudad" autocomplete="address-level2" />
              @if (invalido('ciudad')) { <small class="error">Indica tu ciudad o zona.</small> }
            </label>

            <label class="field">
              <span>Notas (opcional)</span>
              <textarea rows="3" formControlName="notas" placeholder="Referencia de tu dirección, horario, etc."></textarea>
            </label>

            <div class="checkout__total">
              <span>Total</span>
              <strong>{{ carrito.total() }} Bs</strong>
            </div>
            <p class="muted small">El costo de delivery o envío se coordina por WhatsApp. No hay devoluciones.</p>

            <button type="submit" class="btn btn--primary btn--block">Enviar pedido por WhatsApp</button>
            @if (errorPedido()) {
              <p class="notice notice--error" role="alert">{{ errorPedido() }}</p>
            }
            @if (enviado()) {
              <p class="notice">
                Se abrió WhatsApp con tu pedido. Si no se abrió,
                <a [href]="ultimoEnlace()" target="_blank" rel="noopener">toca aquí</a>.
                @if (pedidoId()) { Tu pedido quedó registrado con el número <strong>#{{ pedidoId() }}</strong>. }
              </p>
            }
            <button type="button" class="link-danger" (click)="carrito.vaciar()">Vaciar carrito</button>
          </form>
        </div>
      }
    </section>
  `,
})
export class CartPage {
  protected readonly carrito = inject(CartService);
  private readonly wa = inject(WhatsappService);
  private readonly pedidos = inject(OrderService);
  private readonly productos = inject(ProductService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly opciones = OPCIONES_ENTREGA;
  protected readonly enviado = signal(false);
  protected readonly ultimoEnlace = signal('#');
  protected readonly pedidoId = signal<number | null>(null);
  protected readonly errorPedido = signal('');
  protected readonly imagen = urlImagen;

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    entrega: ['delivery' as TipoEntrega, Validators.required],
    ciudad: ['', [Validators.required, Validators.minLength(2)]],
    notas: [''],
  });

  constructor() {
    effect(() => this.carrito.sincronizar(this.productos.lista()), { allowSignalWrites: true });
  }

  protected invalido(campo: 'nombre' | 'ciudad'): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valores = this.form.getRawValue();
    this.errorPedido.set('');
    this.pedidoId.set(null);

    try {
      const r = await this.pedidos.crear(
        { cliente: valores.nombre, entrega: valores.entrega, ciudad: valores.ciudad, notas: valores.notas },
        this.carrito.items(),
      );
      this.pedidoId.set(r.id);
    } catch (e) {
      const error = e as { status?: number; error?: { mensaje?: string } };
      if (error.status && error.status >= 400 && error.status < 500) {
        this.errorPedido.set(error.error?.mensaje ?? 'No se pudo registrar el pedido. Revisa los datos.');
        void this.productos.cargar();
        this.enviado.set(false);
        return;
      }
    }

    const texto = this.wa.mensajePedido(this.carrito.items(), this.carrito.total(), valores);
    const enlace = this.wa.enlace(texto);
    this.ultimoEnlace.set(enlace);
    this.enviado.set(true);
    window.open(enlace, '_blank', 'noopener');
  }
}

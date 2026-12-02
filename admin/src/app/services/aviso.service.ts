import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'ok' | 'error';
}

@Injectable({ providedIn: 'root' })
export class AvisoService {
  private contador = 0;
  readonly lista = signal<Aviso[]>([]);

  ok(texto: string): void {
    this.mostrar(texto, 'ok');
  }

  error(texto: string): void {
    this.mostrar(texto, 'error');
  }

  fallo(e: unknown): void {
    const error = e as { status?: number; error?: { mensaje?: string } };
    if (error.status === 0) this.error('No se pudo conectar con el servidor. Revisa que el backend esté encendido.');
    else this.error(error.error?.mensaje ?? 'Algo salió mal. Intenta de nuevo.');
  }

  cerrar(id: number): void {
    this.lista.update((l) => l.filter((a) => a.id !== id));
  }

  private mostrar(texto: string, tipo: 'ok' | 'error'): void {
    const id = ++this.contador;
    this.lista.update((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => this.cerrar(id), tipo === 'ok' ? 3500 : 7000);
  }
}

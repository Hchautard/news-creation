import { computed, signal } from '@angular/core';

/** Sélection d'ids pour les tableaux à cases à cocher. */
export class IdSelection {
  readonly ids = signal<ReadonlySet<number>>(new Set());
  readonly size = computed(() => this.ids().size);

  has(id: number): boolean {
    return this.ids().has(id);
  }

  toggle(id: number): void {
    const next = new Set(this.ids());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.ids.set(next);
  }

  allOf(visible: readonly number[]): boolean {
    return visible.length > 0 && visible.every(id => this.ids().has(id));
  }

  someOf(visible: readonly number[]): boolean {
    return visible.some(id => this.ids().has(id));
  }

  /** Coche toutes les lignes visibles, ou les décoche si elles l'étaient déjà toutes. */
  toggleAll(visible: readonly number[]): void {
    const next = new Set(this.ids());
    const select = !this.allOf(visible);
    visible.forEach(id => (select ? next.add(id) : next.delete(id)));
    this.ids.set(next);
  }

  /** Retire les ids qui ne figurent plus dans la liste (après un rechargement). */
  retain(existing: readonly number[]): void {
    const keep = new Set(existing);
    const next = new Set([...this.ids()].filter(id => keep.has(id)));
    if (next.size !== this.ids().size) this.ids.set(next);
  }

  clear(): void {
    this.ids.set(new Set());
  }
}

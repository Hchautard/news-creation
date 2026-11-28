import { Component, computed, inject, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { NewsStore } from '../../services/news-store.service';
import { errorMessage } from '../../utils/errors';

/** Catégories auxquelles le portfolio associe une image de fond (NewsCard, NewsDetail). */
export const PORTFOLIO_CATEGORIES = ['Création', 'Illustration', 'Événement'];

@Component({
  selector: 'app-category-manager',
  templateUrl: './category-manager.component.html',
  styleUrl: './category-manager.component.css',
})
export class CategoryManagerComponent {
  private toastr = inject(ToastrService);
  readonly store = inject(NewsStore);
  readonly portfolioCategories = PORTFOLIO_CATEGORIES;

  readonly editing = signal<string | null>(null);
  readonly newName = signal('');
  readonly busy = signal(false);

  /** Catégorie existante (casse et espaces ignorés) avec laquelle le renommage fusionnera. */
  readonly mergeTarget = computed(() => {
    const from = this.editing();
    const to = normalize(this.newName());
    if (!from || !to) return null;
    return this.store.categoryUsage().find(c => c.name !== from && normalize(c.name) === to)?.name ?? null;
  });

  readonly canSave = computed(() => {
    const to = this.newName().trim();
    return !!to && to !== this.editing() && !this.busy();
  });

  isPortfolioCategory(name: string): boolean {
    return PORTFOLIO_CATEGORIES.includes(name);
  }

  startEdit(name: string): void {
    this.editing.set(name);
    this.newName.set(name);
  }

  cancelEdit(): void {
    this.editing.set(null);
  }

  onInput(event: Event): void {
    this.newName.set((event.target as HTMLInputElement).value);
  }

  async save(): Promise<void> {
    const from = this.editing();
    if (!from || !this.canSave()) return;
    // Fusion : on reprend l'orthographe exacte de la catégorie existante.
    const to = this.mergeTarget() ?? this.newName().trim();
    this.busy.set(true);
    try {
      const count = await this.store.renameCategory(from, to);
      this.toastr.success(`${count} news passée(s) de « ${from} » à « ${to} ».`, 'Succès !');
      this.editing.set(null);
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), 'Le renommage a échoué');
    } finally {
      this.busy.set(false);
    }
  }
}

function normalize(name: string): string {
  return name.trim().toLocaleLowerCase('fr');
}

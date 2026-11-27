import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, output, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import News from '../../models/News';
import { visibility, VISIBILITY_LABELS } from '../../models/news.utils';
import { NewsStore } from '../../services/news-store.service';
import { errorMessage } from '../../utils/errors';
import { IdSelection } from '../../utils/id-selection';

type SortKey = 'title' | 'category' | 'date_event' | 'status';

const PAGE_SIZE = 10;
const STATUS_ORDER = { draft: 0, scheduled: 1, published: 2, trashed: 3 };

@Component({
  selector: 'app-manage-form',
  templateUrl: './manage-form.component.html',
  styleUrls: ['./manage-form.component.css'],
  imports: [DatePipe],
})
export class ManageFormComponent {
  private toastr = inject(ToastrService);
  readonly store = inject(NewsStore);

  /** Demande d'ouverture d'une news dans l'onglet Modifier. */
  readonly editRequested = output<number>();

  readonly filterText = signal('');
  readonly sortKey = signal<SortKey>('date_event');
  readonly sortDir = signal<'asc' | 'desc'>('desc');
  readonly page = signal(1);
  readonly selection = new IdSelection();
  readonly busy = signal(false);

  readonly filtered = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    const list = this.store.active();
    if (!q) return list;
    return list.filter(n =>
      n.title.toLowerCase().includes(q) ||
      (n.category ?? '').toLowerCase().includes(q) ||
      (n.location ?? '').toLowerCase().includes(q),
    );
  });

  readonly sorted = computed(() => {
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return [...this.filtered()].sort((a, b) => dir * compare(a, b, key));
  });

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.sorted().length / PAGE_SIZE)));
  readonly paged = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.sorted().slice(start, start + PAGE_SIZE);
  });
  readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));
  readonly visibleIds = computed(() => this.paged().map(n => n.id));

  constructor() {
    // Après un rechargement : la page courante peut ne plus exister, et la sélection
    // ne doit garder que des news encore présentes.
    effect(() => {
      const count = this.pageCount();
      const ids = this.store.active().map(n => n.id);
      untracked(() => {
        if (this.page() > count) this.page.set(count);
        this.selection.retain(ids);
      });
    });
  }

  visibilityOf(news: News) {
    return VISIBILITY_LABELS[visibility(news)];
  }

  onFilter(event: Event): void {
    this.filterText.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortKey.set(key);
      this.sortDir.set(key === 'date_event' ? 'desc' : 'asc');
    }
    this.page.set(1);
  }

  ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) return 'none';
    return this.sortDir() === 'asc' ? 'ascending' : 'descending';
  }

  sortIcon(key: SortKey): string {
    if (this.sortKey() !== key) return 'unfold_more';
    return this.sortDir() === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.pageCount()));
  }

  async onTrash(): Promise<void> {
    const ids = [...this.selection.ids()];
    if (ids.length === 0 || this.busy()) return;
    this.busy.set(true);
    try {
      await this.store.trash(ids);
      this.selection.clear();
      this.toastr.success(
        `${ids.length} news déplacée(s) dans la corbeille. Elles peuvent y être restaurées.`,
        'Succès !',
      );
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), 'Échec de la mise à la corbeille');
    } finally {
      this.busy.set(false);
    }
  }

  async onDuplicate(news: News): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const copy = await this.store.duplicate(news);
      this.toastr.success(`« ${copy.title} » créée en brouillon.`, 'Succès !');
      this.editRequested.emit(copy.id);
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), 'La duplication a échoué');
    } finally {
      this.busy.set(false);
    }
  }
}

function compare(a: News, b: News, key: SortKey): number {
  switch (key) {
    case 'title':
      return a.title.localeCompare(b.title, 'fr');
    case 'category':
      return (a.category ?? '').localeCompare(b.category ?? '', 'fr');
    case 'date_event':
      return (a.date_event ?? '').localeCompare(b.date_event ?? '');
    case 'status':
      return STATUS_ORDER[visibility(a)] - STATUS_ORDER[visibility(b)];
  }
}

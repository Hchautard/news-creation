import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { NewsStore } from '../../services/news-store.service';
import { errorMessage } from '../../utils/errors';
import { IdSelection } from '../../utils/id-selection';

@Component({
  selector: 'app-trash-list',
  templateUrl: './trash-list.component.html',
  styleUrls: ['./trash-list.component.css'],
  imports: [DatePipe],
})
export class TrashListComponent {
  private toastr = inject(ToastrService);
  readonly store = inject(NewsStore);

  readonly selection = new IdSelection();
  readonly allIds = computed(() => this.store.trashed().map(n => n.id));
  readonly showConfirm = signal(false);
  readonly busy = signal(false);

  constructor() {
    effect(() => {
      const ids = this.allIds();
      untracked(() => this.selection.retain(ids));
    });
  }

  toggle(id: number): void {
    this.selection.toggle(id);
    this.showConfirm.set(false);
  }

  toggleAll(): void {
    this.selection.toggleAll(this.allIds());
    this.showConfirm.set(false);
  }

  async onRestore(): Promise<void> {
    const ids = [...this.selection.ids()];
    await this.run(async () => {
      await this.store.restore(ids);
      this.toastr.success(`${ids.length} news restaurée(s).`, 'Succès !');
    }, 'La restauration a échoué');
  }

  async onConfirmDelete(): Promise<void> {
    const ids = [...this.selection.ids()];
    this.showConfirm.set(false);
    await this.run(async () => {
      await this.store.deletePermanently(ids);
      this.toastr.success(`${ids.length} news supprimée(s) définitivement.`, 'Succès !');
    }, 'La suppression a échoué');
  }

  private async run(action: () => Promise<void>, failure: string): Promise<void> {
    if (this.selection.size() === 0 || this.busy()) return;
    this.busy.set(true);
    try {
      await action();
      this.selection.clear();
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), failure);
    } finally {
      this.busy.set(false);
    }
  }
}

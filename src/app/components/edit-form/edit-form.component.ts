import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import News, { NewsFormValue, NewsSubmission } from '../../models/News';
import { toFormValue, visibility, VISIBILITY_LABELS } from '../../models/news.utils';
import { NewsStore } from '../../services/news-store.service';
import { errorMessage } from '../../utils/errors';
import { NewsFormComponent } from '../news-form/news-form.component';
import { SelectComponent } from '../select/select.component';

@Component({
  selector: 'app-edit-form',
  templateUrl: './edit-form.component.html',
  imports: [SelectComponent, NewsFormComponent],
})
export class EditFormComponent {
  private toastr = inject(ToastrService);
  readonly store = inject(NewsStore);

  readonly selectedId = signal<number | null>(null);
  /** null si la news a été mise à la corbeille ou supprimée depuis. */
  readonly selected = computed(() => this.store.active().find(n => n.id === this.selectedId()) ?? null);
  readonly selectedVisibility = computed(() => {
    const news = this.selected();
    return news ? VISIBILITY_LABELS[visibility(news)] : null;
  });
  readonly initial = signal<NewsFormValue | null>(null);
  readonly isSubmitting = signal(false);
  readonly dirty = signal(false);

  /**
   * Ouvre une news dans le formulaire. Renvoie false si l'utilisateur garde ses
   * modifications en cours plutôt que de les perdre.
   */
  select(id: number): boolean {
    if (id === this.selectedId()) return true;
    if (this.selected() && this.dirty() && !confirm('Les modifications non enregistrées de cette news seront perdues. Continuer ?')) {
      return false;
    }
    const news = this.store.find(id);
    if (!news) return false;
    this.selectedId.set(id);
    this.initial.set(toFormValue(news));
    this.dirty.set(false);
    return true;
  }

  onNewsSelected(news: News): void {
    this.select(news.id);
  }

  async onUpdate(submission: NewsSubmission): Promise<void> {
    const id = this.selectedId();
    if (id == null) return;
    this.isSubmitting.set(true);
    try {
      const updated = await this.store.update(id, submission);
      this.toastr.success('La news a été mise à jour.', 'Succès !');
      this.initial.set(toFormValue(updated));
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), 'La mise à jour a échoué');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /** Avertit avant de fermer ou recharger la page avec des modifications non enregistrées. */
  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.selected() && this.dirty()) event.preventDefault();
  }
}

import { Component, inject, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { NewsFormValue, NewsSubmission } from '../../models/News';
import { emptyFormValue } from '../../models/news.utils';
import { NewsStore } from '../../services/news-store.service';
import { errorMessage } from '../../utils/errors';
import { NewsFormComponent } from '../news-form/news-form.component';

const DRAFT_KEY = 'news-creation:brouillon';

@Component({
  selector: 'app-create-form',
  templateUrl: './create-form.component.html',
  imports: [NewsFormComponent],
})
export class CreateFormComponent {
  private toastr = inject(ToastrService);
  readonly store = inject(NewsStore);

  readonly initial = signal<NewsFormValue>(loadDraft() ?? emptyFormValue());
  /** Un brouillon de la session précédente a été restauré. */
  readonly restoredDraft = signal(loadDraft() !== null);
  readonly isSubmitting = signal(false);

  /** Sauvegarde à chaque frappe : un rechargement ou une fermeture d'onglet ne perd rien. */
  onValueChange(value: NewsFormValue): void {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(value));
  }

  discardDraft(): void {
    localStorage.removeItem(DRAFT_KEY);
    this.restoredDraft.set(false);
    this.initial.set(emptyFormValue());
  }

  async onCreate(submission: NewsSubmission): Promise<void> {
    this.isSubmitting.set(true);
    try {
      const created = await this.store.create(submission);
      this.toastr.success(
        created.status === 'draft' ? 'Brouillon enregistré.' : 'La news a été créée.',
        'Succès !',
      );
      localStorage.removeItem(DRAFT_KEY);
      this.restoredDraft.set(false);
      this.initial.set(emptyFormValue());
    } catch (error) {
      console.error(error);
      this.toastr.error(errorMessage(error), 'La création a échoué');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}

function loadDraft(): NewsFormValue | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...emptyFormValue(), ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

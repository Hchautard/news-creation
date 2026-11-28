import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import News from '../../models/News';
import { visibility, VISIBILITY_LABELS } from '../../models/news.utils';

@Component({
  selector: 'app-select',
  templateUrl: './select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  newsList = input<News[]>([]);
  /** News sélectionnée, pilotée par le parent (bouton « Modifier » de la liste par exemple). */
  selectedId = input<number | null>(null);
  newsSelected = output<News>();

  /** Signale les news que le portfolio n'affiche pas encore. */
  statusSuffix(news: News): string {
    const state = visibility(news);
    return state === 'published' ? '' : ` · ${VISIBILITY_LABELS[state].label}`;
  }

  onChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const news = this.newsList().find(n => n.id === Number(select.value));
    if (news) this.newsSelected.emit(news);
    // Le parent peut refuser le changement (modifications en cours) : la liste revient sur la
    // sélection actuelle, et la liaison [selected] la met à jour si le changement est accepté.
    const current = this.selectedId();
    select.value = current == null ? '' : String(current);
  }
}

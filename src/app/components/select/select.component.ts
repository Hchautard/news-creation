import {
  Combobox,
  ComboboxInput,
  ComboboxPopup,
  ComboboxPopupContainer,
} from '@angular/aria/combobox';
import {Listbox, Option} from '@angular/aria/listbox';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import {OverlayModule} from '@angular/cdk/overlay';
import News from '../../models/News';

@Component({
  selector: 'app-select',
  templateUrl: './select.component.html',
  styleUrl: './select.component.css',
  imports: [
    Combobox,
    ComboboxInput,
    ComboboxPopup,
    ComboboxPopupContainer,
    Listbox,
    Option,
    OverlayModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  /** The combobox listbox popup. */
  listbox = viewChild<Listbox<number>>(Listbox);
  /** The options available in the listbox. */
  options = viewChildren<Option<number>>(Option);
  /** A reference to the ng aria combobox. */
  combobox = viewChild<Combobox<number>>(Combobox);

  newsList = input<News[]>([]);
  /** News sélectionnée, pilotée par le parent (bouton « Modifier » de la liste par exemple). */
  selectedId = input<number | null>(null);
  newsSelected = output<News>();

  /** Les options portent l'id : deux news peuvent avoir le même titre (copie). */
  selectedValues = computed(() => {
    const id = this.selectedId();
    return id == null ? [] : [id];
  });

  displayValue = computed(() => {
    const id = this.selectedId();
    return this.newsList().find(n => n.id === id)?.title ?? 'Sélectionner une news';
  });

  constructor() {
    // Scrolls to the active item when the active option changes.
    // The slight delay here is to ensure animations are done before scrolling.
    afterRenderEffect(() => {
      const option = this.options().find((opt) => opt.active());
      setTimeout(() => option?.element.scrollIntoView({block: 'nearest'}), 50);
    });
    // Resets the listbox scroll position when the combobox is closed.
    afterRenderEffect(() => {
      if (!this.combobox()?.expanded()) {
        setTimeout(() => this.listbox()?.element.scrollTo(0, 0), 150);
      }
    });
  }

  onValuesChange(values: number[]) {
    const selected = this.newsList().find(news => news.id === values[0]);
    if (selected) {
      this.newsSelected.emit(selected);
    }
  }
}

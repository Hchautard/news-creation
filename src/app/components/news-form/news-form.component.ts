import { Component, computed, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { NewsFormValue, NewsStatus, NewsSubmission } from '../../models/News';
import { IMAGE_TYPES, StorageService } from '../../services/storage.service';
import { CategorySelectComponent } from '../category-select/category-select.component';
import { MarkdownEditorComponent } from '../markdown-editor/markdown-editor.component';
import { PreviewModalComponent } from '../preview-modal/preview-modal.component';

/** Requis, et pas seulement des espaces. */
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value?.trim() ? null : { required: true };
}

let nextId = 0;

/**
 * Formulaire d'une news, commun à la création et à la modification. Il ne parle pas à
 * Supabase : il émet les valeurs (et l'image choisie) au parent, qui enregistre.
 */
@Component({
  selector: 'app-news-form',
  templateUrl: './news-form.component.html',
  styleUrls: ['./news-form.component.css'],
  imports: [ReactiveFormsModule, CategorySelectComponent, MarkdownEditorComponent, PreviewModalComponent],
})
export class NewsFormComponent {
  private storage = inject(StorageService);

  /** Valeurs de départ ; une nouvelle valeur réinitialise le formulaire. */
  readonly initial = input.required<NewsFormValue>();
  readonly categories = input<string[]>([]);
  readonly submitLabel = input('Enregistrer');
  readonly submitting = input(false);
  /** Affiche « Annuler les modifications » (édition). */
  readonly showReset = input(false);

  readonly submitted = output<NewsSubmission>();
  readonly dirtyChange = output<boolean>();
  /** Émis à chaque modification de l'utilisateur (pas lors d'une réinitialisation). */
  readonly valueChange = output<NewsFormValue>();

  /** Préfixe unique des id, pour associer les labels quand deux formulaires coexistent. */
  readonly uid = `news-form-${nextId++}`;
  readonly acceptedTypes = IMAGE_TYPES.join(',');

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: notBlank }),
    description: new FormControl('', { nonNullable: true, validators: notBlank }),
    content: new FormControl('', { nonNullable: true }),
    date_event: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    location: new FormControl('', { nonNullable: true }),
    image: new FormControl<string | null>(null),
    status: new FormControl<NewsStatus>('published', { nonNullable: true }),
    publish_at: new FormControl('', { nonNullable: true }),
  });

  /** Nouvelle image choisie, envoyée au stockage seulement à l'enregistrement. */
  readonly imageFile = signal<File | null>(null);
  readonly imageError = signal<string | null>(null);
  private readonly localImageUrl = signal<string | null>(null);
  private readonly storedImage = signal<string | null>(null);
  readonly imageUrl = computed(() => this.localImageUrl() ?? this.storedImage());

  readonly status = signal<NewsStatus>('published');
  readonly showPreview = signal(false);
  readonly previewValue = signal<NewsFormValue | null>(null);

  private dirty = false;

  constructor() {
    effect(() => {
      const value = this.initial();
      untracked(() => this.resetTo(value));
    });

    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const value = this.form.getRawValue();
      this.status.set(value.status);
      this.storedImage.set(value.image);
      if (this.form.dirty) this.valueChange.emit(value);
      this.updateDirty();
    });

    inject(DestroyRef).onDestroy(() => this.revokeLocalImage());
  }

  get controls() {
    return this.form.controls;
  }

  invalid(name: 'title' | 'description'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  onCategoryChange(category: string): void {
    this.form.controls.category.setValue(category);
    this.form.markAsDirty();
    this.updateDirty();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de rechoisir le même fichier
    if (!file) return;

    const error = this.storage.validate(file);
    this.imageError.set(error);
    if (error) return;

    this.revokeLocalImage();
    this.imageFile.set(file);
    this.localImageUrl.set(URL.createObjectURL(file));
    this.form.markAsDirty();
    this.updateDirty();
  }

  removeImage(): void {
    this.revokeLocalImage();
    this.imageFile.set(null);
    this.imageError.set(null);
    this.form.controls.image.setValue(null);
    this.form.markAsDirty();
    this.updateDirty();
  }

  openPreview(): void {
    this.previewValue.set(this.form.getRawValue());
    this.showPreview.set(true);
  }

  onReset(): void {
    this.resetTo(this.initial());
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit({ value: this.form.getRawValue(), imageFile: this.imageFile() });
  }

  private resetTo(value: NewsFormValue): void {
    this.revokeLocalImage();
    this.imageFile.set(null);
    this.imageError.set(null);
    this.form.reset(value);
    this.status.set(value.status);
    this.storedImage.set(value.image);
    this.updateDirty();
  }

  private updateDirty(): void {
    if (this.form.dirty !== this.dirty) {
      this.dirty = this.form.dirty;
      this.dirtyChange.emit(this.dirty);
    }
  }

  private revokeLocalImage(): void {
    const url = this.localImageUrl();
    if (url) URL.revokeObjectURL(url);
    this.localImageUrl.set(null);
  }
}

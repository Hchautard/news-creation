import { Component, ElementRef, Input, ViewChild, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MarkdownService } from '../../services/markdown.service';

const noop = () => undefined;

@Component({
  selector: 'app-markdown-editor',
  templateUrl: './markdown-editor.component.html',
  styleUrls: ['./markdown-editor.component.css'],
  standalone: true,
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => MarkdownEditorComponent),
    multi: true,
  }],
})
export class MarkdownEditorComponent implements ControlValueAccessor {
  @Input() placeholder = '';
  /** id du textarea, pour l'associer à un label. */
  @Input() inputId: string | null = null;
  @Input() rows = 8;

  @ViewChild('textareaRef') textareaRef?: ElementRef<HTMLTextAreaElement>;

  private sanitizer = inject(DomSanitizer);
  private markdown = inject(MarkdownService);

  value = '';
  isPreview = false;
  disabled = false;

  private onChange: (value: string) => void = noop;
  private onTouched: () => void = noop;

  writeValue(value: string): void {
    this.value = value || '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  get renderedHtml(): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.markdown.toHtml(this.value));
  }

  onInput(event: Event): void {
    this.value = (event.target as HTMLTextAreaElement).value;
    this.onChange(this.value);
  }

  onBlur(): void {
    this.onTouched();
  }

  togglePreview(): void {
    this.isPreview = !this.isPreview;
  }

  bold(): void {
    this.applyWrap('**', '**', 'texte en gras');
  }

  italic(): void {
    this.applyWrap('*', '*', 'texte en italique');
  }

  heading(): void {
    this.applyLinePrefix('## ');
  }

  list(): void {
    this.applyLinePrefix('- ');
  }

  link(): void {
    this.applyWrap('[', '](https://)', 'texte du lien');
  }

  private applyWrap(prefix: string, suffix: string, placeholder: string): void {
    const textarea = this.textareaRef?.nativeElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = this.value.slice(start, end) || placeholder;
    const newValue = this.value.slice(0, start) + prefix + selected + suffix + this.value.slice(end);

    this.commit(newValue, start + prefix.length, start + prefix.length + selected.length);
  }

  private applyLinePrefix(prefix: string): void {
    const textarea = this.textareaRef?.nativeElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = this.value.lastIndexOf('\n', start - 1) + 1;
    const newValue = this.value.slice(0, lineStart) + prefix + this.value.slice(lineStart);

    this.commit(newValue, start + prefix.length, end + prefix.length);
  }

  private commit(newValue: string, selectionStart: number, selectionEnd: number): void {
    this.value = newValue;
    this.onChange(this.value);

    queueMicrotask(() => {
      const textarea = this.textareaRef?.nativeElement;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  }
}

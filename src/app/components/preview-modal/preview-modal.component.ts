import { Component, HostListener, Input, inject, output } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import News from '../../models/News';
import { MarkdownService } from '../../services/markdown.service';

@Component({
  selector: 'app-preview-modal',
  templateUrl: './preview-modal.component.html',
  styleUrls: ['./preview-modal.component.css'],
  standalone: true,
})
export class PreviewModalComponent {
  @Input() news!: Partial<News>;
  readonly closed = output<void>();

  private sanitizer = inject(DomSanitizer);
  private markdown = inject(MarkdownService);

  get formattedDate(): string {
    if (!this.news.date_event) return '';
    return new Date(this.news.date_event).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  get renderedContent(): SafeHtml {
    const raw = this.news.content || this.news.description || '';
    return this.sanitizer.bypassSecurityTrustHtml(this.markdown.toHtml(raw));
  }

  getCoverBackground(): string {
    const cat = (this.news.category || '').toLowerCase();
    if (cat.includes('illu')) {
      return 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)';
    }
    if (cat.includes('évén') || cat.includes('even') || cat.includes('éven')) {
      return 'linear-gradient(135deg, #1b2d1b 0%, #1f5c2e 50%, #1b2d1b 100%)';
    }
    return 'linear-gradient(135deg, #2d1010 0%, #5c1a1a 50%, #3d1212 100%)';
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closed.emit();
  }

  onOverlayClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('preview-overlay')) {
      this.closed.emit();
    }
  }
}

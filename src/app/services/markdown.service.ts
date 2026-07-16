import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MarkdownService {
  toHtml(text: string, emptyMessage = 'Aucun contenu à afficher.'): string {
    if (!text || !text.trim()) {
      return `<p class="markdown-empty">${emptyMessage}</p>`;
    }

    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    const blocks = html.split(/\n\n+/);
    html = blocks.map(block => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (/^<h[1-6]/.test(trimmed)) return trimmed;

      const lines = trimmed.split('\n');
      if (lines.every(line => /^[-*] /.test(line.trim()))) {
        const items = lines.map(line => `<li>${line.trim().replace(/^[-*] /, '')}</li>`).join('');
        return `<ul>${items}</ul>`;
      }

      return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).filter(Boolean).join('\n');

    return html;
  }
}

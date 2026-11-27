import { Injectable } from '@angular/core';
import DOMPurify from 'dompurify';
import { Marked } from 'marked';

/**
 * Rendu Markdown proche de celui du portfolio (react-markdown, sans plugin) :
 * CommonMark sans extensions GitHub, et le HTML brut écrit dans le texte est ignoré.
 * Le résultat passe par DOMPurify : il peut être injecté sans risque (pas de lien
 * `javascript:` ni d'attribut ajouté via une URL piégée).
 */
@Injectable({ providedIn: 'root' })
export class MarkdownService {
  private marked = new Marked({
    gfm: false,
    renderer: {
      html: () => '',
    },
  });

  constructor() {
    // Les liens de l'aperçu s'ouvrent dans un nouvel onglet, pour ne pas quitter le formulaire.
    DOMPurify.addHook('afterSanitizeAttributes', node => {
      if (node.tagName === 'A' && node.hasAttribute('href')) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    });
  }

  toHtml(text: string, emptyMessage = 'Aucun contenu à afficher.'): string {
    if (!text || !text.trim()) {
      return `<p class="markdown-empty">${DOMPurify.sanitize(emptyMessage)}</p>`;
    }
    const html = this.marked.parse(text, { async: false });
    return DOMPurify.sanitize(html);
  }
}

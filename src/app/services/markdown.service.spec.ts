import { MarkdownService } from './markdown.service';

describe('MarkdownService', () => {
  const md = new MarkdownService();

  it('rend le Markdown courant', () => {
    const html = md.toHtml('## Titre\n\n**gras** et *italique*\n\n- un\n- deux\n\n1. premier');
    expect(html).toContain('<h2>Titre</h2>');
    expect(html).toContain('<strong>gras</strong>');
    expect(html).toContain('<em>italique</em>');
    expect(html).toContain('<li>deux</li>');
    expect(html).toContain('<ol>');
  });

  it('ne casse pas les URL contenant _ ou *', () => {
    const html = md.toHtml('[photo](https://exemple.fr/mon_image_2.jpg)');
    expect(html).toContain('href="https://exemple.fr/mon_image_2.jpg"');
    expect(html).not.toContain('<em>');
  });

  it('neutralise les liens javascript:', () => {
    const html = md.toHtml('[clic](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
  });

  it("n'injecte pas d'attribut via une URL piégée", () => {
    const html = md.toHtml('[x](" onmouseover="alert(1))');
    const div = document.createElement('div');
    div.innerHTML = html;
    expect(div.querySelector('[onmouseover]')).toBeNull();
  });

  it('ignore le HTML brut, comme le portfolio', () => {
    const html = md.toHtml('Avant <img src=x onerror="alert(1)"> après');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('onerror');
  });

  it('ouvre les liens dans un nouvel onglet', () => {
    expect(md.toHtml('[site](https://exemple.fr)')).toContain('target="_blank"');
  });

  it('affiche un message quand le texte est vide', () => {
    expect(md.toHtml('   ')).toContain('Aucun contenu');
  });
});

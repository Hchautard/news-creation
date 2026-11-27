import News from './News';
import { emptyFormValue, extractCategories, toDateInput, todayLocal, toFormValue, toPayload, visibility } from './news.utils';

const news = (patch: Partial<News> = {}): News => ({
  id: 1,
  created_at: '2026-01-01T10:00:00+00:00',
  title: 'Salon',
  description: 'Résumé',
  content: null,
  date_event: '2026-03-15T00:00:00',
  category: 'Événement',
  location: 'Lyon',
  image: null,
  status: 'published',
  publish_at: null,
  deleted_at: null,
  ...patch,
});

describe('news.utils', () => {
  it('donne la date du jour locale, pas la date UTC', () => {
    // 00:30 le 15 mars en heure locale : toISOString() donnerait le 14 en France.
    expect(todayLocal(new Date(2026, 2, 15, 0, 30))).toBe('2026-03-15');
  });

  it('garde le jour de date_event sans le décaler', () => {
    expect(toDateInput('2026-03-15T00:00:00')).toBe('2026-03-15');
    expect(toDateInput('2026-03-15')).toBe('2026-03-15');
    expect(toDateInput(null)).toBe('');
  });

  it('aller-retour formulaire → base sans perte', () => {
    const payload = toPayload(toFormValue(news({ content: 'Texte' })));
    expect(payload.date_event).toBe('2026-03-15');
    expect(payload.content).toBe('Texte');
    expect(payload.category).toBe('Événement');
  });

  it('enregistre null pour les champs facultatifs vides', () => {
    const payload = toPayload({ ...emptyFormValue(), title: '  Titre ', description: 'D', date_event: '' });
    expect(payload.title).toBe('Titre');
    expect(payload.content).toBeNull();
    expect(payload.category).toBeNull();
    expect(payload.date_event).toBeNull();
    expect(payload.publish_at).toBeNull();
  });

  it('convertit la publication programmée locale en instant ISO', () => {
    const payload = toPayload({ ...emptyFormValue(), title: 'T', description: 'D', publish_at: '2026-04-01T09:30' });
    expect(payload.publish_at).toBe(new Date(2026, 3, 1, 9, 30).toISOString());
    expect(toFormValue(news({ publish_at: payload.publish_at })).publish_at).toBe('2026-04-01T09:30');
  });

  it('calcule la visibilité comme la politique RLS', () => {
    const now = new Date('2026-06-01T12:00:00Z');
    expect(visibility(news(), now)).toBe('published');
    expect(visibility(news({ status: 'draft' }), now)).toBe('draft');
    expect(visibility(news({ publish_at: '2026-07-01T00:00:00Z' }), now)).toBe('scheduled');
    expect(visibility(news({ publish_at: '2026-05-01T00:00:00Z' }), now)).toBe('published');
    expect(visibility(news({ deleted_at: '2026-05-01T00:00:00Z' }), now)).toBe('trashed');
  });

  it('liste les catégories sans doublon ni vide, triées', () => {
    const list = [news({ category: 'Illustration' }), news({ category: ' ' }), news({ category: null }), news(), news()];
    expect(extractCategories(list)).toEqual(['Événement', 'Illustration']);
  });
});

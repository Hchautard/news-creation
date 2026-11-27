import News, { NewsFormValue, NewsPayload } from './News';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date du jour en heure locale (toISOString donnerait la veille entre minuit et 1-2 h en France). */
export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Instant ISO → valeur d'un champ `datetime-local` (« AAAA-MM-JJTHH:mm », heure locale). */
export function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${todayLocal(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * `date_event` est un `timestamp without time zone` (« 2026-03-15T00:00:00 »). On garde la
 * partie date telle quelle : passer par new Date() l'interpréterait en heure locale et
 * toISOString() la ramènerait à la veille en France — un jour perdu à chaque enregistrement.
 */
export function toDateInput(value: string | null): string {
  const match = value?.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : '';
}

export function emptyFormValue(): NewsFormValue {
  return {
    title: '',
    description: '',
    content: '',
    date_event: todayLocal(),
    category: '',
    location: '',
    image: null,
    status: 'published',
    publish_at: '',
  };
}

export function toFormValue(news: News): NewsFormValue {
  return {
    title: news.title ?? '',
    description: news.description ?? '',
    content: news.content ?? '',
    date_event: toDateInput(news.date_event),
    category: news.category ?? '',
    location: news.location ?? '',
    image: news.image,
    status: news.status,
    publish_at: toLocalDateTimeInput(news.publish_at),
  };
}

const orNull = (s: string) => (s.trim() === '' ? null : s.trim());

export function toPayload(value: NewsFormValue): NewsPayload {
  return {
    title: value.title.trim(),
    description: value.description.trim(),
    content: orNull(value.content),
    date_event: orNull(value.date_event),
    category: orNull(value.category),
    location: orNull(value.location),
    image: value.image,
    status: value.status,
    // Le champ datetime-local est en heure locale : new Date() l'interprète ainsi.
    publish_at: value.publish_at ? new Date(value.publish_at).toISOString() : null,
  };
}

export function extractCategories(newsList: News[]): string[] {
  const categories = newsList
    .map(n => n.category?.trim())
    .filter((cat): cat is string => !!cat);
  return [...new Set(categories)].sort((a, b) => a.localeCompare(b, 'fr'));
}

export type NewsVisibility = 'trashed' | 'draft' | 'scheduled' | 'published';

/** Ce que le portfolio montre de cette news (mêmes règles que la politique RLS de lecture). */
export function visibility(news: Pick<News, 'status' | 'publish_at' | 'deleted_at'>, now = new Date()): NewsVisibility {
  if (news.deleted_at) return 'trashed';
  if (news.status === 'draft') return 'draft';
  if (news.publish_at && new Date(news.publish_at) > now) return 'scheduled';
  return 'published';
}

export const VISIBILITY_LABELS: Record<NewsVisibility, { label: string; tag: string }> = {
  trashed: { label: 'Corbeille', tag: 'is-danger' },
  draft: { label: 'Brouillon', tag: 'is-warning' },
  scheduled: { label: 'Programmée', tag: 'is-info' },
  published: { label: 'Publiée', tag: 'is-success' },
};

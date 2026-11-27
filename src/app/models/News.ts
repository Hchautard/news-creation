export type NewsStatus = 'draft' | 'published';

/** Une ligne de la table `news`, telle que Supabase la renvoie. */
export default interface News {
  id: number;
  created_at: string;
  title: string;
  description: string;
  content: string | null;
  /** `timestamp without time zone` : « 2026-03-15T00:00:00 », sans fuseau. */
  date_event: string | null;
  category: string | null;
  location: string | null;
  /** URL publique de l'image (bucket `news-images`). */
  image: string | null;
  status: NewsStatus;
  /** Date de publication programmée ; le portfolio masque la news avant. */
  publish_at: string | null;
  /** Renseignée quand la news est à la corbeille. */
  deleted_at: string | null;
}

/** Colonnes écrites par le formulaire. */
export type NewsPayload = Pick<
  News,
  'title' | 'description' | 'content' | 'date_event' | 'category' | 'location' | 'image' | 'status' | 'publish_at'
>;

/** Valeurs du formulaire : chaînes vides plutôt que null, dates au format des champs HTML. */
export interface NewsFormValue {
  title: string;
  description: string;
  content: string;
  /** « AAAA-MM-JJ » ou vide. */
  date_event: string;
  category: string;
  location: string;
  image: string | null;
  status: NewsStatus;
  /** « AAAA-MM-JJTHH:mm » en heure locale, ou vide. */
  publish_at: string;
}

/** Ce que le formulaire envoie à l'enregistrement : les valeurs et l'éventuelle nouvelle image. */
export interface NewsSubmission {
  value: NewsFormValue;
  imageFile: File | null;
}

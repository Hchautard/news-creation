interface SupabaseLikeError {
  message?: string;
  code?: string;
}

/** Message lisible pour une erreur Supabase, réseau ou JavaScript. */
export function errorMessage(error: unknown): string {
  const e = (error ?? {}) as SupabaseLikeError;
  if (e.code === '42501') {
    return "Droits insuffisants : ce compte n'a pas le rôle administrateur.";
  }
  if (e.code === 'PGRST116') {
    return "Aucune news n'a été modifiée : elle n'existe plus ou les droits manquent.";
  }
  if (e.message === 'Failed to fetch') {
    return 'Impossible de joindre Supabase : vérifiez la connexion.';
  }
  return e.message || 'Erreur inconnue.';
}

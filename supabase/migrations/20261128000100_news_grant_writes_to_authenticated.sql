-- Les rôles de l'API n'avaient que SELECT sur la table : Postgres refusait toute écriture
-- avant même d'évaluer les politiques RLS. On ouvre l'écriture au rôle `authenticated`
-- seulement ; les politiques de la migration précédente la réservent ensuite à l'admin.
-- `anon` (le portfolio) reste en lecture seule.

grant insert, update, delete on table public.news to authenticated;

-- Écriture réservée à l'admin, brouillons / publication programmée, corbeille, images.
--
-- Est admin un utilisateur Supabase Auth dont app_metadata.role vaut 'admin'.
-- app_metadata n'est modifiable qu'avec la clé service ou en SQL : un compte créé
-- par inscription publique n'obtient donc aucun droit d'écriture.
--
-- Donner le rôle à un compte existant :
--   update auth.users
--   set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'
--   where email = 'adresse@exemple.fr';

-- 1. Colonnes ----------------------------------------------------------------

alter table public.news
  add column if not exists status text not null default 'published'
    constraint news_status_check check (status in ('draft', 'published')),
  add column if not exists publish_at timestamptz,
  add column if not exists deleted_at timestamptz;

-- 2. Lecture : le portfolio (anonyme) ne voit que les news publiées, dont la date
--    de publication est passée et qui ne sont pas à la corbeille. L'admin voit tout.

drop policy if exists "Enable read access for all users" on public.news;

create policy "Lecture des news publiées, tout pour l'admin"
  on public.news for select
  to anon, authenticated
  using (
    (
      status = 'published'
      and deleted_at is null
      and (publish_at is null or publish_at <= now())
    )
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 3. Écriture : admin uniquement --------------------------------------------

create policy "Création des news par l'admin"
  on public.news for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Modification des news par l'admin"
  on public.news for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Suppression des news par l'admin"
  on public.news for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 4. Images : bucket public en lecture (URL directe), écriture admin ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'news-images',
  'news-images',
  true,
  5242880, -- 5 Mo
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do nothing;

-- Lecture via l'API (nécessaire pour remplacer / supprimer un fichier) ; les URL
-- publiques du bucket restent accessibles à tous sans cette règle.
create policy "Images des news : lecture admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'news-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Images des news : envoi admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'news-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Images des news : remplacement admin"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'news-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Images des news : suppression admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'news-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

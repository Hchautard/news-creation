# news-creation

Back-office des actualités du portfolio **candice_portfolio_v2** : créer, modifier, programmer,
mettre à la corbeille et supprimer les news que le portfolio lit dans Supabase (table `news`).

Angular 21 (composants standalone, signals), Supabase (base, connexion, stockage des images),
Bulma et Angular Material (onglets).

## Fonctionnalités

- **Connexion** par email et mot de passe (Supabase Auth). Seul un compte ayant le rôle admin
  peut lire les brouillons et écrire, la base l'impose (politiques RLS).
- **Créer** : formulaire avec éditeur Markdown, catégorie, date, lieu, image, statut
  brouillon / publiée et publication programmée. Le brouillon en cours est sauvegardé dans le
  navigateur et restauré à la visite suivante.
- **Modifier** : choix de la news dans la liste ou via « Modifier » dans l'onglet Gérer ;
  avertissement avant de perdre des modifications non enregistrées.
- **Gérer** : recherche, tri par colonne, pagination, statut de chaque news, duplication en
  brouillon, mise à la corbeille groupée.
- **Corbeille** : restauration ou suppression définitive (l'image part avec la news si
  aucune autre ne l'utilise).
- **Catégories** : renommer ou fusionner une catégorie sur toutes ses news.
- **Visualiser** : aperçu de la page de la news telle que le portfolio l'affiche.

## Ce que voit le portfolio

Le portfolio lit la table avec la clé publique (rôle `anon`). La politique de lecture ne lui
renvoie que les news **publiées**, **hors corbeille** et dont la **date de publication est
passée** : il n'a rien à filtrer lui-même.

## Installation

```bash
npm install
npm start          # http://localhost:4200
```

L'URL du projet Supabase et la clé publique (`sb_publishable_…`) sont dans
`src/app/environments/env.ts`. Cette clé est faite pour être publique : la sécurité repose sur
les politiques RLS.

## Base de données

La migration `supabase/migrations/20261128000000_news_admin_status_trash_images.sql` :

- ajoute les colonnes `status` (`draft` | `published`, défaut `published`), `publish_at` et
  `deleted_at` ;
- remplace la lecture publique par « news publiées pour tous, tout pour l'admin » ;
- réserve l'insertion, la modification et la suppression à l'admin ;
- crée le bucket public `news-images` (5 Mo maximum, images uniquement), en écriture pour
  l'admin seulement.

Pour l'appliquer : `supabase db push` avec la CLI liée au projet, ou coller le fichier dans
l'éditeur SQL du tableau de bord Supabase.

## Compte administrateur

1. Tableau de bord Supabase → **Authentication → Users → Add user → Create new user**
   (cocher « Auto Confirm User »).
2. Lui donner le rôle admin dans l'éditeur SQL :

   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'
   where email = 'adresse@exemple.fr';
   ```

3. Se reconnecter dans l'application : le rôle est lu dans le jeton de session.

Le rôle est stocké dans `app_metadata`, qu'un utilisateur ne peut pas modifier lui-même : un
compte créé par inscription publique n'a aucun droit d'écriture. Désactiver quand même les
inscriptions (**Authentication → Sign In / Providers → Allow new users to sign up**) évite
les comptes inutiles.

## Scripts

| Commande | Effet |
| --- | --- |
| `npm start` | Serveur de développement |
| `npm run build` | Build de production dans `dist/` |
| `npm test` | Tests unitaires (Karma + Jasmine) |
| `npm run lint` | ESLint (TypeScript et templates) |

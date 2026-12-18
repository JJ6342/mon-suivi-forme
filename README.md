# Mon suivi forme

Ton appli perso pour le sport, la nutrition et le sommeil.

- **Garmin en direct** : activités, sommeil (durée, phases, score), VFC, FC au repos, pas, calories dépensées, stress. Passe par l'API personnelle officielle de Garmin.
- **Strava** : tes activités. Les séances déjà venues de Garmin sont ignorées, donc pas de doublons.
- **Nutrition** : journal des repas avec calories et macros, comparé aux calories dépensées mesurées par Garmin.
- **Synchro automatique** chaque matin vers 6 h 30, plus un bouton pour la lancer à la main.
- Protégée par **ton mot de passe**. Tes données sont dans **ta** base Supabase.
- S'ajoute à l'écran d'accueil du téléphone comme une vraie appli.

Tout tourne sur des offres gratuites : Vercel Hobby, Supabase Free.

---

## Installation (environ 30 minutes, tout dans le navigateur)

Il te faut trois comptes gratuits : **GitHub**, **Vercel** (crée-le avec « Continue with GitHub ») et **Supabase**.

### 1. La base de données (Supabase)

1. Sur <https://supabase.com/dashboard>, clique **New project**. Choisis une région en Europe (Paris ou Francfort) et un mot de passe de base de données. Note-le, même si l'appli n'en a pas besoin.
2. Une fois le projet prêt, ouvre **SQL Editor** puis **New query**. Colle tout le contenu du fichier `supabase/schema.sql` et clique **Run**. Le message « Success » doit s'afficher.
3. Va dans **Project Settings → API** (ou **API Keys**) et note :
   - l'**URL du projet**, de la forme `https://xxxx.supabase.co` → ce sera `SUPABASE_URL`
   - la **clé secrète** : `service_role` ou `sb_secret_…` → ce sera `SUPABASE_SERVICE_ROLE_KEY`.
     ⚠️ Cette clé donne tous les droits sur ta base : ne la partage jamais et ne la mets jamais dans le code.

### 2. La clé Garmin

1. Connecte-toi sur <https://connect.garmin.com/app/settings/personalApiToken>. C'est dans Garmin Connect sur le web, menu Paramètres → Personal API Key.
2. Clique **Create Key** et choisis la durée la plus longue (1 an).
3. **Copie la clé tout de suite** : Garmin ne l'affiche qu'une seule fois. → ce sera `GARMIN_API_KEY`

Garmin t'envoie un e-mail environ une semaine avant l'expiration. Il suffira alors de créer une nouvelle clé et de la remplacer dans Vercel (étape 6).

### 3. Mettre le code sur GitHub

1. Sur <https://github.com/new>, crée un dépôt **privé** nommé par exemple `mon-suivi-forme`.
2. Sur la page du dépôt vide, clique **uploading an existing file**.
3. Dézippe `mon-suivi-forme.zip` sur ton ordinateur. Glisse **le contenu** du dossier dans la page : les dossiers `app`, `components`, `lib`, `supabase` et les fichiers `package.json`, `vercel.json`…
   - Le fichier `.gitignore` est caché sur Mac et Windows. Ce n'est pas grave s'il n'est pas envoyé.
4. Clique **Commit changes**.

### 4. Mettre l'appli en ligne (Vercel)

1. Sur <https://vercel.com/new>, importe ton dépôt `mon-suivi-forme`.
2. Avant de cliquer sur Deploy, ouvre **Environment Variables** et ajoute :

| Nom | Valeur |
| --- | --- |
| `APP_PASSWORD` | le mot de passe que tu taperas pour ouvrir l'appli |
| `SESSION_SECRET` | une longue suite de caractères au hasard (au moins 32) |
| `APP_TIMEZONE` | `Europe/Paris` |
| `SUPABASE_URL` | étape 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | étape 1 |
| `GARMIN_API_KEY` | étape 2 |
| `CRON_SECRET` | une autre longue suite de caractères au hasard |

   Pour générer une suite au hasard, tu peux utiliser <https://www.uuidgenerator.net/> : colle deux identifiants à la suite.

3. Clique **Deploy**. Après 1 à 2 minutes, Vercel te donne l'adresse de ton appli, par exemple `https://mon-suivi-forme.vercel.app`.

### 5. Premier lancement

1. Ouvre l'adresse et entre ton mot de passe.
2. Va dans **Réglages** et clique **Importer 30 jours**. Ça peut prendre jusqu'à une minute.
3. Le bloc « Dernière synchro » indique ce qui a fonctionné pour chaque type de données.

### 6. Strava (facultatif si tout passe déjà par Garmin)

1. Sur <https://www.strava.com/settings/api>, crée une application :
   - **Application Name** : ce que tu veux, par exemple « Mon suivi forme »
   - **Website** : l'adresse Vercel de ton appli
   - **Authorization Callback Domain** : le domaine **seul**, sans `https://`, par exemple `mon-suivi-forme.vercel.app`
2. Note le **Client ID** et le **Client Secret**.
3. Dans Vercel, ouvre ton projet, puis **Settings → Environment Variables**. Ajoute `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET`.
4. Ouvre **Deployments**, clique « … » sur le dernier déploiement puis **Redeploy**. Les nouvelles variables ne sont prises en compte qu'après un redéploiement.
5. Dans l'appli, va dans **Réglages → Connecter Strava** et autorise l'accès. Les 30 derniers jours sont importés tout de suite.

### 7. Sur ton téléphone

Ouvre l'adresse de l'appli dans Safari (iPhone) ou Chrome (Android), puis **Partager → Sur l'écran d'accueil** (ou **Ajouter à l'écran d'accueil**). L'appli s'ouvre alors en plein écran, avec son icône.

---

## Dépannage

- **« Quelque chose coince » partout** : `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY` est faux, ou `schema.sql` n'a pas été exécuté.
- **Garmin en erreur dans Réglages** : le message dit pourquoi (clé refusée ou expirée, limite de requêtes…).
- **Une donnée Garmin manque ou paraît fausse** (sommeil vide, VFC absente…) : dans Réglages, les liens « Réponse brute de Garmin » montrent exactement ce que Garmin renvoie. Copie ce texte et envoie-le à Claude pour ajuster la lecture.
- **Strava : « La connexion a échoué »** : vérifie que l'*Authorization Callback Domain* est exactement le domaine Vercel, sans `https://` ni `/` à la fin.
- **La synchro du matin ne tourne pas** : vérifie que `CRON_SECRET` est défini, puis regarde **Vercel → ton projet → Settings → Cron Jobs** (tu peux la lancer à la main depuis là).

## Modifier l'appli

Modifie un fichier sur GitHub (icône crayon) : Vercel redéploie tout seul en une minute.

Pour travailler en local : `npm install`, copie `.env.example` en `.env.local` et remplis-le, puis `npm run dev`.

## Comment c'est construit

- Next.js 15 (App Router) sur Vercel. La synchro quotidienne est un *cron* Vercel (`vercel.json` → `/api/cron/sync`).
- Supabase (Postgres). L'appli n'utilise la base que côté serveur. La sécurité au niveau des lignes est activée sans règle, donc personne ne peut lire tes tables avec la clé publique.
- Garmin : `lib/garmin.ts`. La clé est échangée contre un jeton de 24 h, mis en cache dans la table `settings`. Ensuite, l'appli appelle :
  - activités : `/activitylist-service/activities/search/activities`
  - sommeil : `/sleep-service/sleep/dailySleep`
  - VFC : `/hrv-service/hrv/{date}`
  - résumés quotidiens : `/usersummary-service/v2/dailysummaries`
- Strava : OAuth et rafraîchissement automatique du jeton (`lib/strava.ts`).
- Chaque réponse brute est gardée dans une colonne `raw`, pour pouvoir ajouter des métriques plus tard sans tout resynchroniser.

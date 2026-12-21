# Import automatique de reports depuis Signal vers volr — spécification technique

Ce document décrit ce qui doit être construit. Il s'adresse à un développeur ou à une IA.
Tout ce qui est marqué **DOIT** est requis ; le reste est une recommandation.

## 1. Objectif

Importer automatiquement dans volr des reports de perturbation du réseau de transport
parisien, à partir des messages texte d'un groupe Signal.

Deux composants :

1. **Un service d'import autonome** (hors Vercel, sur un petit serveur toujours allumé)
   qui reçoit les messages Signal, les analyse et les filtre.
2. **Un endpoint privé dans volr**, `POST /api/import`, protégé par un token secret, qui
   crée les reports en base.

Le service d'import est un service séparé : il n'est pas déployé avec volr et n'accède
jamais directement à la base de volr. Il communique uniquement via `POST /api/import`.

Le bot est **strictement silencieux** : il ne poste jamais dans le groupe, ne répond pas,
ne réagit pas. Il ingère les messages et rien d'autre.

Périmètre : **Paris uniquement**, un seul groupe Signal.

Vocabulaire : dans volr, tout est un « report de perturbation ». Ne pas introduire de
catégories, libellés ou champs spécifiques dans l'UI, l'API ou la base : le `comment`
d'un report importé est vide et le report est un `Entry` standard, votable et affiché
comme les autres.

## 2. Réception Signal

Source : webhook de `signal-cli-rest-api` (ou équivalent) configuré pour appeler le
service d'import à chaque message du groupe.

Configuration via variables d'environnement du service :

| Variable | Rôle |
| --- | --- |
| `SIGNAL_GROUP_ID` | Identifiant du groupe Signal à écouter (ex. `group.xxxx`) |
| `VOLR_IMPORT_URL` | URL de base de volr, ex. `https://volr.cc` |
| `VOLR_IMPORT_TOKEN` | Token secret partagé avec l'endpoint d'import |
| `PORT` | Port d'écoute du webhook |

Le webhook peut recevoir des enveloppes variées (accusés, réactions, pièces jointes,
messages envoyés par le bot lui-même). Règles de filtrage :

- ignorer tout message dont `groupInfo.groupId` ≠ `SIGNAL_GROUP_ID` ;
- ignorer les messages sans texte (`dataMessage.message` absent ou vide) : médias,
  stickers, messages vocaux, réactions, mises à jour d'accusé ;
- ignorer les messages qui ressemblent à des commandes (commencent par `/`) ou à des
  messages système ;
- ne jamais répondre dans le groupe.

Identifiant source d'un message : `sourceId = "<SIGNAL_GROUP_ID>:<timestamp>"` où
`timestamp` est l'horodatage Signal du message (`dataMessage.timestamp`, ou à défaut
`envelope.timestamp`). Cet identifiant est stable si le webhook réessaie la livraison.

Le webhook **DOIT** répondre `200` rapidement (avant analyse) ou traiter de façon
asynchrone, pour éviter les renvois en boucle par Signal. En cas d'échec d'envoi vers
volr (erreur réseau, 5xx, 429), réessayer avec un backoff exponentiel (par exemple
5 s, 30 s, 2 min, 10 min, plafond 1 h) tout en restant idempotent grâce à `sourceId`.
Sur un `4xx` définitif (message jugé invalide), ne pas réessayer et journaliser.

Le service journalise chaque décision (ignoré / non pertinent / importé / erreur) sans
jamais écrire le token dans les logs.

## 3. Analyse du message (service d'import)

Le service transforme un texte libre en une intention d'import structurée. Il **DOIT**
être suffisamment strict pour ne rien publier qui ne soit pas un report, et
suffisamment tolérant sur les noms propres pour reconnaître les formulations réelles.

### 3.1 Normalisation

Pour l'analyse uniquement (jamais pour l'affichage) :

- passer en minuscules ;
- retirer les accents et diacritiques (`Châtelet` → `chatelet`) ;
- uniformiser les espaces, retirer la ponctuation de bord et les emojis ;
- accepter les abréviations usuelles et les formes partielles des noms d'arrêts
  (`Chât.`, `Rép.`, `Gare de Lyon`, `Vincennes` pour `Château de Vincennes`,
  `Champs Élysées` pour `Champs-Élysées – Clemenceau`, etc.).

### 3.2 Détection des lignes

Formats à reconnaître (insensibles à la casse et aux accents) :

- `M1`, `M 1`, `métro 1`, `metro 1`, `ligne 1`, `ligne M1`, `la 1`, `L1`, `1` seul ;
- `RER A`, `rer a`, `ligne A`, `A` seul quand le contexte est un nom de ligne ;
- `T3a`, `T3A`, `tram 3a`, `tramway T3a`, `ligne T3a` ;
- formes avec bis : `3bis`, `3 bis`, `M3bis`, `7bis` ;
- lignes de bus : `bus 38`, `ligne 38`, `bus 38 ` etc. ;
- plusieurs lignes citées dans un même message (`M1 et M4`, `lignes 1, 4`) ;
- un numéro nu `1` à `14` désigne la ligne de métro correspondante ; `T…` désigne le
  tram ; une lettre `A` à `E` ou `RER` + lettre désigne le RER.

Une mention qui n'est pas une ligne (un horaire, un nombre dans une phrase) ne doit pas
être interprétée comme une ligne. En cas de doute, préférer l'absence de ligne détectée.

Une ligne détectée qui **existe** à Paris (métro `1`–`14` dont `3bis` et `7bis`, tram
`T1`–`T13`, RER `A`–`E`) est transmise sous son nom officiel (ex. `1`, `T3a`, `RER A`).

Une ligne détectée qui **n'existe pas** dans la base (par exemple une ligne de bus `38`)
est transmise telle quelle avec le nom normalisé (ex. `38` ou `Bus 38`). L'endpoint la
créera comme ligne personnalisée, exactement comme le fait déjà un utilisateur du site
quand il soumet un report sur une ligne inconnue (voir `POST /api/disruptions` :
`type: 'custom'`, `order: 999`, `stations: [station]`, `isCustom: true`).

### 3.3 Détection de l'arrêt

L'arrêt est cherché parmi les noms d'arrêts parisiens connus de volr.

Tolérance élevée requise :

- casse, accents, ponctuation, tirets, apostrophes ignorés ;
- abréviations courantes et points d'abréviation acceptés ;
- noms partiels acceptés si le mot ou le groupe de mots est distinctif ;
- correspondance par mots-clés dans le désordre tolérée dans la mesure du raisonnable ;
- si plusieurs arrêts correspondent, préférer une correspondance exacte, puis un préfixe,
  puis un sous-ensemble de mots ; si l'ambiguïté persiste, ignorer le message ;

### 3.4 Règles de décision

Le service envoie à volr une intention contenant : `sourceId`, `postedAt`, `station`
(texte de l'arrêt reconnu ou brut), `lines` (liste de noms de lignes, vide si aucune
ligne citée).

- **Aucun arrêt reconnu** → message ignoré (aucune requête vers volr).
- **Aucun mot-clé de report et aucun arrêt reconnu** → message ignoré (bavardage).
- **Arrêt reconnu seul, sans ligne citée** → report publié sur **toutes les lignes qui
  desservent cet arrêt à Paris**, une `Entry` par ligne. (Ex. un arrêt desservi par 5
  lignes produit 5 reports.)
- **Arrêt + une ou plusieurs lignes citées** → un report par ligne citée, uniquement
  pour les lignes qui desservent effectivement cet arrêt.
- **Ligne citée existante mais l'arrêt ne fait pas partie de ses arrêts** → cette ligne
  est ignorée ; si aucune ligne valide ne reste, le message entier est ignoré.
- **Ligne citée inconnue de la base** (ligne de bus, etc.) → elle est créée en ligne
  personnalisée avec cet arrêt, comme un report utilisateur normal.
- **Ligne citée sans aucun arrêt** → message ignoré.
- Un même message ne produit jamais deux reports sur la même ligne.

Le texte brut du message n'est **jamais** envoyé ni stocké dans volr. Seules les
informations structurées (ligne(s), arrêt, horodatage) sont transmises. Le `comment`
du report est vide.

### 3.5 Horodatage

- `postedAt` = date du message Signal (depuis le timestamp Signal converti en ISO 8601
  UTC), transmise à volr.
- L'heure d'import dans l'application est l'heure de réception par volr (`now()`).
  Le report doit rester visible et voter normalement pendant 4 h à partir de son import.

## 4. Endpoint volr : `POST /api/import`

Fichier : `app/api/import/route.ts`. Route privée, non listée dans le middleware i18n
(le middleware exclut déjà `api`).

### 4.1 Authentification et limites

- Header `Authorization: Bearer <token>`, comparé en temps constant avec la variable
  d'environnement `VOLR_IMPORT_TOKEN` (à ajouter à `template.env` et à la config de
  production). Token absent ou faux → `401`.
- `VOLR_IMPORT_TOKEN` doit être généré avec `openssl rand -hex 32` en production.
- L'endpoint **ne doit pas** être soumis aux limites publiques :
  - ne pas appliquer `protectApiRoute` (rate limit 100 req/min par IP), ou l'exempter ;
  - ne pas appeler `rateLimit('submit', …)` (5 reports / 10 min par IP) ni
    `rateLimit('vote', …)`.
  Le serveur d'import a une seule IP et peut envoyer plusieurs reports par minute.

### 4.2 Corps de la requête

JSON validé par Zod :

```json
{
  "sourceId": "group.abc123:1734792000123",
  "postedAt": "2026-12-21T17:20:00.000Z",
  "station": "Châtelet",
  "lines": ["1", "4"]
}
```

| Champ | Type | Règle |
| --- | --- | --- |
| `sourceId` | string | requis, non vide, ≤ 200 caractères |
| `postedAt` | string ISO 8601 | requis, date valide, pas dans un futur lointain |
| `station` | string | requis, trim, ≤ 100 caractères |
| `lines` | string[] | optionnel, défaut `[]` ; chaque ligne trim, ≤ 40 caractères, dédupliquée |

La ville est toujours `Paris` (imposée par l'endpoint, non fournie).

### 4.3 Traitement

Pour chaque couple (message, ligne) :

1. Résoudre les noms avec la logique existante de `POST /api/disruptions` :
   rapprochement insensible à la casse/accents avec les lignes et arrêts de Paris
   (`sameName`), conservation de l'orthographe officielle pour les lignes et arrêts
   existants, normalisation des espaces.
2. Si `lines` est vide : trouver toutes les lignes de Paris dont `stations` contient
   l'arrêt résolu et créer un report pour chacune. Si l'arrêt n'appartient à aucune
   ligne → `422` (rien créé).
3. Si `lines` est fourni :
   - ligne existante et arrêt présent dans ses `stations` → report créé ;
   - ligne existante et arrêt absent de ses `stations` → ligne ignorée ;
   - ligne inconnue → créer une ligne personnalisée (`city: 'Paris'`,
     `name` normalisé, `type: 'custom'`, `order: 999`, `stations: [arrêt]`,
     `isCustom: true`) puis créer le report ;
   - si aucune ligne valide → `422` (rien créé).
4. Création des `Entry` :
   - `city: 'Paris'`, `lineId`, `lineName` (nom officiel ou nom de la ligne custom),
     `station` (nom officiel ou tel quel pour une ligne custom), `comment: ''` ;
   - `createdAt = postedAt` (heure Signal) ;
   - `updatedAt = now()` (heure d'import) — **important** : `updatedAt` est un
     `@updatedAt` Prisma ; il faut s'assurer qu'il vaut bien `now()` et non la valeur
     de `createdAt`. Le filtre `activeReportsFilter()` utilise `updatedAt`, donc le
     report reste visible 4 h après son import, et non 4 h après l'heure Signal.
   - `sourceId` renseigné (voir 4.4).

### 4.4 Déduplication et schéma

Ajouter à `Entry` :

- `sourceId String?` ;
- contrainte d'unicité `@@unique([sourceId, lineId])` (plusieurs reports d'un même
  message sur des lignes différentes sont autorisés ; deux livraisons du même message
  ne créent pas de doublon) ;
- migration Prisma correspondante (les tables existantes ont déjà RLS activé ; pas de
  nouvelle table).

Le traitement doit être idempotent : si `(sourceId, lineId)` existe déjà, ne rien créer
et le compter comme « déjà importé ». Gérer aussi la course entre deux livraisons
simultanées (rattraper l'erreur d'unicité Prisma `P2002` et la traiter comme un doublon).

### 4.5 Réponses

- `201` : `{ "created": <n>, "duplicates": <m>, "entries": [ { "id", "lineName", "station" }, … ] }`
- `200` : tout était déjà importé (idempotent), même forme avec `created: 0`.
- `400` : corps invalide (détail Zod).
- `401` : token absent/faux.
- `422` : données valides mais rien de publiable (arrêt inconnu, aucune ligne valide).
- `500` : erreur interne.

### 4.6 Affichage

Aucun changement d'UI n'est requis. `GET /api/disruptions` trie par `createdAt desc`
(heure Signal) et `EntryCard` affiche `updatedAt` (heure d'import) : c'est le
comportement voulu. Les reports importés sont des reports standard, votables comme les
autres, soumis à la même rétention (`lib/retention.ts`).

## 5. Fichiers concernés dans volr

- `prisma/schema.prisma` + nouvelle migration : `Entry.sourceId`, unicité
  `(sourceId, lineId)`.
- `app/api/import/route.ts` : nouvel endpoint (valider avec Zod, réutiliser la
  résolution de noms de `app/api/disruptions/route.ts` — idéalement extraire cette
  logique dans un helper partagé pour éviter la duplication).
- `template.env` : `VOLR_IMPORT_TOKEN`.
- Documentation déploiement (README) : variable d'environnement et migration à appliquer.

Hors volr : le service d'import (projet séparé, TypeScript/Node de préférence), avec ses
tests unitaires du parseur et de l'appel à l'endpoint.

## 6. Tests attendus

Parseur (service d'import) :

- formats de lignes : `M1`, `métro 1`, `ligne 1`, `la 1`, `L1`, `1`, `RER A`, `A`,
  `T3a`, `3bis`, `bus 38`, plusieurs lignes dans un message ;
- arrêts : accents/casse/ponctuation, `Chatelet` → `Châtelet`, abréviations,
  noms partiels, arrêt inconnu → ignoré ;
- arrêt seul → toutes les lignes desservant l'arrêt ;
- ligne existante + arrêt hors de la ligne → ignoré ;
- ligne de bus inconnue → transmise pour création custom ;
- bavardage sans arrêt → ignoré ;
- message sans texte, autre groupe, commande → ignoré ;
- deux livraisons du même message → un seul import (idempotence).

Endpoint volr :

- token manquant/faux → `401` ;
- plus de 5 reports en 10 min depuis la même IP → tous créés (pas de rate limit) ;
- `lines: []` → une `Entry` par ligne desservant l'arrêt, `comment` vide ;
- `createdAt = postedAt`, `updatedAt ≈ now()` ;
- rejeu du même payload → `200`, `created: 0`, aucun doublon ;
- même `sourceId` avec une autre ligne → nouvelle `Entry` ;
- ligne bus inconnue → ligne custom créée comme via `POST /api/disruptions`.

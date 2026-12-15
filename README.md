# Chroniques d’Avalon — Compagnon d’Exploration

Compagnon web interactif personnel pour l’exploration des lieux, secrets, énigmes à cadrans, statuts et notes de campagne du journal d’exploration de *Tainted Grail*.

---

## Objectif du projet

L’application propose une interface immersive de consultation et de suivi de campagne, conçue pour accompagner les parties sur table sans spoiler involontaire :

- **Exploration guidée des lieux et secrets** : introductions, entrées numérotées, encadrés spéciaux (*Rêve*, *Cauchemar*, *Rêve et Cauchemar*, *Menhir*) et secrets à dévoiler à la demande.
- **Outils de campagne locaux** : suivi de statuts, journal/notes de partie et énigmes à cadrans sauvegardés localement dans le navigateur (`localStorage`).
- **Narration audio intégrée** : lecteur inline (`NarrationPlayer`) synchronisé sur `public/journal-assets/audio/manifest.json` avec contrôle de vitesse (`1×`, `1.15×`, `1.3×`) et atténuation automatique (*ducking*) de la musique d’ambiance pendant la lecture.
- **Architecture 100 % statique en production** : le site final ne dépend d’aucun serveur API ni clé secrète ; les fichiers audio sont pré-générés localement par batch puis versionnés dans le dépôt.

---

## Prérequis et démarrage rapide

- **Node.js** 20+ et **npm**
- **Optionnel (recommandé pour la narration audio)** :
  - `ffmpeg` et `ffprobe` (mastering vocal *dark fantasy*, encodage `.opus` compact et mesure des durées)
  - `edge-tts` (`pip install edge-tts`) uniquement si vous souhaitez tester `--engine=edge` sans clé API

```bash
npm install
npm run dev
```

L’application est accessible en développement sur `http://localhost:3000`.

---

## Scripts disponibles

### Scripts `npm` (`package.json`)

| Commande | Rôle |
| :--- | :--- |
| `npm run dev` | Démarre le serveur de développement Vite sur le port `3000` (`--host=0.0.0.0`). |
| `npm run build` | Compile l’application React/TypeScript et génère le bundle statique dans `dist/`. |
| `npm run preview` | Prévisualise localement le contenu compilé de `dist/`. |
| `npm run lint` | Exécute la vérification stricte des types TypeScript (`tsc --noEmit`). |
| `npm run clean` | Supprime les artefacts `dist` et `server.js`. |
| `npm run generate:narration -- [options]` | Exécute le générateur local de pistes audio (`scripts/generate_narration.mjs`). |

### Scripts utilitaires (`scripts/`)

- `scripts/generate_narration.mjs` : extraction des textes du journal, synthèse vocale par batch, mastering `ffmpeg` et mise à jour du manifeste audio.
- `scripts/extract_journal.mjs` : script d’extraction/structuration des données du journal vers `src/data/`.
- `scripts/upgrade_assets_hd.mjs` : script utilitaire de mise à niveau des ressources visuelles.

---

## Génération de la narration audio (`scripts/generate_narration.mjs`)

Les pistes audio sont générées localement par batch dans `public/journal-assets/audio/` et indexées dans `public/journal-assets/audio/manifest.json`. Chaque piste générée est immédiatement enregistrée dans le manifeste : en cas d’interruption ou de quota atteint, relancer la commande reprend automatiquement là où le batch s’est arrêté.

### Configuration des clés API (jamais commitées)

Copiez `.env.example` vers `.env.local` (ignoré par Git via `.gitignore`) et renseignez uniquement la variable du moteur utilisé :

```env
# Pour --engine=gemini
GEMINI_API_KEY="votre_cle_gemini"

# Pour --engine=chirp3 (ou GOOGLE_CLOUD_API_KEY / GOOGLE_CLOUD_ACCESS_TOKEN)
GOOGLE_CLOUD_TTS_API_KEY="votre_cle_google_cloud_tts"
# GOOGLE_CLOUD_PROJECT="votre_id_projet_gcp" # optionnel

# Pour --engine=gpt4
OPENAI_API_KEY="votre_cle_openai"
```

> Ne commitez jamais `.env.local` ni le dossier temporaire `.tmp/`.

### Options détaillées

| Option | Valeurs / Défaut | Description |
| :--- | :--- | :--- |
| `--engine=<moteur>` | `gemini` \| `chirp3` \| `gpt4` \| `edge`<br>*(défaut : `gemini`)* | Sélectionne le moteur de synthèse vocale (détails ci-dessous). |
| `--model=<id>` | Défaut selon moteur :<br>`gemini-3.8-flash-tts` (`gemini`)<br>`gpt-4o-mini-tts` (`gpt4`) | Permet de choisir un modèle spécifique (ex. `gemini-3.8-flash-lite-tts` sur `gemini`, ou `tts-1-hd` / `tts-1` sur `gpt4`). |
| `--voice=<nom>` | Défaut selon moteur :<br>`Kore` (`gemini`)<br>`fr-FR-Chirp3-HD-Charon` (`chirp3`)<br>`onyx` (`gpt4`)<br>`fr-FR-HenriNeural` (`edge`) | Voix principale (descriptions, introductions, secrets). Sur `chirp3`, un nom court comme `--voice=Algenib` est automatiquement complété en `fr-FR-Chirp3-HD-Algenib`. |
| `--dream-voice=<nom\|same>` | Défaut `gemini` : `Erinome`<br>*(autres moteurs : identique à `--voice`)* | Voix dédiée aux encadrés *Rêve*, *Cauchemar* et *Rêve et Cauchemar*. Passez `--dream-voice=same` pour réutiliser la voix principale partout. |
| `--menhir-voice=<nom\|same>` | Défaut `gemini` : `Gacrux`<br>*(autres moteurs : identique à `--voice`)* | Voix dédiée aux encadrés *Menhir*. Passez `--menhir-voice=same` pour réutiliser la voix principale. |
| `--tone-voice=<ton>:<nom>` | `<ton>` parmi `default`, `reve`, `cauchemar`, `reve_et_cauchemar`, `menhir` | Surcharge fine pour un ton spécifique (option répétable, ex. `--tone-voice=cauchemar:Gacrux`). |
| `--list-voices` | *(flag)* | Affiche les voix disponibles (les voix marquées `★` sont recommandées pour l’ambiance *dark fantasy*) puis quitte. Avec `--engine=chirp3` et une clé valide, interroge l’API en direct. |
| `--sample-voices` | *(flag)* | Génère de courts extraits audio comparatifs dans `.tmp/voice-samples/<engine>/` pour comparer les timbres avant un batch complet. |
| `--voices=<liste>` | `<v1,v2,...>` ou `all` | Cible les voix à générer avec `--sample-voices` (par défaut : uniquement la sélection `★` *dark fantasy* du moteur). |
| `--sample-text=<texte>` | Phrase par défaut sur Cuanacht | Texte personnalisé utilisé lors de `--sample-voices`. |
| `--rate=<val>` | Multiplicateur (`0.92`, `1.0`, `1.1`), `%` (`-8%`), ou mot-clé (`x-slow`, `slow`, `medium`, `fast`) | Ajuste le débit de parole et surcharge le profil par ton (`chirp3` via `audioConfig.speakingRate` : `0.90–0.96×` par défaut ; `edge` via `--rate` : `-6%` à `-12%` ; `gemini`/`gpt-4o-mini-tts` via la consigne de style ; `tts-1*` via `speed`). |
| `--pitch=<val>` | Ex. `-4Hz`, `-2st` | Hauteur de voix pour `edge-tts` (surcharge le profil par ton : `-2Hz` à `-7Hz`). |
| `--pause=<val>` | ms (`450`), `short`, `normal`, `long`, `none` *(défaut : `450`)* | Pause entre paragraphes sur `chirp3` (traduite en `[pause]` en mode `markup`, ou `<break time="450ms"/>` en mode `ssml`). |
| `--ellipsis-pause=<val>` | ms (`280`), `short`, `normal`, `long`, `none` *(défaut : `280`)* | Pause insérée après les points de suspension (`…`) sur `chirp3`. |
| `--chirp-input=<mode>` | `markup` \| `ssml` \| `text` *(défaut : `markup`)* | Format d’entrée envoyé à Chirp 3: HD : `markup` (balises natives `[pause short]` / `[pause]` / `[pause long]`), `ssml` (`<speak><p>...</p><break/></speak>`), ou `text` brut. |
| `--style=<texte>` | Chaîne libre | Remplace la consigne de style *dark fantasy* envoyée à `gemini` et `gpt4`. |
| `--style-append=<texte>` | Chaîne libre | Ajoute une précision au style existant de `gemini` et `gpt4` sans réécrire le prompt de base. |
| `--no-breath` | *(flag)* | Désactive l’insertion automatique des balises `<breath>` sur `gemini-3.8-flash-tts`. |
| `--mode=<mode>` | `narrative` \| `all`<br>*(défaut : `narrative`)* | `narrative` ne lit que la prose narrative en italique (`901` pistes, ~`379 735` caractères). `all` inclut aussi les titres, choix et textes de règles (`~697 800` caractères). |
| `--format=<fmt>` | `opus` \| `mp3` \| `wav`<br>*(défaut : `opus` si `ffmpeg` présent, sinon `wav`)* | Format audio final stocké dans `public/journal-assets/audio/`. `.opus` (32 kbps VBR) offre un excellent compromis taille/qualité pour le dépôt Git. |
| `--master` / `--no-master` | *(défaut : désactivé)* | Active éventuellement un filtrage audio `ffmpeg` (passe-haut `75 Hz`, EQ, compression et `loudnorm`). Désactivé par défaut afin de préserver le timbre naturel des voix. |
| `--only=<filtre>` | `101`, `101:intro`, `101:sec:1`, `secret:1`, `secrets`, `boxes` | Filtre les pistes à traiter sur un lieu précis, une entrée, un secret ou une catégorie. |
| `--limit=<N>` | Nombre entier *(défaut : illimité)* | Plafonne le nombre de nouveaux fichiers générés lors d’une exécution (pratique pour avancer par petits batchs). |
| `--delay=<ms>` | Nombre en ms *(défaut : `1500`)* | Pause entre deux appels API successifs afin d’éviter de saturer les limites par minute (RPM). |
| `--force` | *(flag)* | Régénère les pistes même si un fichier audio existe déjà sur disque ou dans `manifest.json`. |
| `--sync-manifest` | *(flag)* | Reconstruit `public/journal-assets/audio/manifest.json` à partir des fichiers présents sur disque (et sonde leurs durées via `ffprobe`) puis quitte. |
| `--dry-run` | *(flag)* | Affiche le nombre de pistes éligibles, déjà générées, restantes, les réglages de prosodie et un aperçu exact des 3 premiers payloads sans appeler d’API. |
| `-h`, `--help` | *(flag)* | Affiche l’aide en ligne de commande. |

### Moteurs disponibles

1. **`gemini` (défaut)** : utilise le SDK `@google/genai` (`gemini-3.8-flash-tts` ou `gemini-3.8-flash-lite-tts`). Envoie des consignes de jeu théâtrales adaptées au ton de chaque encadré (`default`, `reve`, `cauchemar`, `reve_et_cauchemar`, `menhir`) via `speechMetadata.style` et insère des balises `<breath>` sur `flash-tts` (désactivable via `--no-breath`).
2. **`chirp3`** : appelle l’API REST Google Cloud Text-to-Speech (`v1/text:synthesize`) avec les voix `fr-FR-Chirp3-HD-*` en `LINEAR16`. N’accepte pas de *style prompt* libre, mais gère le débit (`audioConfig.speakingRate`) ainsi que les pauses natives (`markup` par défaut ou `ssml`), avec **1 million de caractères gratuits par mois**.
3. **`gpt4`** : appelle l’API OpenAI (`/v1/audio/speech`, modèle `gpt-4o-mini-tts` par défaut) au format `wav` en transmettant les consignes *dark fantasy* via le champ `instructions` (nécessite une clé API `platform.openai.com`, distincte d’un abonnement ChatGPT).
4. **`edge`** : exécute localement la CLI `edge-tts` sans clé API (voix plus plates/robotiques, pilotées par `--rate` et `--pitch`, utile pour du prototypage rapide hors ligne).

### Prosodie, formatage des textes et réglages fins

Le script extrait les paragraphes depuis `src/data/journalData.js` puis les formate différemment selon le moteur :

- **Pourquoi pas `<prosody rate="slow">` sur Chirp 3: HD ?** Google Cloud documente que les voix *Chirp 3: HD* ignorent la balise SSML `<prosody>`. Le débit officiel est piloté numériquement par **`audioConfig.speakingRate`** (`0.25` à `4.0`, surchargé par `--rate`), et les silences sont gérés par l’un des 3 modes de `--chirp-input` :
  - `markup` *(défaut)* : envoie `input.markup` avec les balises natives Chirp 3: HD : `…` → `… [pause short]` (si `--ellipsis-pause < 350ms`), et saut de paragraphe → `[pause short]` (`< 350ms`), `[pause]` (`350–649ms`), ou `[pause long]` (`>= 650ms`).
  - `ssml` : envoie `input.ssml` avec la sous-partie SSML officiellement supportée par Chirp 3: HD (`<speak><p>…</p><break time="…ms"/></speak>`).
  - `text` : texte brut pur sans aucune balise de pause.
- **Profils par défaut selon le type d’encadré** *(actifs quand `--rate` / `--pitch` ne sont pas forcés)* :

| Ton (`tone`) | Contexte dans le journal | Voix défaut (`gemini`) | `chirp3` (`speakingRate`) | `edge` (`--rate` / `--pitch`) | `gemini` / `gpt4` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `default` | Intros, sections, secrets | `Kore` | `0.96×` | `-6%` / `-3Hz` | Voix féminine posée, sobre et mélancolique |
| `reve` | Encadrés *RÊVE* | `Erinome` | `0.90×` | `-12%` / `-2Hz` | Voix féminine douce, éthérée et onirique |
| `cauchemar` | Encadrés *CAUCHEMAR* | `Erinome` | `0.93×` | `-10%` / `-7Hz` | Voix féminine sombre et tendue, contenue |
| `reve_et_cauchemar` | Encadrés mixtes | `Erinome` | `0.91×` | `-11%` / `-5Hz` | Voix féminine éthérée et troublée |
| `menhir` | Encadrés *MENHIR* | `Gacrux` | `0.90×` | `-12%` / `-6Hz` | Voix féminine mûre, posée et recueillie |

- **Particularité OpenAI (`gpt4`)** : `gpt-4o-mini-tts` ignore le paramètre JSON `speed` — si vous passez `--rate`, le script traduit l’indication de rythme directement dans `instructions` (et n’utilise le champ `speed` que sur les anciens modèles `tts-1` / `tts-1-hd`).
- **Astuce avant un batch** : combinez `--dry-run` pour inspecter exactement les payloads générés (`[rate=...]`, `[pause]`, `<speak>...`, `<breath>`, voix assignée par ton) et `--sample-voices` pour écouter vos réglages dans `.tmp/voice-samples/`.

### Gestion des quotas et reprises

- **Limites temporaires (`HTTP 429` / `503`)** : le script lit le délai API (`RetryInfo.retryDelay`, `retry-after`, `retry-after-ms`) ou applique un *backoff* exponentiel, affiche la cause et l’heure exacte de la prochaine tentative (jusqu’à 4 essais par segment).
- **Quota journalier / crédit épuisé** : le script s’arrête proprement (en affichant l’heure locale estimée de réinitialisation sur Gemini/GCP, ou l’erreur `insufficient_quota` sur OpenAI) tout en conservant chaque piste déjà terminée dans `manifest.json`.
- **Textes longs** : tout passage dépassant la limite de découpage (~`1 800`–`2 000` caractères) est scindé par paragraphes/phrases avant formatage (`markup`, `ssml`, `<breath>`), puis réassemblé sans couture avant l’encodage final.

### Exemples de commandes

```bash
# 1. Lister toutes les voix par moteur
npm run generate:narration -- --list-voices
npm run generate:narration -- --list-voices --engine=chirp3

# 2. Générer avec les voix Gemini par défaut (Kore descriptions, Erinome rêves/cauchemars, Gacrux menhirs)
npm run generate:narration -- --delay=6500 --limit=95

# 3. Personnaliser les voix par rôle ou par ton
npm run generate:narration -- --voice=Kore --dream-voice=Erinome --tone-voice=cauchemar:Gacrux --delay=6500
npm run generate:narration -- --voice=Kore --dream-voice=same --delay=6500

# 4. Inspecter exactement les payloads et la répartition des voix (--dry-run)
npm run generate:narration -- --dry-run
npm run generate:narration -- --only=boxes --dry-run

# 5. Comparer des voix sur de courts extraits (.tmp/voice-samples/)
npm run generate:narration -- --sample-voices --voices=Kore,Erinome,Gacrux,Vindemiatrix --delay=6500

# 6. Resynchroniser manifest.json après ajout ou suppression manuelle de fichiers audio
npm run generate:narration -- --sync-manifest
```

---

## Comment contribuer

1. **Créer une branche dédiée** à partir de la branche principale (`git checkout -b feat/ma-contribution`).
2. **Respecter les règles de sécurité et de dépôt** :
   - Ne jamais commiter de fichier `.env*` (autre que `.env.example`), de clé API ou le dossier temporaire `.tmp/`.
   - Stocker les pistes audio finales uniquement dans `public/journal-assets/audio/` (idéalement en `.opus` 32 kbps) accompagnées du `manifest.json` à jour.
3. **Vérifier avant de soumettre une Pull Request** :
   ```bash
   npm run lint
   npm run build
   ```
   Si vous avez modifié `scripts/generate_narration.mjs`, validez également la syntaxe et un aperçu à blanc :
   ```bash
   node --check scripts/generate_narration.mjs
   npm run generate:narration -- --dry-run
   ```
4. **Décrire clairement la modification** dans la PR (correction de texte/données dans `src/data/`, amélioration UI dans `src/components/`, ajout de pistes audio, etc.).

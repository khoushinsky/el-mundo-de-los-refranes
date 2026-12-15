# El mundo de los refranes

An original pixel-art RPG about an apprentice collecting Spanish sayings across eight regions. Talk to Inés in Pueblo del Alba to choose one of three starter refranes. Watch for conversations in the wild. When someone needs advice, open your purse and offer a saying you’ve collected. A well-chosen saying earns a new one. All three starters can lead to the complete set.

Once the purse holds all 43 sayings, Don Acacio appears at the Castillo del Refranero. Choose from your entire collection to answer at least six of his eight scenarios. The journal lists regional clues, offers practice for learned sayings, and lets you travel back to places you have discovered.

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Move with the arrow keys or WASD. Press **E**, **Enter**, or **Space** to interact, **B** to open the purse, and **Esc** or **P** to pause. Touch devices use the direction pad and **A/B** buttons.

Collection progress, position, equipment, and learning history save automatically in LocalStorage. **Ajustes → Partida** exports or restores a JSON save. Existing players keep sayings they solved in the earlier campaign and choose a starter on return.

Main dialogue, scenarios, and answer previews use bundled voice recordings. Characters use six underlying Spanish voices with individual pacing. **Ajustes → Voces** adjusts playback volume, and **Reproducir diálogos al abrirlos** can turn off automatic lines while keeping speaker buttons available. Browser speech handles unrecorded text when a suitable voice is installed.

## Build and deploy

```sh
npm run build
npm run preview
```

The production build is installable as a PWA and caches the world, corpus, and recorded audio for offline play. Publish this folder as the root of a GitHub repository and select **GitHub Actions** in the Pages publishing settings. The included workflow validates and tests the game and publishes `dist/` for pushes to `main` or manual runs. Relative URLs support repository subpaths. [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)

## Structure and checks

- `src/world` contains the lightweight Canvas 2D engine, original pixel art, map layouts, transitions, and collision.
- `src/game` and `src/ui` contain the collection rules, story, and React interface.
- `src/systems` contains saves, practice encounters, mastery tracking, economy, and audio.
- `src/content` contains the source corpus, collection scenes, and finale.

```sh
npm run validate
python3 scripts/import_wikipedia.py --check
npm test
npx playwright install chromium
npm run test:e2e
```

The optional `scripts/generate-voices.py` development script regenerates the audio using `uv` and FFmpeg. The shipped game plays the included MP3s directly.

## Content attribution

The corpus includes all 41 example headings, the example in Origins, the separately listed similar proverb, and the four variants listed in the source. The adapted corpus is available under CC BY-SA 4.0. Pixel art, characters, maps, stories, and music were created for this game. Font and recorded-voice credits are included with the game. [Attribution and voice credits](public/attribution.txt) · [Wikipedia source revision](https://en.wikipedia.org/w/index.php?title=Spanish_proverbs&oldid=1391025054) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

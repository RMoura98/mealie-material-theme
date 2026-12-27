<p align="center">
  <img src="brand/logo.svg" width="96" alt="">
</p>

<h1 align="center">Mealie Material theme</h1>

<p align="center">
  A Google / Material 3 look for <a href="https://github.com/mealie-recipes/mealie">Mealie</a> v3, plus a few
  quality-of-life extras. It's injected by an nginx front door, so <b>Mealie stays stock</b> and keeps every feature.
</p>

<p align="center">
  <img alt="Mealie v3" src="https://img.shields.io/badge/Mealie-v3.33-E58325?style=flat-square">
  <img alt="Material 3" src="https://img.shields.io/badge/Material-3-0B57D0?style=flat-square">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-444746?style=flat-square"></a>
</p>

> 📱 **Android app:** [mealie-android](https://github.com/RMoura98/mealie-android) is Mealie as an app with
> share-to-import in the background. Its one-time sign-in uses `theme/app-login.html` from this repo.

## Language

Everything the theme adds (bottom bar, rail labels, Create sheet, account card, Tema, the Original switch)
follows Mealie's own interface language: `theme/i18n.js` reads the `i18n_redirected` cookie that Mealie's
language picker sets. English by default, Portuguese when Mealie is set to Português.

## What you get

- **Google look**: Gmail/Drive canvas, white content sheet on desktop, pill search, tonal "Compose" Create button,
  Google Sans (self-hosted).
- **Google Cloud shell on desktop**: centred search, the collapsed menu becomes an icon rail, and the account
  avatar sits top-right (`theme/topbar.js`) with a card for the profile, **Tema** and sign-out.
- **Tema**: Auto · Claro · Escuro · **AMOLED** (pure black), in the account card (`theme/theme-mode.js`,
  drives Mealie's own `vueuse-color-scheme`).
- **Phones**: Material 3 bottom bar (Receitas · Pesquisar · Criar · Planeamento · Compras), full-width layout;
  **Criar** opens a bottom sheet: Link ou vídeo · Foto da receita (AI import, camera or gallery) · Escrever à mão.
- **Side menu**: one icon set (Material Symbols Rounded) and, collapsed on desktop, a Material 3 navigation
  rail with short labels (`theme/nav-icons.js`).
- **Recipes**: "− Serves N +" stepper, quieter ingredient alternatives, whole header photo, tap-to-play videos.
- **Ingredient icons**: a 3D food icon next to every ingredient (`theme/ingredient-icons.js`); the companion
  helper picks them and downloads only the ones used into `theme/food-icons/`.
- **One-tap share import** from the installed web app, and a **Português | Original** switch for translated recipes.

## How it works

An `nginx:alpine` front door sits in front of Mealie:

- `theme/` is served at `/theme/`: `material.css` plus self-hosted Google Sans (so no Google Fonts requests).
- every HTML page gets `<link rel="stylesheet" href="/theme/material.css?v=N">` injected before `</head>`
  (`sub_filter`, with `Accept-Encoding` cleared because Mealie gzips).
- everything else is proxied to Mealie. Timeouts are long and buffering is off, so URL/video imports,
  which stream their progress, work.

The CSS mostly re-points Vuetify's own colour variables (`--v-theme-*`) for light and dark, and
restyles a few stable components (`.v-app-bar`, `.v-navigation-drawer`, `.v-card`, `.v-btn`, `.v-chip`,
dialogs, menus). It never forces sizes or layout, so a Mealie update can't clip content. Set the
matching Mealie colours as well:

```env
THEME_LIGHT_PRIMARY=#0B57D0   THEME_DARK_PRIMARY=#A8C7FA
THEME_LIGHT_ACCENT=#C2E7FF    THEME_DARK_ACCENT=#004A77
THEME_LIGHT_SECONDARY=#444746 THEME_DARK_SECONDARY=#C4C7C5
THEME_LIGHT_SUCCESS=#146C2E   THEME_DARK_SUCCESS=#6DD58C
THEME_LIGHT_INFO=#0B57D0      THEME_DARK_INFO=#A8C7FA
THEME_LIGHT_WARNING=#B26A00   THEME_DARK_WARNING=#FFB951
THEME_LIGHT_ERROR=#B3261E     THEME_DARK_ERROR=#F2B8B5
```

## Compose

```yaml
services:
  mealie:                      # the front door keeps the name your proxy/tunnel already uses
    image: nginx:alpine
    read_only: true
    tmpfs: [/var/cache/nginx, /var/run, /tmp]
    ports: ["9925:9000"]
    volumes:
      - ./front/front.conf:/etc/nginx/conf.d/default.conf:ro
      - ./front/theme:/theme:ro
    depends_on: [mealie-app]
  mealie-app:
    image: ghcr.io/mealie-recipes/mealie:latest
    # ... your usual Mealie config, plus the THEME_* variables above
```

`front.conf` points at `http://mealie-app:9000` through Docker's resolver, so recreating Mealie never
leaves nginx with a stale IP.

## Editing

- Bump `?v=` in `front.conf` after changing `material.css`, then `docker restart mealie` (the front door).
  The CSS is served `no-cache`, so phones pick it up without reinstalling the PWA.
- A browser that loaded Mealie before the `THEME_*` change may still show the old accent colour
  until a hard refresh. Mealie caches the theme client-side.
- After a Mealie update, check the recipe page: Mealie renames internal classes now and then
  (Vuetify 2 → 3 → 4). Prefer class names like `.recipe-step-title` over scoped `data-v-*` hashes.

## One-tap import from the share menu

`theme/share-import.js` (also injected into every page) presses Mealie's "Create" button when the page
was opened by the installed web app's share target (`/r/create/url?recipe_import_url=…` or
`recipe_import_text=…`). Share a TikTok, Instagram, YouTube or website link to the installed Mealie
app and it imports without another tap. It claims each share once per tab, because Mealie redirects
`/r/create/url` to `/g/<group>/r/create/url` and would otherwise submit twice.

## "Português | Original" switch

`theme/original-toggle.js` adds a segmented button above a recipe's ingredients and steps when the recipe
has `extras.mealie_chef_original` (JSON written by the companion post-import helper before it translates a
recipe). "Original" hides Mealie's ingredients/instructions row and shows a clone of it with only the
words swapped (by position for ingredients and steps, by matching text for group titles and notes), so both
views look identical. The header title/description are swapped in place and re-applied on re-render.
Remembered per browser.

## Desktop shell

At ≥960 px the page content is a white rounded sheet on the canvas (Google Cloud / Drive / Gmail),
the top-bar search pill is wide and centred, recipe/step cards are flat tonal tiles, and the logo is
28 px. Phones stay full-bleed with the bottom bar. Recipe pages open in **Original** by default
(`ody-recipe-lang-v2` in localStorage remembers a switch to Português).

## Phone bottom bar, logo, videos

- `theme/bottom-nav.js`: a Material 3 navigation bar under 600 px (Receitas, Pesquisar, Criar,
  Planeamento, Compras), attached inside `.v-application` so it inherits the theme tokens. It navigates
  with pushState + popstate (Vue Router follows), and "Pesquisar" opens Mealie's "/" search.
- `brand/logo.svg`: Google-style bowl icon, wired through Mealie's own `BRANDING_LOGO_PATH`
  (mount `./front/brand:/branding:ro`, `BRANDING_LOGO_PATH=/branding/logo.svg`): top bar, login, favicon.
- Embedded TikTok/Reels/Shorts players get a 9:16 frame (16:9 for normal YouTube), behind a tap-to-play
  facade (`theme/video-facade.js`): the recipe photo + play button, and the player only loads on tap.
  TikTok's player sizes itself once at load, and Mealie's notes start in a tiny container, so loading it
  eagerly drew the video small in a corner. Also keeps TikTok (and its cookie prompt) off page load.

## Search pop-up and theme caching

The "/" search dialog gets a white sheet and a pill field instead of Mealie's primary-coloured toolbar.
Mealie serves `/api/app/about/theme` with `max-age=604800`, so browsers kept an old palette for a week;
`front.conf` overrides that with `no-cache`, and `original-toggle.js` re-fetches it once with
`cache: 'reload'` so browsers that already cached it recover by themselves.

## Notes on specific overrides

- Recipe header photo uses `object-fit: contain` on a soft grey backdrop. Video imports (TikTok, Reels,
  Shorts) have portrait thumbnails, and the default cover crop showed a torso instead of the dish.
- Mealie draws the "As written" / "Serves N" pills as dark `bg-secondary-darken-1` cards; they get
  a tonal grey pill here.
- The header photo selector (`.d-flex.justify-end.flex-wrap.align-stretch > .v-img`) covers both the
  desktop and the phone layout.
- Ingredients with no amount are wrapped in `.text-bold` by Mealie; they're set to regular weight,
  because a column of bold lines read like headings on phones.

## Licences

- `theme/material.css`, `front.conf`: MIT.
- Google Sans: SIL Open Font License 1.1, see `theme/fonts/OFL.txt`.
- Ingredient icons: [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT.
- Menu icons: [Material Symbols](https://github.com/google/material-design-icons) by Google, Apache 2.0.

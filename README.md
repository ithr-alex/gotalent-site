# GoTalent.agency

Static website for [GoTalent.agency](https://gotalent.agency/), hosted via GitHub Pages on the custom domain defined in `CNAME`.

## Structure

- `index.html` — Landing page (hero, services, testimonials, interactive Limassol map, service details modal, Schema.org JSON-LD)
- `privacy.html` — GDPR privacy policy page
- `style.css` — Custom CSS rules (navbar pill, hero background, cards, map overlays, modal backdrop)
- `script.js` — Mobile navigation toggle, accessible service details modal, and SVG/OpenStreetMap map controls
- `tailwind.config.js`, `tailwind.input.css`, `tailwind.min.css` — Tailwind CSS v3 configuration, source entry, and precompiled minified stylesheet
- `fonts/` — Self-hosted Inter variable font subsets (`inter-latin.woff2`, `inter-latin-ext.woff2`)
- `CNAME`, `robots.txt`, `sitemap.xml`, `site.webmanifest` — GitHub Pages domain, crawler, and web app manifest files
- Static assets — Hero (`hero-bg.webp`), social preview (`og-preview.jpg`), service illustrations (`service-*.webp`), testimonial avatars (`avatar-*.jpg`), and favicons/app icons (`favicon.*`, `apple-touch-icon.png`, `icon-*.png`, `gotalent-logo.png`)

## Local Development

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Rebuilding Tailwind CSS

Tailwind styles are precompiled into `tailwind.min.css` (no runtime CDN script). If you add or change Tailwind utility classes in `index.html`, `privacy.html`, or `script.js`, rebuild the stylesheet with:

```bash
npx -y tailwindcss@3.4.17 -c tailwind.config.js -i tailwind.input.css -o tailwind.min.css --minify
```

## Deployment

Changes pushed to `main` are served directly as static files by GitHub Pages using `CNAME` (`gotalent.agency`). When updating `tailwind.min.css`, `style.css`, or `script.js`, bump their `?v=` query parameters in `index.html` and `privacy.html` to bust browser caches.

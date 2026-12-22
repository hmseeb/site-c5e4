# Foundry Financial — preview site

Temporary, conversion-focused preview for Foundry Financial (life insurance,
Pleasant Grove, Utah). Vanilla HTML/CSS/JS — `index.html` is the entry point.

- The whole preview is `noindex, nofollow` (meta robots + `robots.txt`).
- Single primary action throughout: **Request a quote** → the inquiry form at `#quote`.
- The form posts to LeadrVision (plain POST works without JavaScript; a `fetch()`
  submission to the same URL shows the confirmation inline).
- Coverage described: mortgage protection, term life insurance, indexed universal
  life (IUL) / permanent life insurance, final expense coverage.
- Hours: Monday–Friday, 9:00 a.m. – 5:30 p.m.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page |
| `styles.css` | Design system and layout |
| `main.js` | Sticky header, form validation, submission + confirmation |
| `robots.txt` | Disallows all crawling |
| `favicon.ico` / `favicon.png` / `apple-touch-icon.png` | Favicon placeholders |

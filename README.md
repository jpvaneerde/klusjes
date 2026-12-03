# klusjes

Kleine webklusjes als statische pagina's. Alles draait in de browser; bestanden worden niet geüpload.

## Uitrol
GitHub Actions bouwt `ghcr.io/jpvaneerde/klusjes` bij elke push naar `main`.
De manifests staan in `jpvaneerde/argocd` (`apps/klusjes`), adres: https://klusjes.intherapy.eu

Na een nieuwe build: `kubectl -n klusjes rollout restart deployment/klusjes`

## Nieuwe klus toevoegen
Maak `src/<naam>/` met:
- `job.json`: `{ "titel": "...", "uitleg": "..." }`
- `page.html`: de pagina, met `<script>/*APP*/</script>` onderaan
- `app.js`: de code

Push naar `main`; de tegel op de startpagina verschijnt na de build en een herstart van de deployment.

## Lokaal testen
    npm ci && npm run build
    python3 -m http.server -d dist 8000

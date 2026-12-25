# RideWise Provider Brand Assets Inventory

All generic SVG approximations and placeholder tiles have been replaced with genuine official provider logos sourced from official provider websites and Wikimedia Commons corporate brand archives.

| Provider | Asset Paths | Original Source URL | Format | Verification Date | Usage & Compliance Notes |
| --- | --- | --- | --- | --- | --- |
| **Uber** | `assets/providers/uber.svg`<br>`apps/web/public/assets/providers/uber.svg`<br>`apps/mobile/assets/providers/uber.png` (4x lossless render from SVG) | `https://commons.wikimedia.org/wiki/File:Uber_logo_2018.svg` (archived 2018 official corporate wordmark; official portal: `https://www.uber.com/newsroom/media-assets/`) | SVG (source) & PNG (mobile) | 2026-12-25 | Solid black (`#010202`) wordmark displayed unmodified on clean light pill container (`bg-white`) with preserved aspect ratio (`926.906 x 321.777`), `alt="Uber official logo"`. No co-branding, stretching, or endorsement implied. Direct scrape of `uber.com/brand/` returned HTTP 406 to scripted clients; official 2018 corporate SVG wordmark retrieved cleanly via Wikimedia Commons API. |
| **Ola** | `assets/providers/ola.svg`<br>`apps/web/public/assets/providers/ola.svg`<br>`apps/mobile/assets/providers/ola.png` (4x lossless render from SVG) | `https://assets.olacabs.com/ola-prod-website/OLA.svg` (referenced live on `https://www.olacabs.com/`) | SVG (source) & PNG (mobile) | 2026-12-25 | Official Ola SVG wordmark (`52 x 32`), rendered inside a high-contrast white badge (`bg-white`) to remain legible in both light and dark modes with original proportions preserved, `alt="Ola official logo"`. |
| **Rapido** | `assets/providers/rapido.svg`<br>`apps/web/public/assets/providers/rapido.svg`<br>`apps/mobile/assets/providers/rapido.png` (4x lossless render from SVG) | `https://www.rapido.bike/images/NewLogo.svg` (referenced live on `https://www.rapido.bike/`) | SVG (source) & PNG (mobile) | 2026-12-25 | Official Rapido pill wordmark (`#F8CB19` background + `#010101` wordmark, `76 x 32`), preserved unmodified with `object-contain` / `resizeMode="contain"`, `alt="Rapido official logo"`. |

## Trademark & Display Rules Enforced in Code

1. **No AI-generated or manually recreated logos**: All three brand assets come directly from verified vector artwork.
2. **Aspect ratio preservation**: Web (`ProviderLogo.tsx`) uses `object-contain` with explicit container padding; Android (`ProviderBadge.tsx`) uses `resizeMode="contain"`.
3. **Neutral disclaimer**: Displayed logos identify the destination provider for comparison and official handoff only; RideWise explicitly states in both UI and `BookingRedirectService` disclaimers that final fares, availability, and confirmation belong exclusively to the provider.

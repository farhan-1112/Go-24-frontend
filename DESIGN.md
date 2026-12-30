# Go-24 Public Landing Design Tokens & Assets

The public landing page (`/`) uses a **scoped `landing` token group** in [tailwind.config.js](file:///c:/Users/Farhan%20Pasha/OneDrive/Documents/mini%20project/frontend/tailwind.config.js) so authenticated Citizen, Officer, and Admin portals keep their existing visual palette unchanged.

## 1. Color Palette (WCAG AA Compliant)

| Token | Hex | Role |
|---|---|---|
| `landing-navy` | `#0F2A5C` | Display headings, outlined action text, Sign Up button |
| `landing-navy-hover` | `#091E4B` | Sign Up hover state |
| `landing-green` | `#01875B` | Primary CTA buttons, hero accent word, active nav underline |
| `landing-green-hover` | `#016E4A` | Primary CTA hover state |
| `landing-dark` | `#0D2B47` | CTA banner surface and public footer background |
| `landing-band` | `#F5FAFD` | Public statistics band card fill |
| `landing-card` | `#F7F9FA` | Category card surface |
| `landing-border` | `#E2E8F0` | Card border |
| `landing-divider` | `#DCEEF7` | Statistics column divider |
| `landing-muted` | `#475569` | Body & secondary text on light surfaces |
| `landing-star` | `#F7B307` | Feedback rating star icon only |
| `landing-step-blue` | `#057DB6` | How It Works — Step 1 badge |
| `landing-step-green` | `#218654` | How It Works — Step 2 badge |
| `landing-step-orange` | `#B85000` | How It Works — Step 3 badge |
| `landing-step-purple` | `#7846B7` | How It Works — Step 4 badge |
| `landing-step-emerald` | `#238648` | How It Works — Step 5 badge |

## 2. Typography & Responsive Layout

- **Fonts**: `Space Grotesk` (display headings), `Geist` / `Inter` (body UI), and `Noto Sans Kannada` (Kannada fallback).
- **Breakpoints**: Public navigation collapses into a keyboard-trapped mobile/tablet drawer below `lg` (`1024px`) so longer Kannada labels remain single-line without horizontal overflow at `768px`.

## 3. Landing Photography Slots (`frontend/src/assets/landing/`)

Until an asset is supplied for any custom slot, placeholder fallbacks live in [LandingMedia.jsx](file:///c:/Users/Farhan%20Pasha/OneDrive/Documents/mini%20project/frontend/src/assets/landing/LandingMedia.jsx). Both active slots now use optimized WebP photography:

| Slot Constant | Asset File | Dimensions | Status / Budget |
|---|---|---|---|
| `HERO_IMAGE_SRC` | `frontend/src/assets/landing/hero-mysuru.webp` | `1045 x 846` px | Active (`~123 KB` WebP) |
| `CTA_BANNER_IMAGE_SRC` | `frontend/src/assets/landing/cta-banner-mysuru.webp` | `1200 x 400` px (3:1) | Active (`~78 KB` WebP) |

Import each WebP asset inside `LandingMedia.jsx` and assign its exported constant.

## 4. Brand Logo

- Shared `<Logo />` lives at [Logo.jsx](file:///c:/Users/Farhan%20Pasha/OneDrive/Documents/mini%20project/frontend/src/components/brand/Logo.jsx), wrapping `/go24-logo.webp` (`width` & `height` explicit).
- On dark surfaces (`tone="onDark"`), it renders inside a clean white surface pill (`bg-white px-2.5 py-1 rounded-lg`) to preserve original navy wordmark colors and contrast.

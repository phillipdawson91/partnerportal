# Design handover

## Source of truth
Use `src/styles.css` for implemented tokens/type/motion, `src/components/ui/` for controls, `src/components/portal/` for portal patterns and `src/routes/` for actual layouts. The original uploaded brand guidelines PDF is included unchanged. No Figma file exists in the supplied source.

## Brand palette and typography
- Primary Light Green #06AF6E; hover Shade Green #069B63.
- Charcoal #2E2E2E for text/sidebar; Off-white #F0F2F5 background.
- Accents Electric Blue #0CEFF6, Pink #FF4EDB, Gold #D4AF37. No navy.
- Only approved gradients: green to electric blue; charcoal to pink.
- Century Gothic, with TeX Gyre Adventor, Questrial, Arial fallback. Questrial currently loads via a Google Fonts link; licensed Century Gothic font files are not bundled.
- Target type scale 32/24/18/15/13px, 8px spacing rhythm, base radius 16px, hairline borders, soft shadows and tabular figures. Current JSX/CSS is the exact implemented design, not a promise every element uses this scale.
- Premium Apple Fitness/Google Pixel influence: whitespace, one focal point per screen, restrained motion, no clutter. Green for complete, grey for locked, magenta only unlocks/campaigns. Prefer monochrome line icons.
- Plain English and short sentences. No em dashes. Use established product/connection names.

## Home progress visual
`src/components/portal/Rings.tsx` retains its original filename but now renders one layered Yavrio logo using `/logo-mark.png`, not circles. Three nested bands: outer Refer green, middle Activate electric blue, inner Grow gold. Each fills independently bottom-to-top with its own percentage and figures beside it. Preserve the real mark, separation and proportional framing. The activation token is deepened from the electric accent for contrast on white. Respect reduced motion.

## Layouts and controls
Desktop charcoal sidebar, shared header and constrained content. Internal-route active logic is exact path or child path; external referral item never active. Phone bottom bar and safe-area spacing, referral cards instead of a wide table, chat above navigation. Journey rows expand on tap, show untruncated mission/detail and support more than one open row. Use existing Button, Sheet, Dialog, Tabs, Table and other UI components rather than introducing a second design system.

Home: logo focal point, next action, compact streak/Bips/manager/news. Bip Rewards: jar/progress, missions and reward catalogue. Reports: scannable figures and charts. Staff tools: practical partner list/tables, threads and editors. Avoid adding marketing screens.

## Assets included
- `public/logo-dark.png`, `logo-light.png`, `logo-mark.png`: real Yavrio logo assets.
- `public/favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`: site/home-screen imagery.
- `public/resources/{sales,demo,guide,pricing,brand}.jpg`: resource thumbnails.
- `handover/original-brand-files/Finalised_Brand_Identity_Guidelines_1_1.pdf`: original brand guide.
- `handover/original-brand-files/image.png`: original supplied green-logo reference.
- `src/components/portal/badge.ts`: downloadable achievement image generator.

No new visual designs or screenshots were generated for this export; these files preserve existing implemented and supplied designs. The removed Lovable site badge is a hosting setting, not a source component, and that setting is not transferable by ZIP.

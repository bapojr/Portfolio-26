# Portfolio-26 typography

Manrope is the primary typeface for headings, reading text, navigation, buttons and captions. The self-hosted variable font comes from the [official Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/manrope). Keep its [SIL Open Font License](fonts/manrope-OFL.txt) with the binary. Use `--font-brand` or `--font-sans` for portfolio text. Use the existing `--font-mono` only for ruler numbers, frame labels, coordinates, selection dimensions, and technical interface properties.

The reusable tokens are in [typography.css](assets/typography.css). The desktop sizes below are starting ranges. Responsive tokens scale down for smaller screens. The home hero uses a measured fit so its 135px desktop reference can shrink on narrower viewports.

| Role | Desktop size | Weight |
| --- | --- | --- |
| Home hero name | 135px | 700 |
| Case study hero | 56–72px | 700 |
| Page title | 48–56px | 700 |
| Impact metric | 48–64px | 700 |
| Section heading | 32–40px | 600–700 |
| Project card title | 24–32px | 600 |
| Subheading | 20–24px | 600 |
| Hero introduction | 26px | 400–500 |
| Case study body | 17–18px | 400 |
| Navigation and buttons | 14–16px | 600 |
| Caption | 12–14px | 400–500 |

Use `--type-leading-reading` (1.65) and `--type-reading-width` (70ch) as long-form defaults. The existing floating controls use Manrope at their established component sizes.

Use `--type-tracking-home-hero` for the homepage name and `--type-tracking-hero-intro` for its supporting paragraph. The name and introduction use measured canvas selection frames. Add future selectable objects with a unique `data-canvas-layer` value and an accessible `data-layer-label`.

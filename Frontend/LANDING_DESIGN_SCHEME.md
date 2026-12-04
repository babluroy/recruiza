# RecruitAI Landing Website — Design Scheme & Rules

This design specification is extracted from the `Frontend` application (`tailwind.config.js`, `src/index.css`, `index.html`, and shared UI components) so the landing website shares the exact visual identity, color tokens, typography, and component geometry of the product.

---

## 1. Brand & Visual Direction

- **Theme Name:** Modern Editorial Talent Bureau — *High-Trust Pine & Warm Stone*
- **Brand Name:** `RecruitAI` (or `AI HR Recruiter`)
- **Brand Mark:** `Bot` icon from `lucide-react` inside a `bg-primary text-primary-foreground rounded-md` badge (auth/compact) or `bg-primary/10 border border-primary/20 text-primary rounded-xl` badge (public header).
- **Visual Character:** Editorial, crisp, restrained, and high-trust. Relies on `1px` hairline borders, high-contrast obsidian/chalk neutrals, and deep botanical pine accents rather than flashy gradients or heavy drop shadows.
- **Default Mode:** Light mode by default, with full `.dark` class support (`localStorage` key: `linear-theme`).

---

## 2. Color System

### Semantic CSS Variables (`src/index.css`)

```css
:root {
  /* Light Mode — Porcelain Alabaster & Deep Pine */
  --background: 210 14% 98%;          /* #F8F9FA - Page canvas */
  --foreground: 216 28% 7%;           /* #0D1117 - Ink Obsidian */

  --card: 0 0% 100%;                  /* #FFFFFF - Warm Chalk */
  --card-foreground: 216 28% 7%;      /* #0D1117 */

  --popover: 0 0% 100%;               /* #FFFFFF */
  --popover-foreground: 216 28% 7%;  /* #0D1117 */

  --primary: 169 70% 18%;             /* #0C3E35 - Deep Pine */
  --primary-foreground: 0 0% 100%;    /* #FFFFFF */

  --secondary: 160 10% 95%;           /* #F0F3F2 - Soft Warm Stone */
  --secondary-foreground: 216 28% 7%; /* #0D1117 */

  --muted: 160 10% 95%;               /* #F0F3F2 */
  --muted-foreground: 156 12% 35%;    /* #4D5E57 - Muted Patina */

  --accent: 160 10% 95%;              /* #F0F3F2 */
  --accent-foreground: 216 28% 7%;    /* #0D1117 */

  --destructive: 0 75% 48%;           /* #D62828 */
  --destructive-foreground: 0 0% 100%;

  --border: 160 8% 89%;               /* #E2E6E4 - Hairline border */
  --input: 160 8% 89%;                /* #E2E6E4 */
  --ring: 169 70% 18%;                /* #0C3E35 */

  --radius: 0.5rem;                   /* 8px */
}

.dark {
  /* Dark Mode — Forest Obsidian & Pine Bright */
  --background: 167 33% 5%;           /* #091210 - Deep Forest Slate */
  --foreground: 150 7% 96%;           /* #F3F5F4 - Chalk White */

  --card: 165 27% 9%;                 /* #101C19 */
  --card-foreground: 150 7% 96%;      /* #F3F5F4 */

  --popover: 165 27% 9%;              /* #101C19 */
  --popover-foreground: 150 7% 96%;   /* #F3F5F4 */

  --primary: 166 65% 42%;             /* #24B091 - Pine Bright */
  --primary-foreground: 167 33% 5%;   /* #091210 */

  --secondary: 164 27% 12%;           /* #162723 */
  --secondary-foreground: 150 7% 96%;

  --muted: 164 27% 12%;               /* #162723 */
  --muted-foreground: 162 11% 58%;    /* #889E97 */

  --accent: 164 27% 12%;              /* #162723 */
  --accent-foreground: 150 7% 96%;

  --destructive: 0 75% 58%;           /* #F85149 */
  --destructive-foreground: 0 0% 100%;

  --border: 165 22% 16%;              /* #1F332E */
  --input: 165 22% 16%;               /* #1F332E */
  --ring: 166 65% 42%;                /* #24B091 */
}
```

### Extended Pine Scale (`tailwind.config.js`)

Use the `pine` scale for subtle highlights, illustration accents, and tinted backgrounds:

| Token | Hex |
| :--- | :--- |
| `pine-50` | `#f0fdf9` |
| `pine-100` | `#ccfbef` |
| `pine-200` | `#9bf5de` |
| `pine-300` | `#5de5c7` |
| `pine-400` | `#2bccab` |
| `pine-500` | `#14b092` |
| `pine-600` | `#0c8c75` |
| `pine-700` | `#0d6e5d` |
| `pine-800` | `#0c574b` |
| `pine-900` | `#0c3e35` |
| `pine-950` | `#052620` |

### Semantic Status Colors

- **Success / Live / AI Accepted:** `#0C8C75` / `emerald-600` (`bg-emerald-50 text-emerald-800 border-emerald-600/20` in light; `dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40` in dark)
- **Warning / Review Needed:** `#B45309` / `amber-600` (`bg-amber-50 text-amber-800 border-amber-600/25` in light; `dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40` in dark)
- **Danger / Rejected:** `#D62828` / `rose-500` (`bg-rose-50 text-rose-700 border-rose-500/20` in light; `dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40` in dark)

---

## 3. Typography

### Font Families

Load from Google Fonts (`index.html`):
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
```

- **Display / Headings (`font-display`):** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- **Body / UI (`font-sans`):** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`

### Type Rules

- **Base body:** `15px` (`0.9375rem`), `line-height: 1.5`, antialiased, with OpenType features:
  ```css
  font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  ```
- **Hero Headline (`h1`):** `font-display font-extrabold tracking-tight text-foreground` (`text-3xl sm:text-4xl lg:text-5xl` on landing hero).
- **Section / Card Titles:** `font-display font-semibold tracking-tight text-foreground`.
- **Muted / Supporting Copy:** `text-muted-foreground leading-relaxed`.
- **Numbers, Metrics & Percentages:** Always pair with `font-display font-bold tabular-nums`.

---

## 4. Layout, Spacing, Radius & Elevation

### Container & Grid
- **Max Content Width:** `max-w-[1400px] mx-auto` (matches `tailwind.config.js` `2xl: "1400px"` and `PublicJobApplyPage.tsx`).
- **Responsive Horizontal Padding:** `px-4 sm:px-6 lg:px-10`.
- **Sticky Navigation Bar:**
  ```tsx
  className="w-full h-16 bg-card/90 backdrop-blur-md border-b border-border sticky top-0 z-40"
  ```
- **Hero Section Surface:** Use a subtle vertical wash rather than saturated gradients:
  ```tsx
  className="w-full bg-gradient-to-b from-muted/50 via-muted/20 to-transparent border-b border-border/60"
  ```

### Border Radius (`--radius: 0.5rem` = `8px`)
- **Cards & Panels:** `rounded-lg` (`8px`)
- **Standard Buttons & Inputs:** `rounded-md` (`6px`)
- **Prominent Public CTAs, Feature Pills & Icon Containers:** `rounded-xl` (`12px`)
- **Eyebrow Tags & Status Badges:** `rounded-full`

### Borders & Shadows
- **Border-first hierarchy:** Always use `border border-border` (`1px` hairline) on cards, metric grids, and sections.
- **Shadow Tokens (`tailwind.config.js`):**
  - `shadow-subtle`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
  - `shadow-card`: `0 1px 3px 0 rgba(0, 0, 0, 0.07), 0 1px 2px -1px rgba(0, 0, 0, 0.05)`
  - `shadow-elevated`: `0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.05)`
  - `shadow-popover`: `0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.04)`

---

## 5. Component Patterns

### Buttons
- **Primary CTA:** `bg-primary text-primary-foreground hover:bg-primary/95 rounded-xl` (`h-11 px-6 text-sm sm:text-base font-semibold`)
- **Secondary CTA (Outline):** `border border-border bg-card text-foreground hover:bg-muted rounded-xl`
- **Ghost / Utility (e.g., Theme Toggle):** `text-muted-foreground hover:text-foreground hover:bg-muted`
- **Focus State:** `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background`

### Eyebrow / Status Badges
- **Live Indicator Pill:**
  ```tsx
  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
    Autonomous AI Screening
  </span>
  ```
- **Neutral Tag Pill:**
  ```tsx
  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
    Label
  </span>
  ```

### Unified Metric / Feature Strip
Group KPIs, trust metrics, or workflow steps inside a single bordered card divided by hairline rules:
```tsx
<div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border bg-card border border-border rounded-lg shadow-xs overflow-hidden">
  {/* Each cell: p-5 sm:p-6 */}
</div>
```

### Feature Cards
```tsx
<div className="rounded-lg border border-border bg-card text-card-foreground p-5 sm:p-6 shadow-subtle">
  {/* Icon in w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary */}
  {/* Title: font-display font-semibold text-base sm:text-lg tracking-tight */}
  {/* Body: text-sm text-muted-foreground leading-relaxed */}
</div>
```

### Iconography
- Use **`lucide-react`** exclusively for UI icons (`w-3.5 h-3.5` inside buttons/chips, `w-4 h-4` to `w-5 h-5` inside headers and cards).

---

## 6. Do & Don't Checklist for the Landing Page

- **DO** use `#F8F9FA` (`bg-background`) with `#FFFFFF` (`bg-card`) surfaces separated by `1px` `#E2E6E4` (`border-border`) hairlines.
- **DO** reserve `#0C3E35` (`bg-primary`, `#24B091` in dark mode) for primary CTAs, brand marks, and key active highlights.
- **DO** pair `Plus Jakarta Sans` (`font-display`) for headings/KPIs with `Inter` (`font-sans`) for body copy.
- **DO** include a `Sun` / `Moon` theme toggle in the top navigation bar supporting `.dark` mode.
- **DON'T** use purple/blue neon SaaS gradients, glassmorphic dark blobs, or heavy multi-layered drop shadows.
- **DON'T** mix inconsistent border radii (stick to `rounded-md` / `rounded-lg` / `rounded-xl` / `rounded-full` by element role).

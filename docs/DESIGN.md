# BriefReady — Design Specification (Stitch MCP)

Generated from Stitch MCP project **BriefReady** (`projects/10378772009466812614`, design system `assets/0d848677b6b14e5dae7147ebde2e00ff`) aligned with SPEC Section 9.

## 1. Stitch Screens Created
1. **Screen 1 — Workspace, empty input (`DESKTOP`)**: `projects/10378772009466812614/screens/08be8de3e73a47e0af3eb82e0dcdb688` (`BriefReady — Client Request Input`)
2. **Screen 2 — Results on desktop, two panels (`DESKTOP`)**: `projects/10378772009466812614/screens/7644055df4a04873bbf7799678af2a57` (`BriefReady — Results Workspace`)
3. **Screen 3 — Results on mobile with tabs (`MOBILE`)**: `projects/10378772009466812614/screens/ff1c774554c042ef804ccfebee5c7328` (`BriefReady — Results (Mobile)`)
4. **Screen 4 — Loading & "Waking server" state (`DESKTOP`)**: `projects/10378772009466812614/screens/0feea77ec1564217b347ef81e6d442f1` (`BriefReady — Loading & Waking Server`)
5. **Screen 5 — Notice banner & Error state (`DESKTOP`)**: `projects/10378772009466812614/screens/8ef4f53805bf41b8b7b05afd843bc8a2` (`BriefReady — Notice Banner & Error State`)

## 2. Aesthetic Direction
- **Tone**: Calm, structured, corporate-minimal productivity workspace. Zero decorative illustrations.
- **Clarity over decoration**: Low-contrast outlines (`1px solid #E2E8F0`), crisp white cards on a cool light canvas, generous whitespace, and clear semantic status badges (always paired with icon + text, never colour alone).

## 3. Colour Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-canvas` | `#F7F8FA` | Main page background |
| `--color-surface` | `#FFFFFF` | Card containers, header, inputs |
| `--color-surface-subtle` | `#F8FAFC` | Secondary surface / skeleton / footer subtle fills |
| `--color-border` | `#E2E8F0` | 1px card borders, input borders, dividers |
| `--color-primary` | `#1F4E8C` | Primary CTA buttons, active tab underline, focus ring |
| `--color-primary-hover` | `#173D6E` | Hover state for primary buttons |
| `--color-ink` | `#1C2430` | Primary body & heading text |
| `--color-muted` | `#5B6676` | Secondary text, helper copy, metadata |
| `--color-confirmed-fg` | `#15803D` | Confirmed text & check icon |
| `--color-confirmed-bg` | `#DCFCE7` | Confirmed chip & inline highlight background |
| `--color-unclear-fg` | `#B45309` | Unclear / waking / notice text & alert icon |
| `--color-unclear-bg` | `#FEF3C7` | Unclear / waking / notice badge & highlight background |
| `--color-missing-fg` | `#B91C1C` | Missing / error / unreachable text & icon |
| `--color-missing-bg` | `#FEE2E2` | Missing / error / unreachable badge & alert background |

## 4. Typography
- **Font Family**: `'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Scale**:
  - `headline-lg`: `32px / 40px`, `600`, `-0.02em` (`24px / 32px` on mobile)
  - `headline-sm`: `20px / 28px`, `600`, `-0.01em`
  - `title-md`: `16px / 24px`, `600`
  - `body-lg` (base): `16px / 24px`, `400`
  - `body-md`: `14px / 20px`, `400`
  - `body-sm`: `13px / 18px`, `400`
  - `label-lg`: `14px / 20px`, `500`
  - `label-md`: `12px / 16px`, `500`
  - `label-sm`: `11px / 14px`, `600`

## 5. Spacing, Radii & Elevation
- **Container Max Width**: `1200px` (`max-w-6xl` / `max-w-3xl` for centered input/loading states)
- **Breakpoints**:
  - Desktop (`>= 1024px`): two-panel split (`40%` Original Request / `60%` Tabbed Workspace) with `24px` (`1.5rem`) gutter
  - Mobile (`< 1024px`): single-column stack with horizontally scrollable 5-tab bar (`Original`, `Review`, `Brief`, `Checklist`, `Questions`)
- **Spacing Rhythm**: `4px` (`xs`), `8px` (`sm`), `16px` (`md`), `24px` (`lg` card padding), `32px` (`xl` section gap)
- **Border Radii**:
  - Cards & main panels: `12px` (`rounded-xl`)
  - Buttons, inputs, textareas, item cards: `8px` (`rounded-lg`)
  - Status badges / chips: `9999px` (`rounded-full`) or `6px` (`rounded-md`)
- **Shadows / Depth**: Minimal flat elevation (`0 1px 2px rgba(28, 36, 48, 0.04)`) paired with `1px solid #E2E8F0`; active focus uses a `2px` `#1F4E8C` ring (`focus-visible:ring-2 focus-visible:ring-[#1F4E8C] focus-visible:ring-offset-2`).

## 6. Core Component Styles
- **Header**: Full-width `#FFFFFF` bar with `1px` bottom border `#E2E8F0`, brand mark + wordmark left, `ServerStatus` pill (`role="status"`) right.
- **Buttons**: Minimum `44px` touch target height (`min-h-[44px]`). Primary uses `#1F4E8C` fill + white text; Secondary uses `#FFFFFF` + `1px solid #E2E8F0` + `#1C2430`.
- **Status Badges**: Always `icon + label` in pill shape (`Confirmed`, `Unclear`, `Missing`, `Server ready`, `Waking server...`, `Server unreachable`).
- **Inline Highlights**:
  - Confirmed: `#DCFCE7` background + solid `#15803D` bottom underline (`decoration-solid`).
  - Unclear: `#FEF3C7` background + dashed `#B45309` bottom underline (`decoration-dashed`).
  - Active item: `2px solid #1F4E8C` outline/ring highlight.
- **Tabs**: WAI-ARIA `tablist` with `2px` `#1F4E8C` active bottom border and horizontal overflow scroll on mobile (`< 1024px`).

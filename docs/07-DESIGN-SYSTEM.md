# 07 — Visual system and UX rules

## Brand character

Quiet confidence, literary warmth, clarity and thoughtful discovery. Blue anchors trust; ivory and paper tones add editorial warmth; teal/sage and restrained gold provide accent. Nature-inspired motifs remain abstract and subtle rather than literal.

## Tokens

| Token | Value | Use |
|---|---|---|
| Ocean | `#174C86` | Primary action, links, selected state |
| Midnight | `#10283F` | Strong headings, deep surfaces |
| Teal | `#276B68` | Secondary accent |
| Sage | `#A8B9A0` | Gentle highlights |
| Ivory | `#F6F3EB` | Editorial background |
| Mist | `#DCEAF2` | Soft surface/highlight |
| Gold | `#C5A46D` | Rare accent, feature markers |
| Ink | `#202A32` | Main text |
| Muted | `#687782` | Supporting text |
| Line | `#E4E8E8` | Dividers and outlines |

## Typography

- Display: refined serif stack (`Iowan Old Style`, `Palatino Linotype`, `Georgia`) for editorial hero and book titles.
- UI: system sans stack for readable navigation, labels, tables and controls.
- Reading: Georgia/serif body default, adjustable size and line height; max line length 65–75 characters.
- Use tabular numerals for money, counts and analytics.

## Layout and responsive grid

- Mobile target: 375/390/393/402px. Content padding 18–22px; 44px minimum touch targets; sticky bottom navigation only on reader mobile shell.
- Tablet: content padding 28–36px, responsive 2–3 column book grids.
- Desktop: max content width around 1240px; editorial hero with text and visual column; admin sidebar 252px plus flexible content.
- Book card covers use consistent portrait ratios; keep title and author readable below image.
- Admin tables become labelled stacked cards on narrow screens; never require horizontal scrolling for essential actions.

## Components and states

- Buttons: primary, secondary, quiet, destructive; focus ring; hover/pressed/disabled/loading states.
- Inputs: explicit label, hint and inline error; never rely only on placeholder.
- Surfaces: 14–22px radii; restrained border and low-contrast shadow; no excessive glassmorphism.
- Cards: clear hierarchy and one dominant action; book cover dominates book cards.
- Navigation: active item has colour and shape cue, not colour alone.
- Modals/bottom sheets: trap focus, escape to close where safe, return focus to trigger.
- Charts: include textual labels and accessible data summary; actual values only.
- Empty/error/loading: custom illustrations made from CSS shapes/icons, helpful recovery action and consistent tone.

## Motion

- Use Framer Motion only for meaningful navigation/entrance, sheet/modal and reorder interactions.
- Typical UI motion 140–220ms; larger page transition 220–320ms.
- Respect `prefers-reduced-motion`; no auto-playing decorative animation.

## Reader vs admin

Reader uses generous editorial spacing, large covers, simple navigation and calm reading surfaces. Admin shares tokens but uses dense information layout, clear sidebar, filters and action menus. Mobile admin adapts to cards and compact navigation rather than shrinking desktop tables.

## Accessibility baseline

Semantic landmarks and heading order; visible focus; sufficient contrast; keyboard operation; labelled fields; descriptive icon-button names; reduced motion; status announcements for async operations; alt text for covers; table headers; no status conveyed by colour alone.

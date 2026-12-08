# Design notes: RupeeClarity site

Scope: every page of the site in `web/`: the home page (`index.html`), the document
list (`documents.html`) and the PDF reader (`reader.html`). The three pages share
`site.css` (tokens, type, masthead, footer, buttons, tables). `home.css` and
`docs.css` hold only what is specific to one page.

## Direction

A printed technical report in the NASA STI / Edward Tufte tradition. Paper-coloured
ground, black serif text, thin rules between sections, a strong type hierarchy and
generous margins. On wide screens each section puts its number and heading in a left
margin column and the body in a single reading column, like a report with margin
headings. On phones the margin heading sits above the body.

Not used: gradients, glows, shadows, rounded corners, emoji, card grids, stock
taglines, dark hero sections. The page says what the project is and does, in plain
words.

## Colour

| Role | Value | Use |
|---|---|---|
| Paper | `#F7F5EF` | page background |
| Sheet | `#FFFFFF` | terminal, code blocks, PDF pages, figure plates |
| Ink | `#161616` | text, heavy rules |
| Secondary ink | `#55524B` | metadata, captions, labels |
| Hairline | `#CFC9BB` | table rules, dividers, figure borders |
| Desk | `#E6E2D8` | area behind PDF pages in the reader |
| Accent | `#9E2B1E` (brick red) | the one accent: "Latest" mark, current page in the nav, focus ring, link hover, one focal element per diagram |

One accent only. Everything else is paper, ink and grey. Links are ink with a thin
underline; the accent appears on hover and focus.

## Type

Two families, self-hosted (SIL OFL) in `web/fonts/`:

- **Source Serif Pro** (400, 600, 400 italic): title, headings and running text.
- **IBM Plex Sans** (variable): navigation, labels, buttons, table headers, figure
  captions, page numbers. Tabular figures where numbers line up.

Code, terminal text and file names use the system monospace stack. It is not a third
design font; it is only used where fixed-width alignment is the point.

Not used: Inter, Roboto, Space Grotesk.

### Type scale (fixed)

| Step | Size | Use |
|---|---|---|
| `--t-1` | 0.8125rem (13px) | labels, captions, table headers, small print |
| `--t-2` | 0.9375rem (15px) | navigation, buttons, code, table body |
| `--t-3` | 1.0625rem (17px) | body text |
| `--t-4` | 1.375rem (22px) | section headings, lead paragraph |
| `--t-5` | 1.75rem (28px) | page title on phones, document titles |
| `--t-6` | 2.5rem (40px) | page title on wide screens |

Line height: 1.55 for body, 1.2 for headings. Measure of running text: 40rem at most.

## Spacing scale (fixed)

`--s-1` 0.25rem, `--s-2` 0.5rem, `--s-3` 0.75rem, `--s-4` 1rem, `--s-5` 1.5rem,
`--s-6` 2rem, `--s-7` 3rem, `--s-8` 4.5rem, `--s-9` 6rem. Every margin, padding and
gap uses a step. Sections are separated by a 1px hairline and `--s-8` of space above
it on wide screens, `--s-7` on phones.

## Layout

- Page width 64rem, side padding `--s-5` (`--s-4` on phones).
- Section grid on wide screens: margin column 11rem, gap `--s-6`, body column fills
  the rest. Below 52rem the grid collapses to one column.
- Tables are ruled (2px top and bottom in ink, hairlines between rows). No fills.
- Figures sit on a white sheet with a 1px hairline border and a numbered caption.
- Nothing may scroll sideways at 390px. Wide tables restack into labelled lines.
  Code blocks and the architecture diagram scroll inside their own box if they
  must.

## Navigation

One masthead on every page, same markup and order:
**RupeeClarity** (home) | Home | Documents | Reader. The current page carries
`aria-current="page"` and a 2px accent underline. The home page also has a plain
"Read the latest report" link under the title, and a Documents section that lists
every PDF and links to `documents.html`. The reader has "Back to documents".

## Diagrams

Editorial inline SVG following the diagram-design rules: at most 9 nodes, right-angle
connectors only, arrows drawn before boxes, accent on one or two elements, no
shadows, no raw Mermaid. Diagram colours use the tokens above; node names use IBM
Plex Sans and technical sublabels use the monospace stack.

## Motion

Light and optional: sections fade and rise 8px as they scroll into view (300ms), only
when JavaScript runs and only when `prefers-reduced-motion` is not `reduce`.
Content is never hidden without JavaScript, and everything is shown for print.

## Reader controls (unchanged)

Arrow keys or Page Up / Page Down change page, `+` and `-` zoom, `0` fits width, Home
and End jump to the first and last page. Pages render lazily as they approach the
viewport.

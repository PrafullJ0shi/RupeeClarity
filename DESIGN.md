# Design notes: RupeeClarity document reader

Scope: the document list (`web/documents.html`) and the in-house PDF reader
(`web/reader.html`). The landing page (`web/index.html`) keeps its own look.

## Direction

A printed technical report in the Tufte / NASA STI style: paper-coloured ground,
black serif text, thin rules that separate sections, and a single accent colour
used only for the "Latest" mark and the current state. No gradients, glows,
shadows, emoji or card grids. The document list is a ruled table, not a set of
tiles.

## Colour

| Role | Value | Use |
|---|---|---|
| Paper | `#F7F5EF` | page background |
| Ink | `#161616` | text, rules under headings |
| Secondary ink | `#55524B` | metadata, captions |
| Hairline | `#CFC9BB` | table rules, dividers |
| Desk | `#E6E2D8` | area behind the PDF pages in the reader |
| Accent | `#9E2B1E` (brick red) | "Latest" label, focus ring, active control |

One accent only. Everything else is paper, ink and grey.

## Type

Two families, both self-hosted (SIL OFL) in `web/fonts/`:

- **Source Serif Pro** for titles and running text (the report voice).
- **IBM Plex Sans** for controls, labels, page numbers and metadata (the
  technical voice). Tabular figures for page counters.

No Inter, Roboto or Space Grotesk.

## Layout

- Single column, measure about 62 rem, generous top margin like a title page.
- Headings sit above a 1 px ink rule; the list is a table with columns
  Document, Description, Pages, Size, and links to Read and Download.
- The reader toolbar is one thin bar under the header: back to list, document
  title, previous / page / next, zoom out / zoom level / zoom in, fit width,
  download. On narrow screens it wraps onto two lines and never scrolls sideways.
- PDF pages are white sheets with a 1 px hairline on the desk-coloured ground.

## Interaction

- Left / Right (and Page Up / Page Down) change page; `+` and `-` zoom; `0` fits width.
- Pages render lazily as they approach the viewport, so long reports stay light.
- The latest report is marked "Latest" in the accent colour in the list and in the reader.

# Early Access Announcement Maker

Build an image of a Steam-style "Early Access" box: blue header with project name, title, subtitle and note, then a developer Q&A. The preview is real HTML styled with the same CSS values as the Steam store's early access section, so at the default sizes spacing, colors and type match it. The height grows to fit the content.

## Run locally

From this directory:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080/. There is no build step.

## Fonts

The box uses Steam's Motiva Sans and Arial. Motiva Sans is a licensed font, so it is not bundled; the page loads it at runtime from Steam's public font CDN, just as the store does. Without an internet connection a fallback font is shown and the status line says so.

## Build an announcement

- Edit the project name, title, subtitle, note label, note, link text and developer label. Leave a field blank to omit it.
- Add, reorder or remove questions. Answers get curly quotes automatically, line breaks are kept, and `**text**` becomes bold emphasis as on Steam.
- Set the box width, page margin and export scale. The image is the box width plus the margin on both sides.
- Set the font size of each kind of text and the inner spacing. **Steam sizes** restores the store’s values; **Large sizes** is easier to read when the image is shown scaled down.
- **Export PNG** saves the image. **Save project** writes editable JSON that **Open project** restores. The browser also keeps a local draft when storage is available.

Projects are processed in your browser.

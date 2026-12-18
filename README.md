# HCS Rules & FD Instructions Web Portal

Standalone searchable web archive for the Haryana Civil Services (HCS) Rules and Finance Department (FD) instructions repository (`1,599` documents, `780` unique files).

## Features

- **Instant search** across filenames and folder paths (press `/` to focus)
- **Folder tree & quick category filters** (`1A HCS rules & Revised Pay rules`, `HCS Rules, 2016`, `7th CPC`, `ACP`, `Pension`, `GFR`, `Medical`, etc.)
- **File type filters** (`PDF`, `Images`, `Word / Excel / PPT`, `HTML`)
- **Deduplication toggle** (`Unique files only`) using Git blob hashes
- **In-browser document preview** (PDF streaming with progress bar, inline images, and Office viewer) plus direct Download & GitHub links

## Run Locally

Serve the repository root with any static HTTP server (so both the web app under `/docs` and local document files are accessible):

```powershell
python -m http.server 8080
```

Then open: `http://localhost:8080/docs/`

To regenerate `docs/catalog.json` after adding or removing documents:

```powershell
python scripts/build_catalog.py
```

## Deploy Online

- **GitHub Pages:** In repository **Settings → Pages**, set **Source** to **Deploy from a branch**, select **`main`** and folder **`/docs`**, then save.
- **Vercel:** Import the repository in Vercel; `vercel.json` is preconfigured with `"outputDirectory": "docs"`.

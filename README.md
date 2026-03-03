# Pamisconv v3.0 — Image & Video Converter

A free, fast, 100% client-side image and video→GIF converter.

## 📁 Project Structure

```
pamisconv/
├── index.html          ← Main HTML (entry point)
├── css/
│   └── style.css       ← All styles
├── js/
│   └── app.js          ← All JavaScript logic
├── assets/
│   ├── logo.png        ← Original full-size logo
│   ├── logo-nav.png    ← Navbar/footer logo (48×48)
│   └── favicon.png     ← Browser favicon (32×32)
└── README.md
```

## 🚀 Deploy

### GitHub Pages
1. Push this folder to a GitHub repo
2. Go to Settings → Pages → set source to `main` branch root
3. Done — live at `https://yourusername.github.io/reponame/`

### Netlify
1. Drag and drop the `pamisconv/` folder at netlify.com/drop
2. Or connect your GitHub repo for auto-deploy

### Any Static Host
Upload the entire folder as-is. The entry point is `index.html`.

## 📣 Google AdSense Setup

In `index.html`, search for `<!-- Google AdSense` — there are **3 ad slots**:
1. **Banner Top** (728×90) — above the converter
2. **Sidebar** (160×600) — desktop only, left of converter
3. **Banner Bottom** (728×90) — below the converter

Replace the placeholder `<div>` inside each slot with your `<ins class="adsbygoogle">` tag.

## ✏️ Customization

| What | Where |
|------|-------|
| Colors / fonts | `css/style.css` → `:root` variables |
| Nav links | `index.html` → `#navbar` section |
| Features text | `index.html` → `.features-grid` |
| GIF encoder | `js/app.js` → Section L |
| Supported formats | `js/app.js` → `SUPPORTED_IMAGE_EXT` array |

## ⚙️ How It Works

- **Images**: Loaded via FileReader → drawn to HTML5 Canvas → exported as target format
- **Video → GIF**: Video element seeked frame-by-frame → frames captured to Canvas → encoded using built-in LZW GIF encoder (no external library)
- **Privacy**: Nothing leaves the browser. localStorage only stores the consent flag.

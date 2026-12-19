# Vaibhav Satija · Portfolio

A single-page site in plain HTML, CSS and JavaScript. There is no build step.

| File | What it holds |
|------|---------------|
| `index.html` | All the content |
| `styles.css` | Design and responsive layout. Change `--accent` in `:root` to recolor the site |
| `script.js` | The scroll loop, the career line that draws itself in Experience, scroll reveals, mobile menu, active nav link, footer wordmark and clock |
| `vendor/lenis.min.js` | Lenis 1.3.11 (MIT), the smooth-scroll library, served from the site itself |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Preview locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish on GitHub Pages

1. Push the contents of this folder to the root of a repository. Name it `<username>.github.io` to serve the site at that address.
2. In the repository, open Settings > Pages and deploy from the `main` branch, `/ (root)` folder.

All file paths are relative, so the site also works from a project URL such as `<username>.github.io/portfolio/`.

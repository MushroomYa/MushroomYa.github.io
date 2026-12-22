# Xiaoya Chang — personal website

🌐 **Live site: [https://mushroomya.github.io](https://mushroomya.github.io)**

Static site served by GitHub Pages. No build step: edit, commit, push, and the site updates in about a minute.

```
index.html                    all page content
assets/
  css/style.css               all styling (sections follow the page order)
  js/main.js                  nav, scroll reveal, publication filters, lattice animation
  img/portrait.jpg            hero photo
  img/publications/           one figure per paper, named <year>-<topic>.jpg
  img/vr/                     VR demo GIFs and controller image (Honors section)
  cv/Xiaoya_Chang_CV.pdf      public CV (no phone or referee contacts); replace after each CV update
.nojekyll                     serve files as-is (no Jekyll processing)
```

**Caching:** GitHub Pages caches files for about 10 minutes. After changing `style.css` or `main.js`,
bump the `?v=` number where `index.html` links them; when replacing an image under the same name,
add or bump `?v=` on that image's `src`.

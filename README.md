# kliimabot.com

The public site for Kliimabot OÜ, served by GitHub Pages from `main` (custom domain in `CNAME`).

- **Pages:** one page, Estonian and English. The language follows the visitor's browser (Estonian if it is set to Estonian, otherwise English) until they press ET or EN.
- **3D building:** `scene.js`, drawn with three.js 0.149.0 in `vendor/` (MIT licence beside it). Newer three.js versions won't work: the scene uses `sRGBEncoding` and `CylinderBufferGeometry`.
- **Fonts:** Manrope and IBM Plex Sans, self-hosted (SIL Open Font License), from @fontsource 5.1.0. The page loads nothing from other servers: no cookies, no analytics.
- **Contact form:** it opens a ready email to info@kliimabot.com in the visitor's own email app. There is no form backend. The "Ask about it" and "Become a partner" buttons pre-select the role in the form.
- **Keep:** the "What we send by email" and "Customer portal" statements and the privacy section. The email provider's review may rely on the first two.
- **Source:** maintained in the private Kliimabot repo under `site/`, based on Magnus's design.

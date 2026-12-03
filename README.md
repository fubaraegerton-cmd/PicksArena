# Mazigan Group website

Static website (HTML, CSS, JavaScript). No build step. Ready for Vercel.

## Deploy on Vercel
Vercel does not accept folder uploads in the dashboard. Use one of these:

**Command line (Node.js installed):**
    cd mazigan-group-site
    npx vercel --prod

**GitHub:** push this folder to a GitHub repository, then at https://vercel.com/new click **Import** next to it.
Framework preset: **Other**, no build command, output directory = root.

**Custom domain:** Project > Settings > Domains > add `mazigangroup.com` and `www.mazigangroup.com`,
then add the DNS records Vercel shows at your domain registrar (e.g. Hostinger > Domains > DNS).

## Where to change things
- Text: edit the `.html` files (home is `index.html`, each division is in `divisions/`).
- Emails, phone, social links: footer of each page and `contact.html` (search for `info@mazigangroup.com` and `href="#"`).
- Photos: replace files in `assets/img/` and `assets/img/divisions/` keeping the same file names.
  Recommended size: division photos 1200 x 800 px, hero-skyline 1600 x 900 px.
- Chairman photo: add `assets/img/chairman.jpg` (square, at least 600 x 600 px). It appears automatically.
- Colours and fonts: `assets/css/style.css` (top of the file).
- 3D hero animation: `assets/js/hero3d.js` (three.js is bundled in `assets/vendor/three`).

## Contact form
The form opens the visitor's email app with the enquiry addressed to info@mazigangroup.com.
To receive submissions directly instead, connect a form service (e.g. Formspree) and change the form's action.

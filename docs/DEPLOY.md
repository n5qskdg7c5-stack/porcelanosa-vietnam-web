# Publishing www.porcelanosavietnam.com

The public website is a static site built from this project:

```
node tools/build-site.mjs        # writes web/site/
```

```
web/site/
  index.html                     home page (source: web/home/index.html)
  brand/                         logos and Lato 2.015 (Porcelanosa Vietnam Brand Kit v0.6)
  projects/the-galleria/         anonymous public version of the tour
  library/                       catalogues and publications (source: web/library/)
    index.html                   Library page (EN/VI)
    covers/                      publication covers
    stock-catalogue-asia-2026/   interactive catalogue + original PDF (46 MB)
  robots.txt, sitemap.xml
```

The tour data in `data/` stays the source of truth. The build only derives a public copy:
no unit number, owner, contractor, drawings, prices, quantities or internal notes, and only
Porcelanosa Grupo products confirmed for the project. It stops with an error if anything
that looks internal is left in the output.

## Server (checked 27-11-2026, updated same day)

| Item | State |
|---|---|
| VPS | 27.0.15.162 (PA Vietnam), aaPanel with nginx; also serves projects. and crm.porcelanosavietnam.com |
| www.porcelanosavietnam.com | Site created in aaPanel (static), active |
| HTTPS for www | Let's Encrypt certificate issued and deployed (expires 2027-02-24); Force HTTPS on |
| porcelanosavietnam.com (no www) | Still points to 103.77.162.35, a suspended cPanel hosting (LiteSpeed) — step 4 below still pending |
| Site folder (aaPanel default) | /www/wwwroot/www.porcelanosavietnam.com |
| Deploy user | `pvdeploy` created (password locked, key-only), home = site folder, owns the site folder; confirmed via a real SSH connection that it can write there |

## One-time setup (done 27-11-2026, via aaPanel in the browser)

1. **Start the site.** Done — static site created and active.
2. **Deploy access.** Done — `pvdeploy` created (password locked), SSH key installed in its
   `.ssh/authorized_keys`, site folder owned by `pvdeploy:pvdeploy` (except the aaPanel-managed
   `.user.ini`, which is immutable, and `.well-known/`, both excluded from the rsync below anyway).
   `pvdeploy` can only write in the website folder: no root, no access to Tour Studio or the CRM.
   To revoke it later: `userdel -r pvdeploy`.
3. **HTTPS.** Done — Let's Encrypt certificate issued for www.porcelanosavietnam.com, Force HTTPS on.
4. **Domain without www.** Still pending. In the PA Vietnam DNS panel, change the A record of `@`
   (porcelanosavietnam.com) from 103.77.162.35 to 27.0.15.162. When it resolves, add
   porcelanosavietnam.com to the same site in aaPanel, include it in the certificate, and add a
   301 redirect to https://www.porcelanosavietnam.com. The suspended cPanel hosting can then be
   cancelled with PA Vietnam.

## Each publication (done by Claude from the shell on Javier's Mac)

```
rsync -az --delete --chmod=D755,F644 \
  --exclude '.user.ini' --exclude '.htaccess' --exclude '.well-known/' \
  --exclude '.ssh/' --exclude '.cache/' --exclude '404.html' --exclude '502.html' \
  --exclude '.DS_Store' --exclude '/javier/' --exclude '/ngoc/' --exclude '/tarjeta-assets/' \
  -e "ssh -i ~/.ssh/pv_deploy" \
  "$HOME/mnt/Marketing/Web/web/site/" \
  pvdeploy@27.0.15.162:/www/wwwroot/www.porcelanosavietnam.com/
```

`.user.ini` is created and locked by aaPanel; it is never touched. `.ssh/` must stay excluded:
the site folder is also pvdeploy's home, so `--delete` would otherwise remove the deploy key and lock
out future uploads (caught in a dry run on 27-11-2026). `404.html`/`502.html` are aaPanel's error pages.
Always run a dry run first (`-n -i`) and check no unexpected `*deleting` lines appear.

First publication: 27-11-2026 (home + The Galleria tour, hero = scene b02). After each upload:
open the home page, the tour, a deep link (`projects/the-galleria/index.html#dining-view-01`)
and a material sheet, in English and Vietnamese, on desktop and phone.

The deploy key lives in the work session on the Mac. If a later session no longer has it,
a new key is generated and step 2's `echo` line is run again with the new key.

## Optional nginx tuning (aaPanel → Site → Config file)

Long cache for images and fonts, short cache for the tour data:

```
location ~* \.(webp|jpg|png|woff2)$ { expires 30d; access_log off; }
location ~* \.json$ { expires 10m; }
gzip_types application/json text/css application/javascript image/svg+xml;
```

## Before going live (content)

- HQ approval of the "PORCELANOSA Vietnam" logo (Brand Kit: pending) and of the web use of the brand.
- Vietnamese texts reviewed by a native speaker.
- Photographer's licence covers web use.
- Indexing: robots.txt allows search engines; change it to `Disallow: /` to keep the site unlisted.

The digital contact cards (`/javier/`, `/ngoc/`, `/tarjeta-assets/`, added 02-12-2026 outside this build) live in the
same folder and must stay excluded: without these exclusions `--delete` would remove them (caught in a dry run on
04-12-2026). Any other folder added to the site by hand needs its own `--exclude` before the next upload.

04-12-2026: Common Bathroom, Bedroom and En-suite Bathroom published (9 spaces, 35 views, 49 products).

04-12-2026: Library section built (library/ + home band + menu link), previewed in the test artifact, NOT yet published.
The first upload with it adds about 70 MB (catalogue images 23 MB + PDF 46 MB). The deploy key was not present in that
session: a new key must be generated and installed (step 2) before the next publication.

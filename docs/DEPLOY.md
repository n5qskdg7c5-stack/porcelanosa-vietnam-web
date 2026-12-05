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
| HTTPS | One Let's Encrypt certificate covering porcelanosavietnam.com + www (expires 2027-03-05; checked live 06-12-2026); Force HTTPS on. Auto-renewal: aaPanel cron task "Domain SSL Renew Let's Encrypt Certificate", daily 05:51, Running; run manually on 06-12-2026 and it lists both domains (skips while >31 days remain) |
| porcelanosavietnam.com (no www) | A record 27.0.15.162 (same VPS). 301 to https://www.porcelanosavietnam.com keeping the path (checked live 06-12-2026) |
| Site folder (aaPanel default) | /www/wwwroot/www.porcelanosavietnam.com |
| Deploy user | `pvdeploy` created (password locked, key-only), home = site folder, owns the site folder; confirmed via a real SSH connection that it can write there |

## One-time setup (done 27-11-2026, via aaPanel in the browser)

1. **Start the site.** Done — static site created and active.
2. **Deploy access.** Done — `pvdeploy` created (password locked), SSH key installed in its
   `.ssh/authorized_keys`, site folder owned by `pvdeploy:pvdeploy` (except the aaPanel-managed
   `.user.ini`, which is immutable, and `.well-known/`, both excluded from the rsync below anyway).
   `pvdeploy` can only write in the website folder: no root, no access to Tour Studio or the CRM.
   To revoke it later: `userdel -r pvdeploy`.
3. **HTTPS.** Done — Let's Encrypt certificate for porcelanosavietnam.com and www, Force HTTPS on (reissued 05-12-2026).
4. **Domain without www.** Done 05-12-2026. DNS (PA Vietnam): `@`, `mail` and `ftp` changed from
   103.77.162.35 to 27.0.15.162. aaPanel: the domain was added to the site and a 301 to
   https://www.porcelanosavietnam.com created ("Keep URI param" on). The suspended cPanel hosting
   (103.77.162.35) can be cancelled with PA Vietnam, if Javier decides so.

## Each publication (done by Claude from the shell on Javier's Mac)

Set `SITE_DIR` to the local build output. On Javier's Mac (Claude Code):
`SITE_DIR="/Users/jcarda/Javier Carda - Claude/Porcelanosa Vietnam/Marketing/Web/web/site"`.
Always add `-n -i` for the dry run first, and publish only with Javier's explicit approval.

macOS ships `openrsync`, which does NOT support `--chmod`. `tools/build-site.mjs` therefore normalises the build
output itself (dirs 755, files 644; sources synced from other folders can be 600, which nginx could not read on the
server), so the command below does not use `--chmod`. Use `-azc -i` for the dry run so only files whose content
really changed are listed; the rest differ just in modification time.

```
rsync -az --delete \
  --exclude '.user.ini' --exclude '.htaccess' --exclude '.well-known/' \
  --exclude '.ssh/' --exclude '.cache/' --exclude '404.html' --exclude '502.html' \
  --exclude '.DS_Store' --exclude '/javier/' --exclude '/ngoc/' --exclude '/tarjeta-assets/' \
  -e "ssh -i ~/.ssh/pv_deploy" \
  "$SITE_DIR/" \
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

05-12-2026: Library (catalogue Asia 2026, about 70 MB) and News (first post, H2X Studio Summit) published and verified in
production. The deploy key `~/.ssh/pv_deploy` was regenerated and installed that day; it does not persist between
sessions (not present on 06-12-2026): if missing, generate a new one and install it in `pvdeploy`'s `authorized_keys`
via aaPanel (step 2).

Site map now: `/`, `/projects/the-galleria/`, `/library/`, `/news/` (+ one folder per post), `robots.txt`, `sitemap.xml`.

06-12-2026: hamburger menu (<=900 px) published on home, Library and News. Deploy key `~/.ssh/pv_deploy` regenerated and
installed via the aaPanel terminal. When appending a key to `.ssh/authorized_keys`, make sure the previous line ends with
a newline (`tail -c1 file | xxd`), otherwise the new key is glued to the old one and login fails (happened this day).

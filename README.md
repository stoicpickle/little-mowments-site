# Little Mowments website

The Cloudflare landing page lives in `public/`. It uses the game's real logo,
yard thumbnails and gameplay captures, with small local scripts for the mowing
comparison, yard selector and lighting previews. It has no analytics, forms,
external fonts or framework.

## Local work

```sh
npm ci
npm run dev
npm run check
npm run deploy:check
```

Open http://localhost:8788. Check the home page at phone, tablet and desktop
widths, hero video play/pause and reduced-motion fallback, the before/after
mowing comparison, all eight house tabs (including arrow-key navigation), all three
lighting buttons, and the press, support and privacy pages.
Local captures and asset provenance
are kept in ignored `evidence/`; credentials must stay outside the repository.

## Hosting

Production: https://littlemowments.com, published on Cloudflare October 26,
2026. Deployment receipts and browser proof are kept in ignored `evidence/`.

Deploy from the current `main` checkout using `npm run deploy`. It runs the site checks before uploading the Worker and `public/`. Run `npm run check:live` on a clean checkout to compare the repository with production before starting a release. It compares against the Worker directly to exclude HTML transformations applied by the custom domain. `wrangler.jsonc` defines a
Cloudflare Worker serving Static Assets, with a small canonical-redirect
handler and no database. The handler redirects HTTP and `www` traffic to the
HTTPS apex domain, preserving paths and queries; content and video range
requests use the asset binding. The current and retained hero MP4s have bounded byte-range handling
for Safari (the asset binding returns 200 for Range requests); other responses
stream through unchanged. Each clip is limited to 4 MiB by the validator; the current hero has a tighter 1.6 MiB download budget.
`_redirects` gives old `.html`
links permanent redirects to their extensionless URLs. Local development
disables route-origin inference so the production HTTPS rule cannot loop on
localhost.
The intended production domain is `littlemowments.com`. Before a first domain
connection, confirm the Cloudflare zone and review existing records. Preserve
the domain's email-routing MX and TXT records.

Wrangler needs account/user/zone read access plus Workers Scripts and Workers
Routes write permissions. Existing email-routing permissions belong to the
account's prior setup and are not used by this site.

The root `index.html`, `privacy.html` and `.nojekyll` intentionally retain the
legacy GitHub Pages support site for older app versions. Keep those URLs
available. The current game links to `https://littlemowments.com/privacy`.
On October 26, 2026, App Store Connect
accepted these website fields while version 1.0 (4) remained Waiting for Review:

- Support: `https://littlemowments.com/support`
- Marketing: `https://littlemowments.com/`
- Privacy: `https://littlemowments.com/privacy`

Those fields remain the website's canonical destinations. Website deployments
do not change the app binary or submit a new app version.

## After a website release

Verify the mobile house strip and the gameplay link with both touch and keyboard.
On the custom domain, check Home, Support, Privacy and Press for an injected
Cloudflare Insights script or a request to `/cdn-cgi/rum`. The Web Analytics
setting for littlemowments.com should be **Disable**.

When game content changes, sync the domain's existing Search for Agents instance
in Cloudflare AI Search. After the job completes, query `/.well-known/search?q=...`
for Supper House, Lamplight Bend, fourteen lawns and snow. Check that the results
describe the current free houses and optional winter house. If the index cannot
be kept current, turn off the domain's Search for Agents discovery until it can.

## Release copy

The homepage presents Little Mowments 1.5 (Apple ID `6825610405`). Supper House brings the free download to seven houses and fourteen lawns. Lamplight Bend is an optional purchase. The closing download section, including its tracked App Store link and Buttercup House illustration, lives in `public/index.html` and `public/styles.css`.

The hero uses Apple's unmodified black Download on the App Store SVG from
https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg.
It has a 52px height and at least 13px clear space. Home, support and privacy
pages declare Apple's `apple-itunes-app` meta tag. Safari controls the native
Smart App Banner; no custom imitation or tracking script is used. No app-argument
is supplied because the game does not implement website deep links.

Use `hello@littlemowments.com` for all public contact. No personal contact
details, credentials, game saves, archives or device evidence belong in
`public/`.

## Assets

- Title and yard icons: existing Little Mowments game assets, copied as WebP.
- Gameplay images: full-frame captures, proportionally resized and JPEG
  encoded. The mowing comparison uses 1500 x 1000 frames; original yard
  images use 1500 x 1124; new Fernwood and mood images use 1200 x 834.
  Three detail images use 700 x 467.
- The before/after pair uses the same camera and afternoon lighting in
  Buttercup House. Actual mower passes move the lawn from 0% to 64% cut.
  Detail images use closer diagnostic cameras on existing game objects;
  they do not represent an in-game zoom control. No scenery was invented,
  composited, painted or retouched.
- New captures use isolated runtime state with production persistence
  disabled. Original captures, the capture script and a hash manifest are
  in ignored `evidence/landing-v2-assets/`. Production game saves were not
  read or written.
- The current 1.5 gameplay clip shows Supper House and Lamplight Bend and has an optional sound control.
  The poster loads first. Playback starts on request, uses native controls, and pauses off-screen or in a background tab when JavaScript is available. The native player also works without JavaScript.
- The eight house tabs use lazy-loaded WebP thumbnails. The press kit at /press links to gameplay stills, the app icon, wordmark and current MP4.
- Fernwood's front image uses native iPad gallery capture `03-fernwood`;
  the back image uses `01-stripes` (the `05-fernwood` capture is also a front
  view). The three mood images use the same Pumpkin Porch camera and state.
  Source paths, dimensions, hashes and video validation are in ignored
  `evidence/site-1.1-2026-11-06/media.json`.
- The previous eight-second hero and original mood assets remain available
  for older cached pages. The total asset budget is 10 MiB,
  including the three videos and retained images; it is not an initial page
  download. Only the current video loads, images below the hero are lazy,
  and alternate yard/mood images load when selected. No audio plays here.
- Original captures and older manifests remain in ignored
  `evidence/landing-v2-assets/` and `evidence/landing-v3-media/`.
- `apple-touch-icon.png` (180 x 180) and `favicon.ico` (32 x 32) are resized
  from the production app's sunset mower icon; no new artwork was generated.
  Every public page declares the touch icon, following Apple's Web Clip guidance.
- Original assets remain in the game repository. These web copies do not
  change the app or its submitted build.

`public/_headers` sets a restrictive content security policy and basic
security headers. All scripts, styles and images are served from this site.

## Search visibility

The home page title and opening copy describe the actual game and devices.
Every indexed page has its own title, description, canonical URL, social preview
metadata and large-image preview permission. The sitemap lists only canonical
pages; update a page's `lastmod` when its content actually changes.

The home page includes JSON-LD for the WebSite, WebPage and VideoGame identities.
It describes the released game and its verified download URL without inventing reviews or
purchase offers. This is descriptive markup, not a promise of a Google rich
result. The FAQ uses ordinary, accessible HTML details rather than FAQ rich-result
markup, which Google limits to eligible health and government sites.

The JSON-LD block has an exact SHA-256 allowlist entry in `_headers`; executable
inline scripts remain forbidden. If that block changes, update its hash too.
`npm run check` validates JSON, the hash, metadata, canonical URLs and sitemap
coverage. The alternate Workers domain sends `X-Robots-Tag: noindex`; the custom
production domain remains indexable. Robots and sitemap are public at their
standard URLs. Unknown pages return HTTP 404 with noindex.

Keep the availability FAQ, page/social descriptions, JSON-LD and App Store URL
in sync with future releases. Do not restore the
removed no-in-app-purchases claim. There are no traffic analytics or SEO tracking
scripts. Google Search Console is configured with a verified domain property.
The submitted sitemap was processed successfully and listed three pages on
October 26, 2026. The homepage was not yet indexed; an indexing request was
accepted on the same date. Keep the Google verification TXT record in Cloudflare
DNS; removing it may cause ownership verification to be lost. Sitemap processing
or an indexing request does not guarantee that Google has indexed the pages.

Research references:
- Google title guidance: https://developers.google.com/search/docs/appearance/title-link
- Google site names: https://developers.google.com/search/docs/appearance/site-names
- Structured data guidelines: https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- FAQ eligibility: https://developers.google.com/search/blog/2023/08/howto-faq-changes
- VideoGame vocabulary: https://schema.org/VideoGame
- Cloudflare static headers: https://developers.cloudflare.com/workers/static-assets/headers/

## Native banner appearance

The root canvas and theme-color follow the system light/dark preference, while
the body explicitly keeps the site's cream light palette. This avoids giving
native dark browser UI a light root background. All pages declare their color
scheme before styles load. Safari owns the Smart App Banner text and controls;
its final appearance requires a physical-device Safari check (browser emulation
does not render that native banner).

## Social link preview — November 2, 2026

Home, Support and Privacy now declare a square `summary` X card using the
production sunset mower app icon at `/assets/little-mowments-app-icon.png`
(1024×1024 PNG, copied unchanged from the game’s `icon.png`). Open Graph uses
the same artwork with dimensions, MIME type and descriptive alt text. The
onsite hero and structured-data gameplay image remain gameplay captures.

The previously configured gameplay image and page both returned HTTP 200 when
requested with Twitterbot’s user agent; the screenshot’s empty placeholder
could not be reproduced as a server error. A user-agent check does not prove
X’s crawler fetched it, and existing posts may retain a cached card. Never
claim the card on X is refreshed without observing it. This is a website-only
change, not an App Store binary update.


## 1.1 website refresh — November 6, 2026

The homepage features Fernwood, five house tabs, and Afternoon/Sunset/Moonlight
previews. Its metadata, FAQ and structured version match the released 1.1 game.
Support and Privacy explain that Regrow grass requires confirmation and only
resets the active yard. The new feature links directly to the Fernwood tab.

The MDN tab guidance and current Cloudflare deploy/static-header guidance were
consulted through Context7. Tab selection retains roving keyboard focus and
ARIA state; the JSON-LD CSP hash must match the new versioned metadata.

Orchestration: a leaf-star workflow used GPT-6.1 Sol at low effort for native
media preparation and GPT-6 Luna at high effort for support/privacy copy and
an independent integrated review. Both received isolated task briefs without
conversation history and had disjoint write ownership; neither delegated.
The root integrated homepage/controls and reviewed media and copy. The
independent review found inert controls in no-JavaScript visits; control groups
now appear only after their handlers are attached. A mislabeled candidate
Fernwood backyard capture was replaced with the actual backyard capture.
The local site check, six Worker tests, deployment dry-run and 18 HTTP checks
passed before publication. Validation and deployment
receipts are kept in ignored `evidence/site-1.1-2026-11-06/`.

Browser rendering remains unverified for this refresh while local browser
access is disabled in Work settings. Static checks and Worker tests do not
prove desktop/phone layout or native Safari Smart App Banner appearance.

Published to Cloudflare on November 6, 2026 as version `537d04be-dfbc-42b9-b41c-0f8b7042a5ba`.
All 21 production HTTP checks passed: the three updated pages, new media and
script/style hashes, canonical redirects, CSP hash, and GET-range/HEAD video
delivery for both new and retained clips. See `release-receipt.json` and
`live-http.json` in the evidence directory above. This is server-delivery proof,
not browser playback or layout proof.

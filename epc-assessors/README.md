# EPC Assessors (epcassessors.com)

The EPC Assessors directory: 915 ready-made pages (home, services, 67 counties, 840 towns), an instant quote tool and an
"apply to be listed" form. It runs on Cloudflare Workers and is separate from the book-lessons site in this repository.

## Put it on Cloudflare (once)

1. Cloudflare dashboard → **Workers & Pages** → **Create** → import this GitHub repository.
2. Use these settings:
   - Project name: `epc-assessors`
   - Production branch: the branch this folder is on (`main` once merged)
   - Root directory (under advanced/build settings): `epc-assessors`
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Deploy. Cloudflare creates the `epc-assessors` database by itself on the first deploy.
4. Open the `workers.dev` address and send a test quote. Check it arrives (see below).
5. Domain: open the Worker → **Settings** → **Domains & Routes** → add custom domain `epcassessors.com`, and `www.epcassessors.com`
   if wanted. The domain must already be on the same Cloudflare account.

After that, every push to the production branch updates the site.

## See quote requests and applications

Cloudflare dashboard → **Storage & Databases** → **D1** → `epc-assessors`. The tables are `quote_requests` and
`assessor_applications`; they appear after the first form is sent. Nothing is emailed yet, so check here.

## Turn on the EPC register check

The quote tool looks up a property's current rating only when it has a key for the government's
"Get energy performance of buildings data" service. Until then it says it couldn't check the register and carries on to the price.

1. Get an API token from https://get-energy-performance-data.communities.gov.uk
2. Worker → **Settings** → **Variables and Secrets** → add a *Secret* named `EPC_API_TOKEN`.
3. **Check it against a real postcode.** The address and field names in `src/worker.js` have not been tested against the live
   service. Failures show in the Worker's logs as `EPC lookup failed`.

Scottish postcodes are never looked up, because Scotland has its own register.

## Change things

| What | Where |
| --- | --- |
| Prices, property types | top of `src/shared.js` |
| Counties and towns | `src/data/areas.json` |
| Listed assessors | `src/data/assessors.json` (photos in `public/images/assessors/`; leave out `"example": true` for real people) |
| Remove the made-up example assessors | `SHOW_EXAMPLE_ASSESSORS` in `src/build.mjs` |
| Page wording | `src/templates.mjs` |
| Colours | top of `src/styles.css` |

## Run it locally

`npm install`, then `npm run dev`. Tests: `npm test`.

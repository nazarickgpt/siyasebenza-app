# Siyasebenza CV Services

Live site: https://nazarickgpt.github.io/siyasebenza-app/

A CV writing and job application service based in KwaMashu, Durban, serving KwaMashu, Inanda and Ntuzuma. The site is a single-page React app with a WhatsApp order form.

## Services and prices

| Package | Price | Includes |
|---------|-------|----------|
| Emergency CV | R30 | 3-hour turnaround |
| Professional Package | R50 | Professional CV + cover letter |
| Complete Job Kit | R80 | CV, cover letter and job application help |
| Career Transformation | R150 | Full package |

Add-ons: job application R20 each, interview prep R40, monthly job alerts R50/month, reference letter R30.

## Project structure

- `frontend/` — React app (CRA + craco + Tailwind + shadcn UI), all site content in `frontend/src/pages/Home.jsx`
- `frontend/public/index.html` — page title, description and social preview tags
- `backend/` — FastAPI scaffold from the original build; not used by the live site
- `memory/PRD.md` — original product brief

## How the order form works

The form builds a WhatsApp message and opens `wa.me/27653670112` with the message ready to send. No server or database is needed.

## To rebuild and redeploy

```
cd frontend
npm install --legacy-peer-deps
npm run build
```

Then push the contents of `frontend/build/` to the `gh-pages` branch (GitHub Pages serves that branch). The repo is public so GitHub Pages can serve it on the free plan.

## Contact

- WhatsApp / phone: +27 65 367 0112
- Email: Siyasebenza.careers@gmail.com

## Job board, daily digest, career quest and toolkit (Jan 2027)

The single-page site (`frontend/src/pages/Home.jsx`) now has five parts:

- **Jobs board** (`components/JobBoard.jsx`) — search, category chips, area/source/sort filters, save (localStorage), "I applied" logging, WhatsApp share, and an **Apply on {source}** button that opens the original employer or portal page. It also links out to LinkedIn and Indeed searches; their listings are never copied into our data. Data comes from `lib/jobs.js`: the approved Google Sheet CSV (`SHEET_CSV_URL`, tab "Approved to publish") merged with the daily-refreshed feed in `frontend/public/data/jobs.json`. Closed listings are hidden. Only fresh snapshots (generated in the last 36 hours, per `data/digest.json`) are trusted.
- **Daily digest** (`components/Digest.jsx`) — new today, closing within 7 days, remote roles and a tip of the day, with viewer toggles stored on the device. "Get it on WhatsApp" opens a ready-made message to +27 65 367 0112 for manual list management; there is no automated email/WhatsApp delivery yet.
- **Career quest** (`components/Quest.jsx`, `lib/quest.js`) — XP, levels, badges and a daily streak awarded for real steps: saving jobs, logging applications, CV checklist items, interview practice, scam-spotting answers and reading toolkit cards. Everything is stored in the visitor's browser only.
- **SA job-seeker toolkit** (`components/Toolkit.jsx`) — documents, Z83, eThekwini/KZN portals, national minimum wage, UIF, SA Youth, YES, scam warnings, big job boards, CV rules, with links to official sources.
- **Free templates** — `frontend/public/templates/` holds the Professional, Graduate and Trades CV templates as `.docx` and `.pdf`.

### Daily refresh

- `scripts/refresh-jobs.mjs` pulls live vacancies from openly published feeds: eThekwini Municipality's careers API, the KZN Government e-Recruitment portal and Remotive (remote roles open to South Africa). It writes `frontend/public/data/jobs.json` and `frontend/public/data/digest.json`. If a source fails, that source's cached listings are withheld and the digest records the source as unavailable. Listings without a verified source link are dropped. The KZN portal omits its intermediate TLS certificate, so the script completes and cryptographically verifies the chain (leaf to issuer to a trusted root) before requesting the page; any verification failure leaves the source off.
- The GitHub Actions workflow (`.github/workflows/daily-refresh.yml`, kept in the deploy handoff because the connected GitHub app cannot push workflow files) runs at 03:00 UTC (05:00 SAST) daily, on manual dispatch, and on pushes to `main`: restores the last published data, runs the refresh, builds the frontend and pushes `frontend/build` to `gh-pages` (with `.nojekyll`). Only `contents: write` is granted; pushes are non-force so a concurrent `gh-pages` change is not overwritten. Until the file is added to the repository on GitHub, site data refreshes only when someone runs the script and redeploys.
- Indeed, PNet, CareerJunction, Careers24 and LinkedIn do not offer free public feeds and forbid scraping, so they appear only as outbound search links.

### Employer form

The "Post a job (free)" button opens the Siyasebenza employer form (Google Form `1pHqZLpLW0XAyz74gI2ewlSMiohcfXWB9Ig9WT-0TfEg`, public link in `EMPLOYER_FORM_URL` in `lib/jobs.js`). That form is the one connected to the responses Sheet that the MotherBox watcher reads; approved rows are copied into "Approved to publish". Nothing publishes automatically.

### Job object fields

title, employer, type, area, description, requirements, pay, payPeriod, closing (YYYY-MM-DD), link, apply, published, estimated (true/false), plus `sourceId`, `source`, `sourceLabel`, `category`, `remote` added by the refresh script.

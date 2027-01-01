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

## Jobs board and free templates (added Dec 2026)

- **Free templates** — `frontend/public/templates/` holds the Professional, Graduate and Trades CV templates as `.docx` and `.pdf`. The template cards on the page link to them.
- **Jobs board** — `frontend/src/components/JobBoard.jsx` reads approved vacancies and hides any whose closing date has passed. It reads, in order: the `SHEET_CSV_URL` constant (the "Approved to publish" tab published to web as CSV) or the bundled `frontend/public/data/jobs.json` (array of job objects).
- **Employer form** — the "Post a job (free)" button opens the Google Form owned by Siyasebenza.careers@gmail.com; MotherBox reviews submissions and copies approved rows into the "Approved to publish" tab. Nothing publishes automatically.
- **Job object fields** — title, employer, type, area, description, requirements, pay, payPeriod, closing (YYYY-MM-DD), link, apply, published, estimated (true/false).

### To connect the live Sheet

Publish only the "Approved to publish" tab to the web as CSV (Sheet → File → Share → Publish to web), then paste the link into `SHEET_CSV_URL` in `JobBoard.jsx` and redeploy. Until then the board shows the bundled `jobs.json`.

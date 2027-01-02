# Siyasebenza

Live app: https://nazarickgpt.github.io/siyasebenza-app/
Contact: WhatsApp +27 65 367 0112 · Siyasebenza.careers@gmail.com

Siyasebenza is a phone-first local job-finding app for KwaMashu, Inanda, Ntuzuma, Phoenix, Durban and KZN. Visitors can browse local gigs separately from company jobs, save and search jobs, use Career Quest and free CV and business templates, request a paid CV written personally by Ndumiso, and explore a calendar and local forecast. Saved jobs, progress, personal dates and calendar reminders are stored only in the visitor's browser on that device. These saved reminders are not automatic notifications; visitors can add a date to Google Calendar for its reminders. Clearing browser storage removes device-only data.

## CV orders and business admin enquiries

The [CV order form](https://docs.google.com/forms/d/e/1FAIpQLSel8rM7oob1iB0Z2kH2gu0FdDW69E2JUYpP93kOuZ_oD8WHug/viewform) has 22 questions. The separate [business admin enquiry form](https://docs.google.com/forms/d/e/1FAIpQLSdCdHz6WbfzMFP6t1wPnymCe1E1edZOYOGoeeie_v6AolKH9A/viewform) has 11 questions. Both are owned by `Siyasebenza.careers@gmail.com`, with email notification of new responses enabled and separate private response sheets linked from their Responses tabs. Keep those responses private and never copy them into public feeds or this repository.

Ndumiso reviews CV orders, arranges and confirms payment manually, writes each CV himself, and delivers it by the agreed method. The 2–3 hour turnaround is a target, same day where possible. Business templates and guides are free; business enquiries are reviewed and quoted individually. The website does not collect online payments or automatically fulfil orders.

## Local gigs: how to approve a post

1. Posters use the free [local gig form](https://docs.google.com/forms/d/e/1FAIpQLScW-sW8QHmN-7l1REgh0YjOPGRa8w5HRzxtzMqT1rwBvknNCA/viewform). Responses, including the poster's private name and number, arrive in a private gig responses sheet. This is separate from the employer vacancy form and existing jobs sheet.
2. Contact a first-time poster by phone or WhatsApp and check the job, area, day/time, pay, payment timing, duties and equipment. Never ask a worker to pay for a gig. Do not publish until Ndumiso approves.
3. Copy **only approved public information** into the [public approved-gigs sheet](https://docs.google.com/spreadsheets/d/1zH7LToOovt4QM4MX4WhvFpgOz85z9xlv4YSX1WEvkQg/edit), tab `Gigs approved`. This whole file is publicly readable; never put any phone number, private full name, email, private response or other sensitive details anywhere in it. The columns are `title`, `area`, `when`, `people`, `details`, `pay`, `poster_first_name`, `approved_date`, `expiry_date`, `contact_confirmed`.
4. Enter dates as `YYYY-MM-DD`, including the approval date. An empty expiry defaults to seven days after approval; past-expiry entries are hidden by the app. Put `true` in `contact_confirmed` only after making contact. This is not business verification. Visitors reply or report through Siyasebenza WhatsApp, not the poster's private number. Manually remove any post from the public sheet if necessary.

There is no automatic approval, no automatic transfer from private responses and no payment taken on the site. The 05:00 company-job refresh does not modify the gigs sheet.

## Company jobs and employer form

The company board merges approved rows from the existing public `Approved to publish` Google Sheet with the refresh-generated `frontend/public/data/jobs.json`. The approved-sheet structure is unchanged. The board supports filters, saved cards and links to original listings; LinkedIn and Indeed searches open externally. The employer "Post a job" button opens [Form B](https://docs.google.com/forms/d/e/1FAIpQLSc6qAU72G-mfe3rHLfevbiGnIxKT8XdffaP1SyQ90XE2n4fKw/viewform), which is linked to the existing watched responses Sheet. Submissions are reviewed before publication.

## Refresh and sources

`.github/workflows/daily-refresh.yml` runs at 03:00 UTC (05:00 South Africa time), on manual dispatch, and on pushes to `main`. It restores the previously published data, runs `node scripts/refresh-jobs.mjs`, builds the frontend and deploys the build to `gh-pages` without forcing concurrent branch changes. **Push source changes to `main` only**; do not manually push `gh-pages`.

The refresh fetches eThekwini Municipality's careers API and the KZN e-Recruitment portal. KZN jobs link to individual vacancy adverts. Remotive is not used. Listings without closing dates retain a first-seen date and expire after 30 days; the app also withholds a feed snapshot older than 36 hours. Source failures are recorded in `data/digest.json`; the KZN portal's incomplete certificate chain is verified before use. LinkedIn, Indeed and other third-party searches are outbound links, not copied feeds.

South African public holidays come from Nager.Date and are saved in `data/calendar.json` for the current and following year during the same refresh. The calendar shows job closing dates **where known**, not all closing dates. Once-off declared holidays may be absent. Personal dates and saved reminders are device-only.

Weather data is supplied and credited to MET Norway's Locationforecast API, which permits commercial use. Direct browser requests disclose the visitor's IP address and the selected area's coordinates to MET Norway. Forecasts are cached on each device until the response expiry and the provider's three-hour minimum for non-Nordic locations have both passed; refresh respects this interval. Follow the provider's terms and usage limits as traffic grows.

## Development

```sh
cd frontend
npm ci --legacy-peer-deps
CI=true GENERATE_SOURCEMAP=false npm run build
```

The frontend uses React, CRA, craco and Tailwind. `frontend/public/templates/` contains the free CV and business templates. `backend/` is an unused scaffold. Do not put credentials or private form responses in the repository.

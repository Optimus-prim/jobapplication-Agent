# JobCopilot (Weekend MVP)

Semi-automated job application assistant for Data Engineer roles.

## Objective Coverage

- Ingests recent jobs from Greenhouse, Lever, and Wellfound (no LinkedIn).
- Scores jobs against target profile and priorities.
- Builds tailored resume packet from `master_resume.md` without inventing experience.
- Prefills ATS forms with Playwright and stops before final submit.
- Sends packet to Telegram and stores Telegram `file_id` values in SQLite.

## Project Structure

```text
job-copilot/
├── src/
│   ├── ingest/
│   │   ├── greenhouse.js
│   │   ├── index.js
│   │   ├── lever.js
│   │   └── wellfound.js
│   ├── prefill/
│   │   └── prefill.js
│   ├── resume/
│   │   └── tailor.js
│   ├── skills/
│   │   └── scoring.js
│   ├── telegram/
│   │   └── client.js
│   ├── utils/
│   │   ├── cli.js
│   │   ├── files.js
│   │   ├── http.js
│   │   └── text.js
│   ├── config.js
│   └── db.js
├── artifacts/
│   ├── mappings/
│   ├── resumes/
│   └── screenshots/
├── build_packet.js
├── ingest.js
├── notify.js
├── prefill.js
├── score.js
├── jobs.sqlite
├── master_resume.md
├── .env
└── package.json
```

## SQLite Schema

Schema is auto-created in `src/db.js` at runtime:

```sql
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  url TEXT NOT NULL,
  source TEXT NOT NULL,
  description TEXT,
  first_seen TEXT NOT NULL,
  score INTEGER,
  resume_file_id TEXT,
  mapping_file_id TEXT,
  screenshot_file_id TEXT,
  status TEXT NOT NULL DEFAULT 'NEW',
  CHECK (status IN ('NEW', 'PACKET_READY', 'REVIEWED', 'APPLIED'))
);
```

Status flow:

- `NEW`
- `PACKET_READY`
- `REVIEWED`
- `APPLIED`

## Environment

Copy `.env.example` to `.env` and fill values:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
HEADLESS=true
FIRST_NAME=
LAST_NAME=
EMAIL=
PHONE=
GREENHOUSE_BOARDS=airbnb,shopify,stripe
LEVER_COMPANIES=netflix,coinbase,openai
WELLFOUND_QUERY=data+engineer
WELLFOUND_FEED_URL=
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Install Playwright browsers:

```bash
npx playwright install chromium
```

3. Ensure `master_resume.md` contains your real bullets.

## CLI Commands

- `node ingest.js`
- `node score.js`
- `node build_packet.js --job=<JOB_ID>`
- `node prefill.js --job=<JOB_ID>`
- `node notify.js --job=<JOB_ID>`

## Weekend Run Instructions

1. Ingest newest jobs:

```bash
node ingest.js
```

2. Score and pick top jobs:

```bash
node score.js
```

3. Build packet for selected job:

```bash
node build_packet.js --job=greenhouse:1234567
```

4. Prefill ATS and capture screenshot:

```bash
node prefill.js --job=greenhouse:1234567
```

5. Send packet to Telegram and store `file_id` references:

```bash
node notify.js --job=greenhouse:1234567
```

6. Open Telegram message, click inline `Open Application`, manually review, and submit yourself.

## Common ATS Selector Overrides

Update arrays in `src/prefill/prefill.js`:

- `APPLY_SELECTORS` for custom Apply buttons.
- `RESUME_UPLOAD_SELECTORS` for resume file input fields.
- `FIELD_SELECTORS` for name/email/phone/cover letter fields.

Useful patterns:

- `button:has-text('Submit Application')`
- `input[name='candidate[email]']`
- `input[id*='resume']`
- `textarea[name*='cover_letter']`

## Debugging Guide

- Ingestion failures:
  - Verify board/company handles in `.env`.
  - If Wellfound blocks requests (403), provide an RSS source via `WELLFOUND_FEED_URL`.
  - Run source-specific tests by temporarily logging raw API responses in `src/ingest/*.js`.
- No jobs scored:
  - Confirm `jobs.sqlite` has rows.
  - Check role/skill keywords in `src/skills/scoring.js`.
- Resume PDF missing:
  - Ensure `master_resume.md` has bullet lines beginning with `-`.
  - Run `npx playwright install chromium`.
- Prefill misses fields:
  - Add selectors in `src/prefill/prefill.js`.
  - Set `HEADLESS=false` for visual debugging.
- Telegram upload errors:
  - Validate bot token/chat id.
  - Ensure bot can message the target chat.

## Safety Guardrails

- No LinkedIn scraping or LinkedIn automation.
- Playwright prefill explicitly stops before final submit.
- Resume tailoring only reorders and reuses existing resume bullets.
- Telegram is the remote storage channel; SQLite stores only metadata and Telegram `file_id`.
- Human review remains mandatory before final apply.

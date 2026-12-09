# VOXSHIELD

VOXSHIELD is a beginner project demonstrating an audio-upload interface for synthetic-speech analysis and voice comparison.

> **Demo limitation:** The current analysis and comparison scores are randomly generated. The project does not inspect the audio with a trained AI model, so results are not evidence and must not be used for identity, security, legal, or other real-world decisions.

## Features

- Upload WAV, MP3, or M4A audio for a synthetic-speech demo result.
- Upload two recordings for a voice-comparison demo result.
- View recent results and download JSON reports.
- Responsive interface for desktop and mobile browsers.

History and report data are stored in the user's browser, not in a shared server database. They remain available in that browser until its site data is cleared, but are not shared across devices or browsers. Uploaded audio is not saved by the demo API.

## Technology

- **Frontend:** React, TypeScript, Vite, React Router, Axios
- **Local backend:** Python, FastAPI, SQLite
- **Public demo hosting:** Cloudflare Workers with static assets
- **Version control:** GitHub

The Python backend is useful for local development. The public free demo uses `cloudflare/worker.ts` for its API and serves the built React app from the same Cloudflare Worker. This avoids a separate idle server and keeps API calls on the same origin.

## Run locally

Requirements: Node.js 20+ and Python 3.10+ (Python is needed only for the optional local FastAPI backend).

### Run the Cloudflare-style demo locally

In PowerShell:

```powershell
cd frontend
npm ci
npm run build
cd ..
npx wrangler dev --config wrangler.jsonc
```

Open `http://localhost:8787`. Wrangler runs the Worker and serves the frontend build.

For frontend hot reload, open a second terminal and run:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:3000`. Vite forwards `/api` requests to the local Worker on port 8787.

### Run the Python backend locally instead

In one terminal:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal:

```powershell
cd frontend
$env:VITE_API_URL = "http://127.0.0.1:8000"
npm run dev
```

Open `http://localhost:3000`. The FastAPI documentation is at `http://127.0.0.1:8000/docs`.

## Free public deployment

The repository includes a GitHub Actions workflow at `.github/workflows/deploy-cloudflare.yml`. It builds the frontend and deploys the site and API together to Cloudflare Workers when changes are pushed to `main`.

### One-time Cloudflare setup

1. Create a free Cloudflare account and open **Workers & Pages**.
2. Create an API token with permission to deploy Workers (Cloudflare's **Edit Cloudflare Workers** token template is a suitable starting point).
3. Copy the account ID from the Cloudflare dashboard.
4. In GitHub, open this repository's **Settings → Secrets and variables → Actions**.
5. Add these repository secrets:
   - `CLOUDFLARE_API_TOKEN` — the token from step 2.
   - `CLOUDFLARE_ACCOUNT_ID` — the account ID from step 3.
6. Push a commit to `main`, or run **Actions → Deploy VOXSHIELD demo → Run workflow**. If the secrets are missing, the workflow reports that deployment was skipped.
7. When the workflow succeeds, open the deployed `voxshield-demo` Worker in Cloudflare and use its `workers.dev` URL.

Do not put the API token in source code, a commit, an issue, or a chat message. The report files named `MINI REPORT*` are excluded from Git.

The application and API share one origin, so there is no separate backend URL or Supabase key to configure. Browser-local history avoids making every visitor's filenames and results visible to all other visitors.

### Free-plan limits

Cloudflare's current Workers Free plan lists up to 100,000 Worker requests per day and 10 ms CPU time per invocation. Free usage limits, provider availability, and account restrictions apply. This is a request-driven service, not an idle VM that sleeps, but it does not provide a paid uptime SLA; requests can fail if a quota is exceeded or the provider has an outage.

The upload API accepts up to 50 MB per file. A two-file comparison is capped at 90 MB combined to leave room for multipart request overhead.

## Project layout

```text
├── backend/                 # Local FastAPI + SQLite implementation
├── cloudflare/worker.ts     # Public demo API
├── frontend/                # React application
├── wrangler.jsonc           # Cloudflare Worker/static-assets settings
└── .github/workflows/       # Automatic Cloudflare deployment
```

## License

MIT

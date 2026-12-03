# Kiraya Guard

**Bilingual (English & Urdu) AI-powered security deposit protection and rental documentation platform for tenants in Pakistan.**

Built for **DevFest Pakistan 2026 Buildathon** · Live App: [https://kirayaguard.ashanpicture.workers.dev](https://kirayaguard.ashanpicture.workers.dev)

---

## Overview

Tenants across Pakistan frequently lose security deposits due to unclear rental agreements, unfair deductions for normal wear and tear, and missing move-in condition records. **Kiraya Guard** guides tenants through four structured steps in both **English** and **Urdu** (`LTR` / `RTL`):

1. **Tenancy Agreement Review (`/agreement`)** — Scan or paste a rental contract (text, photo, or PDF) to flag risky deposit, early termination, notice period, and repair clauses with plain-language English and Urdu explanations.
2. **Timestamped Move-In Inspection (`/inspect`)** — Capture room-by-room photos and voice notes at move-in to log pre-existing defects with timestamps.
3. **Move-Out Comparison (`/moveout`)** — Compare move-out photos against your saved move-in record to separate normal wear and tear from chargeable damage.
4. **Deposit Demand Letter (`/letter`)** — Generate, edit, print/save as PDF, or share via WhatsApp a formal security deposit return notice in English or Urdu.
5. **Landlord Acknowledgment (`/ack/[caseId]`)** — Share a read-only case link so a landlord can review and acknowledge the documented condition.

> **Disclaimer:** Kiraya Guard is an informational and documentation tool only. Nothing in the application constitutes legal advice or creates an attorney client relationship. Always consult a qualified advocate for formal legal disputes.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, `next-intl` (EN/UR), `@serwist/next` (PWA) |
| **Hosting (Frontend)** | Cloudflare Workers via `@opennextjs/cloudflare` & Wrangler (`frontend/wrangler.jsonc`) |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2, `httpx` |
| **AI & Agents** | Google ADK (`google-adk`) + `google-genai` (default `gemini-2.5-flash`) |
| **Database & Auth** | Supabase (`backend/supabase_schema.sql`) |
| **Media Storage** | Tigris S3-compatible object storage via `boto3` (`backend/services/r2_storage.py`) |
| **Security** | Cloudflare Turnstile, CORS allowlist, security headers middleware, rate limiting |

---

## Repository Structure

```text
.
├── frontend/
│   ├── app/                  # Next.js App Router pages, metadata layouts, robots.ts, sitemap.ts
│   ├── components/           # UI components, HomeClient, FaqSection, ProductPreview, forms
│   ├── lib/                  # API client, auth helpers, utilities
│   ├── messages/             # English (en.json) & Urdu (ur.json) translations
│   ├── public/               # llms.txt, manifest.json, Lottie animations, service worker
│   ├── open-next.config.ts   # OpenNext Cloudflare adapter config
│   └── wrangler.jsonc        # Cloudflare Workers deployment config
├── backend/
│   ├── main.py               # FastAPI server, SSE streaming & REST endpoints
│   ├── agents/               # agreement_agent, inspector_agent, advocate_agent, checker_agent, humanize
│   ├── services/             # supabase_client.py, r2_storage.py
│   ├── tests/                # pytest suite & smoke tests
│   ├── requirements.txt      # Python dependencies
│   └── supabase_schema.sql   # Database schema for cases & acknowledgments
└── Demo Data/                # Sample agreements and test assets
```

---

## Local Development

### 1. Backend (FastAPI + Google ADK)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Run backend tests:

```bash
cd backend
pytest
```

### 2. Frontend (Next.js 14)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Build for production:

```bash
cd frontend
npm run build
```

---

## Environment Variables

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend FastAPI base URL (e.g. `http://localhost:8000` locally) |

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `GOOGLE_API_KEY` | Google AI / Gemini API key used by `google-adk` & `google-genai` |
| `GEMINI_MODEL` | Optional Gemini model override (defaults to `gemini-2.5-flash`) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key |
| `AWS_ENDPOINT_URL_S3` | Tigris S3-compatible endpoint URL |
| `AWS_ACCESS_KEY_ID` | Tigris access key ID |
| `AWS_SECRET_ACCESS_KEY` | Tigris secret access key |
| `BUCKET_NAME` | Object storage bucket name |
| `TIGRIS_PUBLIC_URL` | Public base URL for stored inspection media |

---

## Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Service health check |
| `POST` | `/agreement` / `/agreement/stream` | Analyze tenancy agreement text or image (JSON or SSE) |
| `POST` | `/inspect` / `/inspect/stream` | Analyze move-in room photos & narration |
| `POST` | `/moveout` / `/moveout/stream` | Compare move-in vs move-out condition |
| `GET` | `/cases` | List authenticated user's saved cases |
| `GET` | `/cases/{case_id}` | Fetch a saved case |
| `PATCH` | `/cases/{case_id}` | Update case metadata |
| `DELETE` | `/cases/{case_id}` | Delete a saved case |
| `POST` | `/cases/{case_id}/ack` | Record landlord acknowledgment |
| `DELETE` | `/account` | Delete authenticated user account and associated data |

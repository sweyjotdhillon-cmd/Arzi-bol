# ⚖️ Arzi-Bol — Voice-to-Legal Engine

> **Giving a voice to the voiceless through serverless, multi-LLM civic technology.**

Arzi-Bol is a voice-first civic-tech web application built for India's unorganised workforce. Citizens facing wage theft, workplace harassment, or civic injustices can speak their grievances naturally in regional dialects (Hindi, Punjabi, Urdu, or English). Arzi-Bol transcribes the audio, maps the facts to the **Bharatiya Nyaya Sanhita (BNS, 2023)** and specialized Indian statutes, and drafts a formal **Pratham Suchna Report (FIR)** ready for police submission—in seconds.

Designed from the ground up for **Zero-Trust BYOK Security**, **Multi-LLM Dynamic Routing**, and **Omni-Browser Web Audio Stabilization**, Arzi-Bol runs entirely on the edge with zero server-side data retention.

---

## 🚀 Key Features & Architecture Highlights

- **Omni-Browser Web Audio Stabilization:** Client-side Web Audio API (`AudioWorkletNode`) captures and encodes microphone input directly into **16 kHz, 16-bit PCM `audio/wav`** (capped at 29 seconds with auto-submit). This bypasses Safari/iOS WebKit, Brave, and Chrome `MediaRecorder` WebM/Opus codec incompatibilities.
- **Zero-Trust BYOK Security:** Bring Your Own Key (BYOK) support via the in-app Settings modal or server-side environment secrets. Powered by Cloudflare Workers (`worker/index.ts`), audio buffers and API keys exist strictly in volatile RAM for the duration of a single request—nothing is logged or written to disk.
- **Multi-LLM Dynamic Routing:** Dynamically routes requests to the user's selected provider and model across **Google Gemini** (`gemini-3.1-flash-lite`), **OpenAI** (`gpt-4o`), **Anthropic** (`claude-3-5-haiku-latest`), and **OpenRouter** (`google/gemini-2.5-flash`), with support for custom model identifiers.
- **Deep Indian Statutory Mapping:** An advocate-grade system prompt maps transcribed grievances to **BNS 2023**, **IPC 1860** (where applicable), and specialized acts including the **IT Act**, **POCSO**, **PWDVA**, **SC/ST (Prevention of Atrocities) Act**, and **Motor Vehicles Act**.
- **Anti-Prompt Injection Hardening:** Untrusted voice transcripts are strictly delimited and sanitized against prompt-injection attempts before reaching the legal drafting model.

---

## 💰 Cost-Effectiveness & Scale

Operating entirely on Cloudflare Edge with serverless AI execution costs micro-cents per petition, completely eliminating traditional legal advocate drafting fees and bridging the justice gap for unorganised workers.

- **Zero Idle Infrastructure Cost:** Cloudflare Workers scale to zero when idle and execute in milliseconds at the edge—no dedicated GPU instances, no always-on VMs, and no database storage overhead.
- **Zero-Retention Economics:** Because petitions are drafted statelessly in memory and exported directly on the client (Copy / Print / PDF), there are zero ongoing storage or compliance-archival costs.
- **Flexible Provider Economics:** Communities, NGOs, and legal-aid clinics can plug in low-cost high-speed models (e.g., Gemini Flash or OpenRouter) or bring their own API keys without vendor lock-in.

---

## 🧠 End-to-End Pipeline

1. **Speak:** The user accepts the legal disclaimer and records up to 29 seconds of voice testimony in Hindi, Punjabi, Urdu, or English.
2. **Stabilize & Encode:** The browser's Web Audio pipeline resamples and encodes the stream into a standard 16 kHz 16-bit mono `.wav` buffer and `POST`s it to `/api/process-audio`.
3. **Transcribe:** The Cloudflare Worker forwards the audio to **Sarvam AI** (`saaras:v4`) for accurate code-mixed Indian dialect transcription.
4. **Route & Draft:** The Worker formats the payload for the selected LLM provider (Gemini, OpenAI, Anthropic, or OpenRouter) and applies the hardened Senior Advocate legal prompt.
5. **Export:** A structured, submission-ready Markdown FIR petition is rendered on screen for instant review, copying, or printing/PDF export.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Web Audio API (`AudioWorkletNode`) |
| **Edge Runtime** | Cloudflare Workers + Wrangler (`worker/index.ts`) |
| **Speech-to-Text** | Sarvam AI (`saaras:v4`) |
| **LLM Providers** | Google Gemini, OpenAI, Anthropic, OpenRouter |
| **Containers** | Docker & Docker Compose (`worker` + `frontend` bridge network) |

---

## 🔐 Environment Configuration (`.env` — Optional)

> **Recommended:** You do **not** need to configure `.env` or `.dev.vars` to test Arzi-Bol. The easiest way to test is to launch the app, click the **Settings (gear) icon** in the top right, and paste your API keys directly into the UI (Bring Your Own Key).
>
> ✨ **Model Recommendation (BYOK):** When using **Google Gemini**, we strongly recommend selecting **`gemini-3.1-flash-lite`** (our default) for the lowest latency, highest reliability, and most consistent legal petition generation during evaluation.

If you prefer server-level testing, you can optionally create a `.env` file at the **root** of the repository (copy `.env.example` to `.env`) and populate `SARVAM_API_KEY` and at least one LLM provider key:

```env
# Speech-to-Text (Required for live transcription)
SARVAM_API_KEY=

# Multi-LLM Providers (Configure at least one for server-side routing)
GEMINI_API_KEY=
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
OPENROUTER_API_KEY=

# Optional Local Networking Defaults
ALLOWED_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
VITE_API_URL=/api
```

> **Security Note:** Never commit `.env` or `.dev.vars` files to version control. Both are gitignored by default.

---

## 🐳 Option 1: Docker Deployment (Recommended)

Run both the Cloudflare Worker API (`:8788`) and the Vite frontend (`:5173`) with automatic `frontend/dist` building and `.dev.vars` injection:

- **Step 1 (Optional):** Creating a `.env` file at the root directory is **optional** (only needed if you want to pre-load server-level keys instead of entering them in the UI).
- **Step 2:** Run:
  ```bash
  docker compose up --build
  ```
  > **Warning:** On the very first run, wait **30–90 seconds** for the `frontend` container to install dependencies and finish compiling `frontend/dist` (before the `worker` service starts) before opening `http://localhost:5173`.
- **Step 3:** Open `http://localhost:5173` in your browser.
- **Step 4 (Configure API Keys):**
  > **Tip (Bring Your Own Key):** The easiest way to test Arzi-Bol is to launch the app, click the **Settings (gear) icon** in the top right, and paste your API keys directly into the UI.

---

## 💻 Option 2: Localhost Deployment (Non-Docker)

**Prerequisite:** **Node.js >= 22.12** is strictly required by Cloudflare Wrangler.

If running directly on your host machine with Node.js, **you must build `frontend/dist` before starting Wrangler**, otherwise Wrangler's static asset binding will fail to serve the UI. Follow these exact sequential steps from a fresh clone:

- **Step 1:** Install root dependencies:
  ```bash
  npm install
  ```
- **Step 2:** Navigate to the frontend and build the assets (the Worker requires `frontend/dist` to exist):
  ```bash
  cd frontend
  npm install
  npm run build
  cd ..
  ```
- **Step 3 (Optional):** Creating a `.dev.vars` file is **optional**. For server-level testing, you may optionally create `.dev.vars` at the **root** of the project (next to `wrangler.jsonc`), **NOT** inside `worker/`, and populate your API keys (`SARVAM_API_KEY`, `GEMINI_API_KEY`, etc.).
  > **Windows users:** Save `.dev.vars` with **LF line endings** (not CRLF). In VS Code, click the `CRLF` indicator in the status bar and select `LF`. Wrangler may mis-parse keys that end with a `\r` character, causing silent authentication failures.
- **Step 4:** Start the local Cloudflare Worker server from the project root:
  ```bash
  npx wrangler dev --local --port 8788 --ip 0.0.0.0
  ```
  > **First-time Wrangler users:** Wrangler may prompt you to log in to a free Cloudflare account in your browser on the first run. This is normal and required for local development. You do **not** need to deploy anything — a free account is sufficient.
- **Step 5:** Open `http://localhost:8788` in your browser.
  > **Note on Wrangler URLs:** Wrangler will output several URLs (e.g., `192.168.x.x`, `10.x.x.x`, `127.0.0.1`). Always use `http://localhost:8788` or `http://127.0.0.1:8788` in your browser. In this mode, **all requests (UI and API) go through port 8788** — there is no separate frontend port.
- **Step 6 (Configure API Keys):**
  > **Tip (Bring Your Own Key):** The easiest way to test Arzi-Bol is to launch the app, click the **Settings (gear) icon** in the top right, and paste your API keys directly into the UI.

---

## 📱 Mobile Testing

> **Important Browser Security Restriction:**
> To test the microphone on a phone (iOS Safari or Android Chrome), you **must** use **Cloudflare Tunnels** (`*.trycloudflare.com`) or **ngrok** (`*.ngrok-free.app`). Mobile browsers strictly block `navigator.mediaDevices.getUserMedia` over plain HTTP LAN IP addresses (e.g., `http://192.168.x.x:5173`), requiring a valid `https://` origin (or `localhost` on the host machine).
>
> If you are running Option 1 (Docker), tunnel port 5173 (`cloudflared tunnel --url http://localhost:5173`). If you are running Option 2 (Localhost), tunnel port 8788 (`cloudflared tunnel --url http://localhost:8788`). Both `*.trycloudflare.com` and `*.ngrok-free.app` origins are explicitly permitted by the Worker's CORS validator.
>
> **Quick tunnel setup:**
> ```bash
> # Install Cloudflare Tunnel (one-time)
> # macOS:   brew install cloudflared
> # Windows: winget install Cloudflare.cloudflared
> # Linux:   https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
>
> # Docker (port 5173):
> cloudflared tunnel --url http://localhost:5173
>
> # Localhost (port 8788):
> cloudflared tunnel --url http://localhost:8788
> ```
> Copy the `https://xxxx.trycloudflare.com` URL printed by cloudflared and open it on your phone. The app will display this URL and you can also scan a QR code if your tunnel tool provides one.

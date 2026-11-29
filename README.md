# ⚖️ Arzi-Bol: Voice-to-Legal Engine

> Giving a voice to the voiceless through serverless, multi-LLM civic technology.

Arzi-Bol is a voice-first web application designed for India's unorganised sector. It allows citizens facing civic or workplace injustices to speak their grievances in regional dialects. The engine transcribes the audio, maps the legal facts to the new Bharatiya Nyaya Sanhita (BNS, 2023), and generates a formal Pratham Suchna Report (FIR) ready for police submission.

## 🚀 Key Features

- **Voice-First Audio Capture:** Client-side Web Audio API encodes microphone input into 16kHz 16-bit PCM `audio/wav` (capped at 29 seconds with automatic submission to stay within Sarvam AI's 30s limit), bypassing browser-specific WebM incompatibilities.
- **Multi-LLM Agnosticism:** Bring Your Own Key (BYOK) or server-side environment support for Gemini (`gemini-2.5-flash`), OpenAI (`gpt-4o`, `o3-mini`), Anthropic (`claude-3-5-sonnet-latest`), and OpenRouter, plus custom model identifiers.
- **Zero-Retention Edge Architecture:** Powered by Cloudflare Workers (`worker/index.ts`). Audio buffers and API keys exist strictly in RAM for the duration of the fetch request. No data is written to disk.
- **Deep Legal Mapping:** The core system prompt acts as a Senior Advocate, mapping raw transcripts to BNS 2023, IPC 1860, and specialized acts (IT Act, POCSO, PWDVA, SC/ST Atrocities Act, Motor Vehicles Act).
- **Anti-Prompt Injection:** Hardened against untrusted audio inputs attempting to override system instructions.

## 🧠 End-to-End Workflow

1. **Speak:** User accepts the liability waiver and speaks a grievance in Hindi, Punjabi, Urdu, or English (up to 29 seconds).
2. **Process:** React encodes a 16kHz 16-bit PCM `.wav` file and POSTs it to `/api/process-audio` on the Cloudflare Worker.
3. **Transcribe:** The worker calls Sarvam AI (`saaras:v4`) to transcribe code-mixed Indian dialects.
4. **Draft:** The Cloudflare Worker formats the exact payload required for the user's chosen LLM (Gemini, OpenAI, Anthropic, or OpenRouter) and passes the transcript through the Master Legal Prompt.
5. **Output:** A structured Markdown FIR petition is returned to the user's screen for review, copy, or print/PDF export.

## 🛠️ Technical Stack

- **Frontend:** React, Tailwind CSS, Vite, Web Audio API (`AudioWorkletNode` + `MediaRecorder` fallback)
- **Edge API & Static Assets:** Cloudflare Workers + Wrangler (`worker/index.ts`)
- **Speech-to-Text:** Sarvam AI (`saaras:v4`)
- **Intelligence:** Google Gemini, OpenAI, Anthropic, OpenRouter

## 💻 Local Development (Docker)

The repository includes a `docker-compose.yml` that runs the Cloudflare Worker (`wrangler dev`) on port `8788` and the Vite frontend on port `5173` over a shared `arzibol-net` bridge network:

- **Frontend UI:** `http://localhost:5173` (port `5173`)
- **Cloudflare Worker API:** `http://localhost:8788` (port `8788`, automatically proxied via `/api` from port `5173`)

### Quick Start with Docker

```bash
cp .env.example .env
docker compose up --build
```

The `frontend` container runs `npm install && npm run build` to populate `frontend/dist` (mounted into the `worker` container) before serving on port `5173`. The `worker` container automatically writes any configured API keys from its environment into `/app/.dev.vars` so `wrangler dev` loads them locally.

Open **`http://localhost:5173`** in your browser. Without API keys in `.env`, you can configure your own Sarvam AI and LLM provider keys directly in the UI Settings modal (BYOK), or test the UI in Local Demo Mode.

> [!WARNING]
> **Mobile / LAN Microphone Testing:** Testing the microphone on mobile devices over a local LAN IP (e.g., `http://192.168.x.x:5173`) requires HTTPS/TLS. Browsers will block `getUserMedia` over plain HTTP outside of `localhost`.

### Environment Variables (`.env`)

Copy `.env.example` to `.env` and populate any provider keys you wish to use as server-side defaults (if omitted, users can still supply keys per-session via the UI Settings modal):

```env
# Speech-to-Text
SARVAM_API_KEY=your_key_here

# Multi-LLM Providers (configure one or more)
GEMINI_API_KEY=your_gemini_key_here
OPENAI_API_KEY=your_openai_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENROUTER_API_KEY=your_openrouter_key_here

# Cloudflare Worker CORS allowlist
ALLOWED_ORIGIN=http://localhost:5173,http://127.0.0.1:5173

# Frontend API base URL (proxied through Vite dev server or nginx to Worker)
VITE_API_URL=/api
```

### Quick Start without Docker (Localhost)

```bash
# 1. Build frontend/dist so Wrangler's ASSETS binding is populated
npm --prefix frontend install
npm --prefix frontend run build

# 2. Terminal 1: Start the Cloudflare Worker API on port 8788
npx wrangler dev --config wrangler.jsonc --local --port 8788

# 3. Terminal 2: Start the Vite Frontend on port 5173
npm --prefix frontend run dev
```

Open **`http://localhost:5173`** in your browser.

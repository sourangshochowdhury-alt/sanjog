# Sanjog (সংযোগ)

**Find it. Play it. Control it. Just by speaking.**

*Scaler × Wispr Flow Hackathon — Track: Everyday Access for All*

---

## Project Overview

**Sanjog (সংযোগ)** is a voice-first, mobile-first, accessible Bengali digital companion built for Bengali-speaking older adults and people with disabilities across India. It focuses on completing one everyday workflow reliably and with dignity:

**SPEAK → UNDERSTAND → CONFIRM → FIND → WATCH → CONTROL**

No login walls, no paid API keys, no crowded menus, and no guesswork.

---

## The Problem

Mainstream video platforms are designed around dense thumbnails, small English touch targets, nested menus, and tiny captions. For Bengali-speaking older adults and people with motor, visual, or digital-literacy barriers, finding a favourite Bengali story, Rabindra Sangeet, or cooking video — and pausing, rewinding, or turning on captions — often requires relying on someone else.

---

## Key Features

- **Genuine Microphone Voice Input (`bn-IN` default)**: Uses the browser's native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) in strict single-utterance mode with distinct connecting/listening/speech-detected states, deduplicated ASR alternative tap-to-fix suggestions, and a 15-second guard timer — never listens in the background and never simulates microphone capture.
- **Mandatory Transcript Confirmation Gate with Live Action Preview**: Every spoken, typed, or demo command is displayed in large editable Bengali text alongside a live pre-confirmation intent preview (`নিশ্চিত করলে হবে:`), plus **Confirm (`নিশ্চিত করুন`)**, **Replay (`শুনুন`)**, **Retry (`আবার বলুন`)**, and **Cancel (`বাতিল`)** before any action executes.
- **Deterministic Local Intent Engine**: Understands Bengali (with Unicode NFC & Bengali nukta normalization), Bengali-English mixed commands (e.g., `"ভিডিওটা pause করো"`, `"subtitle on করো"`, `"bangla golpo dekhao"`, `"first video টা চালাও"`), and English commands — including playback, fullscreen, saved favourites, and browse-all — locally with zero external AI API dependencies. On unclear utterances, Sanjog asks **one short clarifying question** and never guesses.
- **Searchable 18-Video Local Bengali Catalogue**: At least 2 culturally curated Bengali videos in every one of the 8 categories — `বাংলা গল্প`, `রবীন্দ্রসঙ্গীত`, `ভক্তিমূলক`, `শিক্ষামূলক`, `খবর`, `রান্না`, `বিনোদন`, and `স্বাস্থ্য ও জীবনযাপন` — plus local **Saved Favourites (`পছন্দের তালিকা`)** and **Recently Watched (`সম্প্রতি দেখেছেন`)** resume shelf.
- **Real Accessible HTML5 Video Player**: Play/pause/resume, ±10s seek, progress scrubber, volume/mute, playback speed (`0.75×`, `1×`, `1.25×`), fullscreen, next/previous video, save to favourites, native + large high-contrast Bengali WebVTT captions, graceful source fallback with status notice, and in-player voice controls.
- **Transparent Judge Demonstration Mode**: Lets evaluators step through the full 5-step Bengali workflow without a microphone, clearly stating that sample commands are injected rather than simulating microphone recognition.
- **Persistent Accessibility Settings**: Language (`বাংলা` / `English`), voice locale (`bn-IN` / `en-IN`), adjustable font scale (`স্বাভাবিক`, `বড়`, `অতি বড়`), High Contrast mode, Reduced Motion, speech replay speed, and default captions — saved automatically in `localStorage`.

---

## Accessibility Design

Sanjog is **voice-first, never voice-only**:

- **Large Primary Typography**: Bengali-first typography pairing *Hind Siliguri* display headings with *Noto Sans Bengali* body copy and *Plus Jakarta Sans*, with primary controls and transcripts at 20px–28px+ and live 3-level font scaling.
- **Large Touch Targets**: Every button, toggle, and interactive card meets or exceeds 44px–56px hitboxes.
- **High Contrast & Strong Focus**: Dedicated WCAG AAA High Contrast mode (`#000000` / `#FFFFFF` / `#FFE66D`) and clear `focus-visible` outlines across all interactive controls.
- **Keyboard & Screen-Reader Ready**: Semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), skip-to-content link, `aria-live` announcements, and player shortcuts (`Space`, `ArrowLeft`/`ArrowRight`, `C` for captions).
- **Reduced Motion**: Respects `prefers-reduced-motion` automatically and provides an explicit Reduced Motion setting.
- **Graceful Error Recovery**: Every error (permission denied, unsupported browser, no speech, unclear intent, empty search, video playback failure, caption unavailable, offline state) provides actionable next steps: Retry, Edit, Type Instead, Back, or Choose Another Video.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Voice & Speech**: Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) + Web Speech Synthesis API (`speechSynthesis`)
- **Video & Captions**: Native HTML5 `<video>` with `<track kind="captions">` WebVTT (`.vtt`) + synced high-contrast Bengali caption bar
- **Testing**: Node built-in test runner (`node:test` + `tsx`) for deterministic intent and search unit tests
- **Container Runtime**: Multi-stage Node 22 Alpine Docker image serving the production bundle via zero-dependency `serve-dist.mjs` on `0.0.0.0:3000`

---

## Setup Instructions (Local Development)

No API keys or `.env` file are required. Requires **Node.js 20.19+ or 22+**.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge.

To run type-checking and unit tests for the deterministic Bengali intent engine and catalogue search:

```bash
npm run lint
npm test
```

To build and run the production bundle locally on `http://0.0.0.0:3000`:

```bash
npm run build
npm start
```

---

## Docker Instructions

Run the complete production container with a single command (no `.env` file needed):

```bash
docker compose up --build
```

Sanjog binds to `0.0.0.0:3000` and is immediately reachable at `http://localhost:3000`.

---

## Voice Browser Limitations

- **Supported Browsers**: Live microphone recognition (`bn-IN`) relies on the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which works best in **Google Chrome** and **Microsoft Edge** on desktop and Android over `https://` or `http://localhost`.
- **Unsupported Browsers (Firefox, some iOS WebViews)**: Sanjog detects lack of support immediately, explains this in simple Bengali, and highlights the prominent **Text Input Fallback** and **Demo Mode**.
- **Accent & Mixed-Language Recognition**: Because browser ASR may occasionally mishear regional Bengali accents or Banglish phrases, Sanjog enforces a **visible editable transcript confirmation step** before taking action.
- **Speech Synthesis Voices**: Replay (`শুনুন`) selects a `bn-IN` system voice when installed on the user's OS and falls back cleanly otherwise.

---

## Video Attribution & Licences

Sanjog uses only **100% original locally-bundled CC0 audiovisual MP4 streams** (generated for this hackathon prototype with slow cinematic visual movement, warm ambient harmonic audio, and original Bengali WebVTT captions) plus an open public-domain fallback — ensuring instant zero-403 playback even inside offline Docker containers and complete copyright compliance:

| Source | Licence | Usage in Sanjog |
| --- | --- | --- |
| **Sanjog Original Open Library** (`/public/videos/*.mp4`) | CC0 1.0 Universal (Original Open Media) | 10 bespoke locally bundled H.264/AAC CC0 MP4 streams backing all 18 catalogue entries across Bengali Stories, Rabindra Sangeet, Devotional, Cooking, Sweets, Educational, News, Kolkata Heritage, Poetry & Health |
| **Sanjog Bengali WebVTT Captions** (`/public/captions/*.vtt` & dynamic WebVTT) | CC0 1.0 Universal | Time-synced Bengali and English accessibility captions |
| **MDN Web Docs CC0 Blooming Flower** (`interactive-examples.mdn.mozilla.net`) | CC0 1.0 Universal (Public Domain Dedication) | Secondary remote fallback stream |

Every video displays its full source attribution and licence directly inside the player view.

---

## Demo Instructions (For Judges)

1. Open `http://localhost:3000`.
2. Click **"ডেমো মোড চালান"** (or **"ডেমো"** in the top navigation bar) to open the transparent **Judge Demonstration Mode**.
3. Follow the 5 guided steps (or speak/type them directly):
   - **Step 1**: `"একটা বাংলা গল্প দেখাও।"` → Review transcript → click **নিশ্চিত করুন (Confirm)** → matching Bengali story cards appear.
   - **Step 2**: `"প্রথম ভিডিওটা চালাও।"` → Confirm → video #1 opens and plays in the real HTML5 player.
   - **Step 3**: `"ভিডিওটা থামাও।"` → Confirm → player pauses visibly.
   - **Step 4**: `"আবার চালাও।"` → Confirm → video resumes.
   - **Step 5**: `"সাবটাইটেল দেখাও।"` → Confirm → large high-contrast Bengali captions display in real time.
4. Optional edge-case tests in Demo Mode:
   - Try `"হ্যালো কিছু একটা বলো"` to see Sanjog ask one short clarifying question instead of guessing.
   - Open *"সন্ধ্যা আরতি ও শান্তি মন্ত্রপাঠ"* (`ভক্তিমূলক`) and click **সাবটাইটেল** to see graceful Caption Unavailable handling.
   - Open **সেটিংস (Settings)** to toggle **হাই কনট্রাস্ট**, **অতি বড়** text, or **English**, then reload to confirm persistence.

---

## Known Limitations

- Primary video streams and Bengali WebVTT captions are bundled locally under `/public/videos/` and `/public/captions/` so playback works without external CDNs; only the secondary remote fallback URL and optional Google Fonts download require an active internet connection (system Bengali fonts and the explicit offline notice handle offline usage cleanly).
- Web Speech API recognition quality for `bn-IN` varies by device microphone, ambient noise, and browser engine; the editable transcript confirmation step mitigates misrecognition.
- Two catalogue items intentionally omit captions (`hasCaptions: false`) to demonstrate honest "caption unavailable" UX.

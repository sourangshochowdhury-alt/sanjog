# Sanjog (সংযোগ)

**Find it. Play it. Learn it. Stay safe. Just by speaking.**

*Scaler × Wispr Flow Hackathon — Track: Everyday Access for All*  
*Team: Sourangsho Chowdhury and Sanjana Bhattacharya*

---

## Project Overview

**Sanjog (সংযোগ)** is a voice-first, mobile-first, accessible Bengali digital companion built for Bengali-speaking older adults and people with disabilities across India (including West Bengal, Tripura, Assam/Barak Valley, and Bengali communities nationwide).

Sanjog brings together everyday digital entertainment, structured Bengali digital literacy, safe WhatsApp/Meta communication handoffs, verified cybercrime & emergency safety, and an offline-capable local companion assistant inside one calm, dignified experience:

**SPEAK → RECOGNIZE → UNDERSTAND → CONFIRM OR EDIT → ACT → CONTROL**

No login walls, no paid API keys required, no hidden background recording, and no fake integrations.

---

## Key Features

### 1. Core Voice-First Companion (`bn-IN` Default)
- **Genuine Microphone Recognition**: Push-to-talk Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) in strict single-utterance mode with distinct connecting, listening, speech-detected, and error states — never listens in the background and never simulates real microphone capture.
- **Mandatory Transcript Confirmation Gate**: Every spoken, typed, or demo command displays in large editable Bengali text with a live deterministic action preview, **Confirm (`নিশ্চিত করুন`)**, **Replay (`শুনুন`)**, **Retry (`আবার বলুন`)**, and **Cancel (`বাতিল`)** before executing.
- **Wispr Flow & Device Voice Typing Compatibility**: Every text and search field is a standard accessible input supporting external dictation tools such as Wispr Flow or built-in OS voice typing (neither is required to use Sanjog).
- **Deterministic Local Intent Engine**: Understands Bengali (with Unicode NFC & Bengali nukta normalization), English, and Bengali-English mixed commands across Video Watch/Playback, Learn & Grow, Meta/WhatsApp sharing, Help & Safety, and external handoffs — asking one short clarifying question when intent is unclear.

### 2. Watch — Accessible Bengali Video Catalogue & Player
- **18 Curated Local Bengali Videos** across 8 categories (`বাংলা গল্প`, `রবীন্দ্রসঙ্গীত`, `ভক্তিমূলক`, `শিক্ষামূলক`, `খবর`, `রান্না`, `বিনোদন`, `স্বাস্থ্য ও জীবনযাপন`) backed by 10 locally bundled CC0 MP4 streams.
- **Full HTML5 Accessible Player**: Play, pause, resume, restart, ±10s seek, progress bar, volume/mute, speed (`0.75×`, `1×`, `1.25×`), fullscreen, next/previous, save to favourites, **Share on WhatsApp** (confirmed handoff), large high-contrast Bengali WebVTT captions, graceful source fallback, and in-player voice & keyboard controls (`Space`, `ArrowLeft`/`ArrowRight`, `C`).

### 3. Learn & Grow (`শিখুন ও এগিয়ে চলুন`)
- **11 Complete Bengali-First Categories & 24 Genuine Lessons** with practical Indian examples, Read-Aloud audio (`speechSynthesis`), **"আরও সহজ করে বোঝাও" (Simpler Explanation)** toggle, step-by-step instructions, authoritative official references, interactive 3-question quizzes with explanations, local bookmarks, completion tracking, and **Continue Learning**:
  1. Scam Awareness & Online Safety (`প্রতারণা সচেতনতা ও অনলাইন নিরাপত্তা`)
  2. YouTube Mastery (`ইউটিউব শেখা ও ক্রিয়েটর গাইড`)
  3. Instagram Mastery (`ইনস্টাগ্রাম ব্যবহার ও নিরাপত্তা`)
  4. WhatsApp Business & Meta Tools (`হোয়াটসঅ্যাপ বিজনেস ও মেটা টুলস`)
  5. Online Business & Entrepreneurship (`অনলাইন ব্যবসা ও উদ্যোগ`)
  6. Money & Finance (`অর্থ ও আর্থিক শিক্ষা` — with mandatory general-education disclaimer and official RBI/SEBI links)
  7. Learn AI (`কৃত্রিম বুদ্ধিমত্তা (AI) শিখুন`)
  8. Digital Confidence & Everyday Technology (`দৈনন্দিন ডিজিটাল আত্মবিশ্বাস`)
  9. Online Skills & Careers (`অনলাইন দক্ষতা ও ক্যারিয়ার`)
  10. Cybersecurity (`সাইবার নিরাপত্তা ও অ্যাকাউন্ট সুরক্ষা`)
  11. Digital Creativity (`ডিজিটাল সৃজনশীলতা ও কন্টেন্ট তৈরি`)
- Unified search across Bengali script, English, and Banglish with clear badges distinguishing Sanjog lessons from external YouTube/Google handoffs.

### 4. Meta Connect Centre (`সামাজিক যোগাযোগ`) & Trusted Circle (`আমার আপনজন`)
- **7 Meta Ecosystem Services with Honest Integration Statuses**: WhatsApp, WhatsApp Business, Facebook, Facebook Pages, Instagram, Instagram Creator/Professional, and Messenger. Accounts are never shown as connected without genuine OAuth.
- **Top-Priority WhatsApp Handoffs**: Share Sanjog video links (`/?video=<id>`), lesson links (`/?lesson=<id>`), scam-awareness guides, or editable family help messages using validated `https://wa.me/<e164>?text=<encoded>` deep links, Web Share API (`navigator.share`) where available, and clipboard copy fallback. Users always review/edit messages and complete sending themselves inside WhatsApp.
- **Session-Only Trusted Circle (`আমার আপনজন`)**: Add trusted family/caregiver contacts with strict phone validation and mandatory explicit consent. Contacts remain strictly in temporary browser session memory (never persisted to unencrypted storage or uploaded to a server).

### 5. Help & Safety Hub (`সাহায্য ও নিরাপত্তা`) & Google/YouTube Handoffs
- **Verified Indian Official Resources**: National Cyber Financial Fraud Helpline **1930**, National Emergency Response **112**, and the Ministry of Home Affairs National Cyber Crime Reporting Portal (`https://cybercrime.gov.in/`).
- **Mandatory Call Confirmation Gate**: Emergency and trusted calls always show the exact phone number, purpose, explicit notice that Sanjog does not dispatch emergency help or place calls automatically, and Cancel/Confirm controls before opening `tel:`.
- **Practical External Handoffs**: Labelled Google Maps (Hospitals, Pharmacies, Banks, Police with manual area input and explicit optional geolocation permission), Google Search, Google Translate (`bn ↔ en`), and YouTube Search handoffs.

### 6. Local Sanjog Assistant (`সঞ্জোগ সহায়ক`)
- Offline-capable deterministic conversational companion in Bengali and English. Immediately prioritises `1930` / `cybercrime.gov.in` on active OTP/scam/digital-arrest signals, refuses personalised investment/stock advice with RBI/SEBI educational guidance, and links directly to relevant Sanjog lessons and hubs without needing external AI API keys.

### 7. My Library (`আমার সংগ্রহ`) & Accessibility Settings
- Local-first storage for Saved Videos, Recently Watched, Saved Lessons, Completed Lessons, Continue Learning, Language (`বাংলা` / `English`), Speech Locale (`bn-IN` / `en-IN`), 3-level Font Scale, WCAG AAA High Contrast mode, Reduced Motion, speech rate, and default captions.

---

## Privacy & Security

- No always-on microphone or hidden audio recording.
- No login or registration required for core functionality.
- Never requests OTPs, UPI PINs, ATM PINs, CVVs, banking credentials, or Meta/Google passwords.
- Trusted Circle phone numbers stay strictly in session memory and clear automatically when the tab closes.
- Strict URL (`https:` / allowlisted `tel:`) and phone number validation blocks invalid or unsafe handoff URLs.
- Zero client-side API secrets; `.env.example` contains only placeholder documentation and no secrets are committed.

---

## Setup Instructions (Local Development)

No API keys or `.env` file are required. Requires **Node.js 20.19+ or 22+**.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge.

Run type-checking and the full unit test suite (deterministic intent parser, catalogue search, Learn & Grow curriculum, Meta statuses, phone/URL validation, and Sanjog Assistant safety guardrails):

```bash
npm run lint
npm test
```

Build and run the production bundle locally on `http://0.0.0.0:3000`:

```bash
npm run build
npm start
```

---

## Docker Instructions

Launch the production container with one command (no API keys or `.env` required):

```bash
docker compose up --build
```

Sanjog binds to `0.0.0.0:3000` via zero-dependency `serve-dist.mjs` (supporting `GET`, `HEAD`, and HTTP `206` Range streaming for MP4 video playback) and is reachable at `http://localhost:3000`.

---

## Video Attribution & Official Educational Sources

- **Local CC0 Video Library (`/public/videos/*.mp4`) & Bengali WebVTT Captions (`/public/captions/*.vtt`)**: Original CC0 1.0 Universal open media created for this prototype, with MDN Web Docs CC0 fallback stream. Full attribution is shown in the player.
- **Official External Educational Links**: Government of India National Cyber Crime Portal (`cybercrime.gov.in`), RBI Financial Education (`rbi.org.in/financialeducation/`), SEBI Investor Education (`investor.sebi.gov.in`), Startup India (`startupindia.gov.in`), YouTube Creators (`youtube.com/@youtubecreators`), Meta/Instagram Creator Education (`about.fb.com`), and Google AI Skills (`ai.google/learn-ai-skills/`). Sanjog does not claim institutional partnership or endorsement.

---

## Demo Mode (For Judges)

Click **"ডেমো"** in the top navigation bar (or **"ডেমো মোড"** in the footer) to step through a guided multi-module walkthrough covering Bengali video search, playback, pause/resume, captions, WhatsApp share handoff, Scam Awareness, Learn AI, and Help & Safety—with a one-click **Reset Demo** button. Demo Mode transparently injects sample transcripts into the real confirmation pipeline and never pretends simulated speech came from a microphone.

---

## Known Limitations

- Live microphone recognition (`bn-IN`) depends on browser Web Speech API support (best in Chrome/Edge on desktop and Android) and varies with microphone quality, accent, and background noise; the editable confirmation gate and Wispr-compatible text input keep Sanjog usable everywhere.
- External services (WhatsApp, Google Maps/Search/Translate, YouTube Search, official portals) operate via clearly labelled supported handoffs rather than private account scraping or unsupported APIs.
- Two catalogue videos intentionally have `hasCaptions: false` to demonstrate graceful "captions unavailable" handling.

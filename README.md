# NEXUS 0.5.0 — Life OS

NEXUS is a personal Life OS focused on natural capture, focused answers, multilingual interaction, and proactive daily support.

## Included
- Professional capture: raw wording is input, not the saved title.
- Ask Nexus: date-aware and intent-aware answers; asks about the requested scope instead of dumping the whole list.
- Voice input through `/api/voice` with Gemini when `GEMINI_API_KEY` is configured.
- Text / Voice / Text + Voice reply choices using browser speech synthesis for playback.
- Multilingual UI and voice language settings: English, Japanese, Indonesian, Filipino.
- Morning briefing on app open with a spoken briefing button.
- 12 PM check-in while the app is active; browser notifications are used when permission is granted.
- Document extraction through `/api/extract`.
- PWA manifest/service worker foundation.

## Vercel setup
1. Deploy this repository to Vercel.
2. In **Project → Settings → Environment Variables**, add `GEMINI_API_KEY`.
3. Optional: add `GEMINI_MODEL` if you want to select a different Gemini model.
4. Redeploy after changing environment variables.

## Important browser limitation
A web app cannot reliably force iPhone Safari to play audio without user interaction. NEXUS therefore provides a clear **Play morning briefing** action. Also, a JavaScript timer cannot guarantee a 12 PM notification when the browser/app is fully closed. The 12 PM check-in in this build works while NEXUS is active and can use browser notifications when permission is granted. A later production version can add a real push-notification backend for closed-app reminders.

## Data
Tasks and preferences are stored in browser `localStorage` in this prototype. Cloud Gemini requests happen only for voice/document/cloud-understanding actions.

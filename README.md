# NEXUS 0.4 — Voice Engine

## What changed
- Replaces Safari SpeechRecognition with MediaRecorder microphone capture.
- Sends short recordings to `/api/voice` for transcription.
- Uses Gemini API server-side through `GEMINI_API_KEY`.
- Ask Nexus supports Text / Voice / Text + Voice reply choices.
- Ask Nexus filters answers to the specific date requested, including `tomorrow`, `today`, and dates like `Sep 1`.
- Tell Nexus uses the same microphone recording path.

## Vercel environment variable
Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.

The API key stays server-side and is not placed in `index.html`.

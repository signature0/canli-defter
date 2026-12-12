# TYT Biyoloji — Canlı Defter · Plan (compressed pipeline)

PO brief (2026-12-13, 02:50 +04, voice-of-thought): turn the TYT Biology TR+EN book PDF
into a much more interesting interactive website; easier to digest and remember; not boring;
use learning-psychology research + animation craft; studio researches autonomously; deliver
something visible in the morning.

## Pipeline compression (rule 8)
- BA interview: SKIPPED (PO asleep). Assumptions logged in decisions/ledger.md instead.
- PM scope: single MVP wave (below); NEXT/LATER captured here.
- Brand/UX tokens: folded into style.css (:root token block) — paper/ink/green system, dark-mode auto.
- Builder: orchestrator-direct (vanilla JS, zero deps, zero build). Pi not used: local 27B
  unavailable without evicting ComfyUI on pop's GPU overnight; orchestrator verified via
  headless-Chromium QA per studio law.
- QA: node playwright harness (cache/scratch/tyt_qa.mjs) — 11 routes, render asserts, click
  flows, punnett logic, console-error watch → PASS, 0 errors. Vision QA home screenshot: 8/10.

## MVP (built tonight)
Reader (page-chunked, TR/EN focus modes) · retrieval-practice question cards with
self-explanation prompt + confidence-based Leitner (1/2/4/9/30d) · mixed interleaved exam ·
error log (book's own error-tracking design) · 3 animated concept labs (osmosis sim, mitosis
phases, interactive Punnett) · progress everywhere.

## NEXT / LATER
- Fold learning-science research memo (delegated) → any missed evidence patterns.
- Term flashcards from section headings (richer vocabulary layer).
- Ch7–8 practice items use non-standard format; parse their variant markers.
- PWA manifest for offline phone use; localStorage backup/export.
- Audio read-aloud (TR TTS) for vocabulary; dark-mode contrast audit on eyebrow text.

## Links
Local: http://127.0.0.1:8642/ (systemd unit tyt-bio-serve, python http.server)
QA: cache/scratch/tyt_qa.mjs → VERDICT PASS · screenshots cache/scratch/tyt_*.png

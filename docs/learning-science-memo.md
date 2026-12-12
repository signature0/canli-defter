# TYT Bio Interactive Site — Learning-Science Feature Spec Memo

Target: 140pp bilingual (TR+EN) TYT biology PDF → zero-build static SPA (vanilla JS/CSS/SVG/canvas, localStorage only). Prioritized P0 → P2. Each item: evidence + citation → concrete browser pattern.

---

## P0 — the core study loop (build these or nothing else matters)

### 1. Retrieval practice (testing effect)
- **Evidence:** Testing beats re-reading durably (61% vs 40% one week later, Roediger & Karpicke 2006, *Psychological Science*); rated "high utility" among 10 techniques (Dunlosky et al. 2013, *Psychological Science in the Public Interest*).
- **UI pattern:** Every section ends in flashcards + a 5–8 question TYT-style quiz. **Recall-before-reveal gating:** the answer stays hidden until the student types/taps an answer; a 3-button confidence rating ("solid / shaky / no idea") is recorded *before* reveal. All state in `localStorage`.

### 2. Spaced repetition (distributed practice)
- **Evidence:** One of the most robust effects in psychology (Cepeda et al. 2006, *Psychological Bulletin* meta-analysis); longer inter-study intervals favor long-term retention (Cepeda et al. 2008). Works for L2 vocab too (meta-analysis, *The Modern Language Journal*, 2022).
- **UI pattern:** Client-side Leitner/SM-2-lite scheduler. Each card belongs to a box (interval 1d/3d/7d/14d/30d); confidence + correctness move it. Home screen = **"Bugün çalışılacaklar" (due today) queue** with per-chapter due badges. One JSON object in localStorage; add "export/import progress" as a JSON file for backup.

### 3. Cognitive-load engineering (chunking, segmentation, signaling, coherence)
- **Evidence:** Cognitive Load Theory (Sweller 1988); split-attention effect — separated text and diagrams hurt learning (Ayres & Sweller 2005); coherence principle — extraneous material hurts (Mayer et al. 2001 experiments); segmenting animated lessons helps (Mayer & Chandler 2001).
- **UI pattern:** One concept per screen-card (chunk); long chapters become ordered card sequences with a visible step counter. Diagram labels sit **inside** the SVG, with hover-linking: hovering a text sentence highlights the matching diagram region (signaling). No decorative stock biology imagery, ever (coherence). Max ~6 bullets per card; details go behind disclosure (see #10).

### 4. Dual coding / multimedia (words + pictures)
- **Evidence:** Dual-coding theory (Paivio 1990); multimedia principle — people learn better from words + pictures than words alone (Mayer & Anderson 1991; Mayer 2001, *Multimedia Learning*).
- **UI pattern:** Every dynamic process (osmosis, mitosis/meiosis, enzyme action, transport across membrane, photosynthesis) gets a **step-controlled SVG/canvas animation**: play/pause + step ⬅➡ buttons, each step with one caption sentence (segmenting + pretraining principle: name the parts with static labeled diagrams *before* animating them). Biology is the ideal subject for this — it's the site's differentiator vs the PDF.

### 5. Worked examples + self-explanation prompts
- **Evidence:** Worked-example effect (Sweller 1985); completion problems with faded steps outperform full study (Renkl et al. 2002); self-explanation prompts improve comprehension (Chi et al. 1989; meta-analysis g ≈ 0.55, Bisra et al. 2018, *Review of Educational Research*).
- **UI pattern:** Genetics (monohybrid/dihybrid crosses, blood types) as interactive worked examples: **step-reveal buttons** ("sonraki adım →"), each Punnett square built one row at a time, plus prompts — *"Neden F₂'de 3:1 çıkar? Kendi cümleni kur."* — with a free-text box saved locally (never graded). Last example in each set is a **completion problem** with the final step(s) blank.

### 6. Bilingual vocabulary system (the L2/academic-register piece)
- **Evidence:** Vocabulary needs many spaced, retrieved encounters, not one gloss (Webb & Chang 2015, *Studies in Second Language Acquisition*; Schmitt & Schmitt 2020 frequency-count work); spaced retrieval beats re-reading for L2 form–meaning links (Nakata 2011; MLJ 2022 meta-analysis); side-by-side parallel text splits attention (CLT split-attention, Ayres & Sweller 2005).
- **UI pattern:** **Tap-any-word glossing** — TR exam terms (e.g. *difüzyoz, kofiller, mayoz bölünme*) are marked in the text; tap → small popup with EN gloss + one-line definition + diagram thumbnail. Tapped terms auto-accumulate into a **personal SRS word list** fed into the same Leitner queue. **Exam mode = Turkish-only** (TYT is read in Turkish; the site shouldn't train dependence on EN); EN is a *scaffold on demand*, never a full parallel translation. A separate "TYT term list" per chapter (these terms are tested verbatim) with EN support folded into the same flashcard deck.

---

## P1 — quality multiplier (add once the P0 loop works)

### 7. Desirable difficulties (anti-fluency design)
- **Evidence:** Conditions that feel harder often stick longer (Bjork & Bjork 2011, "Creating Desirable Difficulties"). Rereading *feels* productive but isn't (Dunlosky et al. 2013).
- **UI pattern:** No answer shown on hover — only on deliberate reveal; quizzes draw from shuffled pools, not in-reading-order; a small footer line normalizes the effort: *"Zor hissediyorsan çalışıyor."* (If it feels hard, it's working.)

### 8. Interleaving (mixed practice)
- **Evidence:** Interleaved math practice beat blocked practice on tests despite worse practice-phase performance (Rohrer & Taylor 2007, *JEP: Learning, Memory & Cognition*).
- **UI pattern:** **"Karışık quiz" mode** mixing question types across chapters (mitosis vs meiosis vs cytokinesis; diffusion vs osmosis vs active transport; organelle functions) — forcing strategy selection on confusable pairs, which is exactly how TYT asks them. Offer as "mix last 3 chapters" default.

### 9. Generation effect (produce before you see)
- **Evidence:** Items you generate are remembered better than items you read (Slamecka & Graf 1978, *JEP: Human Learning and Memory*).
- **UI pattern:** Before each animation or explanation: **predict-first** micro-interaction — "Bu hücre tuzlu suya konursa ne olur?" tap 1 of 3 outcomes → *then* play the animation to confirm. Definitions appear as cloze blanks first ("Boşluk: suyun ___ yoluyla geçişi") before the full card.

### 10. Elaborative interrogation
- **Evidence:** Answering "why is this true?" about read statements improves recall and inference (Pressley et al. 1992; Duran et al. 2006 meta-analysis on why-questions).
- **UI pattern:** Fact-cards about structure↔function get a **"Neden böyle?" flip**: student thinks/taps a hint, then a model answer. Best targets: *kas hücresinde neden çok mitokondri var?*, *neden ince bağırsak villusları bu kadar katlı?*

### 11. Feedback timing & quiz mechanics
- **Evidence:** Immediate feedback can be worse than delayed for retention (Pashler et al. 2005, *JEP: Learning, Memory & Cognition*); feedback helps learning when it doesn't just invite re-reading the answer (Butler, Kuo & Vadillo 2011).
- **UI pattern:** Simple recall cards: immediate reveal (short gap). Quizzes: **batch feedback at end of a 5–8 item run**, with per-item "why" explanations; wrong items are auto-dropped into tomorrow's Leitner box and re-asked first next session.

### 12. Progressive disclosure (reading UX for dense text)
- **Evidence:** Progressive elaboration reduces initial learning burden (Carroll & Rosson 1987); CLT: manage intrinsic load by controlling information rate (Sweller 1988).
- **UI pattern:** Three disclosure levels per concept: (1) one-sentence core claim, (2) "Detay" expand — mechanism + labeled diagram, (3) "TYT notu / derinlemesine" — exceptions, trick questions, exam traps. Level 1 is the default so the page never reads like the 140-page wall.

### 13. Typography & whitespace (this is the stated pain point)
- **Evidence:** Optimal line length 45–75 chars/line, line spacing ≥1.5 (WCAG 2.3.1, research-referenced); wider page margins improved comprehension and reduced mind-wandering in recent controlled experiments (Bodner et al. 2025, *JEP: General*, Univ. of Minnesota).
- **UI pattern:** Single column ≈ 65ch, line-height 1.6–1.7, generous margins (max-width ~720px centered), dark/light toggle, a font stack with full Turkish glyph coverage (İı Şş Ğğ Çç) — test with a TR-diacritics-heavy paragraph. No justified text.

### 14. Competence feedback (self-determination theory)
- **Evidence:** Autonomy, competence, relatedness sustain intrinsic motivation (Deci & Ryan 2000, *American Psychologist*); competence-visible progress improves engagement (Sailer et al. 2013 on game elements as information).
- **UI pattern:** **Mastery map** — 8 chapters as nodes whose fill % = SRS card strength (real mastery, not page-views); "chain" counters optional and unobtrusive; student *chooses* today's queue vs follows it (autonomy). Progress survives offline, one localStorage key + JSON export.

---

## P2 — nice-to-have, cheap, but only after P0/P1

### 15. Pre-testing (productive failure)
- **Evidence:** Unsuccessful pre-tests before study enhance later learning (Richland et al. 2009, *Psychonomic Bulletin & Review*; Kornell et al. 2009).
- **UI pattern:** 3-question un-graded "chapter check" *before* first read; post-quiz next to it shows personal growth — competence feedback, not a grade.

### 16. Mnemonic badges
- **Evidence:** Encoding-specificity/organization aids recall (Bower & Clark 1969 keyword/imagery work); Turkish bio teachers already rely on them.
- **UI pattern:** Where classic TR mnemonics exist (e.g. kingdom mnemonics, mitosis phase order), show a 🧠 badge with the mnemonic + a tiny image; mark clearly as memory hook, not content.

---

## Pitfalls to explicitly design against

1. **Seductive details:** interesting-but-irrelevant trivia/images *hurt* comprehension and transfer (Harp & Mayer 1998, *JEP: Psychology, Learning & Cognition*; Mayer et al. 2001 coherence experiments). → Fun is allowed only where it *is* the learning (animation of a process), not as wallpaper trivia.
2. **Gamification undermining motivation:** expected tangible rewards/badges reliably dent intrinsic motivation (Deci, Koestner & Ryan 1999, *Psychological Bulletin* meta-analysis). → No XP shop, no leaderboards (no peer on localhost anyway); keep game elements purely informational (mastery %, due queue).
3. **Navigation as cognitive load:** toggles, tabs, settings, and novel per-page interactions consume working memory that should go to biology (split-attention principle, Ayres & Sweller 2005). → One consistent card/quiz interaction model everywhere; keyboard-first (space = reveal, 1/2/3 = confidence, ←/→ = step); max two clicks from home to any concept.
4. **Fluency illusion marketing:** the site must *reframe* effort, not maximize comfort — if everything feels easy the student is re-reading, not learning (Bjork & Bjork 2011). → Copy + design should make productive struggle legible ("Bugün 32 kart hatırladın — bu okumaktan zor, ama işe yarıyor").

---

## MVP cut (if forced)
P0 items 1, 2, 3 + 6 (cards + scheduling + chunking + tap-gloss word list) are the whole product; 4 (step animations) is the "not boring" engine — do at least 3 flagship animations (osmosis, mitosis, enzyme). Everything else is iteration.

### Shared client state (one localStorage schema)
`{ srsBoxes, dueQueue, tappedTerms[], chapterMastery, quizLog, settings{lang, theme} }` — all serializable to one JSON backup file, no backend needed.

# tyt-bio-live

> Studio OS project · Created {date} · PO: Mazen · Orchestrator: Hermes · Engineer: Pi

## Status
- **Stage:** DISCOVERY (Gate 1 pending)
- **Last updated:** {date}
- **Next action:** {single most important next step}

## Where things live
| Area | Path |
|---|---|
| Project docs (knowledge base) | `docs/00-project/ … 12-post-release/` |
| Requirements (REQ/TECH/UX) + **evidence registry (EV)** | `docs/03-requirements/`, `docs/04-technical/`, `docs/06-ux-ui/`, `docs/01-discovery/evidence-registry.md` |
| Roadmap / scope (MVP · NEXT · LATER · CUT) | `docs/00-project/roadmap.md` (owned by **PM**) |
| Board (issues) | `issues/` — run `board.py board` |
| Decisions (ADR + gates) | `decisions/` |
| Handoffs | `handoffs/` |
| Research | `research/` (competitors/, screenshots/, references/, github/) |
| QA evidence + **visual baselines** | `qa/` (evidence/ + baseline/) |
| Post-release loop (MEASURE→LEARN→IMPROVE) | `docs/12-post-release/` |
| Code | `src/` · `tests/` |

## Board quick commands
```bash
B="python3 /AI/agents/workspaces/studio-os/scripts/board.py"
$B board            # kanban
$B coverage         # requirement traceability
$B research         # evidence registry (EV-xxx) + flags
$B gates            # quality gates
$B show REQ-001     # one issue + its trace chain
```

## Conventions (read before working here)
- `/AI/agents/workspaces/studio-os/CONVENTIONS.md` — IDs, frontmatter, docs, git
- `/AI/agents/workspaces/studio-os/ORCHESTRATION.md` — pipeline, gates, handoffs
- Agent role you are acting as: `/AI/agents/workspaces/studio-os/agents/<role>.md`

## Document index (fill as docs are created)
| Doc | Status |
|---|---|
| 00-project/brief.md | draft |
| 00-project/plan.md | draft |

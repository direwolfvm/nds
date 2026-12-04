# AGENTS.md

Instructions for coding agents working in this repository.

## What this is

A private, episodic alternate reality game for a parent and two young children: a fake warehouse console that slowly reveals a facility supplying the North Pole. Read `docs/STORY_BIBLE.md` before writing any player-visible text, and `docs/AUTHORING.md` before changing content.

## Hard rules

1. **The site never admits it is a game.** No chapters, levels, scores, badges, "puzzle", "hint", "clue", "unlock" or "congratulations" in anything the family can see. Puzzles are *procedures*; hints are *notes left by staff*. No Christmas styling. Santa is not named before episode 6.
2. **Unreleased content stays on the server.** Content is loaded by `src/lib/content.ts` and filtered through `getWorld()`. Never import content into a client component, never pass an unfiltered record as a prop, never put answers in props. Client components receive only the shape of a form.
3. **Puzzle answers are checked in `src/lib/engine.ts` on the server**, deterministically. No language model decides success or narrates the story live.
4. **Fictional controls and real controls never mix.** Console procedures change only the story state. Real operations are `src/lib/ops.ts`, reachable only through `tools/nds.ts` or `/api/admin` with the parent token.
5. **State transitions are idempotent.** `tick()` must be safe to run any number of times. Never write code that resets or rewrites `released` or `solved` on deploy.
6. **GPU work goes through the lease proxy** (port 8189). Never call ComfyUI on 8188, never force or revoke another app's lease. See `docs/MEDIA_GUIDE.md`.
7. **No secrets, no family names, no personal details in the repository.** Secrets are named in `docs/OPERATIONS.md` and live in Secret Manager. Do not print them.
8. **A merge to `main` is a production deploy.** Do not merge, deploy, change secrets or delete data without the parent's explicit go-ahead in the conversation.
9. **Nothing frightening.** No threats, no danger to children, no villain.

## Writing style for player-visible text

Plain, tired, specific workplace English. Short sentences. Each character has a voice (see the story bible). Humour is deadpan and comes from people, not from the narrator. A seven-year-old reads much of this aloud: prefer common words, and keep any text a puzzle depends on especially simple.

## Layout

| Path | What |
|---|---|
| `content/` | The story as YAML. Most changes happen here. |
| `media/manifest.yaml`, `media/style.yaml` | Media assets and the visual reference library |
| `src/lib/engine.ts` | Release rules, visibility, puzzle checking, hint levels (pure functions) |
| `src/lib/world.ts` | Per-request world: state + content + filtering helpers |
| `src/lib/store.ts` | Firestore or local JSON state; clock override for rehearsal |
| `src/lib/ledger.ts` | Derived inventory. On-hand is never typed in. |
| `src/lib/ops.ts`, `tools/nds.ts` | Parent operations and their CLI |
| `src/lib/validate.ts`, `tools/validate.ts` | Content checks |
| `src/app/(console)/` | The console screens |
| `src/proxy.ts`, `src/lib/access.ts` | Device gate and parent token |
| `tools/media.ts`, `tools/review.ts` | Media generation and local review |

## Before you finish

```bash
npm run validate && npm run typecheck && npm test && npm run build
```

When you add a puzzle, add a test that derives its answer from the clue records. When you add an episode, add a test that nothing from it is visible before its opening event. After changing a screen, load it in the browser at desktop and phone width.

## Next.js

This is Next.js 16. Middleware is `src/proxy.ts`; `params`, `searchParams` and `cookies()` are async. Read the guides in `node_modules/next/dist/docs/` before using an API you have not used in this version.

## Agent skills

Jordan's standing conventions are in the `operator-playbooks` skill (personal persona: Google Cloud, project `permitting-ai-helper`, region `us-east4`). The one-time `/setup-matt-pocock-skills` has not been run in this repository yet.

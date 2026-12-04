# nds

An episodic Christmas mystery for one family, dressed as the internal console of a remote logistics facility. Over December 2026 the family "discovers" the site, repairs it one procedure at a time, and gradually learns who the facility's only customer is.

**This repository contains spoilers.** Everything under `docs/` and `content/` is for the parent and for coding agents.

| Read | For |
|---|---|
| [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md) | The world, the people, the rules of the technology |
| [docs/EPISODE_PLAN.md](docs/EPISODE_PLAN.md) | Six episodes, what is built and what is still to write |
| [docs/PUZZLES.md](docs/PUZZLES.md) | Every puzzle, answer and hint |
| [docs/AUTHORING.md](docs/AUTHORING.md) | Adding notices, events, puzzles, tables, cameras |
| [docs/MEDIA_GUIDE.md](docs/MEDIA_GUIDE.md) | Generating, reviewing and publishing pictures and clips |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Deploying, registering devices, hints, steering the story |
| [AGENTS.md](AGENTS.md) | Rules for coding agents |

## How it works

- **Engine** (`src/lib`): a small release engine. Authored *events* are released by calendar time, by puzzle completion, by delay after either, or by parent approval. Every record the family can see is gated on an event and filtered on the server.
- **Content** (`content/*.yaml`): the story, as data. The engine has no episode-specific code.
- **State**: one Firestore document for the whole family (a JSON file in `.data/` locally). Deploys never reset it.
- **Media** (`media/`): a manifest plus a local generate, review, approve, publish workflow. Approved files go to a private bucket and are streamed by the app only once released.
- **Access**: no login page. A family device is registered once by a provisioning link; anyone else gets a bare 403.

Stack: Next.js 16 (App Router, server components), TypeScript, Firestore, Cloud Storage, Cloud Run.

## Running locally

| | |
|---|---|
| Reach | Localhost only |
| Host | Mac |
| Port | 8714 (site), 8715 (media review). Dev servers; not always-on. |
| Binds | 127.0.0.1 |
| Auth | None locally (the device gate is off unless `NDS_TERMINAL_KEY` is set) |

```bash
NPM_CONFIG_USERCONFIG=/dev/null npm install
```

```bash
npm run dev
```

Then open http://127.0.0.1:8714. Useful commands:

```bash
npm run validate
```

```bash
npm test
```

```bash
npm run nds -- help
```

State is in `.data/world.json`; delete it or run `npm run nds -- reset` to start again.

## Deploy

| | |
|---|---|
| Live target | Cloud Run service `nds-ops`, project `permitting-ai-helper`, region `us-east4`, on its generated `run.app` address |
| Command | Merge to `main` (GitHub Actions, keyless), or `gcloud builds submit --config cloudbuild.yaml --project permitting-ai-helper` |
| Health | `<service url>/api/health` |

See [docs/OPERATIONS.md](docs/OPERATIONS.md).

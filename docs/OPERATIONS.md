# Operations

Deploying, watching progress and steering the story. For a parent or an agent acting for one.

## What runs where

| | |
|---|---|
| Site | Cloud Run service `nds-ops`, project `permitting-ai-helper`, `us-east4`. No custom domain on purpose. |
| World state | Firestore database `nds-ops`, document `world/main`. One family, one shared story. |
| Media | Private bucket `permitting-ai-helper-nds-media`, streamed by the app |
| Secrets | Secret Manager: `NDS_TERMINAL_KEY`, `NDS_PARENT_TOKEN` |
| Identities | `nds-runtime` (the service), `nds-deployer` (GitHub Actions through Workload Identity Federation) |

The service URL: `gcloud run services describe nds-ops --region us-east4 --format 'value(status.url)'`

## Deploy

A merge to `main` deploys (`.github/workflows/deploy.yml`): validate, typecheck, test, Cloud Build, then a health check on `/api/health`. By hand, from a checkout:

```bash
gcloud builds submit --config cloudbuild.yaml --project permitting-ai-helper
```

Media is separate and safe to run at any time: `npm run media -- publish`.

Player progress lives in Firestore, so deploys do not reset it. Content edits take effect on deploy; events already released stay released, and a new record gated on an already-released event appears at once.

## Registering a family device

The site shows "403 Terminal not registered" to any device without the terminal cookie. To register one, open this link **once on that device** (it sets a 400-day cookie and lands on the dashboard):

```bash
echo "$(gcloud run services describe nds-ops --region us-east4 --format 'value(status.url)')/enroll/$(gcloud secrets versions access latest --secret NDS_TERMINAL_KEY --project permitting-ai-helper)"
```

Do this before the children see the device, then show them the plain address. To revoke every device, add a new version of `NDS_TERMINAL_KEY` and redeploy.

## Parent commands

Locally these act on `.data/world.json`. To act on production:

```bash
export NDS_URL="$(gcloud run services describe nds-ops --region us-east4 --format 'value(status.url)')"
```

```bash
export NDS_PARENT_TOKEN="$(gcloud secrets versions access latest --secret NDS_PARENT_TOKEN --project permitting-ai-helper)"
```

| Want to | Command |
|---|---|
| See progress (solved, attempts, hint levels, released events) | `npm run nds -- status` |
| See what is coming and what blocks it | `npm run nds -- upcoming` |
| See recent attempts and releases | `npm run nds -- log` |
| Release the next hint | `npm run nds -- hint ep1.restore` |
| Post a notice tonight | `npm run nds -- notice --from "S. Okoro, Night Security" --subject "..." --body "..." --board Handover` |
| Remove one | `npm run nds -- unnotice <id>` |
| Advance the world now | `npm run nds -- release ep1.d2` |
| Stop something happening yet | `npm run nds -- hold ep2.open` then `unhold` |
| Move a calendar date | `npm run nds -- at ep2.open "2026-12-09T07:00"` |
| Solve a puzzle for them | `npm run nds -- solve ep1.restore` |
| Open a module by hand | `npm run nds -- unlock procurement` |
| Approve an event marked `approval: true` | `npm run nds -- approve <event>` |
| Rehearse another day (not production) | `npm run nds -- clock "2026-12-09T08:00:00-05:00"` |
| Start over (not production) | `npm run nds -- reset` |

The admin endpoint (`/api/admin`) answers 404 to anything without the parent token. It cannot be reached from the console the family uses, and none of the console's own "procedures" touch real infrastructure.

## If something goes wrong

| Symptom | Do |
|---|---|
| They are stuck | `hint <puzzle>`; if still stuck, `solve <puzzle>` and let the story carry on |
| They solved late and an episode would collide | Nothing: follow-ups shift in order. Use `at` or `hold` to tune. |
| A picture does not show | It must be `approved` in the manifest, deployed, and published to the bucket |
| Wrong content went out | Remove or fix the record in the YAML and deploy. `hold` only stops events that have not been released yet. |
| Production state must be reset | Not offered by the tool. Delete `world/main` in the Firestore console, deliberately. |

## Personalization

Names are never in the repository. Add them as live notices against production; they are stored only in Firestore. The closing message of episode 6 is intended to be posted this way.

## Costs

Cloud Run scales to zero; Firestore and the bucket are within free allowances at this size. OpenAI stills are the only real spend (a few cents each). Video uses the home GPU.

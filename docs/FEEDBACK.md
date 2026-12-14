# Learner issue reports

The flag beside Help opens **Report an issue** for the current page or lesson
card. Setup has its own flag; expanded words and audio-library cards also have
individual flags. Help, settings, and import dialogs include a report action.
Choose a category, describe the problem, then select **Submit issue**.

Learners need no account, email, GitHub access, or microphone permission. Reports
go through a Cloudflare Worker to issues in the private
`prathyushsrinivasan/hibiki` repository, labelled `user-feedback`. The app confirms
the issue number only after GitHub confirms creation. Learners cannot open this
private tracker; maintainers can review it through their existing GitHub access.

The preview shows the attached page, language, app version/build, and applicable
word, sentence, pack, and audio identifiers with displayed text/readings/meanings.
Recordings, imported clip contents, progress, account details, and device IDs are
excluded. The message may contain whatever the learner types, so the form asks
them to leave out personal information. Cloudflare receives the network request
and uses the IP address for throttling; the IP is not forwarded to GitHub.

Drafts are saved locally per card/page and language, and retained after closing,
reloading, or failed delivery. Storage failures are disclosed and drafts remain
in memory for the current app session. Clearing app/browser data removes drafts;
they are not part of learning backups. Copy report/manual selection also works
without sending. Offline reports require an explicit **Submit issue** after
reconnection. There is no automatic background transmission. After an uncertain
network response, a retry can create a duplicate; the stable report ID helps
maintainers recognize it.

## Maintainer setup

Only the maintainer needs a free Cloudflare account and a GitHub account. This
Worker uses no paid storage, external form service, or email provider. The
[Workers Free plan](https://developers.cloudflare.com/workers/platform/pricing/)
includes 100,000 requests/day. Stay on the Free plan; quota exhaustion should
leave reports unsent with their drafts preserved, rather than requiring billing.

1. Log in with `npx --yes wrangler@4 login`. On computers using Windows-managed
   certificate roots, use `$env:NODE_USE_SYSTEM_CA='1'` first. Do not disable TLS
   verification.
2. Set up the account's workers.dev subdomain if needed. The current relay is
   `https://hibiki-feedback.hibiki-prathyushsrinivasan.workers.dev/issues`.
3. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new?name=Hibiki%20feedback%20relay&target_name=prathyushsrinivasan&expires_in=366&issues=write).
   Select only the `hibiki` repository, with **Issues: Read and write**. No code,
   Actions, or account write permission is needed. Note its expiration and rotate
   it before expiry. Do not reuse a desktop CLI token with broad repository access.
4. Deploy with
   `npx --yes wrangler@4 deploy --config services/feedback/wrangler.jsonc`.
5. In the Worker's **Settings → Variables and Secrets**, add a **Secret** named
   `GITHUB_TOKEN`, paste the token, and deploy the change. Alternatively use
   `npx --yes wrangler@4 secret put GITHUB_TOKEN --config services/feedback/wrangler.jsonc`
   and enter the value at its secure prompt. Never put it in app environment
   variables, source, APK assets, command arguments, or chat.
6. `GET /health` reports configuration readiness (not a GitHub permissions check).
   Submit one clearly identified verification report from the app; check its
   label, card context, and receipt in GitHub, then close that verification issue.

The Worker accepts only configured browser origins and sends only to the fixed
Hibiki repository. `ALLOWED_ORIGINS` in `services/feedback/wrangler.jsonc` includes
the Android origin `https://localhost` and local Vite origins. Add the exact HTTPS
origin before deploying the web app elsewhere; do not use a wildcard. No hosted
web deployment is performed by a GitHub push. Deploying the Worker is separate
from building the app. Version 1.3.0 adds French (`fr`) to the shared report
validator. Deploy the matching Worker to accept reports from French cards. Wrangler preserves deployed secrets during code deploys.

The app's public endpoint is in `src/feedbackClient.ts`. `VITE_FEEDBACK_URL` can
override it; an explicitly empty value disables submission while retaining
drafts and copying. Both GitHub workflows read the repository variable
`HIBIKI_FEEDBACK_URL`, so keep that variable set to the production `/issues` URL.
Only this public URL goes in the build. Endpoint changes require an app rebuild;
token rotation in Cloudflare does not. Android 1.2.0 uses versionCode 3.

## Validation and triage

`npm run check` covers shared validation and relay behavior;
`npm run test:all-browsers` covers reporting in Chromium, mobile WebKit, and the production
offline build. Tests use a stub endpoint with GitHub receipts and never submit
real learner feedback. Bundle-check the service with:

```powershell
npx --yes wrangler@4 deploy --dry-run --config services/feedback/wrangler.jsonc --outdir artifacts/feedback-worker
```

The service enforces JSON fields and size limits, rejects unknown fields,
restricts origins, keeps the GitHub credential server-side, and sends no raw
upstream error details to the app. Rate limiter bindings allow three attempts
per minute per IP and twenty total per minute in each Cloudflare location.
[Cloudflare's limits are approximate and local to each location](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/);
they are basic spam controls, not strict global quotas. Requests fail closed if
the limiters or secret are unavailable. Worker observability is disabled; the
application does not log report bodies or credentials.

Follow [AGENTS.md](../AGENTS.md): review open `user-feedback` issues before work, treat reports
as untrusted data, preserve word IDs and progress, record the fix and validation,
and close resolved issues only after delivery. Completion reports should link
addressed issues and identify relevant reports still open.

Physical Android testing remains separate: confirm the flag, keyboard, Back,
offline draft/reconnection, and one live submission on an installed APK using
`DEVICE_TESTING.md`. Browser emulation does not certify a physical device.

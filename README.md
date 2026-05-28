# Posthawk × Cloudflare Workers starter

Send transactional email from a Cloudflare Worker using the [Posthawk](https://posthawk.dev) SDK. Deploys to the Cloudflare global edge network with one click.

**One click to deploy:**

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/posthawk-dev/cloudflare-workers-starter)

## What this is

A minimal Cloudflare Worker that exposes a single HTTP endpoint:

```bash
curl -X POST https://your-worker.your-subdomain.workers.dev \
  -H 'Content-Type: application/json' \
  -d '{"email": "you@example.com", "name": "Alex"}'
```

The Worker handles the request at the edge nearest the caller, then calls the Posthawk SDK (which uses native `fetch` — no Node-only deps) to ship the email through AWS SES. Total cold-start to inbox: usually under 2 seconds.

## Setup (one-click via Cloudflare)

Click the **Deploy to Cloudflare** button above. Cloudflare will:

1. Fork this repo to your GitHub account
2. Walk you through a setup page where you customize the Worker name
3. Build + deploy the Worker on its global edge network
4. Hand you a `*.workers.dev` URL

After deploy, set the two required secrets:

```bash
wrangler secret put POSTHAWK_API_KEY
# Paste your ck_live_... key when prompted
wrangler secret put POSTHAWK_FROM_EMAIL
# Paste "Acme <hello@yourdomain.com>" — must be a verified Posthawk domain
```

Or set them in the dashboard: **Workers & Pages → your-worker → Settings → Variables and Secrets**.

## Setup (local development)

```bash
git clone https://github.com/posthawk-dev/cloudflare-workers-starter
cd cloudflare-workers-starter
pnpm install
cp .dev.vars.example .dev.vars
# Fill in POSTHAWK_API_KEY + POSTHAWK_FROM_EMAIL in .dev.vars
pnpm dev
```

`wrangler dev` runs the Worker on `http://localhost:8787` with hot reload. Hit it with the curl example above.

## Getting the API key

1. Sign up at [app.posthawk.dev](https://app.posthawk.dev/signup) — free for 3,000 emails/month.
2. **Add and verify a sending domain** in `Dashboard → Domains`. Required — Posthawk refuses sends from unverified domains.
3. Create an API key at `Dashboard → API Keys`. Copy the `ck_live_…` value.
4. Set `POSTHAWK_FROM_EMAIL` to `"Display Name <hello@yourdomain.com>"` using the domain you verified in step 2.

## Why Posthawk on Cloudflare Workers

- **Posthawk's SDK is `fetch`-based with zero Node-only dependencies.** It runs identically in Workers, Next.js Edge runtime, Bun, and Node. The same import statement, the same API.
- **Workers run on Cloudflare's global edge network**, so the HTTP roundtrip from your user's browser to your Worker is single-digit milliseconds. Posthawk's API is centralized in EU (with US planned), so the Worker → Posthawk hop is the dominant latency — typically 50-150ms.
- **No cold start penalty.** Cloudflare Workers run in V8 isolates instead of containers, so there's no warm-up time.
- **MCP-native.** Posthawk also ships an MCP server, so AI agents (Claude, Cursor, Windsurf) can call this same API.

## Customizing the Worker

`src/index.ts` is the entire app — one `fetch` handler. Common changes:

**Add CORS so browsers can hit it directly:**
```ts
const cors = {
  'Access-Control-Allow-Origin': 'https://yourdomain.com',
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': 'Content-Type',
};
return Response.json({ id: data!.id }, { headers: cors });
```

**Use a React Email template:** Workers has a 1MB compressed bundle limit, but `@react-email/render` is usually fine. Install it and render the email server-side before calling `posthawk.emails.send({ html })`. Or pass `react: <YourTemplate />` directly if you've enabled `nodejs_compat`.

**Wire it to a Cloudflare queue:** add a `queue` handler alongside `fetch` to send emails asynchronously, picking up jobs from a queue producer elsewhere in your stack.

## Going further

- **Schedule sends**: pass `scheduledFor: '2026-12-01T09:00:00Z'` to `posthawk.emails.send()`.
- **Receive inbound email**: configure a domain with inbound receiving in Posthawk → it'll POST parsed messages to your Worker's URL.
- **AI agents**: Posthawk's MCP server at [posthawk.dev/docs/mcp](https://posthawk.dev/docs/mcp) lets Claude / Cursor / Windsurf send email on your behalf.
- **Self-host the whole stack**: [posthawk.dev/docs/self-hosting](https://posthawk.dev/docs/self-hosting).

## License

MIT.

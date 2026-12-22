<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.svg">
  <img alt="GrokScope: real-time developer community intelligence from X in your terminal" src=".github/assets/banner-light.svg" width="100%">
</picture>

<p align="center">
  <a href="https://www.npmjs.com/package/grokscope"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/btn-1-dark.svg"><img alt="View on npm" src=".github/assets/btn-1-light.svg" height="34"></picture></a>
  &nbsp;
  <a href="https://github.com/Booyaka101/grokscope/releases/latest"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/btn-2-dark.svg"><img alt="Latest release" src=".github/assets/btn-2-light.svg" height="34"></picture></a>
  &nbsp;
  <a href="#try-it-free"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/btn-3-dark.svg"><img alt="Try demo free" src=".github/assets/btn-3-light.svg" height="34"></picture></a>
</p>

<p align="center">
  <a href="https://github.com/Booyaka101/grokscope/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Booyaka101/grokscope/ci.yml?branch=main&style=flat-square&labelColor=181816&color=1f6f4a"></a>
  <a href="https://www.npmjs.com/package/grokscope"><img alt="npm" src="https://img.shields.io/npm/v/grokscope?style=flat-square&labelColor=181816&color=c24d2c"></a>
  <a href="https://github.com/Booyaka101/grokscope/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Booyaka101/grokscope?style=flat-square&labelColor=181816&color=5c5a54"></a>
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-5c5a54?style=flat-square&labelColor=181816"></a>
</p>

<p align="center">
  <a href="#try-it-free">Try Demo</a> &nbsp;&middot;&nbsp;
  <a href="#setup">Setup</a> &nbsp;&middot;&nbsp;
  <a href="#commands">Commands</a> &nbsp;&middot;&nbsp;
  <a href="#how-it-works">How It Works</a> &nbsp;&middot;&nbsp;
  <a href="#telemetry">Telemetry</a> &nbsp;&middot;&nbsp;
  <a href="#reference-and-deep-dives">Reference</a>
</p>

Real-time developer community intelligence from X in your terminal. GrokScope is a Node.js CLI built on **Grok 4.7** (xAI's flagship reasoning model with a 500k context window and May 2026 knowledge cutoff) and its native **X search tool**: ask what developers are actually saying right now, with every claim cited back to real posts as clickable OSC-8 links and recency tags.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="marketing/screenshot-ask.png" alt="grokscope ask output showing cited X posts and recency tags" width="100%">
      <br><sub><code>grokscope ask "bun vs node in 2026"</code></sub>
    </td>
    <td width="50%" align="center">
      <img src="marketing/screenshot-trending.png" alt="grokscope trending output for rust, typescript, and go" width="100%">
      <br><sub><code>grokscope trending --topics "rust,typescript,go"</code></sub>
    </td>
  </tr>
</table>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/divider-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/divider-light.svg">
  <img alt="" src=".github/assets/divider-light.svg" width="100%">
</picture>

## Try It Free

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/demo-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/demo-light.svg">
  <img alt="GrokScope live query terminal replay" src=".github/assets/demo-light.svg" width="100%">
</picture>

No API key, no credits, no network required:

```bash
npx grokscope demo          # replays a real recorded `ask "bun vs node in 2026"`
npx grokscope demo --all    # ask + compare + trending
```

> [!TIP]
> `demo` replays a **real recorded run** through the exact same renderer as a live query (clickable citations, recency tags, cost line). Both `demo` and `doctor` never touch the cache.

## Setup

1. **Get an API key** at [console.x.ai](https://console.x.ai) and **add credits to your team**.
2. **Set the key** (also accepts standard `XAI_API_KEY`):
   ```powershell
   # PowerShell
   $env:GROK_API_KEY = 'xai-...'
   # bash/zsh
   export GROK_API_KEY=xai-...
   ```
3. **Install:**
   ```bash
   npm install -g grokscope
   # or from a clone:
   npm install && npm run build && npm install -g .
   ```
4. **Verify:** run `grokscope doctor` (checks key, connectivity, and model availability in ~1 second without spending tokens).

> [!IMPORTANT]
> A brand-new xAI team starts with zero credits, and every call returns `403` until you add some. Grok 4.7 is `$2/M` input and `$6/M` output below 200k prompt tokens (`$4/M` and `$12/M` at 200k+). Since 2026-09-21 X Search adds `$5` per 1,000 posts and `$10` per 1,000 user profiles fetched. GrokScope prints the **exact billed cost** after every run directly from `cost_in_usd_ticks`, along with how many posts X Search fetched.

## Commands

| Command | What it does | Window |
| --- | --- | --- |
| `grokscope ask <question>` | Researches your question from live X posts; cites >=3 real posts and ends with a **Community Verdict** | last 30 days |
| `grokscope compare <techA> <techB>` | Head-to-head community sentiment with pros/cons per side, cited, plus a winner with caveats | this week |
| `grokscope trending --topics "a,b,c"` | Per-topic buzz report: sentiment, top concern, momentum (`rising`/`falling`/`stable`) | this week |
| `grokscope release <project> [ver]` | Community reaction to a release: praise, breakage, migration pain, and an **Upgrade Verdict** | last 14 days |
| `grokscope pain <tech>` | Ranked digest of developer pain points with workarounds and a **Biggest Pain** line | last 30 days |
| `grokscope watch run` | Snapshot sentiment and momentum for all watched topics and diff what moved | this week |
| `grokscope watch add/rm/list/log` | Manage watched topics and print stored timeline (free, no tokens) | none |
| `grokscope doctor` | 10-second setup check: key, API reachability, validity, model availability (free) | none |
| `grokscope history [index]` | List cached results or re-print one by index (free; honours `--json` / `--md`) | none |
| `grokscope cache [clear]` | Cache stats or prune with `--older-than <hours>` (free) | none |
| `grokscope demo [which]` | Replay recorded runs (`ask` / `compare` / `trending` / `--all`, no key needed; honours `--json` / `--md`) | none |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/divider-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/divider-light.svg">
  <img alt="" src=".github/assets/divider-light.svg" width="100%">
</picture>

## How It Works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/pipeline-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/pipeline-light.svg">
  <img alt="GrokScope 4-stage query, citation, and caching pipeline" src=".github/assets/pipeline-light.svg" width="100%">
</picture>

```diff
  Changes since 2026-07-16
-   rust        sentiment: negative   momentum: stable
+   rust        sentiment: positive   momentum: rising
    typescript  no change (mixed, stable)
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/divider-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/divider-light.svg">
  <img alt="" src=".github/assets/divider-light.svg" width="100%">
</picture>

## Telemetry

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/metrics-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/metrics-light.svg">
  <img alt="GrokScope verification, context, and caching metrics" src=".github/assets/metrics-light.svg" width="100%">
</picture>

One POST to xAI's `/v1/responses` endpoint with the server-side `x_search` tool enabled ([docs](https://docs.x.ai/developers/tools/x-search)). Grok 4.7 runs the X searches agentically, reasons over the posts, and returns text with inline `url_citation` annotations, rendered as numbered clickable sources (OSC 8 works in Windows Terminal, iTerm2, WezTerm, Ghostty, and VS Code; piped output automatically falls back to plain text with raw URLs). No scraping, no X API keys. Transient failures (`429`/`5xx`) retry automatically with backoff, honoring `Retry-After`.

## Reference and Deep Dives

<details>
<summary><strong>Search options and --json schema</strong></summary>

Applies to all search commands:

- `--handles vercel,rauchg`: only consider posts from these X handles (max 20)
- `--exclude someuser`: exclude handles (cannot be combined with `--handles`)
- `--days 14`: override the search window (prompt and search filter stay in sync)
- `--images` / `--videos`: let Grok analyze media inside posts
- `--model <id>`: override the xAI model (takes precedence over `GROK_MODEL` and the `grok-4.7` default; also accepted by `doctor`)
- `--reasoning <level>`: set reasoning effort (`low`, `medium`, `high`, or `xhigh`), sent as `reasoning: { effort }` on `/v1/responses` (omitted by default so the model uses its API default, `high` on Grok 4.6 and 4.7)
- `--json`: stable machine-readable output: content, optional `reasoningEffort` (when `--reasoning` is set), numbered citations with `postedAt`/`recency`, source URLs, and token usage with `costUsd` + `costExact` (`costExact: true` means `costUsd` is xAI's exact billed amount from `cost_in_usd_ticks`, including X Search and cache discounts; `false` means token-rate estimate). `estimatedCostUsd` keeps its pre-1.4.0 meaning for existing consumers. When the API reports how many posts X Search fetched, `usage` also carries `xPostsFetched`, `xUsersFetched`, and `xSearchCostUsd` (their list-price cost, already inside `costUsd` when `costExact` is true and missing from the token estimate when `false`); all three are absent otherwise, and `xUsersFetched` alone is omitted if malformed. Built for CI jobs and dashboards.
- `--md`: clean markdown with an ISO-dated `## Sources` section (`>> newsletter.md`)
- `--fresh`: bypass the cache, fetch a fresh result, and overwrite the cached copy
- `--max-age <hours>`: ignore cached results older than this many hours (default `24`)

</details>

<details>
<summary><strong>Caching, history, and sentiment tracking (watch)</strong></summary>

Every successful query is cached under `GROKSCOPE_HOME` (default `~/.grokscope`), keyed by a hash of the request (model, prompt, search window, plus `reasoningEffort` when `--reasoning` is passed, so different reasoning levels do not collide while runs without `--reasoning` keep pre-1.6.0 keys). An **identical repeat**, including re-rendering as `--json` or `--md`, is served from disk for free with a dim `(from cache)` note and the original run's cost line. Use `--fresh` to force a live call or `--max-age <hours>` to limit staleness.

```bash
grokscope history        # list recent cached results (index, command, date, cost, query)
grokscope history 1      # re-print entry #1 for free (parse + render, no tokens)
```

`grokscope cache` shows entry count and disk usage; `grokscope cache clear [--older-than <hours>]` prunes it.

**Tracking sentiment over time (`watch`):** `trending` answers *"what's the buzz right now?"*; `watch` answers *"what changed?"*.

```bash
grokscope watch add rust typescript   # pick your topics (stored locally)
grokscope watch run                   # snapshot: ONE query across all topics
# ...days later...
grokscope watch run                   # new snapshot + what moved
```

```text
Changes since 2026-07-16
  rust        sentiment negative -> positive   momentum stable -> rising
  typescript  no change (mixed, stable)
```

Each `watch run` is a single live query over all watched topics (same cost as one `trending`), appended to `GROKSCOPE_HOME/watch-history.jsonl`. `watch log [topic]` prints the stored timeline for free. With `--json`, `watch run` adds a `watch` block (`sentiment`, `momentum`, `prevSentiment`, `prevMomentum`, `changed`) for nightly CI alerts.

</details>

<details>
<summary><strong>More examples</strong></summary>

```bash
grokscope ask "is anyone actually using React Server Components in prod?"
grokscope ask "bun 2.0 adoption" --model grok-4.7 --reasoning low --json
grokscope compare react solidjs
grokscope trending --topics "rust,typescript,go"
grokscope release nextjs 15                      # who upgraded, what broke, upgrade verdict
grokscope pain webpack                           # ranked pain points, with workarounds
grokscope ask "htmx in production" --handles htmx_org,intercoolerjs --days 60
grokscope trending --topics "our-sdk" --json > sentiment.json   # nightly CI job
grokscope watch run --json > snapshot.json                      # sentiment-flip alerts
grokscope ask "state of deno" --md >> newsletter.md             # newsletter section
```

</details>

<details>
<summary><strong>Environment variables</strong></summary>

| Env var | Purpose | Default |
| --- | --- | --- |
| `GROK_API_KEY` (or `XAI_API_KEY`) | xAI API key (**required**) | none |
| `GROK_MODEL` | Model ID | `grok-4.7` |
| `GROK_BASE_URL` | API base (useful for proxies/testing) | `https://api.x.ai/v1` |
| `GROKSCOPE_HOME` | Local state: cache, history, watch list + snapshots | `~/.grokscope` |
| `NO_COLOR` | Disable ANSI styling | none |

</details>

<details>
<summary><strong>Exact cost reporting, X Search billing, and development</strong></summary>

```bash
npm install
npm run build        # tsc -> dist/
npm run test:e2e     # 176 checks against a doc-accurate local mock of /v1/responses
npm run verify:live  # the 3 acceptance queries against the REAL API (needs GROK_API_KEY, spends credits)
npm pack             # build the distributable tarball
```

After each query the CLI prints a dim cost line to stderr. When the API returns `usage.cost_in_usd_ticks` (direct xAI calls do), the figure is **exact** (inclusive of X Search and prompt-caching discounts): `70,821 tokens · $0.1975 billed`. If the field is missing (a proxy, an older recorded response, or mock with `MOCK_OMIT_COST_TICKS=1`), it falls back to published per-model token rates (`grok-4.7`, `grok-4.6`, `grok-4.5`, and `-latest` aliases: `$2/$6` below 200k input tokens, `$4/$12` at 200k+): `70,821 tokens · ~$0.1529 (estimated)`. With an unknown model and no ticks, the token count still prints while the dollar figure is omitted rather than guessed. Cache hits and `grokscope history <n>` re-print the original run's figure.

Since 2026-09-21 xAI bills X Search per item fetched, not per call: `$5` per 1,000 posts and `$10` per 1,000 user profiles, on top of tokens ([pricing](https://docs.x.ai/developers/tools/x-search)). Every post a search or thread fetch returns counts, parents and quoted posts included, summed without de-duplication. When `usage.server_side_tool_usage_details.x_posts_fetched` and `x_users_fetched` are present, the cost line adds them at list price (rounded to the cent, included inside the billed total):

```text
1,600 tokens · $1.1240 billed · X Search 184 posts, 3 profiles (~$0.95)
```

The profile clause is dropped when zero profiles were fetched, and the figure is dropped if it exceeds the exact bill (a discount or credit it cannot see). Without `cost_in_usd_ticks`, the total is a token estimate excluding X Search, and the X Search figure comes on top of it. Responses without the counts print the 1.4.0 line. Shipping checklist lives in `SHIP.md`.

`test/mock-server.mjs` mimics xAI's Responses API (including request-schema validation and realistic snowflake post IDs), so the full CLI pipeline is testable offline: `node test/mock-server.mjs` starts it standalone for manual demos.

</details>

## Contributing

Issues and PRs welcome. The whole pipeline is testable offline (`npm run test:e2e`, 176 checks against a doc-accurate mock of xAI's `/v1/responses`), so you do not need an API key to hack on it. Good first contributions: new command modes (e.g. a `quotes` mode for the most-shared verbatim takes), output formats, shell completions, or a scheduled `watch run` recipe for GitHub Actions.

## License

[MIT](LICENSE). Bring your own xAI key. Not affiliated with xAI or X Corp.

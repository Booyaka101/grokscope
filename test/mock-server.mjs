/**
 * Doc-accurate mock of xAI's POST /v1/responses endpoint, per
 * https://docs.x.ai/developers/tools/x-search and
 * https://docs.x.ai/developers/tools/citations.
 *
 * Validates the incoming request against the documented schema (400 on any
 * mismatch, so e2e catches client-side wire bugs) and answers with realistic
 * Grok output: inline [[N]](url) citations, url_citation annotations,
 * top-level `citations`, usage. X post URLs carry real snowflake IDs so
 * recency tags resolve to genuine dates.
 */

import http from 'node:http';

const X_EPOCH = 1288834974657n;

/** Build an x.com status URL whose snowflake ID encodes `daysAgo`. */
export function xUrl(handle, daysAgo) {
  const ms = BigInt(Date.now() - daysAgo * 86_400_000);
  const id = ((ms - X_EPOCH) << 22n).toString();
  return `https://x.com/${handle}/status/${id}`;
}

function validateRequest(body, expectModel = 'grok-4.7') {
  const errors = [];
  const allowedModels = Array.isArray(expectModel) ? expectModel : [expectModel];
  if (!allowedModels.includes(body.model)) {
    errors.push(`model must be ${allowedModels.join(' or ')}, got ${body.model}`);
  }
  const knownBody = new Set(['model', 'instructions', 'input', 'tools', 'reasoning']);
  for (const k of Object.keys(body)) {
    if (!knownBody.has(k)) errors.push(`unknown request param: ${k}`);
  }
  if (body.reasoning !== undefined) {
    if (!body.reasoning || typeof body.reasoning !== 'object' || Array.isArray(body.reasoning)) {
      errors.push('reasoning must be an object { effort }');
    } else {
      for (const k of Object.keys(body.reasoning)) {
        if (k !== 'effort') errors.push(`unknown reasoning param: ${k}`);
      }
      const validEfforts = new Set(['low', 'medium', 'high', 'xhigh']);
      if (!validEfforts.has(body.reasoning.effort)) {
        errors.push(`reasoning.effort must be low|medium|high|xhigh, got ${body.reasoning.effort}`);
      }
    }
  }
  if (typeof body.instructions !== 'string' || !body.instructions)
    errors.push('instructions (system prompt) missing');
  if (!Array.isArray(body.input) || !body.input.length) errors.push('input array missing');
  else if (body.input[0].role !== 'user' || typeof body.input[0].content !== 'string')
    errors.push('input[0] must be {role:"user", content:string}');
  if (!Array.isArray(body.tools) || !body.tools.length) errors.push('tools array missing');
  else {
    const t = body.tools[0];
    if (t.type !== 'x_search') errors.push(`tools[0].type must be 'x_search', got ${t.type}`);
    if (t.from_date && !/^\d{4}-\d{2}-\d{2}$/.test(t.from_date))
      errors.push(`from_date must be YYYY-MM-DD, got ${t.from_date}`);
    if (t.allowed_x_handles && t.excluded_x_handles)
      errors.push('allowed_x_handles and excluded_x_handles cannot be combined');
    const known = new Set([
      'type', 'allowed_x_handles', 'excluded_x_handles', 'from_date', 'to_date',
      'enable_image_understanding', 'enable_video_understanding',
    ]);
    for (const k of Object.keys(t)) if (!known.has(k)) errors.push(`unknown x_search param: ${k}`);
  }
  return errors;
}

function answerFor(userContent) {
  if (/^Compare /.test(userContent)) {
    const m = /^Compare (.+?) vs (.+?) based/.exec(userContent) ?? [null, 'A', 'B'];
    const [a, b] = [m[1], m[2]];
    const u = [xUrl('devopsreact', 2), xUrl('frontendfocus', 3), xUrl('jsperfnerd', 5), xUrl('uiengineer', 1)];
    return {
      text:
        `## ${a} vs ${b}: what X is saying this week\n\n` +
        `**${a} — pros:** mature ecosystem and hiring pool; one senior dev noted migration costs stay predictable [[1]](${u[0]}). ` +
        `**Cons:** several threads complain about re-render overhead in large tables [[2]](${u[1]}).\n\n` +
        `**${b} — pros:** benchmark thread showing 2-4x faster updates on identical workloads got wide agreement [[3]](${u[2]}). ` +
        `**Cons:** smaller ecosystem; devs report hunting for maintained component libraries [[4]](${u[3]}).\n\n` +
        `**Winner:** ${b} on raw performance sentiment this week, with the caveat that ${a} still wins on ecosystem depth and team ramp-up speed.`,
      urls: u,
    };
  }
  if (/^For each topic in \[/.test(userContent)) {
    const inside = /\[([^\]]*)\]/.exec(userContent)?.[1] ?? '';
    const topics = inside.split(',').map((t) => t.trim()).filter(Boolean);
    const urls = topics.map((t, i) => xUrl(`${t.replace(/\W/g, '')}dev`, i + 1));
    const paras = topics.map((t, i) =>
      `**${t}** — sentiment: ${['positive', 'mixed', 'positive'][i % 3]}. ` +
      `Top concern: ${['compile times', 'tooling churn', 'generics ergonomics'][i % 3]} keeps coming up [[${i + 1}]](${urls[i]}). ` +
      `Momentum: ${['rising', 'stable', 'rising'][i % 3]}.`,
    );
    return { text: `## Weekly buzz report\n\n${paras.join('\n\n')}`, urls };
  }
  if (/reaction on X to/.test(userContent)) {
    // release mode
    const m = /reaction on X to (?:the latest )?(.+?)(?: release)? over/.exec(userContent);
    const subject = m?.[1] ?? 'the release';
    const u = [xUrl('earlyadopter', 1), xUrl('platformlead', 3), xUrl('migrationlog', 5), xUrl('corecommitter', 2)];
    return {
      text:
        `## ${subject}: the community reaction\n\n` +
        `**Praise:** upgrade threads highlight the faster dev server and smaller bundles [[1]](${u[0]}); ` +
        `a platform team reported a clean production rollout on day one [[2]](${u[1]}).\n\n` +
        `**Problems:** a breaking middleware change is the loudest complaint, with a widely-shared migration postmortem [[3]](${u[2]}); ` +
        `a maintainer acknowledged the docs gap and pointed at a patch release [[4]](${u[3]}).\n\n` +
        `**Upgrade Verdict:** upgrade now for greenfield projects; teams with heavy middleware should wait for the first patch release — the fix is confirmed in flight.`,
      urls: u,
    };
  }
  if (/pain points developers report about/.test(userContent)) {
    const m = /pain points developers report about (.+?) on X/.exec(userContent);
    const tech = m?.[1] ?? 'the tech';
    const u = [xUrl('cicomplains', 2), xUrl('devexperf', 4), xUrl('configwrangler', 7)];
    return {
      text:
        `## Top pain points: ${tech}\n\n` +
        `1. **Slow builds** — by far the most cited complaint this month [[1]](${u[0]}); ` +
        `the common workaround is remote caching [[2]](${u[1]}).\n` +
        `2. **Config sprawl** — several long threads on copy-pasted config nobody understands [[3]](${u[2]}).\n\n` +
        `**Biggest Pain:** slow builds — it dominates the complaint volume by roughly 3:1.`,
      urls: u,
    };
  }
  // default: ask mode
  const u = [xUrl('bunjsdev', 4), xUrl('nodesource', 9), xUrl('backendweekly', 15), xUrl('sveltekitfan', 21)];
  return {
    text:
      `## What developers are saying\n\n` +
      `Bun's 1.3 release thread drew heavy praise for install speed and built-in bundling [[1]](${u[0]}). ` +
      `Node maintainers pushed back with 22.x perf numbers closing the gap [[2]](${u[1]}). ` +
      `Several production users report sticking with Node for ecosystem stability while using Bun for scripts and CI [[3]](${u[2]}), ` +
      `and a widely-shared migration postmortem called the switch "worth it for greenfield only" [[4]](${u[3]}).\n\n` +
      `**Community Verdict:** the community leans Node for production workloads in 2026, with Bun the clear favorite for local tooling and new small services — adoption is rising but bounded by ecosystem compatibility concerns.`,
    urls: u,
  };
}

/**
 * An answer whose inline citation numbers are out of order relative to first
 * appearance: the model emits [[3]] first, then [[1]], then [[2]]. The client
 * must renumber by URL so the rendered inline numbers match the Sources list.
 */
function outOfOrderAnswer() {
  const u = [xUrl('firstsource', 2), xUrl('secondsource', 4), xUrl('thirdsource', 6)];
  return {
    text:
      `## Ordering check\n\n` +
      `The first cited point references a later-numbered source [[3]](${u[0]}). ` +
      `The second point cites the model's "1" [[1]](${u[1]}). ` +
      `The third wraps up [[2]](${u[2]}).`,
    urls: u,
  };
}

function buildAnnotations(text) {
  const annotations = [];
  const re = /\[\[(\d+)\]\]\((https?:\/\/[^)\s]+)\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    annotations.push({
      type: 'url_citation',
      url: m[2],
      start_index: m.index,
      end_index: m.index + m[0].length,
      title: m[1],
    });
  }
  return annotations;
}

export function createMockServer(opts = {}) {
  const requests = [];
  let postCount = 0;
  const server = http.createServer((req, res) => {
    const badKey = (req.headers.authorization ?? '') === 'Bearer bad-key';
    // A real key whose ACL/credits do not allow the call — xAI answers 403, not 401.
    const forbiddenKey = (req.headers.authorization ?? '') === 'Bearer forbidden-key';

    // GET /models — used by `grokscope doctor` (free key validation)
    if (req.method === 'GET' && req.url?.endsWith('/models')) {
      if (forbiddenKey) {
        res.writeHead(403, { 'content-type': 'application/json' });
        res.end(
          JSON.stringify({ error: { message: 'The team does not have any credits remaining' } }),
        );
        return;
      }
      if (badKey || !/^Bearer .+/.test(req.headers.authorization ?? '')) {
        res.writeHead(401, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'invalid api key' } }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          object: 'list',
          data: [
            { id: 'grok-4.7' },
            { id: 'grok-4.7-latest' },
            { id: 'grok-4.6' },
            { id: 'grok-4.6-latest' },
            { id: 'grok-4.5' },
            { id: 'grok-4.5-latest' },
            { id: 'grok-3-mini' },
          ],
        }),
      );
      return;
    }

    if (req.method !== 'POST' || !req.url?.endsWith('/responses')) {
      res.writeHead(404).end(JSON.stringify({ error: 'not found' }));
      return;
    }
    if (forbiddenKey) {
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({ error: { message: 'The team does not have any credits remaining' } }),
      );
      return;
    }
    if (badKey || !/^Bearer .+/.test(req.headers.authorization ?? '')) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'missing or invalid bearer token' } }));
      return;
    }
    // opts.respondStatus: always answer POSTs with this HTTP status (e.g. 402 out of credits)
    if (opts.respondStatus) {
      requests.push({ status: opts.respondStatus });
      res.writeHead(opts.respondStatus, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: { message: opts.errorMessage ?? `mock ${opts.respondStatus}` } }));
      return;
    }
    // opts.failFirst: make the first N POSTs fail (exercises client retry).
    //   failFirstStatus     — status to use (default 429)
    //   failFirstNoRetryAfter — omit the Retry-After header (backoff must still run)
    postCount += 1;
    if (opts.failFirst && postCount <= opts.failFirst) {
      const status = opts.failFirstStatus ?? 429;
      requests.push({ rateLimited: true, status });
      const headers = { 'content-type': 'application/json' };
      if (!opts.failFirstNoRetryAfter) headers['retry-after'] = '0';
      res.writeHead(status, headers);
      res.end(JSON.stringify({ error: { message: 'transient failure (mock)' } }));
      return;
    }
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const body = JSON.parse(raw);
      requests.push(body);
      const errors = validateRequest(body, opts.expectModel);
      if (errors.length) {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: { message: `schema violations: ${errors.join('; ')}` } }));
        return;
      }
      // opts.respondNonJson: a 200 whose body is not JSON — client must fail friendly.
      if (opts.respondNonJson) {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end('<!doctype html><html><body>upstream proxy error, not JSON</body></html>');
        return;
      }
      const { text, urls } = opts.outOfOrderCitations ? outOfOrderAnswer() : answerFor(body.input[0].content);
      // usage.cost_in_usd_ticks — the exact billed amount (1 USD = 10^10 ticks),
      // inclusive of the X Search spend the token estimate cannot see, per
      // https://docs.x.ai/developers/cost-tracking. Both branches are exercised
      // offline: opts.omitCostTicks (or MOCK_OMIT_COST_TICKS=1 standalone)
      // drops the field, like a proxy or a pre-ticks response would;
      // opts.costTicks overrides the value (0 and non-numeric are valid probes).
      //
      // x_posts_fetched / x_users_fetched are what X Search bills on since
      // 2026-09-21 (https://docs.x.ai/developers/tools/x-search).
      // opts.xPostsFetched / opts.xUsersFetched override them (any JSON value,
      // so malformed counts can be probed); opts.omitFetchCounts (or
      // MOCK_OMIT_FETCH_COUNTS=1) drops both, like a proxy or a pre-repricing
      // body. x_search_calls stays for back-compat.
      const omitTicks = opts.omitCostTicks ?? process.env.MOCK_OMIT_COST_TICKS === '1';
      const omitCounts = opts.omitFetchCounts ?? process.env.MOCK_OMIT_FETCH_COUNTS === '1';
      const inputTokens = opts.inputTokens ?? 1180;
      const outputTokens = opts.outputTokens ?? 420;
      const usage = {
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        total_tokens: inputTokens + outputTokens,
        num_sources_used: urls.length,
        num_server_side_tools_used: urls.length,
        server_side_tool_usage_details: {
          x_search_calls: urls.length,
          web_search_calls: 0,
          ...(omitCounts
            ? {}
            : {
                x_posts_fetched: opts.xPostsFetched ?? 184,
                x_users_fetched: opts.xUsersFetched ?? 3,
              }),
        },
        ...(omitTicks ? {} : { cost_in_usd_ticks: opts.costTicks ?? 61_200_000 }), // $0.00612
      };
      const payload = {
        id: 'resp_mock_001',
        object: 'response',
        // opts.respondIncomplete: partial content flagged incomplete (token-limit case).
        status: opts.respondIncomplete ? 'incomplete' : 'completed',
        created_at: Math.floor(Date.now() / 1000),
        model: body.model,
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [{ type: 'output_text', text, annotations: buildAnnotations(text) }],
          },
        ],
        citations: urls,
        usage,
      };
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(payload));
    });
  });
  return {
    requests,
    listen: () =>
      new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => resolve(server.address().port));
      }),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

// Standalone: `node test/mock-server.mjs` for manual demos.
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`) {
  // A total that can contain the default fetch counts ($0.95 of X Search),
  // unlike the tiny e2e default the 1.4.0 checks pin.
  const mock = createMockServer({ costTicks: 11_240_000_000 });
  mock.listen().then((port) => {
    console.log(`Mock xAI API listening on http://127.0.0.1:${port}/v1`);
    console.log(`Try:  $env:GROK_API_KEY='test'; $env:GROK_BASE_URL='http://127.0.0.1:${port}/v1'; grokscope ask "bun vs node"`);
  });
}

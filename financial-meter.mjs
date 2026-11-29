// Pure ESM: shared by the browser, HTTP MCP and offline stdio clients. No I/O.
// Rates: USD per million tokens (up to 24 decimals). Ledger: exact 10^-30 USD units.
const TEN = 10n, SCALE = 30, MAX_COUNT = BigInt(Number.MAX_SAFE_INTEGER);
const TOLERANCE = TEN ** 27n; // $0.001, strict greater-than threshold
const buckets = ['input', 'cache_read', 'cache_write', 'output'];
const missing = v => v === null || v === undefined || v === '';

function decimal(value, scale, signed = false) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (typeof value === 'number' && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)) return null;
  const text = String(value).trim();
  if (text.length > 100) return null;
  const normalized = text.startsWith('.') ? `0${text}` : text.startsWith('-.') ? `-0${text.slice(1)}` : text;
  const m = /^(-?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(normalized);
  if (!m || (m[1] && !signed)) return null;
  const places = scale + Number(m[4] || 0) - (m[3]?.length || 0);
  if (Math.abs(places) > 100) return null;
  let n = BigInt(m[2] + (m[3] || ''));
  if (places < 0 && n % (TEN ** BigInt(-places)) !== 0n) return null;
  n = places < 0 ? n / (TEN ** BigInt(-places)) : n * TEN ** BigInt(places);
  return m[1] ? -n : n;
}
function usd(n) {
  if (n === null) return null;
  const digits = (n < 0n ? -n : n).toString().padStart(SCALE + 1, '0');
  const fraction = digits.slice(-SCALE).replace(/0+$/, '');
  return (n < 0n ? '-' : '') + digits.slice(0, -SCALE) + (fraction ? '.' + fraction : '');
}
const numberOrNull = n => n === null ? null : Number(usd(n));

// Never sum partial or empty ledgers as if they were complete.
export function sumUsd(values) {
  let sum = 0n;
  if (!values.length) return null;
  for (const value of values) {
    const n = decimal(value, SCALE, true);
    if (n === null) return null;
    sum += n;
  }
  return usd(sum);
}

function count(v, optional = false) {
  if (v === undefined && optional) return 0n; // absent optional cache counter = no reported activity
  if ((typeof v === 'number' && !Number.isSafeInteger(v)) || !['number','string'].includes(typeof v) || !/^\d{1,16}$/.test(String(v))) return null;
  const n = BigInt(v);
  return n <= MAX_COUNT ? n : null;
}
function bucketAmount(tokens, rate) {
  return tokens === 0n ? 0n : rate === null ? null : tokens * rate;
}

// Planning inputs are disjoint buckets, not vendor-native overlapping counters.
// Callers decide which channel/status they permit. This does not verify a receipt.
export function priceTokenWorkload(usage, rates) {
  const calls = count(usage?.calls);
  const counts = Object.fromEntries(buckets.map(k => [k, count(usage?.[k])]));
  if (calls === null || buckets.some(k => counts[k] === null) || counts.input + counts.cache_read + counts.cache_write > MAX_COUNT) {
    return { lines: [], per_call_usd: null, per_period_usd: null, reason: 'Enter supported nonnegative whole number counts; total input must also be a safe integer.' };
  }
  let total = 0n;
  const missingRates = [];
  const lines = buckets.map(bucket => {
    const rate = decimal(rates?.[bucket], SCALE - 6);
    const amount = bucketAmount(counts[bucket], rate);
    if (amount === null) missingRates.push(bucket.replace('_', ' ')); else total += amount;
    return { bucket, tokens: String(usage[bucket]), rate_usd_per_million: rate === null ? null : String(rates[bucket]), cost_usd: usd(amount) };
  });
  return { lines, per_call_usd: missingRates.length ? null : usd(total), per_period_usd: missingRates.length ? null : usd(total * calls),
    reason: missingRates.length ? `No supported rate for ${missingRates.join(', ')}. A partial sum is not a total.` : null };
}

function first(...values) { return values.find(v => v !== undefined); }

function normalize(args) {
  const u = args.usage === undefined ? args : args.usage;
  if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
  const input = count(first(u.prompt_tokens, u.input_tokens));
  const out = count(first(u.completion_tokens, u.output_tokens));
  const read = count(first(u.cached_tokens, u.prompt_tokens_details?.cached_tokens, u.input_tokens_details?.cached_tokens, u.cached_input_tokens, u.cache_read_input_tokens, u.cache_read_tokens), true);
  const write = count(first(u.cache_creation_input_tokens, u.cache_write_input_tokens, u.cache_creation_tokens, u.cache_write_tokens), true);
  if (input === null || out === null || read === null || write === null) return null;
  // Legacy prompt_tokens, OpenAI Chat and Responses/Codex input include cached tokens.
  // Anthropic's input_tokens are uncached; cache read and creation are separate.
  const inclusiveEvidence = u.prompt_tokens !== undefined || u.cached_input_tokens !== undefined || u.input_tokens_details !== undefined || u.prompt_tokens_details !== undefined;
  const separate = !inclusiveEvidence && (u.cache_read_input_tokens !== undefined || u.cache_creation_input_tokens !== undefined || u.cache_write_input_tokens !== undefined || /^(?:anthropic\/|claude-)/i.test(args.model || ''));
  const uncached = separate ? input : input - read - write;
  const total = uncached + read + write;
  if (uncached < 0n || total > MAX_COUNT) return null;
  return { input: uncached, cache_read: read, cache_write: write, output: out, total, separate };
}

/** Resolve one exact channel; never fall back from a requested live channel to a snapshot. */
export function selectRateCard(model, channel, feed, snapshot) {
  if (!model || typeof model !== 'string' || !channel) return null;
  if (channel !== 'packaged-snapshot') {
    return feed?.models?.find(row => row.model_id === model && row.channel === channel) ?? null;
  }
  const row = snapshot?.models?.find(row => row.id === model);
  return row ? { model_id: model, channel, status: 'snapshot', verified_at: snapshot.last_synced_utc ?? null,
    evidence: [{ source: 'packaged-snapshot', observed_at: snapshot.last_synced_utc ?? null }],
    rates: { input: row.input_usd_1m, output: row.output_usd_1m, cache_read: row.cache_read_usd_1m, cache_write: row.cache_write_usd_1m } } : null;
}

/** @param {Record<string, any>} args @param {Record<string, any> | null} rateCard */
export function reconcileReceipt(args, rateCard = null) {
  const model = typeof args?.model === 'string' ? args.model.trim() : '';
  const channel = args?.channel ?? 'direct';
  const card = model && rateCard?.model_id === model && rateCard.channel === channel ? rateCard : null;
  const usable = card?.status === 'corroborated' || card?.status === 'snapshot';
  const usage = normalize(args || {});
  const billed = decimal(args?.actual_billed_usd, SCALE);
  const invalidBill = !missing(args?.actual_billed_usd) && billed === null;
  let reason = !model ? 'MISSING_MODEL' : !usage ? 'INVALID_USAGE' : !card ? 'UNKNOWN_RATE' : !usable ? 'UNVERIFIED_RATE' : null;
  const rates = Object.fromEntries(buckets.map(k => [k, decimal(card?.rates?.[k], SCALE - 6)]));
  if (!reason && buckets.some(k => usage[k] > 0n && rates[k] === null)) reason = 'MISSING_RATE';
  // A single creation price cannot model mixed Anthropic 5m/1h writes.
  const ttl1h = args?.usage?.cache_creation?.ephemeral_1h_input_tokens;
  if (!reason && ttl1h !== undefined && count(ttl1h) !== 0n) reason = 'UNSUPPORTED_CACHE_TIER';
  const expected = reason ? null : buckets.reduce((s,k) => s + bucketAmount(usage[k], rates[k]), 0n);
  const variance = expected !== null && billed !== null ? billed - expected : null;
  const status = reason || (invalidBill ? 'INVALID_BILLED_AMOUNT' : billed === null ? 'ESTIMATE_ONLY' : 'RECONCILED');
  // Unsupported or missing input is never treated as a zero-dollar bill.
  const varianceStatus = variance === null ? status : variance === 0n ? 'EXACT_RATE_CARD_MATCH' : variance > TOLERANCE ? 'ABOVE_RATE_CARD' : variance < -TOLERANCE ? 'BELOW_RATE_CARD' : 'WITHIN_TOLERANCE';
  // Optional same-model scenario: keep existing cache hits and writes, convert enough
  // uncached whole tokens to reads to reach 80% hits. This is not a refund or invoice.
  let scenario = null;
  if (expected !== null && rates.input !== null && rates.cache_read !== null) {
    const target = ((usage.total - usage.cache_write) * 4n + 4n) / 5n;
    const converted = target > usage.cache_read ? target - usage.cache_read : 0n;
    scenario = converted * (rates.input - rates.cache_read);
    if (scenario < 0n) scenario = 0n;
  }
  return {
    status, model_id: model || null, channel, prompt_tokens: usage ? Number(usage.total) : null,
    cached_tokens: usage ? Number(usage.cache_read) : null, completion_tokens: usage ? Number(usage.output) : null,
    normalized_usage: usage ? { uncached_input_tokens: Number(usage.input), cache_read_tokens: Number(usage.cache_read), cache_write_tokens: Number(usage.cache_write), output_tokens: Number(usage.output), total_input_tokens: Number(usage.total), input_convention: usage.separate ? 'exclusive' : 'inclusive' } : null,
    rate_source: { status: card?.status ?? 'unknown', channel, verified_at: card?.verified_at ?? null, evidence: card?.evidence ?? [] },
    exact_usd: { expected: usd(expected), billed: usd(billed), variance: usd(variance), modeled_cache_savings: usd(scenario), modeled_cache_cost: scenario === null ? null : usd(expected - scenario) },
    expected_theoretical_cost_usd: numberOrNull(expected), actual_billed_usd: numberOrNull(billed), billing_variance_usd: numberOrNull(variance), variance_status: varianceStatus,
    same_model_unutilized_cache_waste_usd: numberOrNull(scenario), optimal_ga_alternative_model: null, optimal_ga_alternative_cost_usd: null, net_recoverable_savings_usd: null,
  };
}

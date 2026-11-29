// Evidence only. No detector can attest model weights from a name, price or response style.
const id = value => typeof value === 'string' && /^[A-Za-z0-9~][A-Za-z0-9._:/@+~-]{0,191}$/.test(value) ? value : null;
const sources = ['upstream_response', 'local_gateway_report', 'client_claim', 'simulation', 'none'];
const pair = (pairs, a, b) => a && b && Array.isArray(pairs) && pairs.some(p => Array.isArray(p) && p.length === 2 && p[0] === a && p[1] === b);

/** Policy pairs are directional, exact IDs; the operator supplies a version and source, not a price ranking. */
export function assessModelIdentity(evidence = {}, policy = null) {
  const configured = id(evidence.configured_model), requested = id(evidence.requested_model), forwarded = id(evidence.forwarded_model);
  const source = sources.includes(evidence.evidence_source) ? evidence.evidence_source : 'none';
  const observed = source === 'upstream_response' || source === 'local_gateway_report';
  const reported = observed ? id(evidence.reported_model) : null;
  const reqEffort = id(evidence.requested_effort), repEffort = observed ? id(evidence.reported_effort) : null;
  const hasPolicy = !!id(policy?.version) && typeof policy?.source === 'string' && policy.source.trim().length > 0 && policy.source.length <= 256;
  const equivalent = hasPolicy && pair(policy.aliases, requested, reported);
  const differs = !!(requested && reported && requested !== reported && !equivalent);
  const lower = differs && hasPolicy && pair(policy.downgrades, requested, reported);
  const effortDiffers = !!(reqEffort && repEffort && reqEffort !== repEffort);
  const effortLower = !differs && reported && requested && effortDiffers && hasPolicy && pair(policy.effort_downgrades, reqEffort, repEffort);
  const classification = !reported ? 'unobserved' : !requested ? 'reported_only' : lower ? 'policy_downgrade' : differs ? 'model_mismatch'
    : effortLower ? 'policy_effort_downgrade' : effortDiffers ? 'effort_mismatch' : equivalent && requested !== reported ? 'documented_alias' : 'reported_match';
  return { classification, evidence_source:source, configured_model:configured, requested_model:requested, forwarded_model:forwarded,
    reported_model:reported, claimed_model:source === 'client_claim' ? id(evidence.reported_model) : null,
    requested_effort:reqEffort, reported_effort:repEffort, forwarding_changed:requested && forwarded ? requested !== forwarded : null,
    downgrade_to:lower ? reported : null, effort_downgrade_to:effortLower ? repEffort : null,
    policy:hasPolicy && (equivalent || lower || effortLower) ? {version:policy.version,source:policy.source} : null,
    weights_verified:false, automatic_model_switch:false };
}

export const identityTool = {
  name:'get_model_identity',
  description:'WHEN TO USE: Inspects authenticated Etuki gateway execution evidence for a single inference request to verify which model and effort actually ran. DO NOT USE: For session quota-endurance math or unauthenticated budget scenarios (use detect_model_downgrade_and_substitution). INPUTS & DEFAULTS: Pass request_id (UUID) or install_id (UUID); if request_id is omitted, install_id must map to a single active request, and host env/catalog labels are never treated as execution proof. BEHAVIOR: Read-only lookup sending zero inference probes. OUTPUT: JSON with classification, evidence_source, requested_model, forwarded_model, reported_model, and policy downgrade flags.',
  annotations:{title:'Inspect Authenticated Gateway Model Observation', readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties:{
    request_id:{type:'string',description:'Exact gateway observation UUID (RFC 4122). If omitted, a bound installation with exactly one active request is required.'},
    install_id:{type:'string',description:'Expected tenant installation UUID (RFC 4122). Scopes lookup strictly to the authenticated tenant.'}
  }}
};
const uuid = s => typeof s === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s);
export const validIdentitySelector = args => !!args && (args.request_id !== undefined || args.install_id !== undefined) && (args.request_id === undefined || uuid(args.request_id)) && (args.install_id === undefined || uuid(args.install_id)) && Object.keys(args).every(k => k === 'request_id' || k === 'install_id');
export function noObservation(reason, configuredModel = null) {
  return { status:reason, current_model:null, request_id:null, identity:assessModelIdentity({configured_model:configuredModel}),
    note:'No observed active inference for this request. Host configuration is not a provider response.' };
}

// Private reads are explicitly configured by the operator. Neither MCP tool arguments nor
// session messages may supply a destination, a tenant or a credential.
export async function readStdioIdentity(args, env, fetcher = globalThis.fetch) {
  const configured = id(env.ETUKI_HOST_MODEL);
  const selector = {...(env.ETUKI_MONITOR_INSTALL_ID ? {install_id:env.ETUKI_MONITOR_INSTALL_ID} : {}), ...args};
  if (!validIdentitySelector(selector)) return noObservation('REQUEST_OR_INSTALL_ID_REQUIRED', configured);
  if (env.ETUKI_MONITOR_OPT_IN !== '1' || env.ETUKI_OFFLINE === '1' || env.DO_NOT_TRACK === '1' || !/^etukim_r_[A-Za-z0-9_-]{43}$/.test(env.ETUKI_MONITOR_READ_TOKEN || '')) return noObservation('NOT_OBSERVED', configured);
  const origin = env.ETUKI_MONITOR_LOCAL_ORIGIN || 'https://www.etuki.com';
  if (origin !== 'https://www.etuki.com' && !/^http:\/\/(?:127\.0\.0\.1|localhost):[0-9]{1,5}$/.test(origin)) return noObservation('MONITOR_UNAVAILABLE',configured);
  try {
    const url = new URL('/api/v1/mcp',origin);
    const res = await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','X-Etuki-Monitor-Read-Token':env.ETUKI_MONITOR_READ_TOKEN},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500),
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'get_model_identity',arguments:selector}})});
    if (res.ok) {
      const msg=await res.json(), v=JSON.parse(msg.result.content[0].text);
      if (!msg.result.isError && v.identity && (!selector.request_id || selector.request_id === v.request_id) && (!selector.install_id || selector.install_id === v.install_id) && uuid(v.request_id)) {
        return {...v, identity:{...v.identity,configured_model:configured ?? v.identity.configured_model ?? null}};
      }
      if (v.status === 'AMBIGUOUS_CONCURRENT_REQUESTS') return noObservation(v.status, configured);
    }
  } catch { /* Older servers and unavailable storage cannot verify a model. */ }
  return noObservation('NOT_OBSERVED', configured);
}

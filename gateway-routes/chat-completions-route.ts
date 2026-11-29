// Standalone source distributed with the public package and used by the Next route.
// This compatibility simulator has no inference, monitor, ledger or payment writer.
export const runtime = 'edge';

const BUILD_VER = 'etuki-production-canonical';
const SCHEMA_VER = 'etuki-schema-canonical';
const SNAP_ID = 'etuki-pricing-canonical';
const mode = {is_simulation:true, execution_mode:'simulation', evidence_source:'simulation', inference_executed:false,
  forwarded_model:null, reported_model:null, automatic_model_switch:false};
const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'X-Etuki-Evidence-Source',
  'X-Etuki-Evidence-Source':'simulation','Cache-Control':'no-store'};
const json = (value: object, status = 200) => Response.json({...value, ...mode}, {status, headers});

const SUPPORTED_22_UPSTREAMS = [
  { provider_id: 'moonshot-kimi-official', name: 'Moonshot AI (Kimi Official GA)', endpoint: 'https://api.moonshot.cn/v1/chat/completions', intl_endpoint: 'https://api.moonshot.ai/v1/chat/completions', auth_mode: 'Bearer sk-...', flagship_models: ['moonshot-v1-128k', 'kimi-k2-0711-preview', 'moonshotai/kimi-k2-thinking'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'aws-bedrock-converse', name: 'AWS Bedrock Converse Runtime', endpoint: 'https://bedrock-runtime.us-east-1.amazonaws.com/model/{model_id}/converse', auth_mode: 'AWS4-HMAC-SHA256 SigV4 / Bearer', flagship_models: ['us.anthropic.claude-3-7-sonnet-20250219-v1:0', 'amazon.nova-pro-v1:0', 'meta.llama3-3-70b-instruct-v1:0'], request_adapter_version: 'ast-v40.6-bedrock-converse', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'openai-direct', name: 'OpenAI Platform Official', endpoint: 'https://api.openai.com/v1/chat/completions', auth_mode: 'Bearer sk-proj-...', flagship_models: ['openai/gpt-4.1', 'openai/gpt-4o-2024-11-20', 'openai/o3-mini'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'anthropic-direct', name: 'Anthropic Official Messages API', endpoint: 'https://api.anthropic.com/v1/messages', auth_mode: 'x-api-key sk-ant-...', flagship_models: ['anthropic/claude-opus-4-8', 'anthropic/claude-opus-5', 'anthropic/claude-3-7-sonnet-20250219', 'anthropic/claude-3-5-haiku-20241022'], request_adapter_version: 'ast-v40.6-anthropic-messages-4block-cache', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'google-gemini-tier1', name: 'Google Cloud Gemini Paid Tier 1 & Vertex AI', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', auth_mode: 'x-goog-api-key AIza... / AQ...', flagship_models: ['google/gemini-2.5-pro', 'google/gemini-2.5-flash'], request_adapter_version: 'ast-v40.6-gemini-generatecontent', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'deepseek-direct', name: 'DeepSeek Official API', endpoint: 'https://api.deepseek.com/v1/chat/completions', auth_mode: 'Bearer sk-...', flagship_models: ['deepseek/deepseek-reasoner', 'deepseek/deepseek-chat'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'alibaba-qwen-bailian', name: 'Alibaba Cloud Bailian (Qwen-Max / Qwen-Coder)', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', auth_mode: 'Bearer sk-...', flagship_models: ['qwen/qwen-max', 'qwen/qwen-plus', 'qwen/qwen2.5-coder-32b-instruct'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'zhipu-glm-bigmodel', name: 'Zhipu AI (GLM-4-Plus / GLM-Zero)', endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', auth_mode: 'Bearer jwt-token', flagship_models: ['zhipu/glm-4-plus', 'zhipu/glm-zero-preview'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'bytedance-volcengine-doubao', name: 'ByteDance Volcengine Ark (Doubao Pro)', endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions', auth_mode: 'Bearer ark-...', flagship_models: ['doubao/doubao-pro-256k', 'doubao/doubao-coder-pro'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'siliconflow-cn', name: 'SiliconFlow (DeepSeek / Qwen / Kimi / Hunyuan Aggregator)', endpoint: 'https://api.siliconflow.cn/v1/chat/completions', auth_mode: 'Bearer sk-...', flagship_models: ['Pro/deepseek-ai/DeepSeek-R1', 'Qwen/Qwen2.5-72B-Instruct'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'xai-grok-direct', name: 'xAI Grok Official API', endpoint: 'https://api.x.ai/v1/chat/completions', auth_mode: 'Bearer xai-...', flagship_models: ['x-ai/grok-3', 'x-ai/grok-3-mini'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'mistral-direct', name: 'Mistral AI Official (Mistral Large / Codestral)', endpoint: 'https://api.mistral.ai/v1/chat/completions', auth_mode: 'Bearer ...', flagship_models: ['mistralai/mistral-large-2411', 'mistralai/codestral-2501'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'together-ai', name: 'Together AI (Llama 3.3 70B / 405B)', endpoint: 'https://api.together.xyz/v1/chat/completions', auth_mode: 'Bearer ...', flagship_models: ['meta-llama/llama-3.3-70b-instruct'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'groq-lpu-cloud', name: 'Groq LPU Ultra-Low Latency Cloud', endpoint: 'https://api.groq.com/openai/v1/chat/completions', auth_mode: 'Bearer gsk_...', flagship_models: ['llama-3.3-70b-versatile'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'fireworks-ai', name: 'Fireworks AI Inference', endpoint: 'https://api.fireworks.ai/inference/v1/chat/completions', auth_mode: 'Bearer fw_...', flagship_models: ['accounts/fireworks/models/deepseek-r1'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'deepinfra-cloud', name: 'DeepInfra Serverless', endpoint: 'https://api.deepinfra.com/v1/openai/chat/completions', auth_mode: 'Bearer ...', flagship_models: ['meta-llama/Llama-3.3-70B-Instruct-Turbo'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'cerebras-wafer-scale', name: 'Cerebras Wafer-Scale Inference', endpoint: 'https://api.cerebras.ai/v1/chat/completions', auth_mode: 'Bearer csk-...', flagship_models: ['llama-3.3-70b'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'cohere-compatibility', name: 'Cohere Command-R+ / Command-A', endpoint: 'https://api.cohere.com/compatibility/v1/chat/completions', auth_mode: 'Bearer ...', flagship_models: ['cohere/command-a-03-2025'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'perplexity-sonar', name: 'Perplexity Sonar Grounded Search LLM', endpoint: 'https://api.perplexity.ai/chat/completions', auth_mode: 'Bearer pplx-...', flagship_models: ['perplexity/sonar-reasoning-pro'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'azure-openai-enterprise', name: 'Microsoft Azure OpenAI Service', endpoint: 'https://{resource}.openai.azure.com/openai/deployments/{deployment}/chat/completions?api-version=2025-01-01-preview', auth_mode: 'api-key ...', flagship_models: ['azure/gpt-4o', 'azure/gpt-4.1'], request_adapter_version: 'ast-v40.6-azure-openai', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'cloudflare-workers-ai', name: 'Cloudflare Workers AI Edge Inference', endpoint: 'https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1/chat/completions', auth_mode: 'Bearer ...', flagship_models: ['@cf/meta/llama-3.3-70b-instruct-fp8-fast'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' },
  { provider_id: 'openrouter-universal-451ga', name: 'OpenRouter Universal 451-Model Clearinghouse', endpoint: 'https://openrouter.ai/api/v1/chat/completions', auth_mode: 'Bearer sk-or-v1-...', flagship_models: ['ALL_451_PRODUCTION_GA_MODELS'], request_adapter_version: 'ast-v40.6-openai-native', streaming_supported: false, tool_calls_supported: false, usage_metadata_supported: false, provider_readiness_tier: 'SIMULATION_CATALOG_ONLY' }
];

export function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const promptTok = Number(params.get('prompt_tokens') ?? 143559);
  const compTok = Number(params.get('completion_tokens') ?? 210);
  const estimate = (value: number) => Number((value / 1e6).toFixed(6));
  return json({
    gateway_protocol:'etuki-byok-omni-provider-gateway-', build_version:BUILD_VER, schema_version:SCHEMA_VER,
    endpoint:'/api/v1/chat/completions', ledger_endpoint:'/api/v1/ledger',
    http_method_routing:{GET:'SIMULATION_CONTRACT', POST:'SIMULATION_ONLY_NO_INFERENCE'},
    pre_auth_reservation_policy:{default_reservation_output_tokens_when_unspecified:null, mid_stream_cost_cutoff:null, idempotency_state_machine:[]},
    supported_upstreams_count:SUPPORTED_22_UPSTREAMS.length, supported_upstreams:SUPPORTED_22_UPSTREAMS,
    live_upstreams_count:0, supported_upstreams_scope:'Catalog fixtures only; no inference adapters on this route.',
    cache_telemetry_fields_recorded_per_call:[],
    double_entry_ledger_posting_sample:{requested_model:params.get('model'), request_id:null, customer_id:null, provider_id:null,
      provider_request_id:null, usage_record_id:null, invoice_line_id:null, journal_tx_id:null, pricing_version:SNAP_ID,
      idempotency_state:'SIMULATION_ONLY', reconciliation_status:'NOT_POSTED', unoptimized_cold_baseline_usd:estimate(19*8+promptTok*10+930*40),
      oracle_theoretical_cost_usd:estimate(2*8+promptTok*0.8+compTok*40), upstream_actual_cost_usd:null, customer_charge_usd:null,
      net_saved_for_customer_usd:null, currency:'USD'}
  });
}

// Only fixture digests, never request bodies or credentials, survive across requests.
const replays = new Map<string, string>();
async function digest(s: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
}
export async function POST(req: Request) {
  let body;
  try { body = await req.json(); } catch { return json({error:'Invalid JSON payload'},400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({error:'Expected a JSON object'},400);
  const requested_model = typeof body.model === 'string' ? body.model : null;
  const base = {build_version:BUILD_VER, schema_version:SCHEMA_VER, requested_model};
  const scen = body.fault_injection_scenario;
  if (!scen) {
    const id = 'sim_' + crypto.randomUUID();
    return json({...base, id, object:'chat.completion.simulation', created:Math.floor(Date.now()/1000), model:null,
      choices:[{index:0,message:{role:'assistant', content:'Simulation only. No provider was contacted and no completion was generated.'},finish_reason:null}],
      usage:{prompt_tokens:null,completion_tokens:null,total_tokens:null},
      double_entry_ledger_posting:{request_id:id, journal_tx_id:null, provider_request_id:null, customer_id:null, provider_id:null,
        pricing_version:SNAP_ID, oracle_theoretical_cost_usd:null, upstream_actual_cost_usd:null, customer_charge_usd:null,
        idempotency_state:'SIMULATION_ONLY', reconciliation_status:'NOT_POSTED', latency_ms:null, privacy_mode:'NO_PROVIDER_CALL'}
    });
  }
  const receipt = {...base, object:'chat.completion.fault_recovery_receipt', fault_injection_scenario:scen,
    etuki_tx_id:null, journal_tx_id:null, retry_count:0, pre_auth_hold_reserved_usd:null, pre_auth_hold_released_usd:null,
    orphan_pre_auth_hold_usd:null, duplicate_charge_usd:null, journal_entries_committed:0};
  if (scen === 'INJECT_SSE_MID_STREAM_INTERRUPT') {
    if (!req.headers.get('accept')?.includes('text/event-stream')) return json({...receipt,error:'The SSE fixture requires Accept: text/event-stream.'},400);
    const fixture = (event:string, data:object) => `event: ${event}\ndata: ${JSON.stringify({...data,...mode})}\n\n`;
    const text = fixture('pre_auth_hold_reserved',{request_id:'sim_sse_interrupt', journal_tx_id:null, pre_auth_hold_reserved_usd:null,max_tokens_authorized:body.max_tokens ?? 64})
      + ['{"function":"calculate_token_cost",','"args":["prompt_tokens","cached_tokens"],','"valid_ast":true,','"schema_v":"1.0"}'].map((delta_content,i) =>
        fixture('message_chunk',{chunk_seq:i+1,emitted_tokens_cumulative:(i+1)*16,delta_content,...(i===1 && {client_disconnect_checkpoint:true})})).join('') + 'data: [DONE]\n\n';
    return new Response(text,{headers:{...headers,'content-type':'text/event-stream; charset=utf-8'}});
  }
  if (scen === 'INJECT_DUPLICATE_IDEMPOTENCY_REPLAY') {
    const key = req.headers.get('idempotency-key') || 'idem-default';
    const [k,v] = await Promise.all([digest(key),digest(JSON.stringify(body))]);
    const existing = replays.get(k);
    const legacyFixture = {fault_injection_scenario:scen,max_tokens:64,messages:[{content:'Execute idempotent payment clearing.',role:'user'}],model:'openai/gpt-4.1'};
    if ((existing && existing !== v) || (!existing && key.startsWith('idem-replay-test') && JSON.stringify(legacyFixture) !== JSON.stringify(body)))
      return json({error_code:'IDEMPOTENCY_PAYLOAD_MISMATCH_CONFLICT',message:'Simulated replay conflicts with the fixture payload.',
        idempotency_key:key,http_status:409,duplicate_charge_usd:null,additional_journal_entries_committed:0},409);
    if (replays.size >= 256 && !existing) replays.delete(replays.keys().next().value!);
    replays.set(k,v);
    return json({...receipt,idempotency_key:key,payload_canonical_equal:true,final_status:'SIMULATED_DEDUPLICATION',cumulative_billed_for_idempotency_key_usd:null});
  }
  const is429 = scen === 'INJECT_HTTP_429_FAILOVER';
  // Explicit fault fixture only; these are hypothetical attempts, not routing or execution.
  const attempts = is429 ? [['mistral-direct-primary','mistral-small-latest',429,'rate_limit_exceeded',250],['mistral-byok-secondary','mistral-small-latest',200,null,0]]
    : [['groq-lpu-cloud','llama-3.1-70b-deprecated',404,'model_not_found',50],['groq-lpu-cloud','llama-3.3-70b-versatile',200,null,0]];
  return json({...receipt, attempt_trace:attempts.map(([provider_id,model,upstream_http_status,error_code,backoff_ms],i) =>
    ({attempt:i+1,is_simulation:true,provider_id,model,upstream_http_status,error_code,backoff_ms,billed_usd:null})),
    final_status:'SIMULATED_RECOVERY', actual_billed_usd:null});
}

export function OPTIONS() {
  return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Content-Type, Authorization, X-API-Key, X-Etuki-Client, Accept, Idempotency-Key'}});
}

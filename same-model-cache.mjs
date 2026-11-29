import { reconcileReceipt, sumUsd } from './financial-meter.mjs';

export const cacheTool = {
  name:'analyze_same_model_cache',
  description:'WHEN TO USE: Audits exact prompt-cache economics for one usage receipt on a fixed model and billing channel without changing models, trimming tokens, or lowering effort. DO NOT USE: For 10-turn forward session planning (use pin_single_model_prefix_cache) or multi-turn quality-tier routing (use auto_route_task_by_quality_tier). INPUTS & DEFAULTS: Required model and usage object; channel defaults to "packaged-snapshot"; reusable_uncached_tokens (integer >= 0, optional) must not exceed uncached input tokens. BEHAVIOR: Stateless read-only decimal math; zero upstream calls; refuses unverified quotes instead of guessing $0. OUTPUT: JSON with normalized usage, usd.rate_card_with_reported_cache, usd.same_usage_without_cache, usd.cache_difference_vs_uncached, and projected_warm_cost.',
  annotations:{title:'Audit Same-Model Single-Receipt Cache Economics',readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,required:['model','usage'],properties:{
    model:{type:'string',description:'Canonical provider/model ID on the invoice or usage receipt (e.g. "openai/gpt-4o-2024-11-20" or "anthropic/claude-sonnet-5-5").'},
    channel:{type:'string',description:'Exact billing channel to price against (e.g. "packaged-snapshot", "openrouter", "direct:openai"). Defaults to the dated packaged snapshot.'},
    usage:{type:'object',additionalProperties:true,description:'Raw provider token usage counters only (never include prompt text, messages, or API keys).',properties:{
      prompt_tokens:{type:'integer',minimum:0,description:'OpenAI-style inclusive total input tokens (includes cached tokens).'},
      completion_tokens:{type:'integer',minimum:0,description:'OpenAI-style output completion tokens.'},
      cached_tokens:{type:'integer',minimum:0,description:'Cached read tokens subset of prompt_tokens.'},
      input_tokens:{type:'integer',minimum:0,description:'Anthropic-style uncached input tokens.'},
      output_tokens:{type:'integer',minimum:0,description:'Anthropic-style output tokens.'},
      cache_read_input_tokens:{type:'integer',minimum:0,description:'Anthropic-style warm cache read tokens.'},
      cache_creation_input_tokens:{type:'integer',minimum:0,description:'Anthropic-style cold cache write tokens.'}
    }},
    actual_billed_usd:{type:'string',description:'Optional invoiced amount in USD decimal string notation (e.g. "0.0025").'},
    reusable_uncached_tokens:{type:'integer',minimum:0,description:'Optional byte-identical uncached prefix token count eligible for future warm cache reads; must be <= uncached input tokens.'}
  }}
};

export function analyzeSameModelCache(args, card) {
  const model = typeof args.model === 'string' ? args.model : null, channel=args.channel ?? 'packaged-snapshot';
  const r=reconcileReceipt({model, channel, usage:args.usage, actual_billed_usd:args.actual_billed_usd},card);
  const n=r.normalized_usage;
  const cost=(read,write) => reconcileReceipt({model,channel,prompt_tokens:n.total_input_tokens,cached_tokens:read,cache_write_tokens:write,completion_tokens:n.output_tokens},card).exact_usd.expected;
  const difference=(a,b)=>a==null || b==null ? null : sumUsd([a,`-${b}`]);
  const present=r.exact_usd.expected!==null && n;
  const baseline=present ? cost(0,0) : null;
  const proposal=args.reusable_uncached_tokens;
  const valid=proposal===undefined || (Number.isSafeInteger(proposal) && proposal>=0 && n && proposal<=n.uncached_input_tokens);
  const projected=present && valid && proposal!==undefined ? cost(n.cache_read_tokens+proposal,n.cache_write_tokens) : null;
  return {tool_executed:cacheTool.name,status:valid?r.status:'INVALID_REUSABLE_PREFIX',model_id:model,channel,
    input_and_output_unchanged:true,automatic_model_switch:false,changed_reasoning_settings:false,messages_removed:0,
    usage:n,usage_source:'caller_supplied_counters',rate_source:r.rate_source,
    usd:{invoiced:r.exact_usd.billed,rate_card_with_reported_cache:r.exact_usd.expected,same_usage_without_cache:baseline,
      cache_difference_vs_uncached:difference(baseline,r.exact_usd.expected),projected_warm_cost:projected,
      projected_additional_reduction:difference(r.exact_usd.expected,projected),verified_realized_savings:null},
    additional_inference_calls:0, tokens_removed:0,
    guidance:!valid?'Reusable tokens must be a subset of uncached input.':!present?'No supported price or complete usage; do not infer savings.':
      'Keep the same model, effort, output allowance, tool definitions and complete input. Reuse identical stable prefix bytes across turns; inspect volatile timestamps or reordered tools before the prefix. Cache eligibility, write costs and TTL are provider-specific.',
    comparison_basis:'One unchanged workload priced two ways, not an invoice comparison. A negative cache difference is possible when cold writes cost more.'};
}

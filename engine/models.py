"""Which model does which job, and what it costs.

A model is written "provider:model-id". Providers:
  openai    - OpenAI Responses API (built-in web search, reasoning effort, automatic prompt caching). Key: OPENAI_API_KEY
  moonshot  - Kimi, OpenAI-compatible chat API at api.moonshot.ai.                                Key: MOONSHOT_API_KEY
  openrouter- any model on OpenRouter, OpenAI-compatible chat API.                               Key: OPENROUTER_API_KEY
Change a job's model with an env var, e.g. FARI_MODEL_BUILD=moonshot:kimi-k3.1-pro

Why these (Dec 2026, Terminal-Bench 4.0 on Vals.ai, same harness for every model: long, real engineering work in a terminal):
  Kimi K3.1 Pro 63.64%  $4.57 per task   <- strongest model outside Anthropic; available with FARI_MODEL_BUILD=moonshot:kimi-k3.1-pro
  GPT-6.1 Sol   55.05%  $1.72 per task   <- best result per dollar; Fari's default design agent
  GPT-6.1 Terra 49.49%                   <- half Sol's price; Fari's concept replies"""
import os

_CLAUDE = bool(os.environ.get("ANTHROPIC_API_KEY"))
_FREE = (not _CLAUDE) and bool(os.environ.get("OPENROUTER_API_KEY")) and not os.environ.get("FARI_USE_OPENAI")   # free test mode: costs nothing, design quality is low
_FREE_MODEL = os.environ.get("FARI_FREE_MODEL", "openrouter:openrouter/free")     # when the Anthropic key is in the engine's secrets, Claude does the designing
MODELS = {   # OpenAI for every job: one key (OPENAI_API_KEY). Kimi stays available per job, e.g. FARI_MODEL_RESCUE=moonshot:kimi-k3.1-pro
    "chat":   os.environ.get("FARI_MODEL_CHAT",   "anthropic:claude-opus-5-5" if _CLAUDE else _FREE_MODEL if _FREE else "openai:gpt-6.1-terra"),     # concept replies, short answers
    "build":  os.environ.get("FARI_MODEL_BUILD",  "anthropic:claude-opus-5-5" if _CLAUDE else _FREE_MODEL if _FREE else "openai:gpt-6.1-sol"),       # the design agent: CAD, circuits, firmware, fixing failed gates
    "rescue": os.environ.get("FARI_MODEL_RESCUE", "anthropic:claude-opus-5-5" if _CLAUDE else _FREE_MODEL if _FREE else "openai:gpt-6.1-sol@max"),   # third and last attempt, at maximum reasoning effort
}
# "@effort" sets the reasoning effort for OpenAI models (low, medium, high, xhigh, max). Default for the build agent: high.

# USD per million tokens: input, output, cache write, cache read. List prices, Dec 2026.
PRICES = {
    "anthropic:claude-opus-5-5": (4.00, 20.00, 5.00, 0.20),   # Anthropic list price, Sept 2026
    "openai:gpt-6.1-sol":     (2.00, 10.00, 2.50, 0.10),
    "openai:gpt-6.1-terra":   (1.00, 5.00, 1.25, 0.05),
    "moonshot:kimi-k3.1-pro": (2.00, 10.00, 2.00, 0.20),
}

def split(spec):
    """'openai:gpt-6.1-sol@max' -> ('openai', 'gpt-6.1-sol', 'max')"""
    provider, _, rest = spec.partition(":")
    model, _, effort = rest.partition("@")
    return provider, model, effort or None

def cost(spec, u):
    provider, model, _ = split(spec)
    p = PRICES.get(f"{provider}:{model}")
    if not p: return None
    return (u.get("in", 0) * p[0] + u.get("out", 0) * p[1] + u.get("cache_write", 0) * p[2] + u.get("cache_read", 0) * p[3]) / 1e6

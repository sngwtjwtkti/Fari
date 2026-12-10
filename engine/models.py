"""Which model does which job, and what it costs. Change a job's model with an env var, e.g. FARI_MODEL_BUILD=claude-opus-5-5.
Prices: USD per million tokens, Claude API list prices as of Dec 2026 (platform.claude.com/docs/en/about-claude/pricing)."""
import os

MODELS = {
    "chat":   os.environ.get("FARI_MODEL_CHAT",   "claude-haiku-5-5"),   # concept replies, short answers
    "build":  os.environ.get("FARI_MODEL_BUILD",  "claude-sonnet-5-5"),  # the design agent: CAD, circuits, firmware, fixing failed gates
    "rescue": os.environ.get("FARI_MODEL_RESCUE", "claude-opus-5-5"),    # last attempt after the build model failed the gates twice
}

# in, out, cache write (5 min), cache read
PRICES = {
    "claude-haiku-5-5":  (0.10, 0.50, 0.125, 0.01),   # prompts up to 100K tokens; $0.50/$2.50 above
    "claude-sonnet-5-5": (2.00, 10.00, 2.50, 0.10),
    "claude-opus-5-5":   (4.00, 20.00, 5.00, 0.20),
}

def cost(model, u):
    p = PRICES.get(model)
    if not p: return None
    return (u.get("in", 0) * p[0] + u.get("out", 0) * p[1] + u.get("cache_write", 0) * p[2] + u.get("cache_read", 0) * p[3]) / 1e6

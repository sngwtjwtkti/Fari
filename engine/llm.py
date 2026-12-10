"""One interface over the model providers Fari uses.

text(spec, system, user)          -> a single reply (concept step)
session(spec, system, tools, key) -> an agent conversation: .start(first_message), .reply(tool_outputs) or .nudge(text),
                                     each returning Step(calls, usage, text)
Tools are given once, provider-neutral: {"name", "description", "parameters": JSON schema}.
"""
import json, os
from dataclasses import dataclass, field
from models import split

COMPAT_BASE = {k: os.environ.get(f"FARI_{k.upper()}_BASE_URL", v) for k, v in
               {"moonshot": "https://api.moonshot.ai/v1", "openrouter": "https://openrouter.ai/api/v1"}.items()}
COMPAT_KEY = {"moonshot": "MOONSHOT_API_KEY", "openrouter": "OPENROUTER_API_KEY"}

@dataclass
class Call:
    id: str
    name: str
    args: dict

@dataclass
class Step:
    calls: list
    usage: dict = field(default_factory=dict)   # in (uncached), out, cache_read, cache_write
    text: str = ""

def _args(raw):
    try: return json.loads(raw or "{}")
    except json.JSONDecodeError: return {"_unparsed": raw}

def _openai():
    from openai import OpenAI
    return OpenAI(timeout=1800, max_retries=4)

def _compat(provider):
    from openai import OpenAI
    return OpenAI(base_url=COMPAT_BASE[provider], api_key=os.environ[COMPAT_KEY[provider]], timeout=1800, max_retries=4)

# ---------- OpenAI: Responses API ----------
class OpenAISession:
    def __init__(self, model, effort, system, tools, cache_key):
        self.c, self.model, self.system, self.prev = _openai(), model, system, None
        self.effort = effort or "high"
        self.tools = [{"type": "function", "name": t["name"], "description": t["description"], "parameters": t["parameters"], "strict": False}
                      for t in tools] + [{"type": "web_search"}]
        self.cache_key = cache_key

    def _call(self, input_items):
        r = self.c.responses.create(model=self.model, instructions=self.system, input=input_items, tools=self.tools,
                                    previous_response_id=self.prev, store=True, reasoning={"effort": self.effort},
                                    prompt_cache_key=self.cache_key, max_output_tokens=64000)
        self.prev = r.id
        u = r.usage; d = getattr(u, "input_tokens_details", None)
        cached = getattr(d, "cached_tokens", 0) or 0; written = getattr(d, "cache_write_tokens", 0) or 0
        usage = {"in": max(0, u.input_tokens - cached - written), "out": u.output_tokens, "cache_read": cached, "cache_write": written}
        calls = [Call(o.call_id, o.name, _args(o.arguments)) for o in r.output if o.type == "function_call"]
        return Step(calls, usage, r.output_text or "")

    def start(self, text): return self._call([{"role": "user", "content": text}])
    def nudge(self, text): return self._call([{"role": "user", "content": text}])
    def reply(self, outputs):
        return self._call([{"type": "function_call_output", "call_id": cid, "output": out} for cid, out in outputs])

# ---------- OpenAI-compatible chat APIs (Kimi, OpenRouter) ----------
class CompatSession:
    def __init__(self, provider, model, system, tools):
        self.c, self.model = _compat(provider), model
        self.tools = [{"type": "function", "function": {"name": t["name"], "description": t["description"], "parameters": t["parameters"]}} for t in tools]
        self.msgs = [{"role": "system", "content": system}]

    def _call(self):
        r = self.c.chat.completions.create(model=self.model, messages=self.msgs, tools=self.tools, max_tokens=64000)
        m = r.choices[0].message
        # keep the whole message (Kimi needs its reasoning_content sent back on assistant turns)
        msg = m.model_dump(exclude_none=True); msg["role"] = "assistant"
        self.msgs.append(msg)
        u = r.usage
        cached = (getattr(getattr(u, "prompt_tokens_details", None), "cached_tokens", None) or getattr(u, "cached_tokens", 0) or 0)
        usage = {"in": max(0, u.prompt_tokens - cached), "out": u.completion_tokens, "cache_read": cached, "cache_write": 0}
        calls = [Call(tc.id, tc.function.name, _args(tc.function.arguments)) for tc in (m.tool_calls or [])]
        return Step(calls, usage, m.content or "")

    def start(self, text): self.msgs.append({"role": "user", "content": text}); return self._call()
    def nudge(self, text): self.msgs.append({"role": "user", "content": text}); return self._call()
    def reply(self, outputs):
        for cid, out in outputs: self.msgs.append({"role": "tool", "tool_call_id": cid, "content": out})
        return self._call()

def session(spec, system, tools, cache_key=None):
    provider, model, effort = split(spec)
    if provider == "openai": return OpenAISession(model, effort, system, tools, cache_key)
    if provider in COMPAT_BASE: return CompatSession(provider, model, system, tools)
    raise ValueError(f"unknown provider in model spec {spec!r}")

def text(spec, system, user):
    provider, model, effort = split(spec)
    if provider == "openai":
        r = _openai().responses.create(model=model, instructions=system, input=[{"role": "user", "content": user}],
                                       reasoning={"effort": effort or "low"}, max_output_tokens=4000, store=False)
        return r.output_text
    # Kimi always thinks before answering, so leave room for the reasoning as well as the reply
    r = _compat(provider).chat.completions.create(model=model, max_tokens=16000,
                                                  messages=[{"role": "system", "content": system}, {"role": "user", "content": user}])
    return r.choices[0].message.content or ""

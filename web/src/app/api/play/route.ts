// Proxies the browser's settings to the engine, which runs Sunseeker's real firmware in its digital twin.
const ENGINE = process.env.ENGINE_PLAY_URL || "https://david054401--fari-engine-play.us-east.modal.run";
const KEYS = ["w", "h", "x", "y", "heading", "sx", "sy", "sr", "soil", "batt", "wakes", "night", "cable", "seed"];
export async function GET(req: Request) {
  const inUrl = new URL(req.url), out = new URL(ENGINE);
  for (const k of KEYS) { const v = inUrl.searchParams.get(k); if (v !== null && v !== "" && Number.isFinite(Number(v))) out.searchParams.set(k, v); }
  try {
    const r = await fetch(out, { signal: AbortSignal.timeout(50000) });
    if (!r.ok) return Response.json({ error: "The simulator didn't answer. Try again in a moment." }, { status: 502 });
    return new Response(await r.text(), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
  } catch { return Response.json({ error: "The simulator didn't answer. Try again in a moment." }, { status: 504 }); }
}

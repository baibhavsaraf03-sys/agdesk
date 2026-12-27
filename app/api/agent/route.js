import Anthropic from "@anthropic-ai/sdk";
import { geminiText, chatText, agentWriters, AGENT_GEMINI_MODELS, AGENT_GROQ_MODELS, GEMINI_AGENT_MODEL } from "@/lib/providers.mjs";
import { serverClient, adminClient } from "@/lib/supabase-server";
import { METHOD_SUMMARY, AGENT_RULES, EXCHANGES, ZONES } from "@/lib/content";
import { HOUSE_STYLE } from "@/lib/house-style.mjs";
import { lookupCountries, countriesIn } from "@/lib/agent-facts.mjs";

export const runtime = "nodejs";
export const maxDuration = 60;

const FREE_DAILY = Number(process.env.FREE_DAILY_MESSAGES || 20);
const MODEL = process.env.AGENT_MODEL || "claude-haiku-5-5";
// Plans whose accounts are answered by Anthropic on the site's key. Nobody is on one until the paid
// plans (monetization branch) go live; until then every shared message goes to the free writers.
const PAID_PLANS = (process.env.PAID_PLANS || "plus,pro").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);

// Free writers for the shared analyst (27 Dec, owner: "as free as possible"): Gemini, then Groq, then the
// owner's Pi (agentWriters in lib/providers.mjs). Anthropic only for paying plans (PAID_PLANS, on the
// site's key) or a visitor's own key. The privacy page names the services.

// Site-wide ceiling on shared-key messages per UTC day. This is the number
// that decides the worst possible bill, so set it from what you are willing
// to lose rather than from what you expect to use.
const GLOBAL_DAILY = Number(process.env.GLOBAL_DAILY_MESSAGE_CAP || 2000);

// Accounts exempt from both the per-account cap and the global breaker.
const ADMINS = (process.env.ADMIN_USER_IDS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });
}

/** Which exchanges are trading at this moment, computed server-side. */
function openNow() {
  const out = [];
  for (const [code, name, city, tz, index, open, close] of EXCHANGES) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false
      }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value;
      if (get("weekday") === "Sat" || get("weekday") === "Sun") continue;
      const mins = Number(get("hour")) * 60 + Number(get("minute"));
      if (mins >= open && mins < close) out.push(`${code} (${city}, ${index})`);
    } catch {
      // An unknown time zone should not take the whole request down.
    }
  }
  return out;
}

/** Flatten the stored reads into the briefing the model sees. */
function buildContext(reads) {
  const lines = [
    `You are the resident analyst on Ledge Desk, an open-access markets and world-news desk. Its live feed below covers ${EXCHANGES.length} equity exchanges by session, rates, currencies, commodities and the day's news, and a LOOKUP section (when present) adds live World Bank figures, the main stock index and recent headlines for any country the user names. The user may ask about anything: a country's economy, an exchange, a market, a term, a scenario, world events as they bear on economies and markets, or their own written analysis. Never call a question "outside the scope of the system".`,
    HOUSE_STYLE + " Answering a question, you may be warmer and may use the second person, but keep the same plain, exact words.",
    "",
    `Exchanges trading right now: ${openNow().join("; ") || "none — all closed or weekend"}.`,
    ""
  ];

  for (const row of reads || []) {
    const d = row.payload || {};
    const label = ZONES[row.zone]?.label || (row.zone === "ag" ? "Agricultural commodities" : row.zone);
    lines.push(`ZONE ${row.zone.toUpperCase()} — ${label} (${d.stamp || "undated"}${d.phase ? ", " + d.phase : ""}): ${d.headline || ""}`);
    (d.rows || []).forEach((r) => lines.push(`  - ${r.nm} ${r.px || ""} ${r.ch || ""}`));
    (d.boards || []).forEach((b) =>
      lines.push(`  - ${b.title}: ${(b.rows || []).map((r) => `${r.nm} ${r.px || ""} ${r.ch || ""}`).join("; ")}`)
    );
    (d.sections || []).forEach((s) => lines.push(`  - ${s.h}: ${s.body}`));
    (d.trades || []).forEach((t) => lines.push(`  - Underrated, ${t.name}: ${t.body} CONTRADICTION: ${t.contra}`));
    (d.watch || []).forEach((w) => lines.push(`  - watch: ${w.nm} (${w.note})`));
    lines.push("");
  }

  if (!reads || reads.length === 0) {
    lines.push("No market reads have been published yet. Say so plainly if asked about current prices.");
    lines.push("");
  }

  lines.push(METHOD_SUMMARY, "");
  lines.push(
    "The terminal also teaches complete beginners: sixteen tutorials in four tracks (the basics, futures, options, and doing it safely), a RISK screen on the six mechanisms by which beginners lose money, and a glossary.",
    ""
  );
  lines.push(AGENT_RULES);
  return lines.join("\n");
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Malformed request." }, 400);
  }

  const messages = Array.isArray(body?.messages) ? body.messages : null;
  if (!messages || messages.length === 0) {
    return json({ error: "No messages supplied." }, 400);
  }
  // Keep the thread bounded so a long conversation cannot inflate cost.
  const trimmed = messages.slice(-16).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || "").slice(0, 8000)
  }));
  if (trimmed[trimmed.length - 1].role !== "user") {
    return json({ error: "The last message must be from the user." }, 400);
  }

  const userKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const ownAnthropic = userKey.startsWith("sk-ant-");
  const ownGemini = /^AIza[\w-]{10,}$/.test(userKey);
  const usingOwnKey = ownAnthropic || ownGemini;

  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();

  // ---- Gate ---------------------------------------------------------------
  // Own key: unlimited, no account needed, we never store it.
  // Shared key: sign-in required, capped per account per UTC day.
  let remaining = null;
  let paid = false;
  if (!usingOwnKey) {
    if (!user) {
      return json(
        {
          error: "sign_in_required",
          message: "Sign in to use the shared analyst, or add your own Anthropic key in Settings for unlimited use."
        },
        401
      );
    }
    const admin = adminClient();
    // Paying accounts get Anthropic (owner, 27 Dec: "split by plan"); everyone else the free writers.
    try {
      const { data: prof } = await admin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
      paid = PAID_PLANS.includes(String(prof?.plan || "free").toLowerCase());
    } catch {}
    const isAdmin = ADMINS.includes(user.id);

    // Circuit breaker first: if the site as a whole is over budget today,
    // nobody except an admin gets through, however much personal quota they
    // have left. Checked before the per-account cap because it is the one
    // that protects you rather than them.
    if (!isAdmin) {
      const { data: globalUsed } = await admin.rpc("bump_global_usage");
      if (typeof globalUsed === "number" && globalUsed > GLOBAL_DAILY) {
        return json(
          {
            error: "site_limit_reached",
            message:
              "The analyst has reached its daily limit across the whole site. It resets at midnight UTC. Everything else on the terminal still works, and adding your own API key in Settings bypasses this entirely."
          },
          503
        );
      }
    }

    // Plan-aware cap. Free accounts get FREE_DAILY; a payment webhook writing
    // profiles.plan is all that is needed to introduce paid tiers later.
    const { data: cap } = await admin.rpc("daily_cap", {
      p_user: user.id,
      p_free_default: FREE_DAILY
    });
    const limit = isAdmin ? Number.MAX_SAFE_INTEGER : (typeof cap === "number" ? cap : FREE_DAILY);

    const { data: used, error: bumpError } = await admin.rpc("bump_agent_usage", { p_user: user.id });
    if (bumpError) {
      return json({ error: "Could not check your usage. Try again shortly." }, 500);
    }
    if (used > limit) {
      return json(
        {
          error: "limit_reached",
          message: `You have used today's ${limit} messages. The limit resets at midnight UTC. Add your own Anthropic key in Settings for unlimited use.`
        },
        429
      );
    }
    remaining = Math.max(0, limit - used);
  }

  // ---- Context ------------------------------------------------------------
  const { data: reads } = await supabase
    .from("market_reads")
    .select("zone, phase, stamp, payload")
    .order("zone");

  // Live figures for any country the question names (World Bank, main index, recent headlines).
  const userTexts = trimmed.filter((m) => m.role === "user").map((m) => m.content).reverse().slice(0, 2);
  let lookup = "";
  if (countriesIn(userTexts).length) {
    try {
      const { data: w } = await supabase.from("market_reads").select("payload").eq("zone", "raw_wire").maybeSingle();
      lookup = await lookupCountries(userTexts, w?.payload);
    } catch (e) { console.warn("analyst lookup failed:", String(e?.message || e).slice(0, 120)); }
  }
  const system = buildContext(reads) + (lookup ? "\n\n" + lookup : "");
  let provider = null, text = "", lastErr = null;

  // A visitor's own key goes to that provider and nowhere else.
  if (usingOwnKey) {
    try {
      if (ownGemini) {
        provider = "gemini";
        text = await geminiText({ model: GEMINI_AGENT_MODEL, system, messages: trimmed, maxTokens: 1400, key: userKey });
      } else {
        provider = "anthropic";
        const client = new Anthropic({ apiKey: userKey });
        const result = await client.messages.create({ model: body.model || MODEL, max_tokens: 1400, system, messages: trimmed });
        text = result.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403 || /API key|API_KEY_INVALID/i.test(String(err?.message))) {
        return json({ error: "bad_key", message: "That API key was rejected." }, 400);
      }
      if (err?.status === 429) return json({ error: "rate_limited", message: "Your key is rate limited. Wait a moment and try again." }, 429);
      return json({ error: "upstream", message: "The analyst could not answer that." }, 502);
    }
  } else {
    // Paying accounts: Anthropic first, on the site's key; if it fails they still get the free writers.
    if (paid && process.env.ANTHROPIC_API_KEY) {
      try {
        const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
        const result = await client.messages.create({ model: MODEL, max_tokens: 1400, system, messages: trimmed });
        text = result.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
        if (text) provider = "anthropic";
      } catch (err) {
        console.warn(`analyst: anthropic (paid plan) failed: ${String(err?.message || err).slice(0, 160)}`);
      }
    }
    // The shared analyst: free writers in turn until one answers.
    const writers = text ? [] : agentWriters();
    if (!text && !writers.length) return json({ error: "not_configured", message: "The analyst is not switched on yet." }, 503);
    outer: for (const w of writers) {
      const tries = w === "gemini" ? AGENT_GEMINI_MODELS.map((m) => ["gemini", m])
        : w === "groq" ? AGENT_GROQ_MODELS.map((m) => ["groq", m])
        : [["pi", process.env.PI_LLM_MODEL || "llama3.2"]];
      for (const [p, model] of tries) {
        try {
          if (p === "gemini") text = await geminiText({ model, system, messages: trimmed, maxTokens: 1400 });
          else if (p === "groq") text = await chatText({ url: "https://api.groq.com/openai/v1/chat/completions", model, system, messages: trimmed, maxTokens: 1200, key: process.env.GROQ_API_KEY, tpm: 8000 });
          else text = await chatText({ url: process.env.PI_LLM_URL, model, system: system.slice(0, 24000), messages: trimmed, maxTokens: 1000, key: process.env.PI_LLM_TOKEN, timeout: 55000 });
          if (text) { provider = p; break outer; }
        } catch (err) {
          lastErr = err;
          console.warn(`analyst: ${p} ${model} failed: ${String(err?.message || err).slice(0, 160)}`);
        }
      }
    }
    if (!text) {
      return json({ error: "busy", message: "The free AI services behind the analyst are all busy right now. Try again in a minute." }, 503);
    }
  }

  if (!text) return json({ error: "upstream", message: "The analyst returned nothing. Try again." }, 502);
  return json({ text, remaining, usingOwnKey, provider });
}

/**
 * Which writers the analyst can use here (names only, never keys). Site check reads this. The Anthropic
 * check lists models, which costs nothing, and answers only ok / rejected / missing / error.
 */
let anthCheck = { at: 0, v: null };
export async function GET() {
  let anthropic = "missing";
  if (process.env.ANTHROPIC_API_KEY) {
    if (Date.now() - anthCheck.at < 10 * 60 * 1000 && anthCheck.v) anthropic = anthCheck.v;
    else {
      try {
        const r = await fetch("https://api.anthropic.com/v1/models?limit=1", {
          headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
          signal: AbortSignal.timeout(8000)
        });
        anthropic = r.ok ? "ok" : r.status === 401 || r.status === 403 ? "rejected" : `error ${r.status}`;
      } catch { anthropic = "error"; }
      anthCheck = { at: Date.now(), v: anthropic };
    }
  }
  // Shape only, never the key: enough to spot a paste with spaces, quotes or the wrong text.
  const k = process.env.ANTHROPIC_API_KEY || "";
  const shape = k ? { length: k.length, startsRight: k.trim().startsWith("sk-ant-"), extraSpaces: k !== k.trim(), quotes: /^["']|["']$/.test(k.trim()) } : null;
  // Free writers: list models (free, no tokens) to show each key is accepted.
  const probe = async (url, headers) => { try { const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) }); return r.ok ? "ok" : r.status === 400 || r.status === 401 || r.status === 403 ? "rejected" : `error ${r.status}`; } catch { return "error"; } };
  const [gemini, groq] = await Promise.all([
    process.env.GEMINI_API_KEY ? probe(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {}) : "missing",
    process.env.GROQ_API_KEY ? probe("https://api.groq.com/openai/v1/models", { authorization: `Bearer ${process.env.GROQ_API_KEY}` }) : "missing"
  ]);
  return json({ writers: agentWriters(), gemini, groq, anthropic, anthropicKeyShape: shape });
}

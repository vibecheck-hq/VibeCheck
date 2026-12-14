export {};

const RECOVERY_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://vibecheck-hq.github.io",
  "https://trychoice.uk",
];
const DEFAULT_RETURN_ORIGIN = "https://vibecheck-hq.github.io/VibeCheck";
const PACKS = {
  single_decode_199: {
    credits: 1,
    priceIdEnv: "STRIPE_PRICE_199",
  },
  five_pack_499: {
    credits: 5,
    priceIdEnv: "STRIPE_PRICE_499",
  },
  dating_season_pass_799: {
    credits: 20,
    priceIdEnv: "STRIPE_PRICE_799",
  },
} as const;
type PackId = keyof typeof PACKS;

interface PhraseSignal {
  phrase: string;
  signal: string;
}

interface ReplyOption {
  label: string;
  text: string;
}

interface DecodeResult {
  headline: string;
  context_read: string;
  true_intent: string;
  phrase_breakdown: PhraseSignal[];
  red_flags: string[];
  green_flags: string[];
  reply_options: ReplyOption[];
  executive_takeaway: string;
}

interface PassState {
  stripeSessionId: string;
  recoveryCode: string;
  creditsRemaining: number;
  creditsTotal: number;
}

interface StripeSession {
  id: string;
  url?: string | null;
  payment_status?: string;
  amount_total?: number | null;
  payment_intent?: string | StripePaymentIntent | null;
  client_reference_id?: string | null;
  metadata?: Record<string, string>;
}

interface StripePaymentIntent {
  id: string;
  metadata?: Record<string, string>;
}

interface RequestBody {
  action?: unknown;
  rawText?: unknown;
  sessionUuid?: unknown;
  passSessionId?: unknown;
  stripeSessionId?: unknown;
  code?: unknown;
  returnOrigin?: unknown;
  utm?: unknown;
  packId?: unknown;
  ukResidentConfirmed?: unknown;
  fbp?: unknown;
  fbc?: unknown;
  external_id?: unknown;
}

class HttpError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function configuredOrigins(value: string | undefined): Set<string> {
  const entries = value?.split(",").map((item) => item.trim()).filter(Boolean);
  if (!entries?.length) return new Set(DEFAULT_ALLOWED_ORIGINS);
  if (entries.includes("*")) {
    throw new Error("ALLOWED_ORIGINS must list explicit origins; '*' is not allowed.");
  }
  return new Set(entries.map((entry) => {
    const url = new URL(entry);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== entry.replace(/\/$/, "")) {
      throw new Error(`ALLOWED_ORIGINS contains an invalid origin: ${entry}`);
    }
    return url.origin;
  }));
}

function responseHeaders(origin: string | null, allowedOrigins: Set<string>): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  headers: Headers,
): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];
}

function sanitizeDecodeResult(value: unknown): DecodeResult {
  const raw = asRecord(value);
  const phraseBreakdown = Array.isArray(raw.phrase_breakdown)
    ? raw.phrase_breakdown.map((item) => {
      const phrase = asRecord(item);
      return {
        phrase: asString(phrase.phrase ?? phrase.quote),
        signal: asString(phrase.signal),
      };
    }).filter((item) => item.phrase && item.signal)
    : [];
  const replyOptions = Array.isArray(raw.reply_options)
    ? raw.reply_options.map((item) => {
      const reply = asRecord(item);
      return { label: asString(reply.label), text: asString(reply.text) };
    }).filter((item) => item.label && item.text)
    : [];
  return {
    headline: asString(raw.headline) || "Subtext decoded",
    context_read: asString(raw.context_read),
    true_intent: asString(raw.true_intent),
    phrase_breakdown: phraseBreakdown,
    red_flags: stringList(raw.red_flags),
    green_flags: stringList(raw.green_flags),
    reply_options: replyOptions,
    executive_takeaway: asString(raw.executive_takeaway ?? raw.executive_summary),
  };
}

function parseModelJson(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  try {
    return asRecord(JSON.parse(cleaned));
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return asRecord(JSON.parse(cleaned.slice(start, end + 1)));
    throw new Error("Gemini returned invalid JSON.");
  }
}

function systemPrompt(): string {
  return [
    "You are VibeCheck, a sharp UK-English subtext and interpersonal communications analyst.",
    "Identify the actual context (work, friends, family, buying/selling, or dating); do not assume romance.",
    "Read exact wording, leverage, omissions, qualifiers, and tone shifts. Be concrete and avoid generic filler.",
    "Return only a JSON object with this schema:",
    JSON.stringify({
      headline: "A concise, specific verdict",
      context_read: "One or two sentences describing the dynamic",
      true_intent: "A concrete explanation of likely motive and assumptions",
      phrase_breakdown: [{ phrase: "Exact short quote", signal: "What the wording signals" }],
      red_flags: ["Concrete watch-out"],
      green_flags: ["Genuine positive signal"],
      reply_options: [
        { label: "Direct", text: "A natural, copy-ready reply" },
        { label: "Strategic Leverage", text: "A reply that tests or improves their position" },
        { label: "Cool / Low-Pressure", text: "A relaxed reply" },
      ],
      executive_takeaway: "The smartest next move",
    }),
  ].join("\n\n");
}

function userPrompt(rawText: string): string {
  return `Message to analyze:\n"""\n${rawText}\n"""`;
}

async function callGeminiJson(
  model: string,
  system: string,
  prompt: string,
  geminiApiKey: string,
): Promise<Response> {
  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: model === "gemini-3.5-flash-lite" ? 1024 : 2048,
    responseMimeType: "application/json",
  };
  if (model === "gemini-3.5-flash-lite") {
    generationConfig.thinkingConfig = { thinkingLevel: "MINIMAL" };
  } else if (model === "gemini-3.8-flash") {
    generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
  }
  return await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8_000),
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      }),
    },
  );
}

function responseText(payload: Record<string, unknown>): string {
  const candidate = asRecord(Array.isArray(payload.candidates) ? payload.candidates[0] : undefined);
  const content = asRecord(candidate.content);
  const parts = Array.isArray(content.parts) ? content.parts : [];
  return parts.map((part) => asRecord(part))
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => String(part.text))
    .join("\n").trim();
}

async function responseError(response: Response): Promise<string> {
  try {
    const payload = asRecord(await response.json());
    const error = asRecord(payload.error);
    return typeof error.message === "string" ? error.message : "";
  } catch {
    return "";
  }
}

async function decodeMessageWithAI(rawText: string, apiKey: string): Promise<DecodeResult> {
  const errors: string[] = [];
  for (const model of ["gemini-3.5-flash-lite", "gemini-3.8-flash"] as const) {
    const attempts = model === "gemini-3.5-flash-lite" ? 2 : 1;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const response = await callGeminiJson(model, systemPrompt(), userPrompt(rawText), apiKey);
        if (response.status === 503 && attempt + 1 < attempts) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          continue;
        }
        if (!response.ok) {
          const message = await responseError(response);
          errors.push(`${model}: HTTP ${response.status}${message ? ` (${message})` : ""}`);
          break;
        }
        const text = responseText(asRecord(await response.json()));
        if (!text) {
          errors.push(`${model} returned no non-thought text`);
          break;
        }
        return sanitizeDecodeResult(parseModelJson(text));
      } catch (error) {
        errors.push(`${model}: ${error instanceof Error ? error.message : String(error)}`);
        break;
      }
    }
  }
  console.error("Gemini decode failed:", errors.join(" | "));
  throw new Error(`AI decode failed (${errors.join("; ")}).`);
}

function createRecoveryCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const characters = Array.from(bytes, (byte) =>
    RECOVERY_CODE_ALPHABET[byte % RECOVERY_CODE_ALPHABET.length]
  );
  return `VC-${characters.slice(0, 4).join("")}-${characters.slice(4).join("")}`;
}

function normalizeRecoveryCode(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    throw new HttpError("Enter a valid VC-XXXX-XXXX recovery code.", 400);
  }
  return code;
}

async function stripeRequest<T>(
  stripeKey: string,
  path: string,
  method = "GET",
  params?: URLSearchParams,
): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: params,
  });
  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok) {
    const error = asRecord(payload.error);
    throw new Error(typeof error.message === "string" ? error.message : `Stripe HTTP ${response.status}`);
  }
  return payload as T;
}

async function resolvePaymentIntent(
  stripeKey: string,
  session: StripeSession,
): Promise<StripePaymentIntent | null> {
  if (typeof session.payment_intent === "string") {
    return await stripeRequest<StripePaymentIntent>(stripeKey, `payment_intents/${session.payment_intent}`);
  }
  return session.payment_intent ?? null;
}

function sessionTotals(
  session: StripeSession,
  paymentIntent: StripePaymentIntent | null,
): { total: number; used: number; recoveryCode: string } {
  const piMeta = paymentIntent?.metadata ?? {};
  const sessionMeta = session.metadata ?? {};
  const total = Number(piMeta.decodes_total || sessionMeta.decodes_total);
  return {
    total: Number.isFinite(total) && total > 0 ? total : 18,
    used: Math.max(Number(piMeta.decodes_used) || 0, Number(sessionMeta.decodes_used) || 0, 0),
    recoveryCode: piMeta.recovery_code || sessionMeta.recovery_code || "",
  };
}

function recoveryCodeForSession(
  session: StripeSession,
  paymentIntent: StripePaymentIntent | null,
): string {
  const candidate = sessionTotals(session, paymentIntent).recoveryCode || session.client_reference_id || "";
  return /^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(candidate) ? candidate.toUpperCase() : "";
}

function passState(session: StripeSession, paymentIntent: StripePaymentIntent | null): PassState {
  const { total, used } = sessionTotals(session, paymentIntent);
  return {
    stripeSessionId: session.id,
    recoveryCode: recoveryCodeForSession(session, paymentIntent),
    creditsRemaining: Math.max(0, total - used),
    creditsTotal: total,
  };
}

async function consumeOneCredit(
  stripeKey: string,
  session: StripeSession,
  paymentIntent: StripePaymentIntent,
): Promise<StripePaymentIntent> {
  const { total, used } = sessionTotals(session, paymentIntent);
  const recoveryCode = recoveryCodeForSession(session, paymentIntent);
  return await stripeRequest<StripePaymentIntent>(
    stripeKey,
    `payment_intents/${paymentIntent.id}`,
    "POST",
    new URLSearchParams({
      "metadata[app]": "vibecheck",
      "metadata[session_id]": session.id,
      "metadata[decodes_total]": String(total),
      "metadata[decodes_used]": String(Math.min(total, used + 1)),
      "metadata[recovery_code]": recoveryCode,
    }),
  );
}

function teaserResult(result: DecodeResult): Record<string, unknown> {
  return {
    headline: result.headline,
    context_read: result.context_read,
    red_flag_preview: result.red_flags[0] || "",
    locked_counts: {
      redFlagsTotal: result.red_flags.length,
      greenFlagsTotal: result.green_flags.length,
      phrasesTotal: result.phrase_breakdown.length,
      repliesTotal: result.reply_options.length,
    },
  };
}

function normalizedUtm(value: unknown): Record<string, string> {
  const source = asRecord(value);
  return Object.fromEntries(
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].flatMap((key) => {
      const entry = asString(source[key]);
      return entry ? [[key, entry.slice(0, 80)]] : [];
    }),
  );
}

function validatedReturnUrl(value: string, allowedOrigins: Set<string>): string {
  if (!value) return DEFAULT_RETURN_ORIGIN;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new HttpError("Invalid checkout return URL.", 400);
  }
  if (!allowedOrigins.has(url.origin)) throw new HttpError("Checkout return origin is not allowed.", 403);
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function supabaseCredentials(): { url: string; key: string } {
  const url = Deno.env.get("SUPABASE_URL")?.trim();
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  if (!url || !key) throw new Error("Supabase service-role credentials are missing.");
  return { url: url.replace(/\/+$/, ""), key };
}

async function insertDecodeJob(rawText: string): Promise<string> {
  const { url, key } = supabaseCredentials();
  const response = await fetch(`${url}/rest/v1/decode_jobs`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      raw_text: rawText,
      status: "pending",
      raw_point_count: 0,
      kinematic_vector: {},
      diagnostic_output: {},
      input_modality: "text",
      fallback_heuristics: [],
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }),
  });
  const rows = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(rows) || typeof rows[0]?.id !== "string") {
    throw new Error(`Could not create decode job (HTTP ${response.status}).`);
  }
  return rows[0].id;
}

async function decodeResponse(
  stripeKey: string,
  session: StripeSession,
  paymentIntent: StripePaymentIntent,
  rawText: string,
  geminiApiKey: string,
  headers: Headers,
): Promise<Response> {
  const result = await decodeMessageWithAI(rawText, geminiApiKey);
  const updated = await consumeOneCredit(stripeKey, session, paymentIntent);
  return jsonResponse({ mode: "decoded", result, pass: passState(session, updated) }, 200, headers);
}

Deno.serve(async (request: Request) => {
  let origin: string | null = null;
  let allowedOrigins: Set<string>;
  try {
    allowedOrigins = configuredOrigins(Deno.env.get("ALLOWED_ORIGINS"));
    origin = request.headers.get("origin");
    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse({ error: "Origin is not allowed." }, 403, responseHeaders(null, allowedOrigins));
    }
  } catch (error) {
    console.error("Invalid ALLOWED_ORIGINS configuration:", error);
    return new Response(JSON.stringify({ error: "Server origin configuration is invalid." }), {
      status: 500,
      headers: {
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
        "Content-Type": "application/json",
      },
    });
  }

  const headers = responseHeaders(origin, allowedOrigins);
  if (request.method === "OPTIONS") return new Response("ok", { status: 200, headers });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405, headers);

  try {
    const body = asRecord(await request.json()) as RequestBody;
    const action = asString(body.action);
    const rawText = asString(body.rawText);
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim() ?? "";

    if (action === "teaser") {
      if (rawText.length < 6) throw new HttpError("Please paste a message with at least 6 characters.", 400);
      if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");
      return jsonResponse({ teaser: teaserResult(await decodeMessageWithAI(rawText, geminiApiKey)) }, 200, headers);
    }
    if (!["create", "verify", "recover"].includes(action)) throw new HttpError("Unsupported action.", 400);

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is missing from Edge Function secrets.");

    if (action === "recover") {
      const code = normalizeRecoveryCode(asString(body.code));
      const params = new URLSearchParams({ client_reference_id: code, limit: "1" });
      const result = await stripeRequest<{ data: StripeSession[] }>(stripeKey, `checkout/sessions?${params}`);
      const listed = result.data.find((item) =>
        (item.metadata?.recovery_code || item.client_reference_id || "").toUpperCase() === code &&
        item.payment_status === "paid"
      );
      if (!listed) throw new HttpError("No paid pass was found for that recovery code.", 404);
      const session = await stripeRequest<StripeSession>(
        stripeKey,
        `checkout/sessions/${listed.id}?expand[]=payment_intent`,
      );
      const paymentIntent = await resolvePaymentIntent(stripeKey, session);
      if (recoveryCodeForSession(session, paymentIntent) !== code) {
        throw new HttpError("No paid pass was found for that recovery code.", 404);
      }
      return jsonResponse({ pass: passState(session, paymentIntent) }, 200, headers);
    }

    if (action === "verify") {
      const sessionId = asString(body.stripeSessionId);
      if (!sessionId.startsWith("cs_")) throw new HttpError("A valid Stripe checkout session is required.", 400);
      const session = await stripeRequest<StripeSession>(
        stripeKey,
        `checkout/sessions/${sessionId}?expand[]=payment_intent`,
      );
      const paymentIntent = await resolvePaymentIntent(stripeKey, session);
      const requestedUuid = asString(body.sessionUuid);
      if (requestedUuid && session.metadata?.session_uuid && requestedUuid !== session.metadata.session_uuid) {
        throw new HttpError("Checkout session does not match this request.", 403);
      }
      if (session.payment_status !== "paid") return jsonResponse({ status: "pending" }, 200, headers);
      const textToDecode = rawText || asString(session.metadata?.raw_text);
      if (!textToDecode) return jsonResponse({ status: "pass_ready", pass: passState(session, paymentIntent) }, 200, headers);
      if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");
      const { used } = sessionTotals(session, paymentIntent);
      if (used > 0) return jsonResponse({ status: "pass_ready", pass: passState(session, paymentIntent) }, 200, headers);
      if (!paymentIntent) throw new Error("Paid checkout session has no payment intent.");
      const result = await decodeMessageWithAI(textToDecode, geminiApiKey);
      const updated = await consumeOneCredit(stripeKey, session, paymentIntent);
      return jsonResponse({ status: "unlocked", result, pass: passState(session, updated) }, 200, headers);
    }

    if (rawText.length < 6) throw new HttpError("Please paste a message with at least 6 characters.", 400);
    if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");
    const passSessionId = asString(body.passSessionId);
    if (passSessionId.startsWith("cs_")) {
      const session = await stripeRequest<StripeSession>(
        stripeKey,
        `checkout/sessions/${passSessionId}?expand[]=payment_intent`,
      );
      const paymentIntent = await resolvePaymentIntent(stripeKey, session);
      if (session.payment_status === "paid" && passState(session, paymentIntent).creditsRemaining > 0) {
        if (!paymentIntent) throw new Error("Paid checkout session has no payment intent.");
        return await decodeResponse(stripeKey, session, paymentIntent, rawText, geminiApiKey, headers);
      }
    }

    if (body.ukResidentConfirmed !== true) {
      throw new HttpError("Confirm that you are located in the UK to continue.", 400);
    }
    const packId = asString(body.packId) as PackId;
    const pack = PACKS[packId];
    if (!pack) throw new HttpError("Choose a valid VibeCheck pass.", 400);
    const stripePriceId = Deno.env.get(pack.priceIdEnv)?.trim();
    if (!stripePriceId) {
      throw new Error(`${pack.priceIdEnv} is missing from Edge Function secrets.`);
    }
    if (!/^price_[A-Za-z0-9]+$/.test(stripePriceId)) {
      throw new Error(`${pack.priceIdEnv} must contain a Stripe Price ID.`);
    }

    const sessionUuid = asString(body.sessionUuid) || crypto.randomUUID();
    const recoveryCode = createRecoveryCode();
    const decodeJobId = await insertDecodeJob(rawText);
    const returnUrl = validatedReturnUrl(asString(body.returnOrigin), allowedOrigins);
    const utm = normalizedUtm(body.utm);
    const clientIpAddress = (
      asString(request.headers.get("cf-connecting-ip")) ||
      asString(request.headers.get("x-forwarded-for")?.split(",")[0])
    ).slice(0, 100);
    const clientUserAgent = asString(request.headers.get("user-agent")).slice(0, 500);
    const metadata: Record<string, string> = {
      source: "vibecheck",
      pack_id: packId,
      tier_id: packId,
      decodes_credit: String(pack.credits),
      decode_job_id: decodeJobId,
      uk_resident_confirmed: "true",
      session_uuid: sessionUuid,
      recovery_code: recoveryCode,
      raw_text: rawText.slice(0, 450),
      decodes_total: String(pack.credits),
      decodes_used: "0",
      event_source_url: returnUrl.slice(0, 500),
      fbp: asString(body.fbp).slice(0, 500),
      fbc: asString(body.fbc).slice(0, 500),
      external_id: asString(body.external_id).slice(0, 500),
      client_ip_address: clientIpAddress,
      client_user_agent: clientUserAgent,
      ...utm,
    };
    const sessionOnlyMetadata = new Set([
      "tier_id",
      "event_source_url",
      "fbp",
      "fbc",
      "external_id",
      "client_ip_address",
      "client_user_agent",
    ]);
    const params = new URLSearchParams({
      mode: "payment",
      billing_address_collection: "required",
      success_url: `${returnUrl}/?session=${encodeURIComponent(sessionUuid)}&cs={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl}/?cancelled=1`,
      client_reference_id: recoveryCode,
      "line_items[0][price]": stripePriceId,
      "line_items[0][quantity]": "1",
    });
    for (const [key, value] of Object.entries(metadata)) {
      params.set(`metadata[${key}]`, value);
      if (!sessionOnlyMetadata.has(key)) {
        params.set(`payment_intent_data[metadata][${key}]`, value);
      }
    }
    const session = await stripeRequest<StripeSession>(stripeKey, "checkout/sessions", "POST", params);
    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    return jsonResponse({
      mode: "checkout",
      checkoutUrl: session.url,
      stripeSessionId: session.id,
      recoveryCode,
    }, 200, headers);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = error instanceof HttpError ? error.status : 500;
    console.error("create-checkout request failed:", message);
    return jsonResponse({ error: message }, status, responseHeaders(origin, allowedOrigins));
  }
});

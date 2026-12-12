import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const PASS_PRICE_PENCE = 199;
const PASS_TOTAL_DECODES = 10;
const LEGACY_PASS_TOTAL_DECODES = 50;
const GEMINI_TIMEOUT_MS = 14_000;
const GEMINI_MODEL_DISCOVERY_TIMEOUT_MS = 4_000;
const GEMINI_MODEL_CACHE_TTL_MS = 10 * 60 * 1000;
const RECOVERY_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const DEFAULT_ALLOWED_ORIGINS = ["https://vibecheck-hq.github.io"];
const DEFAULT_RETURN_ORIGIN = "https://vibecheck-hq.github.io/VibeCheck";
const EXCLUDED_FLASH_MODEL_TERMS = [
  "image",
  "tts",
  "audio",
  "live",
  "embedding",
  "robotics",
  "computer-use",
  "customtools",
];

let geminiModelCache: { models: string[]; expiresAt: number } | null = null;
let geminiModelDiscovery: Promise<string[]> | null = null;

const FULL_DECODE_SYSTEM_PROMPT = [
  "You are VibeCheck, a sharp UK-English subtext and interpersonal communications analyst.",
  "Identify the actual context (work, friends, family, buying/selling, or dating); do not assume romance.",
  "Read exact wording, leverage, omissions, qualifiers, and tone shifts. Be concrete and avoid generic filler.",
  "Keep every field concise and sharp for a mobile screen:",
  "- true_intent: exactly 2 crisp sentences.",
  "- phrase_breakdown: 2-3 short items.",
  "- red_flags and green_flags: 2-3 concise bullets each.",
  "- reply_options: exactly 3 natural UK replies, each 1-2 short sentences.",
].join("\n");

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

interface RequestBody {
  action?: unknown;
  rawText?: unknown;
  sessionUuid?: unknown;
  passSessionId?: unknown;
  stripeSessionId?: unknown;
  code?: unknown;
  returnOrigin?: unknown;
  utm?: unknown;
}

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function configuredOrigins(value: string | undefined): Set<string> {
  const entries = value?.split(",").map((origin) => origin.trim()).filter(Boolean);
  if (!entries?.length) return new Set(DEFAULT_ALLOWED_ORIGINS);
  if (entries.includes("*")) {
    throw new Error("ALLOWED_ORIGINS must list explicit origins; '*' is not allowed.");
  }

  return new Set(entries.map((entry) => {
    const url = new URL(entry);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.origin !== entry.replace(/\/$/, "")
    ) {
      throw new Error(`ALLOWED_ORIGINS contains an invalid origin: ${entry}`);
    }
    return url.origin;
  }));
}

function responseHeaders(origin: string | null, allowedOrigins: Set<string>): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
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
      return {
        label: asString(reply.label),
        text: asString(reply.text),
      };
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
    if (start >= 0 && end > start) {
      return asRecord(JSON.parse(cleaned.slice(start, end + 1)));
    }
    throw new Error("Gemini returned invalid JSON.");
  }
}

function modelPrompt(rawText: string): string {
  return [
    FULL_DECODE_SYSTEM_PROMPT,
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
    `Message to analyze:\n"""\n${rawText}\n"""`,
  ].join("\n\n");
}

async function callGeminiJson(
  model: string,
  prompt: string,
  geminiApiKey: string,
  maxOutputTokens: number,
): Promise<Response> {
  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    temperature: 0.45,
    maxOutputTokens,
    thinkingConfig: /^gemini-3(?:\.|-)/i.test(model)
      ? { thinkingLevel: "MINIMAL" }
      : { thinkingBudget: 0 },
  };
  const request = async (
    includeThinkingConfig: boolean,
    signal: AbortSignal,
  ): Promise<Response> => {
    const config = { ...generationConfig };
    if (!includeThinkingConfig) delete config.thinkingConfig;
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: config,
        }),
      },
    );
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  try {
    const response = await request(true, controller.signal);
    if (response.status !== 400) return response;

    const errorBody = await response.clone().text();
    if (!/thinking[\s_-]*config/i.test(errorBody)) return response;
    return await request(false, controller.signal);
  } finally {
    clearTimeout(timeout);
  }
}

function responseText(payload: Record<string, unknown>): string {
  const candidate = asRecord(
    Array.isArray(payload.candidates) ? payload.candidates[0] : undefined,
  );
  const content = asRecord(candidate.content);
  const parts = Array.isArray(content.parts) ? content.parts : [];
  return parts
    .map((part) => asRecord(part))
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => String(part.text))
    .join("\n")
    .trim();
}

function sortNewestFirst(models: string[]): string[] {
  return [...models].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
}

function buildModelAttemptQueue(models: string[]): string[] {
  const sorted = sortNewestFirst([...new Set(models)]);
  const queue: string[] = [];
  const add = (model: string | undefined) => {
    if (model && !queue.includes(model) && queue.length < 3) queue.push(model);
  };

  add(sorted.find((model) => /-flash-lite(?:-|$)/i.test(model)));
  add(sorted.find((model) => /^gemini-3\.8-flash(?:-|$)/i.test(model)));
  add(sorted.find((model) => !queue.includes(model)));
  for (const model of sorted) add(model);
  return queue;
}

function availableFlashModels(geminiApiKey: string): Promise<string[]> {
  if (geminiModelCache && geminiModelCache.expiresAt > Date.now()) {
    return Promise.resolve(geminiModelCache.models);
  }
  if (geminiModelDiscovery) return geminiModelDiscovery;

  geminiModelDiscovery = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      GEMINI_MODEL_DISCOVERY_TIMEOUT_MS,
    );
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiApiKey)}`,
        { signal: controller.signal },
      );
      if (!response.ok) {
        throw new Error(`Gemini model listing HTTP ${response.status}`);
      }

      const payload = asRecord(await response.json());
      const entries = Array.isArray(payload.models) ? payload.models : [];
      const models = entries.flatMap((entry) => {
        const model = asRecord(entry);
        const name = asString(model.name).replace(/^models\//i, "");
        const normalizedName = name.toLowerCase();
        const methods = Array.isArray(model.supportedGenerationMethods)
          ? model.supportedGenerationMethods
          : [];
        return normalizedName.includes("flash") &&
            !EXCLUDED_FLASH_MODEL_TERMS.some((term) => normalizedName.includes(term)) &&
            methods.includes("generateContent")
          ? [name]
          : [];
      });
      const discoveredModels = sortNewestFirst([
        ...new Map(models.map((model) => [model.toLowerCase(), model])).values(),
      ]);
      geminiModelCache = {
        models: discoveredModels,
        expiresAt: Date.now() + GEMINI_MODEL_CACHE_TTL_MS,
      };
      return discoveredModels;
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Gemini model listing HTTP")) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new Error("Gemini model listing timed out.");
      }
      throw new Error("Gemini model discovery failed.");
    } finally {
      clearTimeout(timeout);
      geminiModelDiscovery = null;
    }
  })();
  return geminiModelDiscovery;
}

async function decodeMessageWithAI(
  rawText: string,
  geminiApiKey: string,
  maxOutputTokens = 1400,
): Promise<DecodeResult> {
  const prompt = modelPrompt(rawText);
  const errors: string[] = [];
  let models: string[];
  try {
    models = buildModelAttemptQueue(await availableFlashModels(geminiApiKey));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    errors.push(`Model discovery: ${message}`);
    models = ["gemini-3.8-flash"];
  }

  const tryModel = async (model: string): Promise<DecodeResult | null> => {
    const response = await callGeminiJson(
      model,
      prompt,
      geminiApiKey,
      maxOutputTokens,
    );
    if (!response.ok) {
      errors.push(`${model} HTTP ${response.status}`);
      return null;
    }

    const text = responseText(asRecord(await response.json()));
    if (!text) {
      errors.push(`${model} returned no non-thought text`);
      return null;
    }
    return sanitizeDecodeResult(parseModelJson(text));
  };

  for (const model of models) {
    try {
      const result = await tryModel(model);
      if (result) return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${model}: ${message}`);
    }
  }

  if (!models.length) errors.push("Gemini model listing returned no text-capable flash models");

  console.error("All Gemini models failed:", errors.join(" | "));
  throw new Error(`AI decode failed after trying all models (${errors.join("; ")}).`);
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

async function resolvePaymentIntent(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
): Promise<Stripe.PaymentIntent | null> {
  if (typeof session.payment_intent === "string") {
    return await stripe.paymentIntents.retrieve(session.payment_intent);
  }
  return session.payment_intent;
}

function getSessionPassTotals(
  session: Stripe.Checkout.Session,
  paymentIntent: Stripe.PaymentIntent | null,
): { total: number; used: number; recoveryCode: string } {
  const piMeta = paymentIntent?.metadata ?? {};
  const sessionMeta = session.metadata ?? {};
  const configuredTotal = Number(piMeta.decodes_total || sessionMeta.decodes_total);
  return {
    total: Number.isNaN(configuredTotal)
      ? (session.amount_total === 99 ? LEGACY_PASS_TOTAL_DECODES : PASS_TOTAL_DECODES)
      : configuredTotal,
    used: Math.max(
      Number(piMeta.decodes_used) || 0,
      Number(sessionMeta.decodes_used) || 0,
      0,
    ),
    recoveryCode: piMeta.recovery_code || sessionMeta.recovery_code || "",
  };
}

function recoveryCodeForSession(
  session: Stripe.Checkout.Session,
  paymentIntent: Stripe.PaymentIntent | null,
): string {
  const candidate = getSessionPassTotals(session, paymentIntent).recoveryCode ||
    session.client_reference_id || "";
  return /^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(candidate)
    ? candidate.toUpperCase()
    : "";
}

function passState(
  session: Stripe.Checkout.Session,
  paymentIntent: Stripe.PaymentIntent | null,
): PassState {
  const { total, used } = getSessionPassTotals(session, paymentIntent);
  return {
    stripeSessionId: session.id,
    recoveryCode: recoveryCodeForSession(session, paymentIntent),
    creditsRemaining: Math.max(0, total - used),
    creditsTotal: total,
  };
}

async function consumeOneCredit(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  paymentIntent: Stripe.PaymentIntent,
): Promise<Stripe.PaymentIntent> {
  const { total, used } = getSessionPassTotals(session, paymentIntent);
  const finalRecoveryCode = recoveryCodeForSession(session, paymentIntent);
  return await stripe.paymentIntents.update(paymentIntent.id, {
    metadata: {
      ...(paymentIntent.metadata ?? {}),
      app: "vibecheck",
      session_id: session.id,
      decodes_total: String(total),
      decodes_used: String(Math.min(total, used + 1)),
      recovery_code: finalRecoveryCode,
    },
  });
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
  const fields = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  return Object.fromEntries(
    fields.flatMap((field) => {
      const entry = asString(source[field]);
      return entry ? [[field, entry.slice(0, 80)]] : [];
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
  if (!allowedOrigins.has(url.origin)) {
    throw new HttpError("Checkout return origin is not allowed.", 403);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

async function decodeResponse(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  paymentIntent: Stripe.PaymentIntent,
  rawText: string,
  geminiApiKey: string,
  headers: Headers,
): Promise<Response> {
  const result = await decodeMessageWithAI(rawText, geminiApiKey);
  const updated = await consumeOneCredit(stripe, session, paymentIntent);
  return jsonResponse({
    mode: "decoded",
    result,
    pass: passState(session, updated),
  }, 200, headers);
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
    return jsonResponse({ error: "Server origin configuration is invalid." }, 500, new Headers({
      "Content-Type": "application/json",
    }));
  }

  const headers = responseHeaders(origin, allowedOrigins);
  if (request.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, headers);
  }

  try {
    const body = asRecord(await request.json()) as RequestBody;
    const action = asString(body.action);
    const rawText = asString(body.rawText);
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim() ?? "";

    if (action === "health") {
      let discoveredModels: string[] = [];
      if (geminiApiKey) {
        try {
          discoveredModels = await availableFlashModels(geminiApiKey);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.error("Gemini model health discovery failed:", message);
        }
      }
      return jsonResponse({ ok: true, discoveredModels }, 200, headers);
    }

    if (action === "teaser") {
      if (rawText.length < 6) {
        throw new HttpError("Please paste a message with at least 6 characters.", 400);
      }
      if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");
      const result = await decodeMessageWithAI(rawText, geminiApiKey, 450);
      return jsonResponse({ teaser: teaserResult(result) }, 200, headers);
    }

    if (!["create", "verify", "recover"].includes(action)) {
      throw new HttpError("Unsupported action.", 400);
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is missing from Edge Function secrets.");
    const stripe = new Stripe(stripeKey, {
      httpClient: Stripe.createFetchHttpClient(),
    });

    if (action === "recover") {
      const code = normalizeRecoveryCode(asString(body.code));
      const result = await stripe.checkout.sessions.list({
        client_reference_id: code,
        limit: 1,
      });
      const listedSession = result.data.find((item) =>
        (item.metadata?.recovery_code || item.client_reference_id || "").toUpperCase() === code &&
        item.payment_status === "paid"
      );
      if (!listedSession) {
        throw new HttpError("No paid pass was found for that recovery code.", 404);
      }
      const session = await stripe.checkout.sessions.retrieve(listedSession.id, {
        expand: ["payment_intent"],
      });
      const paymentIntent = await resolvePaymentIntent(stripe, session);
      if (recoveryCodeForSession(session, paymentIntent) !== code) {
        throw new HttpError("No paid pass was found for that recovery code.", 404);
      }
      return jsonResponse({ pass: passState(session, paymentIntent) }, 200, headers);
    }

    if (action === "verify") {
      const sessionId = asString(body.stripeSessionId);
      if (!sessionId.startsWith("cs_")) {
        throw new HttpError("A valid Stripe checkout session is required.", 400);
      }
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent"],
      });
      const paymentIntent = await resolvePaymentIntent(stripe, session);
      const requestedUuid = asString(body.sessionUuid);
      if (
        requestedUuid &&
        session.metadata?.session_uuid &&
        requestedUuid !== session.metadata.session_uuid
      ) {
        throw new HttpError("Checkout session does not match this request.", 403);
      }
      if (session.payment_status !== "paid") {
        return jsonResponse({ status: "pending" }, 200, headers);
      }
      const textToDecode = rawText || asString(session.metadata?.raw_text);
      if (!textToDecode) {
        return jsonResponse({
          status: "pass_ready",
          pass: passState(session, paymentIntent),
        }, 200, headers);
      }
      if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");
      const { used } = getSessionPassTotals(session, paymentIntent);
      if (used > 0) {
        return jsonResponse({
          status: "pass_ready",
          pass: passState(session, paymentIntent),
        }, 200, headers);
      }
      const result = await decodeMessageWithAI(textToDecode, geminiApiKey);
      if (!paymentIntent) throw new Error("Paid checkout session has no payment intent.");
      const updated = await consumeOneCredit(stripe, session, paymentIntent);
      return jsonResponse({
        status: "unlocked",
        result,
        pass: passState(session, updated),
      }, 200, headers);
    }

    if (rawText.length < 6) {
      throw new HttpError("Please paste a message with at least 6 characters.", 400);
    }
    if (!geminiApiKey) throw new Error("GEMINI_API_KEY is missing from Edge Function secrets.");

    const passSessionId = asString(body.passSessionId);
    if (passSessionId.startsWith("cs_")) {
      const session = await stripe.checkout.sessions.retrieve(passSessionId, {
        expand: ["payment_intent"],
      });
      const paymentIntent = await resolvePaymentIntent(stripe, session);
      const pass = passState(session, paymentIntent);
      if (session.payment_status === "paid" && pass.creditsRemaining > 0) {
        if (!paymentIntent) throw new Error("Paid checkout session has no payment intent.");
        return await decodeResponse(
          stripe,
          session,
          paymentIntent,
          rawText,
          geminiApiKey,
          headers,
        );
      }
    }

    const sessionUuid = asString(body.sessionUuid) || crypto.randomUUID();
    const recoveryCode = createRecoveryCode();
    const returnUrl = validatedReturnUrl(asString(body.returnOrigin), allowedOrigins);
    const utm = normalizedUtm(body.utm);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card", "link"],
      line_items: [{
        price_data: {
          currency: "gbp",
          unit_amount: PASS_PRICE_PENCE,
          product_data: {
            name: "VibeCheck — 10-Decode Pass",
            description: "Unlock 10 full AI subtext decodes with phrase analysis and reply options.",
          },
        },
        quantity: 1,
      }],
      success_url: `${returnUrl}/?session=${encodeURIComponent(sessionUuid)}&cs={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl}/?cancelled=1`,
      client_reference_id: recoveryCode,
      metadata: {
        session_uuid: sessionUuid,
        recovery_code: recoveryCode,
        raw_text: rawText.slice(0, 450),
        decodes_total: String(PASS_TOTAL_DECODES),
        decodes_used: "0",
        ...utm,
      },
    });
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

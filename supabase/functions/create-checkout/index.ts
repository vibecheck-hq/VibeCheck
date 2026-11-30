import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PASS_TOTAL_DECODES = 50;
const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

interface PhraseSignal {
  quote: string;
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

function sanitizeDecodeResult(raw: Record<string, unknown>): DecodeResult {
  const toStringList = (val: unknown): string[] =>
    Array.isArray(val) ? val.map((item) => String(item).trim()).filter(Boolean) : [];

  const phrase_breakdown: PhraseSignal[] = Array.isArray(raw.phrase_breakdown)
    ? raw.phrase_breakdown
        .map((item) => {
          const obj = item as Record<string, unknown>;
          return {
            quote: String(obj?.quote ?? "").trim(),
            signal: String(obj?.signal ?? "").trim(),
          };
        })
        .filter((p) => p.quote && p.signal)
    : [];

  const reply_options: ReplyOption[] = Array.isArray(raw.reply_options)
    ? raw.reply_options
        .map((item) => {
          const obj = item as Record<string, unknown>;
          return {
            label: String(obj?.label ?? "").trim(),
            text: String(obj?.text ?? "").trim(),
          };
        })
        .filter((r) => r.label && r.text)
    : [];

  return {
    headline: String(raw.headline ?? "Subtext Decoded").trim(),
    context_read: String(raw.context_read ?? "").trim(),
    true_intent: String(raw.true_intent ?? "").trim(),
    phrase_breakdown,
    red_flags: toStringList(raw.red_flags),
    green_flags: toStringList(raw.green_flags),
    reply_options,
    executive_takeaway: String(raw.executive_takeaway ?? raw.executive_summary ?? "").trim(),
  };
}

function extractJsonObject(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error("Model did not return valid JSON");
  }
}

async function decodeMessageWithAI(rawText: string): Promise<DecodeResult> {
  const trimmed = rawText.trim();
  const systemPrompt =
    "You are VibeCheck, a sharp UK-English subtext, negotiation, and interpersonal communications analyst. " +
    "First identify what kind of message this actually is (buying/selling gear, work/client, mates, family, or dating)—NEVER assume dating unless the message is clearly romantic. " +
    "Read the exact wording, pricing/leverage cues, omissions, qualifiers, and tone shifts. Be concrete and directly tied to the actual text—zero generic filler. " +
    "Return ONLY a valid JSON object matching this exact schema:\n" +
    "{\n" +
    '  "headline": "4-9 word punchy verdict tailored specifically to this message",\n' +
    '  "context_read": "1-2 sentences naming the real dynamic (who holds leverage, what is unsaid, and what they are angling for)",\n' +
    '  "true_intent": "3-4 concrete sentences breaking down the underlying motive, pressure points, and hidden assumptions behind their exact phrasing",\n' +
    '  "phrase_breakdown": [\n' +
    '    { "quote": "exact short phrase from their message", "signal": "sharp 1-sentence decode of why they chose those words" }\n' +
    "  ],\n" +
    '  "red_flags": ["2-4 concrete watch-outs, leverage traps, or gaps in what they left out"],\n' +
    '  "green_flags": ["2-4 genuine positive signals, flexibility cues, or openings you can use"],\n' +
    '  "reply_options": [\n' +
    '    { "label": "Direct", "text": "copy-ready natural UK reply matched to this exact topic" },\n' +
    '    { "label": "Strategic Leverage", "text": "copy-ready reply that tests their position or improves your terms" },\n' +
    '    { "label": "Cool / Low-Pressure", "text": "copy-ready relaxed reply that keeps the upper hand" }\n' +
    "  ],\n" +
    '  "executive_takeaway": "1-2 crisp tactical sentences telling the user the single smartest move right now"\n' +
    "}";

  const userPrompt = `Decode this message thoroughly:\n\n"""\n${trimmed}\n"""`;
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  const errors: string[] = [];

  if (geminiKey) {
    for (const model of GEMINI_MODELS) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: "user", parts: [{ text: userPrompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.45,
              },
            }),
          },
        );

        if (resp.ok) {
          const data = await resp.json();
          const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            return sanitizeDecodeResult(extractJsonObject(content));
          }
          errors.push(`${model}: empty response`);
        } else {
          const errBody = await resp.text();
          errors.push(`${model} HTTP ${resp.status}: ${errBody.slice(0, 180)}`);
        }
      } catch (err) {
        errors.push(`${model}: ${(err as Error).message}`);
      }
    }
  } else {
    errors.push("GEMINI_API_KEY is missing in Supabase Edge Function Secrets");
  }

  console.error("Live AI decode failed:", errors.join(" | "));
  throw new Error(`AI decode failed (${errors[0] || "no API key"}). Check GEMINI_API_KEY in Supabase Secrets.`);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("Missing STRIPE_SECRET_KEY in Supabase Secrets");
    }

    const stripe = new Stripe(stripeKey, {
      httpClient: Stripe.createFetchHttpClient(),
    });

    const body = await req.json();

    // 1. VERIFY RETURN FROM STRIPE CHECKOUT
    if (body.action === "verify" || body.stripe_session_id || body.session_id) {
      const stripeSessionId = String(body.stripe_session_id || body.session_id || "").trim();
      const clientDraft = typeof body.raw_text === "string" ? body.raw_text.trim() : "";

      if (!stripeSessionId) {
        return new Response(JSON.stringify({ status: "pending" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const session = await stripe.checkout.sessions.retrieve(stripeSessionId);
      if (session.payment_status !== "paid") {
        return new Response(JSON.stringify({ status: "pending" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const rawText = clientDraft || session.metadata?.raw_text || "";
      if (!rawText) {
        return new Response(JSON.stringify({ error: "No message text found for this session." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const decodeResult = await decodeMessageWithAI(rawText);

      const usedBefore = Number(session.metadata?.decodes_used || "0");
      const newUsed = usedBefore === 0 ? 1 : usedBefore;
      const creditsRemaining = Math.max(0, PASS_TOTAL_DECODES - newUsed);

      if (usedBefore === 0) {
        await stripe.checkout.sessions.update(session.id, {
          metadata: {
            ...(session.metadata || {}),
            decodes_used: "1",
          },
        });
      }

      return new Response(
        JSON.stringify({
          status: "unlocked",
          decode_result: decodeResult,
          credits_remaining: creditsRemaining,
          stripe_session_id: session.id,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 2. DECODE USING EXISTING PASS OR START NEW 99p STRIPE CHECKOUT
    const rawText = typeof body.raw_text === "string" ? body.raw_text.trim() : "";
    const passSessionId = typeof body.pass_session_id === "string" ? body.pass_session_id.trim() : "";
    const safeOrigin =
      typeof body.return_origin === "string" && body.return_origin.startsWith("http")
        ? body.return_origin.replace(/\/$/, "")
        : "https://vibecheck-hq.github.io/VibeCheck";

    if (!rawText) {
      return new Response(JSON.stringify({ error: "Please paste a message to decode." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (passSessionId && passSessionId.startsWith("cs_")) {
      try {
        const existingSession = await stripe.checkout.sessions.retrieve(passSessionId);
        if (existingSession.payment_status === "paid") {
          const meta = existingSession.metadata || {};
          const used = Number(meta.decodes_used || "0");

          if (used < PASS_TOTAL_DECODES) {
            const decodeResult = await decodeMessageWithAI(rawText);
            const nextUsed = used + 1;
            const creditsRemaining = Math.max(0, PASS_TOTAL_DECODES - nextUsed);

            await stripe.checkout.sessions.update(passSessionId, {
              metadata: {
                ...meta,
                decodes_used: String(nextUsed),
              },
            });

            return new Response(
              JSON.stringify({
                status: "unlocked",
                decode_result: decodeResult,
                credits_remaining: creditsRemaining,
                stripe_session_id: passSessionId,
              }),
              { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
            );
          }
        }
      } catch (passErr) {
        if ((passErr as Error).message.includes("AI decode failed")) {
          throw passErr;
        }
        console.warn("Pass lookup fell back to new checkout:", passErr);
      }
    }

    const sessionUuid = crypto.randomUUID();
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card", "link"],
      line_items: [
        {
          price_data: {
            currency: "gbp",
            unit_amount: 99,
            product_data: {
              name: "VibeCheck — 50-Decode Pass",
              description: "Unlock 50 full AI subtext decodes with phrase analysis & reply options.",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${safeOrigin}/?session=${sessionUuid}&cs={CHECKOUT_SESSION_ID}`,
      cancel_url: `${safeOrigin}/?cancelled=1`,
      client_reference_id: sessionUuid,
      metadata: {
        session_uuid: sessionUuid,
        raw_text: rawText.slice(0, 450),
        decodes_used: "0",
      },
    });

    return new Response(
      JSON.stringify({
        checkout_url: checkoutSession.url,
        session_id: checkoutSession.id,
        session_uuid: sessionUuid,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("create-checkout error:", err);
    return new Response(
      JSON.stringify({ error: (err as Error).message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

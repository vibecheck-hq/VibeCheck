import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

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
  executive_summary: string;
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
    executive_summary: String(raw.executive_summary ?? "").trim(),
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
    "You are VibeCheck, an elite UK-English subtext, negotiation, and interpersonal communications analyst. " +
    "First identify what kind of message this actually is (e.g., buying/selling gear, work/client, mates, family, or dating)—NEVER assume dating unless the message is clearly romantic. " +
    "Read the exact wording, pricing/leverage cues, omissions, qualifiers, and tone shifts. Be razor-sharp, concrete, and directly tied to the actual text—zero generic filler. " +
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
    '  "executive_summary": "1-2 crisp tactical sentences telling the user the single smartest move right now"\n' +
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
          errors.push(`${model}: empty candidate text`);
        } else {
          const errBody = await resp.text();
          errors.push(`${model} HTTP ${resp.status}: ${errBody.slice(0, 200)}`);
        }
      } catch (err) {
        errors.push(`${model}: ${(err as Error).message}`);
      }
    }
  } else {
    errors.push("GEMINI_API_KEY is not set in Supabase Edge Function Secrets");
  }

  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (openaiKey) {
    try {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.45,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content) {
          return sanitizeDecodeResult(extractJsonObject(content));
        }
      } else {
        errors.push(`OpenAI HTTP ${resp.status}`);
      }
    } catch (err) {
      errors.push(`OpenAI: ${(err as Error).message}`);
    }
  }

  console.error("All live AI decode attempts failed:", errors.join(" | "));
  throw new Error(`Live AI decode failed (${errors[0] || "no provider configured"}). Check GEMINI_API_KEY in Supabase Secrets.`);
}

async function lookupJob(
  supabase: ReturnType<typeof createClient> | null,
  jobId?: string,
  stripeSessionId?: string,
) {
  if (!supabase) return null;
  try {
    let query = supabase.from("decode_jobs").select("*");
    if (jobId) {
      query = query.eq("id", jobId);
    } else if (stripeSessionId) {
      query = query.eq("stripe_session_id", stripeSessionId);
    } else {
      return null;
    }
    const { data, error } = await query.maybeSingle();
    if (error) {
      console.error("decode_jobs lookup warning:", error.message);
      return null;
    }
    return data;
  } catch (err) {
    console.error("decode_jobs lookup error:", err);
    return null;
  }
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
      throw new Error("Missing STRIPE_SECRET_KEY in Supabase Edge Function Secrets");
    }

    const stripe = new Stripe(stripeKey, {
      httpClient: Stripe.createFetchHttpClient(),
    });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

    const body = await req.json();

    // -------------------------------------------------------------------------
    // MODE 1: VERIFY COMPLETED CHECKOUT SESSION (return from Stripe or webhook)
    // -------------------------------------------------------------------------
    if (body.action === "verify" || body.session_id || body.stripe_session_id) {
      const jobId = typeof body.job_id === "string" ? body.job_id.trim() : "";
      const stripeSessionId = String(body.stripe_session_id || body.session_id || "").trim();
      const clientFallbackText = typeof body.raw_text === "string" ? body.raw_text.trim() : "";

      const existingJob = await lookupJob(supabase, jobId || undefined, stripeSessionId || undefined);

      // Already decoded & saved in DB — return immediately without double-charging
      if (existingJob && existingJob.status === "completed" && existingJob.decode_result) {
        let creditsRemaining = PASS_TOTAL_DECODES - 1;
        const resolvedSessionId = existingJob.stripe_session_id || stripeSessionId;
        if (resolvedSessionId) {
          try {
            const s = await stripe.checkout.sessions.retrieve(resolvedSessionId);
            const used = Math.max(1, Number(s.metadata?.decodes_used || "1"));
            creditsRemaining = Math.max(0, PASS_TOTAL_DECODES - used);
          } catch {
            // Keep default if Stripe metadata lookup fails
          }
        }
        return new Response(
          JSON.stringify({
            status: "completed",
            job_id: existingJob.id,
            decode_result: existingJob.decode_result,
            credits_remaining: creditsRemaining,
            stripe_session_id: resolvedSessionId,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      if (!stripeSessionId) {
        return new Response(JSON.stringify({ status: "pending", message: "Awaiting Stripe session ID" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const checkoutSession = await stripe.checkout.sessions.retrieve(stripeSessionId);
      if (checkoutSession.payment_status !== "paid") {
        return new Response(
          JSON.stringify({ status: "pending", payment_status: checkoutSession.payment_status }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      const rawText =
        existingJob?.raw_text ||
        clientFallbackText ||
        checkoutSession.metadata?.raw_text ||
        "";

      if (!rawText) {
        return new Response(JSON.stringify({ error: "No message text found for this checkout session" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const decodeResult = await decodeMessageWithAI(rawText);

      const usedBefore = Number(checkoutSession.metadata?.decodes_used || "0");
      const newUsed = usedBefore === 0 ? 1 : usedBefore;
      const creditsRemaining = Math.max(0, PASS_TOTAL_DECODES - newUsed);

      if (usedBefore === 0) {
        await stripe.checkout.sessions.update(checkoutSession.id, {
          metadata: {
            ...(checkoutSession.metadata || {}),
            decodes_used: "1",
          },
        });
      }

      if (supabase && existingJob?.id) {
        await supabase
          .from("decode_jobs")
          .update({
            status: "completed",
            decode_result: decodeResult,
            stripe_session_id: checkoutSession.id,
          })
          .eq("id", existingJob.id);
      }

      return new Response(
        JSON.stringify({
          status: "completed",
          job_id: existingJob?.id || jobId || undefined,
          decode_result: decodeResult,
          credits_remaining: creditsRemaining,
          stripe_session_id: checkoutSession.id,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // -------------------------------------------------------------------------
    // MODE 2: START NEW DECODE (USE EXISTING 50-PASS OR CREATE STRIPE CHECKOUT)
    // -------------------------------------------------------------------------
    const rawText = typeof body.raw_text === "string" ? body.raw_text.trim() : "";
    const passSessionId = typeof body.pass_session_id === "string" ? body.pass_session_id.trim() : "";
    const safeOrigin =
      typeof body.return_origin === "string" && body.return_origin.startsWith("http")
        ? body.return_origin.replace(/\/$/, "")
        : "https://vibecheck-hq.vercel.app";

    if (!rawText) {
      return new Response(JSON.stringify({ error: "Please paste a message to decode." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2A. If user already has a paid pass with remaining credits, decode immediately — NO Stripe redirect
    if (passSessionId && passSessionId.startsWith("cs_")) {
      try {
        const existingSession = await stripe.checkout.sessions.retrieve(passSessionId);
        if (existingSession.payment_status === "paid") {
          const existingMeta = existingSession.metadata || {};
          const usedCount = Number(existingMeta.decodes_used || "0");

          if (usedCount < PASS_TOTAL_DECODES) {
            const decodeResult = await decodeMessageWithAI(rawText);
            const nextUsed = usedCount + 1;
            const creditsRemaining = Math.max(0, PASS_TOTAL_DECODES - nextUsed);

            await stripe.checkout.sessions.update(passSessionId, {
              metadata: {
                ...existingMeta,
                decodes_used: String(nextUsed),
              },
            });

            let passJobId: string | undefined;
            if (supabase) {
              const { data: inserted } = await supabase
                .from("decode_jobs")
                .insert({
                  raw_text: rawText,
                  status: "completed",
                  decode_result: decodeResult,
                  stripe_session_id: passSessionId,
                })
                .select("id")
                .maybeSingle();
              passJobId = inserted?.id;
            }

            return new Response(
              JSON.stringify({
                status: "completed",
                job_id: passJobId,
                decode_result: decodeResult,
                credits_remaining: creditsRemaining,
                stripe_session_id: passSessionId,
              }),
              { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
            );
          }
        }
      } catch (passErr) {
        // Surface AI errors directly instead of sending a paid user back to Stripe
        if ((passErr as Error).message.includes("Live AI decode failed")) {
          throw passErr;
        }
        console.warn("Pass session check fell through to new checkout:", passErr);
      }
    }

    // 2B. No active pass (or 0 credits left) — create a fresh 99p Stripe Checkout session
    let jobId: string | null = null;
    if (supabase) {
      const { data: createdJob, error: insertError } = await supabase
        .from("decode_jobs")
        .insert({
          raw_text: rawText,
          status: "pending",
        })
        .select("id")
        .single();

      if (insertError) {
        console.warn("Non-fatal decode_jobs insert warning:", insertError.message);
      } else {
        jobId = createdJob.id;
      }
    }

    const session = await stripe.checkout.sessions.create({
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
      success_url: `${safeOrigin}/?session_id={CHECKOUT_SESSION_ID}${jobId ? `&job_id=${jobId}` : ""}`,
      cancel_url: `${safeOrigin}/?cancelled=1`,
      client_reference_id: jobId || undefined,
      metadata: {
        job_id: jobId || "",
        raw_text: rawText.slice(0, 450),
        decodes_used: "0",
      },
    });

    if (supabase && jobId) {
      await supabase
        .from("decode_jobs")
        .update({ stripe_session_id: session.id })
        .eq("id", jobId);
    }

    return new Response(
      JSON.stringify({
        checkout_url: session.url,
        session_id: session.id,
        job_id: jobId,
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

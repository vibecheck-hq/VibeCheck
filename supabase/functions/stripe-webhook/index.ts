export {};

interface StripeEvent {
  id: string;
  type: string;
  data: { object: unknown };
}

interface CheckoutSession {
  id: string;
  payment_status?: string;
  payment_intent?: string | { id?: string } | null;
  metadata?: Record<string, string>;
}

function checkoutSession(value: unknown): CheckoutSession {
  const raw = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  if (typeof raw.id !== "string") throw new Error("Checkout session has no ID.");
  const paymentIntent = raw.payment_intent;
  let paymentIntentValue: CheckoutSession["payment_intent"] = null;
  if (typeof paymentIntent === "string") {
    paymentIntentValue = paymentIntent;
  } else if (paymentIntent && typeof paymentIntent === "object") {
    const id = (paymentIntent as Record<string, unknown>).id;
    if (typeof id === "string") paymentIntentValue = { id };
  }
  const metadata = raw.metadata && typeof raw.metadata === "object" && !Array.isArray(raw.metadata)
    ? raw.metadata as Record<string, string>
    : undefined;
  return {
    id: raw.id,
    payment_status: typeof raw.payment_status === "string" ? raw.payment_status : undefined,
    payment_intent: paymentIntentValue,
    metadata,
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyStripeSignature(
  payload: string,
  signatureHeader: string,
  secret: string,
): Promise<boolean> {
  const parts = signatureHeader.split(",").map((part) => part.trim().split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = hex(new Uint8Array(await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${payload}`),
  )));
  return signatures.some((signature) => {
    if (!/^[\da-f]{64}$/i.test(signature)) return false;
    let mismatch = 0;
    for (let index = 0; index < digest.length; index++) {
      mismatch |= digest.charCodeAt(index) ^ signature.toLowerCase().charCodeAt(index);
    }
    return mismatch === 0;
  });
}

function supabaseCredentials(): { url: string; key: string } {
  const url = Deno.env.get("SUPABASE_URL")?.trim();
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  if (!url || !key) throw new Error("Supabase service-role credentials are missing.");
  return { url: url.replace(/\/+$/, ""), key };
}

async function supabaseRequest(
  path: string,
  method: string,
  body?: Record<string, unknown>,
): Promise<Response> {
  const { url, key } = supabaseCredentials();
  return await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function stripeRequest(
  stripeKey: string,
  paymentIntentId: string,
  metadata: Record<string, string>,
): Promise<void> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(metadata)) {
    params.set(`metadata[${key}]`, value);
  }
  const response = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const error = payload && typeof payload === "object" ? (payload as Record<string, unknown>).error : null;
    const message = error && typeof error === "object"
      ? (error as Record<string, unknown>).message
      : null;
    throw new Error(typeof message === "string" ? message : `Stripe HTTP ${response.status}`);
  }
}

async function markEventProcessed(eventId: string): Promise<boolean> {
  const response = await supabaseRequest(
    "processed_stripe_events",
    "POST",
    { stripe_event_id: eventId },
  );
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`Could not record Stripe event (HTTP ${response.status}).`);
  return true;
}

async function releaseEvent(eventId: string): Promise<void> {
  const response = await supabaseRequest(
    `processed_stripe_events?stripe_event_id=eq.${encodeURIComponent(eventId)}`,
    "DELETE",
  );
  if (!response.ok) {
    console.error(`Could not release failed Stripe event ${eventId} (HTTP ${response.status}).`);
  }
}

async function fulfillCheckout(
  eventId: string,
  session: CheckoutSession,
): Promise<Response> {
  const metadata = session.metadata ?? {};
  if (metadata.source !== "vibecheck" && !metadata.decode_job_id) {
    return jsonResponse({
      received: true,
      ignored: true,
      reason: "non_vibecheck_session",
    });
  }

  if (!await markEventProcessed(eventId)) {
    return jsonResponse({ received: true, duplicate: true });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is missing from Edge Function secrets.");
    const decodeJobId = metadata.decode_job_id;
    const packId = metadata.pack_id;
    const packCredits: Record<string, number> = {
      entry_199: 10,
      insula_299: 18,
      deep_thread_499: 35,
    };
    const parsedCredits = Number(metadata.decodes_credit);
    const credits = Number.isSafeInteger(parsedCredits) && parsedCredits > 0
      ? parsedCredits
      : (packId ? packCredits[packId] : undefined) ?? 18;
    const recoveryCode = metadata.recovery_code || session.id;
    const paymentIntentId = typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

    if (session.payment_status === "paid" && paymentIntentId) {
      await stripeRequest(stripeKey, paymentIntentId, {
        app: "vibecheck",
        session_id: session.id,
        decodes_total: String(credits),
        recovery_code: recoveryCode,
        source: "vibecheck",
        pack_id: packId || "insula_299",
        decodes_credit: String(credits),
        decode_job_id: decodeJobId || "",
        uk_resident_confirmed: metadata.uk_resident_confirmed || "true",
      });
    }

    if (decodeJobId && session.payment_status === "paid") {
      const response = await supabaseRequest(
        `decode_jobs?id=eq.${encodeURIComponent(decodeJobId)}`,
        "PATCH",
        { status: "unlocked", stripe_session_id: session.id },
      );
      if (!response.ok) throw new Error(`Could not unlock decode job (HTTP ${response.status}).`);
    }
    return jsonResponse({ received: true });
  } catch (error) {
    await releaseEvent(eventId);
    throw error;
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", {
      headers: { "Access-Control-Allow-Methods": "POST, OPTIONS" },
    });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  const signature = request.headers.get("Stripe-Signature");
  if (!signature) return jsonResponse({ error: "Missing Stripe-Signature header." }, 400);
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET")?.trim();
  if (!secret) return jsonResponse({ error: "Stripe webhook secret is not configured." }, 500);

  const body = await request.text();
  try {
    if (!await verifyStripeSignature(body, signature, secret)) {
      return jsonResponse({ error: "Invalid Stripe-Signature." }, 400);
    }
  } catch (error) {
    console.error("Stripe signature verification failed:", error);
    return jsonResponse({ error: "Invalid Stripe-Signature." }, 400);
  }

  try {
    const event = JSON.parse(body) as StripeEvent;
    if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
      throw new Error("Signed Stripe event has an invalid shape.");
    }
    if (event.type === "checkout.session.completed") {
      return await fulfillCheckout(event.id, checkoutSession(event.data?.object));
    }
    if (!await markEventProcessed(event.id)) {
      return jsonResponse({ received: true, duplicate: true });
    }
    return jsonResponse({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);
    return jsonResponse({ error: "Webhook processing failed." }, 500);
  }
});

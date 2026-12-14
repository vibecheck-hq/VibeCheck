import Stripe from "npm:stripe@17.7.0";

interface CheckoutSession {
  id: string;
  payment_status?: string;
  amount_total?: number | null;
  created?: number;
  payment_intent?: string | { id?: string } | null;
  customer_details?: { email?: string | null };
  metadata?: Record<string, string>;
}

function checkoutSession(value: unknown): CheckoutSession {
  const raw = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  if (typeof raw.id !== "string") throw new Error("Checkout session has no ID.");
  const paymentIntent = raw.payment_intent;
  const customerDetails = raw.customer_details && typeof raw.customer_details === "object" &&
      !Array.isArray(raw.customer_details)
    ? raw.customer_details as Record<string, unknown>
    : {};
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
    amount_total: typeof raw.amount_total === "number" ? raw.amount_total : null,
    created: typeof raw.created === "number" ? raw.created : undefined,
    payment_intent: paymentIntentValue,
    customer_details: {
      email: typeof customerDetails.email === "string" ? customerDetails.email : null,
    },
    metadata,
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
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
    console.error(`Could not release failed Stripe event (HTTP ${response.status}).`);
  }
}

async function sha256Normalized(value: string | null | undefined): Promise<string | null> {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(normalized),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

async function sendMetaPurchase(session: CheckoutSession): Promise<void> {
  const pixelId = Deno.env.get("META_PIXEL_ID")?.trim();
  const accessToken = Deno.env.get("META_CAPI_TOKEN")?.trim();
  if (!pixelId || !accessToken || session.payment_status !== "paid") return;

  if (typeof session.amount_total !== "number") {
    throw new Error("Paid checkout session is missing its total.");
  }
  const metadata = session.metadata ?? {};
  const tierId = metadata.tier_id || metadata.pack_id;
  if (!tierId) throw new Error("Paid checkout session is missing its tier.");

  const userData: Record<string, string | string[]> = {};
  const emailHash = await sha256Normalized(session.customer_details?.email);
  const externalIdHash = await sha256Normalized(metadata.external_id);
  if (emailHash) userData.em = [emailHash];
  if (externalIdHash) userData.external_id = [externalIdHash];
  for (const key of ["fbp", "fbc", "client_ip_address", "client_user_agent"]) {
    const value = metadata[key]?.trim();
    if (value) userData[key] = value;
  }

  const response = await fetch(
    `https://graph.facebook.com/v26.0/${encodeURIComponent(pixelId)}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: [{
          event_name: "Purchase",
          event_time: session.created ?? Math.floor(Date.now() / 1000),
          event_id: session.id,
          event_source_url: metadata.event_source_url || "https://trychoice.uk/",
          action_source: "website",
          user_data: userData,
          custom_data: {
            value: session.amount_total / 100,
            currency: "GBP",
            content_ids: [tierId],
          },
        }],
      }),
    },
  );
  if (!response.ok) {
    throw new Error(`Meta CAPI request failed (HTTP ${response.status}).`);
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
      single_decode_199: 1,
      five_pack_499: 5,
      dating_season_pass_799: 20,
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
    await sendMetaPurchase(session);
    return jsonResponse({ received: true });
  } catch (error) {
    await releaseEvent(eventId);
    throw error;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: { "Access-Control-Allow-Methods": "POST, OPTIONS" },
    });
  }
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  const signature = req.headers.get("Stripe-Signature");
  if (!signature) return jsonResponse({ error: "Missing Stripe-Signature header." }, 400);
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET")?.trim();
  if (!secret) return jsonResponse({ error: "Stripe webhook secret is not configured." }, 500);
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
  if (!stripeKey) return jsonResponse({ error: "Stripe webhook configuration is incomplete." }, 500);

  const body = await req.text();
  const stripe = new Stripe(stripeKey, { httpClient: Stripe.createFetchHttpClient() });
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    console.error("Stripe webhook signature verification failed.");
    return jsonResponse({ error: "Invalid Stripe-Signature." }, 400);
  }

  try {
    if (event.type === "checkout.session.completed") {
      return await fulfillCheckout(event.id, checkoutSession(event.data.object));
    }
    if (!await markEventProcessed(event.id)) {
      return jsonResponse({ received: true, duplicate: true });
    }
    return jsonResponse({ received: true });
  } catch {
    console.error("Stripe webhook processing failed.");
    return jsonResponse({ error: "Webhook processing failed." }, 500);
  }
});

# 🔮 VibeCheck
The ultimate Gen Z text decoder. 

## Live Platform
* **Frontend PWA:** https://trychoice.uk

## Tech Stack
* **Frontend:** React + Vite (GitHub Pages)
* **Backend:** Supabase Deno Edge Functions
* **Payments:** Stripe one-time decode passes (£1.99 for 1, £4.99 for 5, £7.99 for 20)
* **AI:** Google Gemini

## Configuration
* **Supabase Edge Function secrets:** `STRIPE_PRICE_199`, `STRIPE_PRICE_499`, `STRIPE_PRICE_799`, and optionally `META_PIXEL_ID` plus `META_CAPI_TOKEN` for server-side Purchase events
* **Frontend build variable:** `VITE_META_PIXEL_ID` (public Meta Pixel ID; tracking is limited to `trychoice.uk`)

// Meta Conversions API relay. The token is read from Netlify's environment variables only.
const PIXEL_ID = "1479195984427763";
const THANK_YOU = "https://ver-thankyou-affiliate.onrender.com";
const ALLOWED = ["Purchase", "PageView", "ViewContent", "OrderNowClick", "InitiateCheckout"];

// Status check: open /api/event in a browser. It never shows the token.
async function status(req, context) {
  const token = process.env.META_ACCESS_TOKEN;
  const code = process.env.META_TEST_EVENT_CODE;
  const out = { token_found: !!token, test_event_code: code || "NOT SET", meta_reply: "not checked" };
  if (token && code) {
    const res = await fetch(`https://graph.facebook.com/v24.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token.trim())}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ test_event_code: code.trim(), data: [{
        event_name: "PageView", event_time: Math.floor(Date.now() / 1000), event_id: "status." + Date.now(),
        action_source: "website", event_source_url: new URL(req.url).origin + "/",
        user_data: { client_ip_address: context.ip, client_user_agent: req.headers.get("user-agent") || "" }
      }] })
    });
    const body = await res.json().catch(() => ({}));
    out.meta_reply = res.ok ? "ACCEPTED" : "REJECTED: " + (body.error?.message || res.status);
  }
  return Response.json(out);
}

export default async (req, context) => {
  if (req.method === "GET") return status(req, context);
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const origin = req.headers.get("origin");
  const fromThankYou = origin === THANK_YOU;
  if (!fromThankYou && origin !== new URL(req.url).origin) return new Response("Forbidden", { status: 403 });

  const token = process.env.META_ACCESS_TOKEN;
  if (!token) return Response.json({ ok: false, error: "META_ACCESS_TOKEN is not set" }, { status: 500 });

  let b;
  try { b = await req.json(); } catch { return new Response("Bad request", { status: 400 }); }
  if (!b || !ALLOWED.includes(b.event_name) || typeof b.event_id !== "string")
    return new Response("Bad request", { status: 400 });

  // Purchase is accepted only from the Thank You page, and that page may send nothing else.
  if ((b.event_name === "Purchase") !== fromThankYou) return new Response("Forbidden", { status: 403 });

  const user_data = {
    client_ip_address: context.ip,
    client_user_agent: req.headers.get("user-agent") || ""
  };
  if (b.fbp) user_data.fbp = String(b.fbp).slice(0, 200);
  if (b.fbc) user_data.fbc = String(b.fbc).slice(0, 500);

  const event = {
    event_name: b.event_name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: b.event_id.slice(0, 100),
    event_source_url: String(b.url || "").slice(0, 1000),
    action_source: "website",
    user_data
  };
  if (b.event_name === "InitiateCheckout" || b.event_name === "ViewContent")
    event.custom_data = { currency: "NGN", value: 12000, content_name: "Video Editing Blueprint" };

  if (b.event_name === "Purchase")
    event.custom_data = { currency: "NGN", value: 6882, content_name: "Video Editing Blueprint" };

  const payload = { data: [event] };
  if (process.env.META_TEST_EVENT_CODE) payload.test_event_code = process.env.META_TEST_EVENT_CODE.trim();

  const res = await fetch(`https://graph.facebook.com/v24.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token.trim())}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) console.error("Meta rejected event:", res.status, await res.text());
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 502 });
};

export const config = { path: "/api/event" };

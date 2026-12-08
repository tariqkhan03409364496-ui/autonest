import { NextResponse, type NextRequest } from "next/server";
import { easypaisaConfig } from "@/lib/payments/easypaisa";
import { verifyLivePayment } from "@/lib/payments/verify";

/**
 * Easypaisa returns here twice:
 *  1. with auth_token: we send the browser on to Easypaisa's Confirm page;
 *  2. with orderRefNumber: the customer finished. We then ask Easypaisa's
 *     server directly (verifyLivePayment) - the browser's word is not enough.
 */
async function handle(request: NextRequest, params: URLSearchParams) {
  const token = params.get("auth_token");
  if (token) {
    const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const postBack = new URL("/api/payments/easypaisa/return", request.url).toString();
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Continuing to Easypaisa</title></head>
<body style="font-family:sans-serif;text-align:center;padding:40px">
<p>Taking you to Easypaisa to confirm your payment...</p>
<form id="f" method="post" action="${esc(easypaisaConfig().confirmUrl)}">
<input type="hidden" name="auth_token" value="${esc(token)}">
<input type="hidden" name="postBackURL" value="${esc(postBack)}">
<noscript><button type="submit">Continue</button></noscript>
</form><script>document.getElementById("f").submit()</script></body></html>`;
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }

  const ref = params.get("orderRefNumber") ?? params.get("orderRefNum") ?? "";
  if (!/^AN\d{18}$/.test(ref)) return NextResponse.redirect(new URL("/dashboard/payments", request.url), 303);
  await verifyLivePayment(ref);
  return NextResponse.redirect(new URL(`/checkout/${ref}?checked=1`, request.url), 303);
}

export async function GET(request: NextRequest) {
  return handle(request, request.nextUrl.searchParams);
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const params = new URLSearchParams(request.nextUrl.searchParams);
  for (const [k, v] of form.entries()) if (typeof v === "string") params.set(k, v);
  return handle(request, params);
}

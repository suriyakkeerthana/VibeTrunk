import { createClient } from "npm:@supabase/supabase-js@2.97.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { buildTelegramMessage } from "./message.ts";

const BodySchema = z.object({ alertId: z.string().uuid() }).strict();
const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } },
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(authorization.slice(7));
    if (authError || !user) return json({ error: "Invalid token" }, 401);
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    // Read only this user's saved alert; never accept a caller-supplied destination or message.
    const { data: alert, error } = await supabase.from("alerts")
      .select("emotion, confidence, latitude, longitude, address, created_at")
      .eq("id", parsed.data.alertId).eq("sender_id", user.id).maybeSingle();
    if (error) return json({ error: "Unable to load alert" }, 500);
    if (!alert) return json({ error: "Alert not found" }, 404);

    const gatewayKey = Deno.env.get("LOVABLE_API_KEY");
    const telegramKey = Deno.env.get("TELEGRAM_API_KEY");
    const chatId = Deno.env.get("TELEGRAM_CHAT_ID")?.trim();
    if (!gatewayKey || !telegramKey || !chatId) {
      return json({ sent: false, error: "Telegram destination or connection is not configured" }, 503);
    }
    const response = await fetch(`${GATEWAY_URL}/sendMessage`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${gatewayKey}`,
        "X-Connection-Api-Key": telegramKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildTelegramMessage(alert, chatId)),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      const details = await response.text();
      console.error(`Telegram request failed [${response.status}]: ${details}`);
      return json({ sent: false, error: "Telegram request failed", status: response.status, details }, response.status);
    }
    const result = await response.json();
    if (!result.ok) {
      console.error("Telegram rejected message:", result.description);
      return json({ sent: false, error: result.description, status: result.error_code }, 502);
    }
    console.log("Telegram alert accepted:", parsed.data.alertId);
    return json({ sent: true, messageId: result.result.message_id });
  } catch (error) {
    console.error("Telegram alert failed:", error instanceof Error ? error.name : "Unexpected error");
    return json({ sent: false, error: "Telegram alert could not be sent" }, 500);
  }
});
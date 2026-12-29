import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResp(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sendTwilioSMS(to: string, body: string) {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID")!;
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN")!;
  const from = Deno.env.get("TWILIO_PHONE_NUMBER")!;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const encoded = btoa(`${accountSid}:${authToken}`);

  const params = new URLSearchParams({ To: to, From: from, Body: body });

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${encoded}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  const data = await resp.json();
  if (!resp.ok) {
    console.error("Twilio error:", data);
    throw new Error(data.message || "Twilio SMS failed");
  }
  return data;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Validate required env vars
    for (const key of ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"]) {
      if (!Deno.env.get(key)) return jsonResp({ error: `${key} is not configured` }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonResp({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify caller — allow service role key or valid user token
    const token = authHeader.replace("Bearer ", "");
    if (token !== supabaseKey) {
      const { data: { user }, error: userError } = await supabase.auth.getUser(token);
      if (userError || !user) return jsonResp({ error: "Invalid token" }, 401);
    }

    const { emotion, confidence, address, latitude, longitude } = await req.json();

    // Build SMS message with Google Maps link
    const hasCoordinates = typeof latitude === "number" && typeof longitude === "number";
    const normalizedAddress = typeof address === "string" ? address.trim() : "";
    const locationStr = normalizedAddress || (hasCoordinates ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` : "Location not available");
    const mapsLink = hasCoordinates ? `https://maps.google.com/maps?q=${latitude},${longitude}` : "";
    const statusMap: Record<string, string> = { calm: "Calm", angry: "Agitated/Moving", aggressive: "Aggressive/Charging" };
    const statusText = statusMap[emotion] || emotion;
    const message = `Elephant Alert: Spotted in ${locationStr}. Status: ${statusText}.${mapsLink ? ` Map: ${mapsLink}` : ""} Stay indoors, dim lights, and contact Forest Ranger at +15677071438 for support.`;

    // Get all users with phone numbers who have SMS enabled
    const { data: profiles } = await supabase
      .from("profiles")
      .select("phone, user_id");

    if (!profiles || profiles.length === 0) {
      return jsonResp({ sent: 0, message: "No users with phone numbers found" });
    }

    // Get preferences to filter users who want SMS
    const { data: allPrefs } = await supabase
      .from("user_preferences")
      .select("user_id, sms_enabled, notify_angry, notify_aggressive, notify_calm");

    const prefsMap = new Map(
      (allPrefs || []).map((p) => [p.user_id, p])
    );

    const recipients = profiles.filter((p) => {
      if (!p.phone) return false;
      const pref = prefsMap.get(p.user_id);
      // Default: send to all unless user explicitly disabled SMS
      if (!pref) return true;
      if (pref.sms_enabled === false) return false;
      const emotionKey = `notify_${emotion}` as string;
      return (pref as Record<string, unknown>)[emotionKey] !== false;
    });

    // Send SMS to all recipients
    let sent = 0;
    const errors: string[] = [];

    for (const recipient of recipients) {
      try {
        await sendTwilioSMS(recipient.phone!, message);
        sent++;
      } catch (e) {
        errors.push(`Failed to send to ${recipient.phone}: ${(e as Error).message}`);
      }
    }

    console.log(`SMS broadcast: ${sent}/${recipients.length} sent`);

    return jsonResp({ sent, total: recipients.length, errors: errors.length > 0 ? errors : undefined });
  } catch (e) {
    console.error("send-sms error:", e);
    return jsonResp({ error: "Failed to send SMS notifications" }, 500);
  }
});

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonError(msg: string, status = 400) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function validateInput(body: Record<string, unknown>) {
  const { imageBase64, latitude, longitude, address } = body;

  if (!imageBase64 || typeof imageBase64 !== "string") {
    return "No image provided";
  }
  if (imageBase64.length > 10_000_000) {
    return "Image too large (max ~7MB)";
  }
  if (latitude != null && (typeof latitude !== "number" || latitude < -90 || latitude > 90)) {
    return "Invalid latitude (must be between -90 and 90)";
  }
  if (longitude != null && (typeof longitude !== "number" || longitude < -180 || longitude > 180)) {
    return "Invalid longitude (must be between -180 and 180)";
  }
  if (address != null && (typeof address !== "string" || address.length > 500)) {
    return "Address too long (max 500 characters)";
  }
  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonError("Unauthorized", 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return jsonError("Invalid token", 401);

    const body = await req.json();

    // Input validation
    const validationError = validateInput(body);
    if (validationError) return jsonError(validationError, 400);

    const { imageBase64, latitude, longitude, address, sendAlert } = body;
    const normalizedAddress = typeof address === "string" ? address.trim() : "";
    const hasCoordinates = typeof latitude === "number" && typeof longitude === "number";
    const mapsLink = hasCoordinates ? `https://maps.google.com/maps?q=${latitude},${longitude}` : null;

    // Upload image
    const imageBuffer = Uint8Array.from(
      atob(imageBase64.split(",").pop() || imageBase64),
      (c) => c.charCodeAt(0)
    );
    const fileName = `${user.id}/${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from("elephant-images")
      .upload(fileName, imageBuffer, { contentType: "image/jpeg", upsert: false });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return jsonError("Failed to process image. Please try again.", 500);
    }

    const { data: urlData } = supabase.storage.from("elephant-images").getPublicUrl(fileName);
    const imageUrl = urlData.publicUrl;

    // AI emotion analysis
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert wildlife biologist specializing in elephant behavior and emotional analysis. 
Analyze the provided image and determine the elephant's emotional state. 
Focus on: ear position, trunk posture, body tension, eye expression, tail movement, and overall demeanor.
If the image does not contain an elephant, classify as "calm" with 0 confidence and note that no elephant was detected.`,
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: imageBase64.startsWith("data:") ? imageBase64 : `data:image/jpeg;base64,${imageBase64}` },
              },
              {
                type: "text",
                text: "Analyze this elephant's emotional state. Classify as calm, angry, or aggressive with a confidence percentage.",
              },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "classify_emotion",
              description: "Classify the elephant's emotional state from the image",
              parameters: {
                type: "object",
                properties: {
                  emotion: { type: "string", enum: ["calm", "angry", "aggressive"] },
                  confidence: { type: "number", description: "Confidence percentage 0-100" },
                  reasoning: { type: "string", description: "Brief explanation of behavioral indicators" },
                  elephant_detected: { type: "boolean" },
                },
                required: ["emotion", "confidence", "reasoning", "elephant_detected"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "classify_emotion" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      console.error("AI gateway error:", status, await aiResponse.text());
      if (status === 429) return jsonError("Analysis service busy. Please try again shortly.", 429);
      if (status === 402) return jsonError("AI credits exhausted. Please add credits.", 402);
      return jsonError("Analysis service unavailable. Please try later.", 500);
    }

    const aiData = await aiResponse.json();
    let classification = { emotion: "calm", confidence: 50, reasoning: "Unable to determine", elephant_detected: false };

    try {
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        classification = JSON.parse(toolCall.function.arguments);
      }
    } catch (e) {
      console.error("Failed to parse AI response:", e);
    }

    // Save analysis
    const { data: analysis, error: insertError } = await supabase
      .from("analyses")
      .insert({
        user_id: user.id,
        image_url: imageUrl,
        emotion: classification.emotion,
        confidence: classification.confidence,
        latitude,
        longitude,
        address: normalizedAddress || mapsLink || null,
        ai_response: classification,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return jsonError("Failed to save results. Please try again.", 500);
    }

    // Create alert for ALL detections
    let alert = null;
    let smsResult = null;
    let telegramResult = null;
    const emotionLabel = classification.emotion.charAt(0).toUpperCase() + classification.emotion.slice(1);
    const statusMap: Record<string, string> = { calm: "Calm", angry: "Agitated/Moving", aggressive: "Aggressive/Charging" };
    const statusText = statusMap[classification.emotion] || emotionLabel;

    if (sendAlert) {
      const locationStr =
        normalizedAddress ||
        (hasCoordinates ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` : "Location not available");
      const mapsMessagePart = mapsLink ? ` Map: ${mapsLink}` : "";
      const alertMessage = `Elephant Alert: Spotted in ${locationStr}. Status: ${statusText}.${mapsMessagePart} Stay indoors, dim lights, and contact Forest Ranger at +15677071438 for support.`;

      const { data: alertData } = await supabase
        .from("alerts")
        .insert({
          analysis_id: analysis.id,
          sender_id: user.id,
          emotion: classification.emotion,
          confidence: classification.confidence,
          latitude,
          longitude,
          address: normalizedAddress || mapsLink || null,
          message: alertMessage,
        })
        .select()
        .single();
      alert = alertData;

      // Broadcast SMS to registered users
      try {
        const smsResponse = await fetch(
          `${supabaseUrl}/functions/v1/send-sms`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              emotion: classification.emotion,
              confidence: classification.confidence,
              latitude,
              longitude,
              address: normalizedAddress || mapsLink || undefined,
            }),
          }
        );
        smsResult = await smsResponse.json();
        console.log("SMS broadcast result:", smsResult);
      } catch (smsErr) {
        console.error("SMS broadcast failed:", smsErr);
      }

      // Forward the user's session so Telegram can enforce ownership of the saved alert.
      // Telegram failure must not change the saved analysis or existing SMS outcome.
      if (alert?.id) {
        try {
          const response = await fetch(`${supabaseUrl}/functions/v1/send-telegram`, {
            method: "POST",
            headers: {
              Authorization: authHeader,
              apikey: Deno.env.get("SUPABASE_ANON_KEY")!,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ alertId: alert.id }),
            signal: AbortSignal.timeout(20000),
          });
          telegramResult = await response.json();
          console.log("Telegram dispatch result:", { status: response.status, sent: telegramResult.sent === true });
        } catch (error) {
          telegramResult = { sent: false, error: "Telegram alert could not be sent" };
          console.error("Telegram dispatch failed:", error instanceof Error ? error.name : "Unexpected error");
        }
      }
    }

    return new Response(
      JSON.stringify({ analysis, alert, classification, sms: smsResult, telegram: telegramResult }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analyze-elephant error:", e);
    return jsonError("An unexpected error occurred. Please try again.", 500);
  }
});

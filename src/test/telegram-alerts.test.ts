import { describe, it, expect } from "vitest";
import { buildTelegramMessage, type TelegramAlert } from "../../supabase/functions/send-telegram/message";

const alert: TelegramAlert = {
  emotion: "angry", confidence: 82, latitude: 11.2, longitude: 76.9,
  address: "Forest boundary", created_at: "2026-12-29T14:00:00Z",
};

describe("Telegram elephant alerts", () => {
  it("includes a clickable Google Maps link and location button", () => {
    const payload = buildTelegramMessage(alert, "-1001234567890");
    expect(payload.text).toContain("https://maps.google.com/maps?q=11.2,76.9");
    expect(payload.reply_markup.inline_keyboard[0][0].url).toBe("https://maps.google.com/maps?q=11.2,76.9");
    expect(payload.chat_id).toBe("-1001234567890");
  });
  it("uses real zero coordinates instead of treating them as absent", () => {
    expect(buildTelegramMessage({ ...alert, latitude: 0, longitude: 0 }, "chat").text)
      .toContain("https://maps.google.com/maps?q=0,0");
  });
  it.each([null, NaN, 91])("does not invent a map for invalid latitude %s", (latitude) => {
    const payload = buildTelegramMessage({ ...alert, latitude, address: null }, "chat");
    expect(payload.text).toContain("Location not available");
    expect(payload.text).not.toContain("https://maps.google.com");
    expect(payload).not.toHaveProperty("reply_markup");
  });
  it("includes emotion, confidence, location, and timestamp", () => {
    const payload = buildTelegramMessage(alert, "chat");
    expect(payload.text).toContain("Status: Agitated/Moving");
    expect(payload.text).toContain("Confidence: 82%");
    expect(payload.text).toContain("Location: Forest boundary");
    expect(payload.text).toContain("Time: 2026-12-29T14:00:00Z");
  });
});
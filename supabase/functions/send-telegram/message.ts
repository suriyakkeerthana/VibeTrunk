export type TelegramAlert = {
  emotion: string;
  confidence: number;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  created_at: string;
};

export function buildTelegramMessage(alert: TelegramAlert, chatId: string) {
  const hasCoordinates = typeof alert.latitude === "number" && Number.isFinite(alert.latitude)
    && alert.latitude >= -90 && alert.latitude <= 90
    && typeof alert.longitude === "number" && Number.isFinite(alert.longitude)
    && alert.longitude >= -180 && alert.longitude <= 180;
  const mapsLink = hasCoordinates
    ? `https://maps.google.com/maps?q=${alert.latitude},${alert.longitude}`
    : null;
  const labels: Record<string, string> = {
    calm: "Calm", angry: "Agitated/Moving", aggressive: "Aggressive/Charging",
  };
  const location = alert.address?.trim()
    || (hasCoordinates ? `${alert.latitude}, ${alert.longitude}` : "Location not available");
  return {
    chat_id: chatId,
    text: [
      "VibeTrunk Elephant Alert",
      `Status: ${labels[alert.emotion] || alert.emotion}`,
      `Confidence: ${alert.confidence}%`,
      `Location: ${location}`,
      `Time: ${alert.created_at}`,
      ...(mapsLink ? [`Map: ${mapsLink}`] : []),
      "Keep a safe distance. AI estimates are not a guarantee of safety.",
    ].join("\n"),
    ...(mapsLink ? {
      reply_markup: {
        inline_keyboard: [[{ text: "Open location in Google Maps", url: mapsLink }]],
      },
    } : {}),
  };
}
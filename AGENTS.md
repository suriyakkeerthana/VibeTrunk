# Project architecture
- Telegram delivery lives in `supabase/functions/send-telegram` and uses the linked connector gateway; this keeps bot credentials server-only.
- Telegram accepts a saved alert ID with the user's session and checks sender ownership; this preserves per-user alert access while allowing delivery to the owner-configured destination.
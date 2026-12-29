DROP POLICY IF EXISTS "Authenticated users can view all alerts" ON public.alerts;

CREATE POLICY "Users can view their own alerts"
ON public.alerts
FOR SELECT
TO authenticated
USING (auth.uid() = sender_id);

CREATE INDEX IF NOT EXISTS alerts_sender_id_idx
ON public.alerts (sender_id);
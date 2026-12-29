ALTER POLICY "Users can view their own alerts"
ON public.alerts
USING ((select auth.uid()) = sender_id);
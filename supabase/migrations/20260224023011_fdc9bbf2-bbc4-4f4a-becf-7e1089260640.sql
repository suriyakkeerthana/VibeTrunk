
-- Create analyses table
CREATE TABLE public.analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  emotion TEXT NOT NULL CHECK (emotion IN ('calm', 'angry', 'aggressive')),
  confidence NUMERIC(5,2) NOT NULL DEFAULT 0,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT,
  ai_response JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own analyses"
  ON public.analyses FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own analyses"
  ON public.analyses FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analyses"
  ON public.analyses FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_analyses_user_created ON public.analyses (user_id, created_at DESC);

-- Create alerts table
CREATE TABLE public.alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emotion TEXT NOT NULL,
  confidence NUMERIC(5,2) NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view alerts (safety feature)
CREATE POLICY "Authenticated users can view all alerts"
  ON public.alerts FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create alerts"
  ON public.alerts FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

CREATE INDEX idx_alerts_created ON public.alerts (created_at DESC);

-- Create user_preferences table
CREATE TABLE public.user_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  notify_calm BOOLEAN DEFAULT false,
  notify_angry BOOLEAN DEFAULT true,
  notify_aggressive BOOLEAN DEFAULT true,
  alert_radius_km INTEGER DEFAULT 50,
  push_enabled BOOLEAN DEFAULT true,
  sms_enabled BOOLEAN DEFAULT true,
  auto_analysis BOOLEAN DEFAULT false,
  offline_mode BOOLEAN DEFAULT false,
  data_saving BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences"
  ON public.user_preferences FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
  ON public.user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
  ON public.user_preferences FOR UPDATE USING (auth.uid() = user_id);

CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for elephant images
INSERT INTO storage.buckets (id, name, public) VALUES ('elephant-images', 'elephant-images', true);

CREATE POLICY "Authenticated users can upload images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'elephant-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view elephant images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'elephant-images');

CREATE POLICY "Users can delete their own images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'elephant-images' AND auth.uid()::text = (storage.foldername(name))[1]);

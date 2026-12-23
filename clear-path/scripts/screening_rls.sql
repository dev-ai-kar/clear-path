-- Enable RLS on the screenings table if not already enabled
ALTER TABLE public.screenings ENABLE ROW LEVEL SECURITY;

-- Create a policy to allow read access to signed-in staff
CREATE POLICY "Staff can view screenings"
ON public.screenings
FOR SELECT TO authenticated
USING (true);

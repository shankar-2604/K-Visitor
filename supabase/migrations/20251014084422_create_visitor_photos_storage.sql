/*
  # Create Visitor Photos Storage Bucket
  
  1. Creates Storage Bucket
    - `visitor-photos` bucket for storing visitor profile photos
    - Public access for viewing photos
    - Size limits and file type restrictions
  
  2. Security Policies
    - Authenticated users can upload photos
    - Public read access for viewing photos
    - Authenticated users can delete their uploaded photos
*/

-- Create storage bucket for visitor photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'visitor-photos',
  'visitor-photos',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload photos
CREATE POLICY "Authenticated users can upload visitor photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'visitor-photos');

-- Allow public read access to photos
CREATE POLICY "Public can view visitor photos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'visitor-photos');

-- Allow authenticated users to update photos
CREATE POLICY "Authenticated users can update visitor photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'visitor-photos');

-- Allow authenticated users to delete photos
CREATE POLICY "Authenticated users can delete visitor photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'visitor-photos');
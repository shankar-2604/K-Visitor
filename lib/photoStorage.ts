import { supabase } from './supabase';

/**
 * Upload a photo to Supabase Storage
 * @param base64Data - Base64 encoded image data (with or without data URI prefix)
 * @param visitorName - Name of the visitor for filename
 * @returns Public URL of the uploaded photo or null if upload failed
 */
export async function uploadVisitorPhoto(
  base64Data: string,
  visitorName: string
): Promise<string | null> {
  try {
    // Remove data URI prefix if present
    const base64String = base64Data.replace(/^data:image\/\w+;base64,/, '');

    // Convert base64 to blob
    const byteCharacters = atob(base64String);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/jpeg' });

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = visitorName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const filename = `${sanitizedName}_${timestamp}.jpg`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('visitor-photos')
      .upload(filename, blob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Storage upload error:', error);
      return null;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('visitor-photos')
      .getPublicUrl(filename);

    return urlData.publicUrl;
  } catch (err) {
    console.error('Photo upload error:', err);
    return null;
  }
}

/**
 * Delete a photo from Supabase Storage
 * @param photoUrl - Full public URL of the photo
 * @returns true if deletion was successful
 */
export async function deleteVisitorPhoto(photoUrl: string): Promise<boolean> {
  try {
    // Extract filename from URL
    const urlParts = photoUrl.split('/');
    const filename = urlParts[urlParts.length - 1];

    const { error } = await supabase.storage
      .from('visitor-photos')
      .remove([filename]);

    if (error) {
      console.error('Storage delete error:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Photo delete error:', err);
    return false;
  }
}

import { supabase } from '../config/supabase';
import crypto from 'crypto';

const BUCKET_NAME = 'resumes';

/**
 * Upload a resume file to Supabase Storage and return its public URL.
 */
export const uploadResumeToStorage = async (
  file: Express.Multer.File
): Promise<string> => {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }

  const fileExt = file.originalname.split('.').pop();
  const uniqueName = `${crypto.randomUUID()}.${fileExt}`;

  let { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(uniqueName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  // If bucket does not exist, automatically create it and retry upload
  if (error && error.message.toLowerCase().includes('bucket not found')) {
    const { error: createError } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
    });

    if (!createError) {
      const retry = await supabase.storage
        .from(BUCKET_NAME)
        .upload(uniqueName, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });
      data = retry.data;
      error = retry.error;
    }
  }

  if (error || !data) {
    throw new Error(`Failed to upload resume: ${error?.message || 'Upload failed'}`);
  }

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET_NAME).getPublicUrl(data.path);

  return publicUrl;

  // --- For PRIVATE buckets, use signed URLs instead: ---
  // const { data: signedData, error: signedError } = await supabase.storage
  //   .from(BUCKET_NAME)
  //   .createSignedUrl(data.path, 60 * 60); // 1 hour expiry
  // if (signedError) throw new Error(`Failed to create signed URL: ${signedError.message}`);
  // return signedData.signedUrl;
};

/**
 * Delete a resume file from Supabase Storage by its public URL.
 */
export const deleteResumeFromStorage = async (
  resumeUrl: string
): Promise<void> => {
  if (!supabase) return;

  try {
    const url = new URL(resumeUrl);
    const pathParts = url.pathname.split(`/object/public/${BUCKET_NAME}/`);
    if (pathParts.length < 2) return;

    const filePath = pathParts[1];

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([filePath]);

    if (error) {
      console.error(`Failed to delete resume from storage: ${error.message}`);
    }
  } catch (err) {
    console.error('Error deleting resume from storage:', err);
  }
};

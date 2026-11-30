import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './env';

// Normalize url to ensure no trailing slashes or subpaths like /rest/v1
const cleanUrl = (config.supabase.url || '')
  .replace(/\/rest\/v1\/?$/, '')
  .replace(/\/+$/, '');

export const supabase: SupabaseClient | null =
  cleanUrl && config.supabase.serviceRoleKey
    ? createClient(cleanUrl, config.supabase.serviceRoleKey)
    : null;



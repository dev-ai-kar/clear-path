import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const BUCKET = 'patient_assets';
const EXPIRES_IN_SECONDS = 60 * 60;

// Rows store the asset's public-style URL. The bucket is private, so turn that into a short-lived signed URL.
// Anything else (a photo just taken on the device) is returned as is.
export async function getAssetUrl(stored: string): Promise<string | null> {
  const marker = `/${BUCKET}/`;
  const at = stored.indexOf(marker);
  if (at < 0) return stored;
  const path = decodeURIComponent(stored.slice(at + marker.length).split('?')[0]);
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, EXPIRES_IN_SECONDS);
  if (error) {
    console.error(error);
    return null;
  }
  return data.signedUrl;
}

export function useAssetUrl(stored: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setUrl(null);
    if (stored) {
      getAssetUrl(stored).then((next) => {
        if (active) setUrl(next);
      });
    }
    return () => {
      active = false;
    };
  }, [stored]);

  return url;
}

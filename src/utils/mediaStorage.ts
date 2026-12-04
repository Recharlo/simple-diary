import { isSupabaseConfigured, supabase } from '../lib/supabase';

const BUCKET = 'diary-media';
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export async function saveMediaFile(
  id: string,
  file: File
): Promise<string | undefined> {
  if (isSupabaseConfigured && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const storagePath = `${user.id}/${id}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      });

    if (error) throw error;
    return storagePath;
  }

  const res = await fetch(`/api/media/${encodeURIComponent(id)}`, {
    method: 'POST',
    headers: {
      'x-mime-type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  if (!res.ok) {
    throw new Error('Failed to upload media');
  }
  return undefined;
}

export async function getMediaUrl(
  id: string,
  storagePath?: string
): Promise<string | null> {
  if (isSupabaseConfigured && supabase) {
    const targetPath = storagePath || id;
    const cached = signedUrlCache.get(targetPath);
    if (cached && cached.expiresAt > Date.now() + 30_000) {
      return cached.url;
    }

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(targetPath, 3600);

    if (error || !data?.signedUrl) return null;

    signedUrlCache.set(targetPath, {
      url: data.signedUrl,
      expiresAt: Date.now() + 3600 * 1000,
    });
    return data.signedUrl;
  }

  return `/api/media/${encodeURIComponent(id)}`;
}

export async function deleteMediaFiles(pathsOrIds: string[]): Promise<void> {
  if (pathsOrIds.length === 0) return;

  if (isSupabaseConfigured && supabase) {
    await supabase.storage.from(BUCKET).remove(pathsOrIds);
    for (const p of pathsOrIds) signedUrlCache.delete(p);
    return;
  }

  await Promise.allSettled(
    pathsOrIds.map((id) =>
      fetch(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE' })
    )
  );
}

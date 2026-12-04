import type { MediaAttachment } from '../types/diary';
import { saveMediaFile } from './mediaStorage';

export async function processSelectedMediaFiles(
  files: FileList | null
): Promise<MediaAttachment[]> {
  if (!files || files.length === 0) return [];
  const results: MediaAttachment[] = [];

  for (const file of Array.from(files)) {
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) continue;

    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = await saveMediaFile(id, file);
    results.push({
      id,
      type: isVideo ? 'video' : 'image',
      name: file.name,
      ...(path ? { path } : {}),
    });
  }

  return results;
}

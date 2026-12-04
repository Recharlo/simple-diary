import { supabase } from '../lib/supabase';
import type { DiaryEntry, MediaAttachment, MoodType, WeatherType } from '../types/diary';

interface DbEntryRow {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood: string;
  weather: string | null;
  tags: string[];
  media: MediaAttachment[] | null;
  created_at: string;
  updated_at: string;
}

function rowToEntry(row: DbEntryRow): DiaryEntry {
  return {
    id: row.id,
    title: row.title ?? '',
    content: row.content ?? '',
    mood: (row.mood as MoodType) || 'calm',
    weather: (row.weather as WeatherType) || undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    media: Array.isArray(row.media) ? row.media : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchCloudEntries(userId: string): Promise<DiaryEntry[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as DbEntryRow[]).map(rowToEntry);
}

export async function upsertCloudEntry(
  entry: DiaryEntry,
  userId: string
): Promise<void> {
  if (!supabase) throw new Error('Supabase 未配置，请检查 Vercel 环境变量');
  const { error } = await supabase.from('entries').upsert({
    id: entry.id,
    user_id: userId,
    title: entry.title,
    content: entry.content,
    mood: entry.mood,
    weather: entry.weather ?? null,
    tags: entry.tags,
    media: entry.media ?? null,
    created_at: entry.createdAt,
    updated_at: entry.updatedAt,
  });

  if (error) throw error;
}

export async function deleteCloudEntry(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('entries').delete().eq('id', id);
  if (error) throw error;
}

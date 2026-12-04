import type { DiaryEntry } from '../types/diary';

const STORAGE_KEY = 'so_diary_entries_v1';
const THEME_KEY = 'so_diary_theme_v1';

const now = Date.now();
const dayMs = 24 * 60 * 60 * 1000;

export const SEED_ENTRIES: DiaryEntry[] = [
  {
    id: 'seed-1',
    title: '傍晚的橘色光影',
    content:
      '今天下班比平时早了二十分钟，刚好赶上西边天空变成浅浅的杏粉色。\n\n在楼下买了一杯热美式，坐在长椅上发了一会儿呆。突然觉得不需要把每一分钟都安排得满满当当，留一点空白给晚风，也是一种很踏实的幸福。',
    mood: 'calm',
    weather: '晴',
    tags: ['日常', '散步'],
    createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'seed-2',
    title: '第一次尝试 Vibe Coding',
    content:
      '原来写一个属于自己的小应用可以这么轻松。把脑海里的画面用自然语言说出来，看着卡片一个个长出来、动画一点点变得顺滑，有种把灵感直接捏成实物的快乐。\n\n记下这个瞬间，以后要把这里当成自己的数字手账本。',
    mood: 'inspired',
    weather: '夜',
    tags: ['灵感', '创作'],
    createdAt: new Date(now - dayMs * 1.4).toISOString(),
    updatedAt: new Date(now - dayMs * 1.4).toISOString(),
  },
  {
    id: 'seed-3',
    title: '雨声是最好的白噪音',
    content:
      '窗外断断续续下了一整天小雨，空气里都是湿润的草木味。趁着周末把积灰的书桌收拾干净，顺便读完了那本搁置很久的小说最后两章。\n\n慢下来的时候，时间反而变长了。',
    mood: 'thoughtful',
    weather: '雨',
    tags: ['阅读', '周末'],
    createdAt: new Date(now - dayMs * 3.2).toISOString(),
    updatedAt: new Date(now - dayMs * 3.2).toISOString(),
  },
];

export function loadEntries(): DiaryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_ENTRIES));
      return SEED_ENTRIES;
    }
    const parsed = JSON.parse(raw) as DiaryEntry[];
    return Array.isArray(parsed) ? parsed : SEED_ENTRIES;
  } catch {
    return SEED_ENTRIES;
  }
}

export function saveEntries(entries: DiaryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export async function fetchRemoteEntries(): Promise<DiaryEntry[] | null> {
  try {
    const res = await fetch('/api/entries', { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    const data = (await res.json()) as DiaryEntry[];
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export async function pushRemoteEntries(entries: DiaryEntry[]): Promise<void> {
  try {
    await fetch('/api/entries', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entries),
    });
  } catch {
    // Offline or non-dev environment
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

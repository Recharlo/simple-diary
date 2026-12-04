export type MoodType = 'calm' | 'joy' | 'thoughtful' | 'inspired' | 'tired';

export type WeatherType = '晴' | '云' | '雨' | '风' | '夜';

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video';
  name: string;
  path?: string;
}

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood: MoodType;
  weather?: WeatherType;
  tags: string[];
  media?: MediaAttachment[];
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface MoodMeta {
  id: MoodType;
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
}

export const MOOD_META: Record<MoodType, MoodMeta> = {
  calm: {
    id: 'calm',
    label: '平静',
    dotColor: '#6B9080',
    badgeBg: 'rgba(107, 144, 128, 0.14)',
    badgeText: '#52796F',
  },
  joy: {
    id: 'joy',
    label: '微喜',
    dotColor: '#D97757',
    badgeBg: 'rgba(217, 119, 87, 0.14)',
    badgeText: '#C25E3E',
  },
  thoughtful: {
    id: 'thoughtful',
    label: '沉思',
    dotColor: '#6B7280',
    badgeBg: 'rgba(107, 114, 128, 0.14)',
    badgeText: '#4B5563',
  },
  inspired: {
    id: 'inspired',
    label: '灵感',
    dotColor: '#D4A373',
    badgeBg: 'rgba(212, 163, 115, 0.18)',
    badgeText: '#A97142',
  },
  tired: {
    id: 'tired',
    label: '小憩',
    dotColor: '#8E9AAF',
    badgeBg: 'rgba(142, 154, 175, 0.16)',
    badgeText: '#5C677D',
  },
};

export const MOOD_LIST: MoodMeta[] = Object.values(MOOD_META);

export const WEATHER_OPTIONS: WeatherType[] = ['晴', '云', '雨', '风', '夜'];

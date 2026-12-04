import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

const CUSTOM_TAGS_KEY = 'so_diary_custom_tags_v1';

export const PRESET_TAGS = [
  '日常',
  '散步',
  '灵感',
  '阅读',
  '咖啡',
  '心情',
  '工作',
  '学习',
  '运动',
  '美食',
  '旅行',
  '电影',
  '音乐',
  '深夜',
  '感恩',
  '小确幸',
];

function loadCustomTags(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TAGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomTags(tags: string[]): void {
  try {
    localStorage.setItem(CUSTOM_TAGS_KEY, JSON.stringify(tags));
  } catch {
    // Ignore storage errors
  }
}

interface TagPickerProps {
  selectedTags: string[];
  onChange: (tags: string[]) => void;
}

export function TagPicker({ selectedTags, onChange }: TagPickerProps) {
  const [customTags, setCustomTags] = useState<string[]>(() => loadCustomTags());
  const [inputValue, setInputValue] = useState('');

  // Merge preset, saved custom tags, and any tags already on the entry
  const allTags = Array.from(
    new Set([...PRESET_TAGS, ...customTags, ...selectedTags])
  );

  const toggleTag = (tag: string) => {
    onChange(
      selectedTags.includes(tag)
        ? selectedTags.filter((t) => t !== tag)
        : [...selectedTags, tag]
    );
  };

  const handleAddCustomTag = () => {
    const cleaned = inputValue.trim().replace(/^#+/, '');
    if (!cleaned) return;

    if (!PRESET_TAGS.includes(cleaned) && !customTags.includes(cleaned)) {
      const nextCustom = [...customTags, cleaned];
      setCustomTags(nextCustom);
      saveCustomTags(nextCustom);
    }

    if (!selectedTags.includes(cleaned)) {
      onChange([...selectedTags, cleaned]);
    }
    setInputValue('');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {allTags.map((tag) => {
          const active = selectedTags.includes(tag);
          return (
            <motion.button
              key={tag}
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => toggleTag(tag)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
              style={{
                backgroundColor: active
                  ? 'var(--text-primary)'
                  : 'var(--bg-muted)',
                color: active ? 'var(--bg-surface)' : 'var(--text-secondary)',
              }}
            >
              #{tag}
            </motion.button>
          );
        })}
      </div>

      {/* Custom Tag Input */}
      <div className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustomTag();
            }
          }}
          maxLength={16}
          placeholder="输入自定义标签，回车添加..."
          className="flex-1 px-3 py-1.5 rounded-xl text-xs outline-none"
          style={{
            backgroundColor: 'var(--bg-muted)',
            color: 'var(--text-primary)',
          }}
        />
        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={handleAddCustomTag}
          disabled={!inputValue.trim().replace(/^#+/, '')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium transition-opacity disabled:opacity-40"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-surface)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          添加
        </motion.button>
      </div>
    </div>
  );
}

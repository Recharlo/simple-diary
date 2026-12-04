import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, ImagePlus } from 'lucide-react';
import {
  MOOD_LIST,
  WEATHER_OPTIONS,
  type DiaryEntry,
  type MediaAttachment,
  type MoodType,
  type WeatherType,
} from '../types/diary';
import { processSelectedMediaFiles } from '../utils/mediaPicker';
import { deleteMediaFiles } from '../utils/mediaStorage';
import { MediaItemView } from './MediaItemView';
import { TagPicker } from './TagPicker';

interface ComposeSheetProps {
  onClose: () => void;
  onSave: (entry: DiaryEntry) => void;
}

export function ComposeSheet({ onClose, onSave }: ComposeSheetProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<MoodType>('calm');
  const [weather, setWeather] = useState<WeatherType | undefined>('晴');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const added = await processSelectedMediaFiles(e.target.files);
    if (added.length > 0) {
      setMedia((prev) => [...prev, ...added]);
    }
    e.target.value = '';
  };

  const removeMedia = (id: string) => {
    const target = media.find((m) => m.id === id);
    setMedia((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      void deleteMediaFiles([target.path ?? target.id]);
    }
  };

  const handleCancel = () => {
    if (media.length > 0) {
      void deleteMediaFiles(media.map((m) => m.path ?? m.id));
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && media.length === 0) return;
    const now = new Date().toISOString();
    onSave({
      id: `entry-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      mood,
      weather,
      tags: selectedTags,
      media: media.length > 0 ? media : undefined,
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={handleCancel}
        className="absolute inset-0 bg-black/45 will-change-[opacity]"
      />

      {/* Bottom Sheet (Mobile) / Centered Modal (Desktop) */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full sm:max-w-xl md:max-w-2xl rounded-t-[32px] sm:rounded-[32px] flex flex-col max-h-[90vh] overflow-hidden will-change-transform"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 -12px 48px rgba(0, 0, 0, 0.18)',
        }}
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: 'var(--border-hairline)' }}
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-3 pb-3">
          <button
            type="button"
            onClick={handleCancel}
            className="p-2 -ml-2 rounded-full transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="取消"
          >
            <X className="w-5 h-5" />
          </button>

          <span
            className="font-editorial text-[15px] font-semibold tracking-wide"
            style={{ color: 'var(--text-primary)' }}
          >
            记下此刻
          </span>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="submit"
            disabled={!content.trim() && media.length === 0}
            className="px-4 py-1.5 rounded-full text-xs font-medium text-white transition-opacity disabled:opacity-35"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            完成
          </motion.button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-8 space-y-5 no-scrollbar">
          {/* Mood Selector with Sliding Highlight */}
          <div>
            <p
              className="text-[11px] font-medium mb-2 tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              此刻心境
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {MOOD_LIST.map((item) => {
                const active = mood === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMood(item.id)}
                    className="relative px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors"
                    style={{
                      color: active ? item.badgeText : 'var(--text-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="compose-mood-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full"
                        style={{ backgroundColor: item.badgeBg }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: item.dotColor }}
                      />
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="标题（留空亦可）"
            className="w-full bg-transparent font-editorial text-xl font-semibold outline-none pb-2"
            style={{
              color: 'var(--text-primary)',
              borderBottom: '1px solid var(--border-hairline)',
            }}
          />

          {/* Main Content */}
          <textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={7}
            placeholder="今天有什么值得留下的瞬间？"
            className="w-full bg-transparent text-[15px] leading-relaxed outline-none resize-none"
            style={{ color: 'var(--text-primary)' }}
          />

          {/* Attached Media Preview */}
          {media.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square rounded-2xl overflow-hidden group"
                >
                  <MediaItemView
                    attachment={item}
                    mode="thumbnail"
                    className="w-full h-full"
                  />
                  <button
                    type="button"
                    onClick={() => removeMedia(item.id)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm"
                    aria-label="移除媒体"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Weather & Tags & Media Picker */}
          <div
            className="pt-3 space-y-3"
            style={{ borderTop: '1px solid var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  图片 / 视频
                </motion.button>
                {WEATHER_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeather(weather === w ? undefined : w)}
                    className="px-2.5 py-1 rounded-full text-[11px] transition-colors"
                    style={{
                      backgroundColor:
                        weather === w ? 'var(--text-primary)' : 'var(--bg-muted)',
                      color:
                        weather === w
                          ? 'var(--bg-surface)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {w}
                  </button>
                ))}
              </div>
              <span
                className="text-[11px] tabular-nums flex items-center gap-1"
                style={{ color: 'var(--text-tertiary)' }}
              >
                <Sparkles className="w-3 h-3" />
                {content.length} 字
              </span>
            </div>

            <TagPicker selectedTags={selectedTags} onChange={setSelectedTags} />
          </div>
        </div>
      </motion.form>
    </div>
  );
}

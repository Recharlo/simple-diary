import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pencil, Trash2, Check, ImagePlus } from 'lucide-react';
import {
  MOOD_LIST,
  MOOD_META,
  WEATHER_OPTIONS,
  type DiaryEntry,
  type MediaAttachment,
  type MoodType,
  type WeatherType,
} from '../types/diary';
import { formatCardDate } from '../utils/dateFormat';
import { processSelectedMediaFiles } from '../utils/mediaPicker';
import { deleteMediaFiles } from '../utils/mediaStorage';
import { MediaItemView } from './MediaItemView';
import { TagPicker } from './TagPicker';

interface EntryDetailModalProps {
  entry: DiaryEntry;
  onClose: () => void;
  onUpdate: (updated: DiaryEntry) => void;
  onDelete: (id: string) => void;
}

export function EntryDetailModal({
  entry,
  onClose,
  onUpdate,
  onDelete,
}: EntryDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [content, setContent] = useState(entry.content);
  const [mood, setMood] = useState<MoodType>(entry.mood);
  const [weather, setWeather] = useState<WeatherType | undefined>(entry.weather);
  const [tags, setTags] = useState<string[]>(entry.tags);
  const [media, setMedia] = useState<MediaAttachment[]>(entry.media ?? []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { day, monthYear, weekday, time } = formatCardDate(entry.createdAt);
  const moodMeta = MOOD_META[mood];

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

  const handleSave = () => {
    if (!content.trim() && media.length === 0) return;
    onUpdate({
      ...entry,
      title: title.trim(),
      content: content.trim(),
      mood,
      weather,
      tags,
      media: media.length > 0 ? media : undefined,
      updatedAt: new Date().toISOString(),
    });
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      {/* Backdrop (no heavy blur for 60fps mobile performance) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 will-change-[opacity]"
      />

      {/* GPU-accelerated Modal Container */}
      <motion.div
        initial={{ opacity: 0, y: 36, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col w-full h-full sm:h-auto sm:max-h-[88vh] sm:max-w-xl md:max-w-2xl sm:rounded-[32px] overflow-hidden will-change-transform"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 24px 60px -15px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Top Action Bar */}
        <div
          className="flex items-center justify-between px-5 pt-5 pb-3"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div className="flex items-baseline gap-2">
            <span
              className="font-editorial text-2xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {day}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {monthYear} · {weekday} {time}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isEditing ? (
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={handleSave}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Check className="w-3.5 h-3.5" />
                保存
              </motion.button>
            ) : (
              <>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsEditing(true)}
                  className="p-2 rounded-full transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-label="编辑"
                >
                  <Pencil className="w-4 h-4" />
                </motion.button>

                <AnimatePresence mode="wait">
                  {confirmDelete ? (
                    <motion.button
                      key="confirm-del"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => onDelete(entry.id)}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-red-500 text-white"
                    >
                      确认删除
                    </motion.button>
                  ) : (
                    <motion.button
                      key="del-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setConfirmDelete(true)}
                      className="p-2 rounded-full transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </>
            )}

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 rounded-full"
              style={{
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-primary)',
              }}
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 no-scrollbar">
          {isEditing ? (
            <div className="space-y-4">
              {/* Mood picker */}
              <div className="flex flex-wrap gap-2">
                {MOOD_LIST.map((item) => {
                  const active = item.id === mood;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMood(item.id)}
                      className="px-3 py-1 rounded-full text-xs font-medium transition-all"
                      style={{
                        backgroundColor: active
                          ? item.badgeBg
                          : 'var(--bg-muted)',
                        color: active ? item.badgeText : 'var(--text-secondary)',
                        border: active
                          ? `1px solid ${item.dotColor}`
                          : '1px solid transparent',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Weather picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  天气
                </span>
                {WEATHER_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeather(weather === w ? undefined : w)}
                    className="px-2.5 py-0.5 rounded-full text-xs transition-colors"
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

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给今天起个标题（可选）"
                className="w-full bg-transparent font-editorial text-xl font-semibold outline-none pb-2"
                style={{
                  color: 'var(--text-primary)',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              />

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
                placeholder="写下此刻的想法..."
                className="w-full bg-transparent text-[15px] leading-relaxed outline-none resize-none"
                style={{ color: 'var(--text-primary)' }}
              />

              {/* Edit Media Attachments */}
              <div className="space-y-3 pt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  添加图片 / 视频
                </button>

                {media.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="relative aspect-square rounded-2xl overflow-hidden"
                      >
                        <MediaItemView
                          attachment={item}
                          mode="thumbnail"
                          className="w-full h-full"
                        />
                        <button
                          type="button"
                          onClick={() => removeMedia(item.id)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                          aria-label="移除媒体"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Edit Tags */}
              <div
                className="pt-3"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                <p
                  className="text-[11px] font-medium mb-2 tracking-wider"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  标签
                </p>
                <TagPicker selectedTags={tags} onChange={setTags} />
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: moodMeta.badgeBg,
                    color: moodMeta.badgeText,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: moodMeta.dotColor }}
                  />
                  {moodMeta.label}
                </span>
                {entry.weather && (
                  <span
                    className="text-xs px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {entry.weather}
                  </span>
                )}
              </div>

              {entry.title && (
                <h2
                  className="font-editorial text-2xl font-semibold leading-snug mb-4"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {entry.title}
                </h2>
              )}

              <p
                className="text-[15.5px] leading-[1.85] whitespace-pre-line"
                style={{ color: 'var(--text-primary)' }}
              >
                {entry.content}
              </p>

              {entry.media && entry.media.length > 0 && (
                <div className="mt-6 space-y-3">
                  {entry.media.map((item) => (
                    <MediaItemView
                      key={item.id}
                      attachment={item}
                      mode="full"
                    />
                  ))}
                </div>
              )}

              {entry.tags.length > 0 && (
                <div
                  className="flex flex-wrap gap-2 mt-8 pt-4"
                  style={{ borderTop: '1px solid var(--border-hairline)' }}
                >
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

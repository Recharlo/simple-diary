import { motion } from 'framer-motion';
import { MOOD_META, type DiaryEntry } from '../types/diary';
import { formatCardDate } from '../utils/dateFormat';
import { MediaItemView } from './MediaItemView';

interface DiaryCardProps {
  entry: DiaryEntry;
  index: number;
  onSelect: (entry: DiaryEntry) => void;
}

export function DiaryCard({ entry, index, onSelect }: DiaryCardProps) {
  const { day, weekday, time } = formatCardDate(entry.createdAt);
  const mood = MOOD_META[entry.mood];

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        opacity: { duration: 0.22, delay: Math.min(index * 0.03, 0.18) },
        y: { duration: 0.26, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.03, 0.18) },
      }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(entry)}
      className="group relative cursor-pointer rounded-3xl p-5 transition-shadow duration-200 will-change-transform"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-hairline)',
        boxShadow: '0 4px 20px -8px rgba(28, 25, 23, 0.06)',
      }}
    >
      <div className="flex items-start gap-4">
        {/* Left Date Column */}
        <div className="flex flex-col items-center pt-0.5 min-w-[44px]">
          <span
            className="font-editorial text-2xl font-semibold leading-none tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {day}
          </span>
          <span
            className="mt-1.5 text-[11px] font-medium tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            {weekday}
          </span>
        </div>

        {/* Hairline Divider */}
        <div
          className="w-px self-stretch my-0.5"
          style={{ backgroundColor: 'var(--border-hairline)' }}
        />

        {/* Right Content Column */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  backgroundColor: mood.badgeBg,
                  color: mood.badgeText,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: mood.dotColor }}
                />
                {mood.label}
              </span>
              {entry.weather && (
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  · {entry.weather}
                </span>
              )}
            </div>
            <span
              className="text-[11px] tabular-nums"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {time}
            </span>
          </div>

          {entry.title && (
            <h3
              className="font-editorial text-[17px] font-semibold leading-snug mb-1.5 line-clamp-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {entry.title}
            </h3>
          )}

          <p
            className="text-[14px] leading-relaxed line-clamp-3 whitespace-pre-line"
            style={{ color: 'var(--text-secondary)' }}
          >
            {entry.content}
          </p>

          {entry.media && entry.media.length > 0 && (
            <div
              className={`mt-3 grid gap-1.5 ${
                entry.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {entry.media.slice(0, 2).map((item, idx) => (
                <div
                  key={item.id}
                  className="relative h-28 rounded-2xl overflow-hidden"
                >
                  <MediaItemView
                    attachment={item}
                    mode="thumbnail"
                    className="w-full h-full"
                  />
                  {idx === 1 && entry.media && entry.media.length > 2 && (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-xs font-medium">
                      +{entry.media.length - 2}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {entry.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] px-2 py-0.5 rounded-md"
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
      </div>
    </motion.article>
  );
}

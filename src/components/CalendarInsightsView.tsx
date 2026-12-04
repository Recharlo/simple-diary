import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MOOD_LIST, MOOD_META, type DiaryEntry } from '../types/diary';
import { isSameDay } from '../utils/dateFormat';

interface CalendarInsightsViewProps {
  entries: DiaryEntry[];
  onSelectEntry: (entry: DiaryEntry) => void;
}

const WEEKDAY_HEADERS = ['日', '一', '二', '三', '四', '五', '六'];

export function CalendarInsightsView({
  entries,
  onSelectEntry,
}: CalendarInsightsViewProps) {
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [year, month]);

  const dayEntries = useMemo(() => {
    if (!selectedDate) return [];
    return entries.filter((e) => isSameDay(new Date(e.createdAt), selectedDate));
  }, [entries, selectedDate]);

  const moodStats = useMemo(() => {
    const total = entries.length || 1;
    return MOOD_LIST.map((m) => {
      const count = entries.filter((e) => e.mood === m.id).length;
      return { ...m, count, percent: Math.round((count / total) * 100) };
    }).filter((m) => m.count > 0);
  }, [entries]);

  const shiftMonth = (delta: number) => {
    setCursor(new Date(year, month + delta, 1));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      className="space-y-5 pb-28 md:pb-10"
    >
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          className="rounded-3xl p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            累计日记
          </p>
          <p
            className="font-editorial text-3xl font-semibold mt-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {entries.length}
            <span className="text-xs font-normal ml-1">篇</span>
          </p>
        </div>
        <div
          className="rounded-3xl p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            总字数
          </p>
          <p
            className="font-editorial text-3xl font-semibold mt-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {entries.reduce((sum, e) => sum + e.content.length, 0)}
            <span className="text-xs font-normal ml-1">字</span>
          </p>
        </div>
      </div>

      {/* Desktop 2-Column Split: Calendar + Day Details / Mood Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Card */}
        <div
          className="lg:col-span-7 rounded-3xl p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
          }}
        >
        <div className="flex items-center justify-between mb-4">
          <h3
            className="font-editorial text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {year}年 {month + 1}月
          </h3>
          <div className="flex items-center gap-1">
            <button
              onClick={() => shiftMonth(-1)}
              className="p-1.5 rounded-full"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="上个月"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => shiftMonth(1)}
              className="p-1.5 rounded-full"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="下个月"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center mb-2">
          {WEEKDAY_HEADERS.map((w) => (
            <span
              key={w}
              className="text-[11px] py-1"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5 text-center">
          {calendarDays.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} />;
            const matched = entries.filter((e) =>
              isSameDay(new Date(e.createdAt), date)
            );
            const isSelected = selectedDate && isSameDay(selectedDate, date);
            const isToday = isSameDay(new Date(), date);

            return (
              <motion.button
                key={date.toISOString()}
                whileTap={{ scale: 0.88 }}
                onClick={() => setSelectedDate(date)}
                className="relative flex flex-col items-center justify-center h-10 rounded-2xl text-xs font-medium transition-colors"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--text-primary)'
                    : 'transparent',
                  color: isSelected
                    ? 'var(--bg-surface)'
                    : isToday
                    ? 'var(--accent)'
                    : 'var(--text-primary)',
                }}
              >
                <span>{date.getDate()}</span>
                {matched.length > 0 && (
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-0.5"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--bg-surface)'
                        : MOOD_META[matched[0].mood].dotColor,
                    }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

        {/* Right Column on Desktop: Selected Day Entries + Mood Distribution */}
        <div className="lg:col-span-5 space-y-5">
          {/* Selected Day Entries */}
          {selectedDate && (
        <div className="space-y-2.5">
          <p
            className="text-xs px-1"
            style={{ color: 'var(--text-tertiary)' }}
          >
            {selectedDate.getMonth() + 1}月{selectedDate.getDate()}日 的记录
          </p>
          {dayEntries.length === 0 ? (
            <div
              className="rounded-2xl p-4 text-center text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-tertiary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              这一天还没有写下日记
            </div>
          ) : (
            dayEntries.map((entry) => (
              <motion.button
                key={entry.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectEntry(entry)}
                className="w-full text-left rounded-2xl p-4 flex items-center justify-between"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="min-w-0 pr-3">
                  <p
                    className="font-editorial text-sm font-semibold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {entry.title || '无题'}
                  </p>
                  <p
                    className="text-xs truncate mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {entry.content}
                  </p>
                </div>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: MOOD_META[entry.mood].dotColor }}
                />
              </motion.button>
            ))
          )}
        </div>
      )}

      {/* Mood Distribution */}
      {moodStats.length > 0 && (
        <div
          className="rounded-3xl p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <p
            className="text-xs font-medium mb-3"
            style={{ color: 'var(--text-tertiary)' }}
          >
            心境分布
          </p>
          <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5 mb-3">
            {moodStats.map((m) => (
              <div
                key={m.id}
                style={{
                  width: `${m.percent}%`,
                  backgroundColor: m.dotColor,
                }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {moodStats.map((m) => (
              <div key={m.id} className="flex items-center gap-1.5 text-xs">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: m.dotColor }}
                />
                <span style={{ color: 'var(--text-secondary)' }}>
                  {m.label} {m.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
        </div>
      </div>
    </motion.div>
  );
}

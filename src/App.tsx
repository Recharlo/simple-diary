import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { MOOD_LIST, type DiaryEntry, type MoodType } from './types/diary';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  deleteCloudEntry,
  fetchCloudEntries,
  upsertCloudEntry,
} from './data/cloudEntries';
import {
  fetchRemoteEntries,
  loadEntries,
  loadTheme,
  pushRemoteEntries,
  saveEntries,
  saveTheme,
} from './data/seedEntries';
import { formatMonthGroupKey, getGreeting } from './utils/dateFormat';
import { deleteMediaFiles } from './utils/mediaStorage';
import { AuthScreen } from './components/AuthScreen';
import { DiaryCard } from './components/DiaryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { ComposeSheet } from './components/ComposeSheet';
import { CalendarInsightsView } from './components/CalendarInsightsView';

type ActiveTab = 'timeline' | 'calendar';

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [entries, setEntries] = useState<DiaryEntry[]>(() =>
    isSupabaseConfigured ? [] : loadEntries()
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodType | 'all'>('all');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      saveEntries(entries);
    }
  }, [entries]);

  // Listen to Supabase Auth session when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Cloud sync (Supabase) or Local sync (Vite dev middleware)
  useEffect(() => {
    let mounted = true;

    if (isSupabaseConfigured) {
      if (!user) {
        setEntries([]);
        return;
      }

      const loadCloud = async () => {
        try {
          const cloudData = await fetchCloudEntries(user.id);
          if (mounted) setEntries(cloudData);
        } catch {
          // Ignore transient fetch errors
        }
      };

      void loadCloud();

      const interval = setInterval(() => {
        void loadCloud();
      }, 6000);

      const handleVisibility = () => {
        if (document.visibilityState === 'visible') {
          void loadCloud();
        }
      };
      document.addEventListener('visibilitychange', handleVisibility);

      return () => {
        mounted = false;
        clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }

    const syncFromServer = async (isInitial = false) => {
      const remote = await fetchRemoteEntries();
      if (!mounted) return;
      if (remote === null) {
        if (isInitial) {
          void pushRemoteEntries(entries);
        }
        return;
      }
      setEntries((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(remote)) return prev;
        return remote;
      });
    };

    void syncFromServer(true);

    const interval = setInterval(() => {
      void syncFromServer(false);
    }, 4000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncFromServer(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mounted = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#111110' : '#FAF8F5');
    }
  }, [theme]);

  const showToast = (msg: string, duration = 2200) => {
    setToast(msg);
    setTimeout(() => setToast(null), duration);
  };

  const filteredEntries = useMemo(() => {
    return entries
      .filter((entry) => {
        if (moodFilter !== 'all' && entry.mood !== moodFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          entry.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [entries, moodFilter, searchQuery]);

  const groupedEntries = useMemo(() => {
    const groups: { key: string; items: DiaryEntry[] }[] = [];
    for (const entry of filteredEntries) {
      const key = formatMonthGroupKey(entry.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.items.push(entry);
      } else {
        groups.push({ key, items: [entry] });
      }
    }
    return groups;
  }, [filteredEntries]);

  const handleCreate = async (newEntry: DiaryEntry) => {
    if (!isSupabaseConfigured) {
      showToast('云端未配置：请在 Vercel 设置 Supabase 环境变量后重新部署', 7000);
      return;
    }
    if (!user) {
      showToast('登录状态已失效，请重新登录后保存', 6000);
      return;
    }

    setEntries((prev) => {
      const next = [newEntry, ...prev];
      return next;
    });

    try {
      await upsertCloudEntry(newEntry, user.id);
      setIsComposing(false);
      showToast('已保存到云端');
    } catch (err) {
      setEntries((prev) => prev.filter((entry) => entry.id !== newEntry.id));
      showToast(`云端保存失败：${getErrorMessage(err, '保存失败')}`, 8000);
    }
  };

  const handleUpdate = async (updated: DiaryEntry) => {
    setEntries((prev) => {
      const next = prev.map((item) => (item.id === updated.id ? updated : item));
      if (!isSupabaseConfigured) void pushRemoteEntries(next);
      return next;
    });
    setSelectedEntry(updated);

    if (isSupabaseConfigured && user) {
      try {
        await upsertCloudEntry(updated, user.id);
        showToast('已更新到云端');
      } catch (err) {
        showToast(`云端更新失败：${getErrorMessage(err, '更新失败')}`, 6000);
      }
    } else {
      showToast('已更新日记');
    }
  };

  const handleDelete = async (id: string) => {
    const target = entries.find((item) => item.id === id);
    if (target?.media && target.media.length > 0) {
      void deleteMediaFiles(target.media.map((m) => m.path ?? m.id));
    }
    setEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (!isSupabaseConfigured) void pushRemoteEntries(next);
      return next;
    });
    setSelectedEntry(null);

    if (isSupabaseConfigured) {
      try {
        await deleteCloudEntry(id);
        showToast('已删除');
      } catch (err) {
        showToast(`云端删除失败：${getErrorMessage(err, '删除失败')}`, 6000);
      }
    } else {
      showToast('已删除');
    }
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setSelectedEntry(null);
      setIsComposing(false);
    }
  };

  if (!authReady) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center text-xs"
        style={{
          backgroundColor: 'var(--bg-app)',
          color: 'var(--text-tertiary)',
        }}
      >
        正在加载...
      </div>
    );
  }

  if (isSupabaseConfigured && !user) {
    return <AuthScreen />;
  }

  return (
    <div
      className="min-h-screen w-full transition-colors duration-300 flex flex-col md:flex-row"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      {/* Desktop Full-Screen Left Sidebar */}
      <aside
        className="hidden md:flex md:flex-col md:w-72 lg:w-80 md:shrink-0 md:sticky md:top-0 md:h-screen px-7 py-8 justify-between"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-hairline)',
        }}
      >
        <div className="space-y-8">
          {/* Brand & Theme */}
          <div className="flex items-start justify-between">
            <div>
              <p
                className="text-[11px] font-medium tracking-[0.16em] uppercase"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {getGreeting()} · Moments
              </p>
              <h1
                className="font-editorial text-3xl font-semibold tracking-tight mt-1"
                style={{ color: 'var(--text-primary)' }}
              >
                素记
              </h1>
            </div>

            <motion.button
              whileTap={{ scale: 0.9, rotate: 18 }}
              onClick={() =>
                setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              className="p-2.5 rounded-full transition-colors"
              style={{
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-secondary)',
              }}
              aria-label="切换主题"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </motion.button>
          </div>

          {/* Primary Compose CTA */}
          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsComposing(true)}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-medium text-white"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 10px 24px -8px rgba(217, 119, 87, 0.5)',
            }}
          >
            <Plus className="w-4 h-4" />
            记下此刻
          </motion.button>

          {/* Desktop Navigation */}
          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveTab('timeline')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-colors"
              style={{
                backgroundColor:
                  activeTab === 'timeline' ? 'var(--bg-muted)' : 'transparent',
                color:
                  activeTab === 'timeline'
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              <BookOpen className="w-4 h-4" />
              时间轴
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-colors"
              style={{
                backgroundColor:
                  activeTab === 'calendar' ? 'var(--bg-muted)' : 'transparent',
                color:
                  activeTab === 'calendar'
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              <CalendarDays className="w-4 h-4" />
              回顾与统计
            </button>
          </nav>

          {/* Desktop Search & Mood Filter */}
          {activeTab === 'timeline' && (
            <div className="space-y-3 pt-2">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-tertiary)' }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索标题、正文或 #标签..."
                  className="w-full pl-9 pr-8 py-2.5 rounded-2xl text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    color: 'var(--text-primary)',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-tertiary)' }}
                    aria-label="清空搜索"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setMoodFilter('all')}
                  className="px-3 py-1 rounded-full text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      moodFilter === 'all'
                        ? 'var(--text-primary)'
                        : 'var(--bg-muted)',
                    color:
                      moodFilter === 'all'
                        ? 'var(--bg-surface)'
                        : 'var(--text-secondary)',
                  }}
                >
                  全部
                </button>
                {MOOD_LIST.map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      setMoodFilter(moodFilter === m.id ? 'all' : m.id)
                    }
                    className="px-3 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5 transition-colors"
                    style={{
                      backgroundColor:
                        moodFilter === m.id ? m.badgeBg : 'var(--bg-muted)',
                      color:
                        moodFilter === m.id
                          ? m.badgeText
                          : 'var(--text-secondary)',
                      border:
                        moodFilter === m.id
                          ? `1px solid ${m.dotColor}`
                          : '1px solid transparent',
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: m.dotColor }}
                    />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            共 {entries.length} 篇记录 ·{' '}
            {isSupabaseConfigured ? '云端已同步' : '本地同步模式'}
          </p>
          {isSupabaseConfigured && user && (
            <div className="flex items-center justify-between pt-1">
              <span
                className="text-[11px] truncate max-w-[160px]"
                style={{ color: 'var(--text-secondary)' }}
                title={user.email ?? ''}
              >
                {user.email}
              </span>
              <button
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg transition-colors"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  color: 'var(--text-secondary)',
                }}
                title="退出登录"
              >
                <LogOut className="w-3 h-3" />
                退出
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Responsive Workspace (Full-screen on Desktop & Edge-to-Edge on Mobile) */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Mobile Top Sticky Header */}
        <header
          className="md:hidden sticky top-0 z-30 px-5 pt-6 pb-3.5 backdrop-blur-md"
          style={{
            backgroundColor:
              theme === 'dark'
                ? 'rgba(17, 17, 16, 0.86)'
                : 'rgba(250, 248, 245, 0.86)',
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p
                className="text-[11px] font-medium tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {getGreeting()} · Moments
              </p>
              <h1
                className="font-editorial text-2xl font-semibold tracking-tight mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                素记
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'timeline' && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    setShowSearch((prev) => !prev);
                    if (showSearch) {
                      setSearchQuery('');
                      setMoodFilter('all');
                    }
                  }}
                  className="p-2.5 rounded-full transition-colors"
                  style={{
                    backgroundColor: showSearch
                      ? 'var(--text-primary)'
                      : 'var(--bg-surface)',
                    color: showSearch
                      ? 'var(--bg-surface)'
                      : 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                  aria-label="搜索与筛选"
                >
                  {showSearch ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </motion.button>
              )}

              <motion.button
                whileTap={{ scale: 0.9, rotate: 18 }}
                onClick={() =>
                  setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                }
                className="p-2.5 rounded-full transition-colors"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
                aria-label="切换主题"
              >
                {theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </motion.button>

              {isSupabaseConfigured && user && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSignOut}
                  className="p-2.5 rounded-full transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                  aria-label="退出登录"
                >
                  <LogOut className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>

          {/* Mobile Collapsible Search & Mood Filter */}
          <AnimatePresence>
            {showSearch && activeTab === 'timeline' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="pt-3.5 space-y-2.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索标题、正文或 #标签..."
                    className="w-full px-4 py-2.5 rounded-2xl text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  />
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    <button
                      onClick={() => setMoodFilter('all')}
                      className="px-3 py-1 rounded-full text-[11px] font-medium shrink-0 transition-colors"
                      style={{
                        backgroundColor:
                          moodFilter === 'all'
                            ? 'var(--text-primary)'
                            : 'var(--bg-surface)',
                        color:
                          moodFilter === 'all'
                            ? 'var(--bg-surface)'
                            : 'var(--text-secondary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      全部
                    </button>
                    {MOOD_LIST.map((m) => (
                      <button
                        key={m.id}
                        onClick={() =>
                          setMoodFilter(moodFilter === m.id ? 'all' : m.id)
                        }
                        className="px-3 py-1 rounded-full text-[11px] font-medium shrink-0 flex items-center gap-1.5 transition-colors"
                        style={{
                          backgroundColor:
                            moodFilter === m.id
                              ? m.badgeBg
                              : 'var(--bg-surface)',
                          color:
                            moodFilter === m.id
                              ? m.badgeText
                              : 'var(--text-secondary)',
                          border:
                            moodFilter === m.id
                              ? `1px solid ${m.dotColor}`
                              : '1px solid var(--border-hairline)',
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: m.dotColor }}
                        />
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full px-5 md:px-10 lg:px-12 pt-2 md:pt-8">
          <AnimatePresence mode="wait">
              {activeTab === 'timeline' ? (
                <motion.div
                  key="timeline-tab"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-8 pb-28 md:pb-12"
                >
                  {groupedEntries.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-3xl p-10 text-center mt-8 max-w-md mx-auto"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <p
                        className="font-editorial text-base mb-1"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        这里还空着一页
                      </p>
                      <p
                        className="text-xs"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        点击「记下此刻」，写下今天的第一段思绪
                      </p>
                    </motion.div>
                  ) : (
                    groupedEntries.map((group) => (
                      <section key={group.key} className="space-y-4">
                        <div className="flex items-center gap-3 px-1">
                          <span
                            className="text-[11px] font-medium tracking-widest"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {group.key}
                          </span>
                          <div
                            className="h-px flex-1"
                            style={{ backgroundColor: 'var(--border-hairline)' }}
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
                          <AnimatePresence>
                            {group.items.map((entry, idx) => (
                              <DiaryCard
                                key={entry.id}
                                entry={entry}
                                index={idx}
                                onSelect={setSelectedEntry}
                              />
                            ))}
                          </AnimatePresence>
                        </div>
                      </section>
                    ))
                  )}
                </motion.div>
              ) : (
                <CalendarInsightsView
                  key="calendar-tab"
                  entries={entries}
                  onSelectEntry={setSelectedEntry}
                />
              )}
            </AnimatePresence>

            {/* Detail Modal */}
            <AnimatePresence>
              {selectedEntry && (
                <EntryDetailModal
                  entry={selectedEntry}
                  onClose={() => setSelectedEntry(null)}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              )}
            </AnimatePresence>
        </main>

        {/* Mobile Bottom Floating Dock + Compose FAB */}
        <div className="md:hidden fixed bottom-5 left-0 right-0 z-30 flex items-center justify-between px-6 pointer-events-none">
          <div
            className="pointer-events-auto flex items-center p-1.5 rounded-full backdrop-blur-md"
            style={{
              backgroundColor:
                theme === 'dark'
                  ? 'rgba(27, 27, 25, 0.9)'
                  : 'rgba(255, 255, 255, 0.9)',
              border: '1px solid var(--border-hairline)',
              boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.14)',
            }}
          >
            <button
              onClick={() => setActiveTab('timeline')}
              className="relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-colors"
              style={{
                color:
                  activeTab === 'timeline'
                    ? 'var(--bg-surface)'
                    : 'var(--text-secondary)',
              }}
            >
              {activeTab === 'timeline' && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: 'var(--text-primary)' }}
                />
              )}
              <BookOpen className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">时间轴</span>
            </button>

            <button
              onClick={() => setActiveTab('calendar')}
              className="relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-colors"
              style={{
                color:
                  activeTab === 'calendar'
                    ? 'var(--bg-surface)'
                    : 'var(--text-secondary)',
              }}
            >
              {activeTab === 'calendar' && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: 'var(--text-primary)' }}
                />
              )}
              <CalendarDays className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">回顾</span>
            </button>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            onClick={() => setIsComposing(true)}
            className="pointer-events-auto flex items-center justify-center w-14 h-14 rounded-full text-white"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 12px 28px -6px rgba(217, 119, 87, 0.55)',
            }}
            aria-label="写新日记"
          >
            <Plus className="w-6 h-6" />
          </motion.button>
        </div>

        {/* Compose Bottom Sheet / Desktop Modal */}
        <AnimatePresence>
          {isComposing && (
            <ComposeSheet
              onClose={() => setIsComposing(false)}
              onSave={handleCreate}
            />
          )}
        </AnimatePresence>

        {/* Subtle Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-medium shadow-lg"
              style={{
                backgroundColor: 'var(--text-primary)',
                color: 'var(--bg-surface)',
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;

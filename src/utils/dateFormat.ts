const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function formatCardDate(iso: string): {
  day: string;
  monthYear: string;
  weekday: string;
  time: string;
} {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  const weekday = WEEKDAYS[d.getDay()];
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');

  return {
    day,
    monthYear: `${year}年${month}月`,
    weekday,
    time: `${hours}:${mins}`,
  };
}

export function formatMonthGroupKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()} · ${String(d.getMonth() + 1).padStart(2, '0')}月`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 11) return '早安';
  if (hour < 14) return '午安';
  if (hour < 18) return '下午好';
  return '晚安';
}

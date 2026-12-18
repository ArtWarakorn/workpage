// ธีมเก็บใน cookie (ไม่ใช่ฐานข้อมูล) server จึงใส่ data-theme ได้ตั้งแต่ HTML แรก หน้าไม่กะพริบ
export const THEME_COOKIE = 'theme';
export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

export const toTheme = (value: string | undefined): Theme => (value === 'light' ? 'light' : 'dark');

/** สีแถบสถานะของ browser บนมือถือ ให้ตรงกับ header (bg-sunken) */
export const THEME_COLOR: Record<Theme, string> = { dark: '#232323', light: '#e9e9e9' };

/** ฝั่ง browser: เปลี่ยนธีมทันทีและจำไว้ 1 ปี */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  const secure = location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax${secure}`;
}

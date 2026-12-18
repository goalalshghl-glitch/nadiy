export type Theme = 'dark' | 'light'

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#171D1B' : '#F3F5F2')
  try { localStorage.setItem('nadiy-theme', t) } catch { /* التخزين غير متاح */ }
}

export function initialTheme(): Theme {
  try { return localStorage.getItem('nadiy-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
}

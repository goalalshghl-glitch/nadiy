// فحص إمكانية الوصول (axe-core) لكل الصفحات الرئيسية بالوضعين الداكن والفاتح
import { chromium } from 'playwright-core'
import { readFileSync } from 'fs'
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await p.goto('http://localhost:4173/')
const i = p.locator('input'); await i.nth(0).fill('علي'); await i.nth(1).fill('10'); await i.nth(2).fill('6'); await i.nth(3).fill('1996')
await p.getByRole('button', { name: 'ذكر' }).click(); await i.nth(4).fill('180'); await i.nth(5).fill('80')
await p.getByRole('button', { name: 'التالي' }).click(); await p.getByRole('button', { name: 'التالي' }).click()
await p.getByRole('button', { name: 'بناء العضلات' }).click(); await p.getByRole('button', { name: 'ابدأ' }).click()
await p.getByText('هدفك الحالي').waitFor()
let total = 0
for (const theme of ['dark', 'light']) {
  await p.evaluate((t) => document.documentElement.dataset.theme = t, theme)
  for (const route of ['/', '/train', '/train/library', '/train/ex/bb_squat', '/nutrition', '/progress', '/profile', '/settings', '/coach']) {
    await p.goto('http://localhost:4173/#' + route); await p.waitForTimeout(700)
    await p.evaluate((t) => document.documentElement.dataset.theme = t, theme)
    await p.addScriptTag({ content: axe })
    const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 2).map((x) => x.target.join(' ') + ' ' + (x.any[0]?.message ?? '')) })))
    const serious = r.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    total += serious.length
    if (serious.length) console.log(theme, route, JSON.stringify(serious, null, 0))
  }
}
console.log('serious/critical violations:', total)
await b.close()

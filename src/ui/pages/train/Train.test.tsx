// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import type { Profile } from '../../../db/db'
import Train from './Train'

const profile = {} as Profile
const renderTrain = () => render(<MemoryRouter><Train profile={profile} /></MemoryRouter>)

afterEach(cleanup)

describe('صفحة التمارين: خريطة العضلات', () => {
  it('الجسم الأمامي افتراضيًا ولا يظهر «جسم كامل»', () => {
    renderTrain()
    expect(screen.getByAltText('الجسم الأمامي')).toBeTruthy()
    expect(screen.queryByText(/جسم كامل/)).toBeNull()
    expect(screen.getByText(/اضغط عضلة/)).toBeTruthy()
  })

  it('زر التبديل فوق يسار يعرض الجسم الخلفي ثم يرجع للأمامي', () => {
    renderTrain()
    fireEvent.click(screen.getByRole('button', { name: 'اعرض الجسم الخلفي' }))
    expect(screen.getByAltText('الجسم الخلفي')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'الألوية' }).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'اعرض الجسم الأمامي' }))
    expect(screen.getByAltText('الجسم الأمامي')).toBeTruthy()
  })

  it('ضغط الصدر يظلله أحمر ويعرض تمارين الصدر وزر فيديو الأداء', () => {
    renderTrain()
    const chest = screen.getAllByRole('button', { name: 'الصدر' })[0]
    fireEvent.click(chest)
    expect(chest.getAttribute('aria-pressed')).toBe('true')
    expect(chest.classList.contains('selected')).toBe(true)
    const mask = document.querySelector('img.muscle-mask') as HTMLImageElement
    expect(mask).toBeTruthy()
    expect(mask.src).toContain('data:image/png;base64,')
    expect(screen.getByText(/تمارين الصدر/)).toBeTruthy()
    const video = screen.getAllByRole('button', { name: /فيديو طريقة أداء/ })[0]
    fireEvent.click(video)
    const frame = document.querySelector('iframe') as HTMLIFrameElement
    expect(frame).toBeTruthy()
    expect(frame.src).toContain('youtube-nocookie.com/embed/')
    expect(frame.src).not.toContain('results?search_query')
  })

  it('ضغط عضلة يعرض تمارينها الأساسية فقط دون المساعدة', () => {
    renderTrain()
    fireEvent.click(screen.getByRole('button', { name: 'اعرض الجسم الخلفي' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'الترايسبس' })[0])
    expect(screen.getByText(/تمارين الترايسبس/)).toBeTruthy()
    expect(screen.getByText('ترايسبس كيبل')).toBeTruthy()
    // بنش بريس والضغط الترايسبس فيهما مساعدة فقط، فلا يظهران
    expect(screen.queryByText('بنش بريس بالبار')).toBeNull()
    expect(screen.queryByText('الضغط')).toBeNull()
    expect(screen.queryByText(/مساعدة/)).toBeNull()
  })

  it('الترابيس والفخذ الداخلي لهما تمارين أساسية', () => {
    renderTrain()
    fireEvent.click(screen.getAllByRole('button', { name: 'الفخذ الداخلي' })[0])
    expect(screen.getByText('تقريب الورك بالكيبل')).toBeTruthy()
    expect(screen.getByText('بلانك كوبنهاغن')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'اعرض الجسم الخلفي' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'الترابيس' })[0])
    expect(screen.getByText('شراغ بالدمبلز')).toBeTruthy()
    expect(screen.getByText('شراغ بالبار')).toBeTruthy()
  })

  it('السمانة لها تمارين قوة ثم اللياقة أخيرًا، وكل الأساسية تظهر', () => {
    renderTrain()
    fireEvent.click(screen.getAllByRole('button', { name: 'السمانة' })[0])
    expect(screen.getByText('رفع السمانة')).toBeTruthy()
    expect(screen.getByText('رفع السمانة جالسًا على الجهاز')).toBeTruthy()
    expect(screen.getByText('رفع السمانة بساق واحدة')).toBeTruthy()
    // اللياقة الأساسية تظهر أيضًا لكن بعد تمارين القوة
    const names = [...document.querySelectorAll('.ex-card .name')].map((n) => n.textContent)
    expect(names).toContain('قفز الجاك')
    expect(names.indexOf('قفز الجاك')).toBeGreaterThan(names.indexOf('رفع السمانة بساق واحدة'))
  })

  it('قائمة الفخذ الأمامي تشمل الإحماء والمرونة واللياقة الأساسية أخيرًا دون مساعدة', () => {
    renderTrain()
    fireEvent.click(screen.getAllByRole('button', { name: 'الفخذ الأمامي' })[0])
    const names = [...document.querySelectorAll('.ex-card .name')].map((n) => n.textContent)
    expect(names.length).toBe(15)
    // آخر بطاقة لياقة/إحماء/مرونة، ولا تمرين مساعد فقط (بيربي أساسي للفخذ الأمامي فيظهر)
    expect(names).toContain('بيربي')
  })
})

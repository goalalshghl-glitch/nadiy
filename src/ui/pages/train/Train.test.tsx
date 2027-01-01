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
    const video = screen.getAllByRole('link', { name: /فيديو طريقة أداء/ })[0] as HTMLAnchorElement
    expect(video.href).toContain('youtube.com/results?search_query=')
    expect(decodeURIComponent(video.href)).toContain('proper form')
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
})

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Onboarding from './Onboarding'

const signInWithGoogle = vi.hoisted(() => vi.fn())

vi.mock('../../auth/supabase', () => ({ googleReady: true, signInWithGoogle }))
vi.mock('../../auth/space', () => ({ GUEST: 'guest', currentSpace: () => 'guest' }))
vi.mock('../../db/repo', () => ({
  saveProfile: vi.fn(), addMeasurement: vi.fn(), setGoal: vi.fn(), today: () => '2027-01-01',
}))

const button = () => screen.getByRole('button', { name: /عندي حساب|نفتح Google/ }) as HTMLButtonElement

beforeEach(() => { signInWithGoogle.mockReset() })
afterEach(cleanup)

describe('شعار ناديي في الترحيب', () => {
  it('يظهر شعار ناديي نفسه بدل أيقونة الدمبل', () => {
    render(<Onboarding />)
    expect((screen.getByAltText('شعار ناديي') as HTMLImageElement).getAttribute('src')).toBe('icon-192.png')
  })
})

describe('زر الدخول بـGoogle في الترحيب', () => {
  it('يُعطَّل فور الضغط ويعرض «نفتح Google…» فلا تبدأ محاولة ثانية', () => {
    signInWithGoogle.mockReturnValue(new Promise(() => {})) // المتصفح في طريقه إلى Google
    render(<Onboarding />)
    fireEvent.click(button())
    expect(button().disabled).toBe(true)
    expect(button().textContent).toBe('نفتح Google…')
    fireEvent.click(button())
    expect(signInWithGoogle).toHaveBeenCalledTimes(1)
  })

  it('إذا فشل الدخول تظهر رسالة ويعود الزر لحالته', async () => {
    signInWithGoogle.mockRejectedValue(new Error('network'))
    render(<Onboarding />)
    fireEvent.click(button())
    expect(await screen.findByText(/ما قدرنا نفتح Google/)).toBeTruthy()
    expect(button().disabled).toBe(false)
    expect(button().textContent).toContain('عندي حساب')
  })

  it('إذا عاد المستخدم من صفحة Google دون دخول يعود الزر لحالته', () => {
    signInWithGoogle.mockReturnValue(new Promise(() => {}))
    render(<Onboarding />)
    fireEvent.click(button())
    expect(button().disabled).toBe(true)
    fireEvent(window, new Event('pageshow')) // الرجوع بزر الرجوع: الصفحة تعود من ذاكرة المتصفح
    expect(button().disabled).toBe(false)
    expect(button().textContent).toContain('عندي حساب')
  })
})

import { Component, type ReactNode } from 'react'
import * as repo from '../../db/repo'

// أي خطأ غير متوقع في صفحة لا يُسقط التطبيق كله ولا يمس البيانات المحفوظة.
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) { console.warn('NADIY page error', error) }
  render() {
    if (!this.state.error) return this.props.children
    const chunk = /Loading chunk|dynamically imported module|Failed to fetch/i.test(this.state.error.message)
    return (
      <div className="page" role="alert">
        <h1 className="page-title">صار خطأ في هذه الصفحة</h1>
        <p className="muted">{chunk ? 'تعذّر تحميل الصفحة — غالبًا بسبب تحديث جديد أو انقطاع الاتصال.' : 'بياناتك محفوظة ولم تتأثر.'}</p>
        <button className="btn btn-primary" onClick={() => location.reload()}>إعادة تحميل</button>
        <button className="btn btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(JSON.stringify(await repo.exportAll())) } catch { /* */ } }}>نسخ بياناتي احتياطيًا</button>
        <button className="btn btn-ghost" onClick={() => { this.setState({ error: null }); location.hash = '#/' }}>الرجوع للرئيسية</button>
      </div>
    )
  }
}

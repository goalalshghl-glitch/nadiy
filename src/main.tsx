import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import './design/app.css'
import App from './App'
import { boot } from './auth/supabase'

// IndexedDB غير متاح (تصفح خاص قديم أو قيود المتصفح) → رسالة واضحة بدل شاشة بيضاء
if (typeof indexedDB === 'undefined') {
  document.getElementById('root')!.innerHTML = '<div style="padding:24px;font-family:sans-serif;text-align:center">هذا المتصفح لا يسمح بحفظ البيانات محليًا. افتح ناديي في متصفح عادي (ليس وضع التصفح الخاص).</div>'
} else boot().then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
))

// طلب تخزين دائم كي لا يمسح المتصفح بيانات IndexedDB عند امتلاء المساحة (يُتجاهل إن رُفض)
try { navigator.storage?.persist?.().catch(() => null) } catch { /* غير مدعوم */ }

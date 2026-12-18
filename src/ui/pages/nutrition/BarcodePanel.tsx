import { useEffect, useRef, useState } from 'react'
import { Camera, ScanBarcode } from 'lucide-react'
import { cameraScanSupported, lookupBarcode } from '../../../nutrition/barcode'
import { Field, Note } from '../../components/ui'

type Detector = { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> }

export default function BarcodePanel(props: { onFound: (foodId: string) => void; onBack: () => void }) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [scan, setScan] = useState(false)
  const video = useRef<HTMLVideoElement>(null)

  const look = async (c: string) => {
    setBusy(true); setMsg(null)
    const r = await lookupBarcode(c)
    setBusy(false)
    if ('error' in r) setMsg(r.error)
    else props.onFound(r.foodId)
  }

  useEffect(() => {
    if (!scan) return
    let stream: MediaStream | null = null, stop = false
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!video.current) return
        video.current.srcObject = stream
        await video.current.play()
        const Det = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector
        const det = new Det({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
        while (!stop) {
          const found = await det.detect(video.current).catch(() => [])
          if (found[0]) { setScan(false); setCode(found[0].rawValue); look(found[0].rawValue); break }
          await new Promise((r) => setTimeout(r, 250))
        }
      } catch { setMsg('تعذّر فتح الكاميرا. اكتب الرقم يدويًا.'); setScan(false) }
    })()
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [scan])

  return (
    <div className="stack">
      {scan ? (
        <div className="scan-box"><video ref={video} playsInline muted /><i /></div>
      ) : cameraScanSupported() && (
        <button className="btn btn-primary" onClick={() => setScan(true)}><Camera size={18} /> مسح بالكاميرا</button>
      )}
      <Field label="أو اكتب رقم الباركود">
        <input className="input" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} aria-label="رقم الباركود" placeholder="مثال: 6281007…" />
      </Field>
      <button className="btn btn-ghost" disabled={busy || code.trim().length < 8} onClick={() => look(code)}><ScanBarcode size={16} /> {busy ? 'جارٍ البحث…' : 'بحث'}</button>
      {msg && <Note kind="warn">{msg}</Note>}
      <p className="faint">البيانات من Open Food Facts (قاعدة مفتوحة يحررها المستخدمون) وتُعلَّم «تقديري» — قارنها بالملصق. المنتج يُحفظ على جهازك ويعمل بعدها دون إنترنت.</p>
      <button className="btn btn-ghost" onClick={props.onBack}>رجوع</button>
    </div>
  )
}

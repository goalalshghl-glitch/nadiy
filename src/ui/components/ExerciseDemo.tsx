import { Suspense, lazy, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Exercise } from '../../workouts/library'
import { MUSCLE_AR } from '../../workouts/muscles'
import { glbDemoFor } from '../../workouts/glbDemos'
import { Sheet } from './ui'

// عرض الحركة من ملف الشخصية الجاهز nadiy-character.glb، يُحمَّل كسولًا
// عند فتحه فقط. تمرين بلا حركة مطابقة في الملف لا يظهر له زر أصلًا.
const GlbDemo = lazy(() => import('./GlbDemo'))

export default function ExerciseDemo({ e, block = false }: { e: Exercise; block?: boolean }) {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(true)
  if (!glbDemoFor(e.id)) return null

  return (
    <>
      <button
        type="button"
        className={`btn btn-ghost btn-sm${block ? ' btn-block' : ''}`}
        aria-label={`عرض حركة ${e.ar}`}
        style={block ? undefined : { flex: 'none' }}
        onClick={() => { setPlaying(true); setOpen(true) }}
      >
        <Play size={16} /> عرض الحركة
      </button>
      <Sheet open={open} title={`حركة: ${e.ar}`} onClose={() => setOpen(false)}>
        {open && (
          <div className="stack" style={{ gap: 10 }}>
            <div style={{ borderRadius: 12, background: '#fff', padding: 0, overflow: 'hidden' }}>
              <Suspense
                fallback={(
                  <div
                    role="img"
                    aria-label={`عرض حركة: ${e.ar}`}
                    style={{ minHeight: 240, display: 'grid', placeItems: 'center' }}
                    className="faint"
                  >
                    نجهّز العرض…
                  </div>
                )}
              >
                <GlbDemo e={e} playing={playing} />
              </Suspense>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="chip">العضلة: {e.primary.map((m) => MUSCLE_AR[m]).join('، ')}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPlaying((v) => !v)}>
                {playing ? <><Pause size={15} /> إيقاف</> : <><Play size={15} /> تشغيل</>}
              </button>
            </div>
            <ol className="ol">{e.steps.slice(0, 3).map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="faint" style={{ textAlign: 'center' }}>
              يشتغل دون إنترنت، وبدون مقدمات.
            </p>
          </div>
        )}
      </Sheet>
    </>
  )
}

import { useState } from 'react'
import { Play } from 'lucide-react'
import type { Exercise } from '../../workouts/library'
import { videoFor } from '../../workouts/videos'
import { Sheet } from './ui'

// زر «فيديو الأداء»: يفتح مشغّل يوتيوب مضمّنًا داخل التطبيق، مقصوصًا على أداء التمرين فقط
// (start/end بالثواني، صوت مكتوم) بلا مقدمة أو كلام، ويعيد المقطع تلقائيًا.
export default function ExerciseVideo({ e, block = false }: { e: Exercise; block?: boolean }) {
  const [open, setOpen] = useState(false)
  const clip = videoFor(e.id)
  if (!clip) return null
  const { videoId, start, end } = clip
  return (
    <>
      <button
        type="button"
        className={`btn btn-ghost btn-sm${block ? ' btn-block' : ''}`}
        aria-label={`فيديو طريقة أداء ${e.ar}`}
        style={block ? undefined : { flex: 'none' }}
        onClick={() => setOpen(true)}
      >
        <Play size={16} /> فيديو الأداء
      </button>
      <Sheet open={open} title={`فيديو أداء: ${e.ar}`} onClose={() => setOpen(false)}>
        {open && (
          <div className="stack" style={{ gap: 10 }}>
            <div style={{ aspectRatio: '16 / 9', width: '100%', borderRadius: 12, overflow: 'hidden', background: '#000' }}>
              <iframe
                title={`فيديو طريقة أداء ${e.ar}`}
                src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&start=${start}&end=${end}&loop=1&playlist=${videoId}&rel=0&playsinline=1`}
                style={{ width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <a
              href={`https://www.youtube.com/watch?v=${videoId}&t=${start}s`}
              target="_blank"
              rel="noreferrer"
              className="faint"
              style={{ textAlign: 'center' }}
            >
              فتح في يوتيوب
            </a>
          </div>
        )}
      </Sheet>
    </>
  )
}

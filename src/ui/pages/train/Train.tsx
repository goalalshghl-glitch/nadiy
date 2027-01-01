import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, History, Play } from 'lucide-react'
import type { Profile } from '../../../db/db'
import { EXERCISE_LIST, type Exercise } from '../../../workouts/library'
import { EQUIP_AR, MUSCLE_AR, type Muscle } from '../../../workouts/muscles'
import BodyMap, { type BodyView } from '../../components/BodyMap'
import MuscleMap from '../../components/MuscleMap'

// بطلب المالك (2027-01-01): صفحة التمارين صارت خريطة عضلات على صورة الجسم فقط؛
// أُزيلت من الواجهة بطاقة التمرين التالي وجدول أيام «جسم كامل» والمجموعات الأسبوعية.
// بيانات الخطط والجلسات والسجل لم تُحذف.
export default function Train(_props: { profile: Profile }) {
  const [view, setView] = useState<BodyView>('front')
  const [selected, setSelected] = useState<Muscle | null>(null)

  const exercises = useMemo(() => {
    if (!selected) return []
    const usable = EXERCISE_LIST.filter((e) => !['warmup', 'mobility', 'cardio'].includes(e.pattern))
    const primary = usable.filter((e) => e.primary.includes(selected))
    const secondary = usable.filter((e) => !e.primary.includes(selected) && e.secondary.includes(selected))
    return [...primary, ...secondary]
  }, [selected])

  return (
    <div className="page">
      <header className="row between">
        <h1 className="page-title">التمارين</h1>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/train/history" className="icon-btn" aria-label="سجل الجلسات"><History size={18} /></Link>
          <Link to="/train/library" className="icon-btn" aria-label="مكتبة التمارين"><BookOpen size={18} /></Link>
        </div>
      </header>

      <div className="train-layout">
        <BodyMap
          view={view}
          selected={selected}
          onView={(v) => { setView(v); setSelected(null) }}
          onSelect={setSelected}
        />

        <section className="stack" aria-live="polite">
          {!selected ? (
            <p className="muted" style={{ textAlign: 'center' }}>اضغط عضلة على الجسم وتطلع لك تمارينها وفيديوهات الأداء.</p>
          ) : (
            <>
              <div className="section-title">
                تمارين {MUSCLE_AR[selected]}
                <span className="faint"><span className="num">{exercises.length}</span> تمرين</span>
              </div>
              {exercises.length === 0 && <p className="muted">لا توجد تمارين لهذه العضلة في المكتبة بعد.</p>}
              {exercises.map((e) => <MuscleExerciseCard key={e.id} e={e} muscle={selected} />)}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function MuscleExerciseCard({ e, muscle }: { e: Exercise; muscle: Muscle }) {
  const videoUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.en} proper form`)}`
  return (
    <div className="ex-card">
      <Link to={`/train/ex/${e.id}`} className="row grow" style={{ gap: 12, textDecoration: 'none', color: 'inherit', minWidth: 0 }}>
        <span className="ex-thumb"><MuscleMap primary={e.primary} secondary={e.secondary} height={58} /></span>
        <span className="grow">
          <span className="name" style={{ display: 'block' }}>{e.ar}</span>
          <span className="sub" dir="ltr" style={{ display: 'block', textAlign: 'right' }}>{e.en}</span>
          <span className="sub" style={{ display: 'block', marginTop: 2 }}>
            {e.primary.includes(muscle) ? 'أساسية' : 'مساعدة'} · {e.equipment.map((x) => EQUIP_AR[x]).join(' + ')}
          </span>
        </span>
      </Link>
      <a
        href={videoUrl}
        target="_blank"
        rel="noreferrer"
        className="btn btn-ghost btn-sm"
        aria-label={`فيديو طريقة أداء ${e.ar}`}
        style={{ flex: 'none' }}
      >
        <Play size={16} /> فيديو الأداء
      </a>
    </div>
  )
}

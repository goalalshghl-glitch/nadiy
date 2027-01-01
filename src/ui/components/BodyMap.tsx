// خريطة عضلات تفاعلية على صورة الجسم التي أرسلها المالك (أمامي/خلفي، الأبيض شفاف).
// التظليل الأحمر قناع نقطي مولّد من تقسيم الصورة نفسها (bodyMasks.ts) محاذٍ لها بكسلًا ببكسل،
// ومسارات SVG (bodyPaths.ts) لمناطق الضغط فقط ولا تُلوَّن.
import { MUSCLE_AR, type Muscle } from '../../workouts/muscles'
import { BODY_BACK as backImg, BODY_FRONT as frontImg } from '../../assets/bodyImages'
import { BACK_PATHS, FRONT_PATHS } from './bodyPaths'
import { BACK_MASKS, FRONT_MASKS } from './bodyMasks'

export type BodyView = 'front' | 'back'

export default function BodyMap(props: {
  view: BodyView
  selected: Muscle | null
  onView: (v: BodyView) => void
  onSelect: (m: Muscle) => void
}) {
  const paths = props.view === 'front' ? FRONT_PATHS : BACK_PATHS
  const mask = props.selected ? (props.view === 'front' ? FRONT_MASKS : BACK_MASKS)[props.selected] : undefined
  const other: BodyView = props.view === 'front' ? 'back' : 'front'
  return (
    <div className="body-map">
      <img src={props.view === 'front' ? frontImg : backImg} alt={props.view === 'front' ? 'الجسم الأمامي' : 'الجسم الخلفي'} draggable={false} />
      {mask && (
        <img
          className="muscle-mask"
          src={mask.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ left: `${(mask.x / 400) * 100}%`, top: `${(mask.y / 1024) * 100}%`, width: `${(mask.w / 400) * 100}%` }}
        />
      )}
      <svg viewBox="0 0 400 1024" preserveAspectRatio="none" aria-label="خريطة العضلات">
        {(Object.entries(paths) as [Muscle, string][]).map(([m, d]) => (
          <path
            key={m}
            d={d}
            role="button"
            tabIndex={0}
            aria-label={MUSCLE_AR[m]}
            aria-pressed={props.selected === m}
            className={'muscle-poly' + (props.selected === m ? ' selected' : '')}
            onClick={() => props.onSelect(m)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onSelect(m) } }}
          />
        ))}
      </svg>
      <button
        type="button"
        className="body-map-toggle"
        aria-label={other === 'back' ? 'اعرض الجسم الخلفي' : 'اعرض الجسم الأمامي'}
        onClick={() => props.onView(other)}
      >
        {other === 'back' ? 'الخلفي' : 'الأمامي'}
      </button>
    </div>
  )
}

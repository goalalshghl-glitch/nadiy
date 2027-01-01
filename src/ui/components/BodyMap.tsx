// خريطة عضلات تفاعلية على صورة الجسم التي أرسلها المالك (أمامي/خلفي، الأبيض شفاف).
// المضلعات مرسومة على حدود العضلات في الصورة نفسها (400×1024)؛ اليسار يُعكس لليمين.
import { MUSCLE_AR, type Muscle } from '../../workouts/muscles'
import { BODY_BACK as backImg, BODY_FRONT as frontImg } from '../../assets/bodyImages'

export type BodyView = 'front' | 'back'

type Region = { m: Muscle; pts: string; center?: boolean }

const FRONT: Region[] = [
  { m: 'side_delts', pts: '95,160 70,170 56,200 58,235 78,248 92,240 95,205 100,180' },
  { m: 'front_delts', pts: '132,163 108,162 96,180 93,210 96,240 114,240 128,215 136,188' },
  { m: 'chest', pts: '198,165 162,158 140,166 118,192 110,220 118,242 148,258 182,252 198,238' },
  { m: 'biceps', pts: '95,242 75,260 68,300 75,340 100,352 118,325 120,280 112,252' },
  { m: 'forearms', pts: '78,335 52,355 40,400 42,455 62,465 78,430 86,380 86,350' },
  { m: 'obliques', pts: '122,250 158,252 160,340 168,400 140,395 122,350 116,295' },
  { m: 'abs', center: true, pts: '160,248 240,248 238,340 228,410 200,448 172,410 162,340' },
  { m: 'quads', pts: '122,415 96,465 88,550 100,630 128,660 152,638 165,560 168,470 155,425' },
  { m: 'adductors', pts: '168,440 196,470 194,560 178,625 162,600 160,500' },
  { m: 'calves', pts: '118,672 100,722 96,800 110,882 132,886 146,818 148,732 138,682' },
]

const BACK: Region[] = [
  { m: 'side_delts', pts: '95,158 68,172 55,205 60,240 82,250 95,235 97,195' },
  { m: 'rear_delts', pts: '132,155 106,158 94,180 92,220 98,245 120,242 132,215 136,180' },
  { m: 'traps', center: true, pts: '175,100 225,100 255,135 272,152 245,172 225,200 200,210 175,200 155,172 128,152 145,135' },
  { m: 'upper_back', center: true, pts: '175,205 200,215 225,205 238,250 222,295 200,308 178,295 162,250' },
  { m: 'lats', pts: '128,242 102,270 100,330 125,385 160,398 175,360 168,300 150,258' },
  { m: 'lower_back', center: true, pts: '178,300 222,300 235,355 225,398 200,405 175,398 165,355' },
  { m: 'triceps', pts: '95,248 72,265 62,310 70,348 95,352 110,320 112,275' },
  { m: 'forearms', pts: '68,350 45,375 38,430 45,462 65,460 78,420 82,375' },
  { m: 'glutes', pts: '150,388 122,410 112,460 130,495 170,500 196,480 198,430 185,398' },
  { m: 'hamstrings', pts: '125,500 100,560 98,640 120,678 155,670 175,610 182,540 170,505' },
  { m: 'calves', pts: '135,662 108,695 96,760 110,805 145,808 168,770 170,710 155,672' },
]

const mirror = (pts: string) => pts.split(' ').map((p) => { const [x, y] = p.split(','); return `${400 - Number(x)},${y}` }).join(' ')

export default function BodyMap(props: {
  view: BodyView
  selected: Muscle | null
  onView: (v: BodyView) => void
  onSelect: (m: Muscle) => void
}) {
  const regions = props.view === 'front' ? FRONT : BACK
  const other: BodyView = props.view === 'front' ? 'back' : 'front'
  return (
    <div className="body-map">
      <img src={props.view === 'front' ? frontImg : backImg} alt={props.view === 'front' ? 'الجسم الأمامي' : 'الجسم الخلفي'} draggable={false} />
      <svg viewBox="0 0 400 1024" preserveAspectRatio="none" aria-label="خريطة العضلات">
        {regions.flatMap((r) => (r.center ? [r.pts] : [r.pts, mirror(r.pts)]).map((pts, i) => (
          <polygon
            key={`${r.m}-${i}`}
            points={pts}
            role="button"
            tabIndex={0}
            aria-label={MUSCLE_AR[r.m]}
            aria-pressed={props.selected === r.m}
            className={'muscle-poly' + (props.selected === r.m ? ' selected' : '')}
            onClick={() => props.onSelect(r.m)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onSelect(r.m) } }}
          />
        )))}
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

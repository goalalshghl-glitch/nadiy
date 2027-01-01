// خريطة عضلات أصلية (SVG) — أمام وخلف. الأساسية بلون الهوية، المساعدة بدرجة أخف.
import type { Muscle } from '../../workouts/muscles'

type Shape = { m: Muscle | null; d?: string; e?: [number, number, number, number]; r?: [number, number, number, number, number] }

const mirror = (cx: number, x: number) => 2 * cx - x
const pair = (m: Muscle | null, cx: number, x: number, y: number, rx: number, ry: number): Shape[] => [
  { m, e: [x, y, rx, ry] },
  { m, e: [mirror(cx, x), y, rx, ry] },
]

const FRONT: Shape[] = [
  { m: null, e: [50, 15, 9, 11] },
  { m: null, r: [45, 24, 10, 8, 3] },
  ...pair('side_delts', 50, 26, 44, 6, 9),
  ...pair('front_delts', 50, 31, 42, 6, 8),
  { m: 'chest', d: 'M36 37 Q49 34 49 38 L49 56 Q40 60 34 52 Q32 42 36 37Z' },
  { m: 'chest', d: 'M64 37 Q51 34 51 38 L51 56 Q60 60 66 52 Q68 42 64 37Z' },
  ...pair('biceps', 50, 24, 63, 5.5, 11),
  ...pair('forearms', 50, 20, 87, 4.5, 12),
  ...pair(null, 50, 18, 103, 3.5, 5),
  ...pair('serratus', 50, 37, 64, 3.5, 7),
  { m: 'abs', r: [43.5, 60, 13, 38, 5] },
  ...pair('obliques', 50, 37.5, 76, 4.5, 14),
  { m: null, d: 'M38 96 Q50 108 62 96 L62 104 Q50 114 38 104Z' },
  ...pair('quads', 50, 40.5, 132, 8, 23),
  ...pair('adductors', 50, 47, 122, 2.6, 12),
  ...pair(null, 50, 41, 158, 4.5, 4),
  ...pair('calves', 50, 40, 180, 5, 15),
  ...pair(null, 50, 39, 199, 5, 3),
]

const BACK: Shape[] = [
  { m: null, e: [150, 15, 9, 11] },
  { m: 'traps', d: 'M140 30 Q150 24 160 30 L166 40 Q155 42 150 58 Q145 42 134 40Z' },
  ...pair('side_delts', 150, 126, 44, 6, 9),
  ...pair('rear_delts', 150, 131, 42, 6, 8),
  { m: 'upper_back', d: 'M141 42 Q150 56 159 42 L160 60 Q150 64 140 60Z' },
  { m: 'lats', d: 'M137 46 L140 62 Q143 76 146 86 Q136 82 133 70 Q132 54 137 46Z' },
  { m: 'lats', d: 'M163 46 L160 62 Q157 76 154 86 Q164 82 167 70 Q168 54 163 46Z' },
  { m: 'lower_back', r: [145, 66, 10, 30, 4] },
  ...pair('triceps', 150, 124, 63, 5.5, 11),
  ...pair('forearms', 150, 120, 87, 4.5, 12),
  ...pair(null, 150, 118, 103, 3.5, 5),
  ...pair('glutes', 150, 142, 108, 8.5, 10),
  ...pair('hamstrings', 150, 141, 138, 8, 19),
  ...pair(null, 150, 141, 160, 4.5, 3.5),
  ...pair('calves', 150, 140, 178, 6, 15),
  ...pair(null, 150, 139, 199, 5, 3),
]

function draw(s: Shape, i: number, fill: (m: Muscle | null) => string) {
  const props = { fill: fill(s.m), stroke: 'var(--bg)', strokeWidth: 1 }
  if (s.d) return <path key={i} d={s.d} {...props} />
  if (s.e) return <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...props} />
  const [x, y, w, h, rr] = s.r!
  return <rect key={i} x={x} y={y} width={w} height={h} rx={rr} {...props} />
}

export default function MuscleMap(props: { primary: Muscle[]; secondary?: Muscle[]; height?: number; labels?: boolean; title?: string }) {
  const p = new Set(props.primary)
  const s = new Set(props.secondary ?? [])
  const fill = (m: Muscle | null) =>
    m && p.has(m) ? 'var(--muscle-hot)' : m && s.has(m) ? 'color-mix(in srgb, var(--muscle-hot) 40%, var(--muscle-base))' : 'var(--muscle-base)'
  const h = props.height ?? 160
  return (
    <svg className="muscle-map" viewBox="0 0 200 212" height={h} width={(h * 200) / 212} role="img" aria-label={props.title ?? 'خريطة العضلات'}>
      {FRONT.map((x, i) => draw(x, i, fill))}
      {BACK.map((x, i) => draw(x, i + 100, fill))}
      {props.labels && (
        <>
          <text x="50" y="211" textAnchor="middle" className="mm-label">أمام</text>
          <text x="150" y="211" textAnchor="middle" className="mm-label">خلف</text>
        </>
      )}
    </svg>
  )
}

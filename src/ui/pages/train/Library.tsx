import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Profile } from '../../../db/db'
import { EXERCISE_LIST, canDo, searchExercises } from '../../../workouts/library'
import { EQUIP_AR, GROUP_AR, availableEquipment, type Equipment, type Group, type Muscle } from '../../../workouts/muscles'
import MuscleMap from '../../components/MuscleMap'
import { BackHeader, ExCard } from './common'

const GROUPS = Object.keys(GROUP_AR) as Group[]
const EQUIPS = (Object.keys(EQUIP_AR) as Equipment[]).filter((q) => EXERCISE_LIST.some((e) => e.equipment.includes(q)))
const groupMuscles = (g: Group): Muscle[] => [...new Set(EXERCISE_LIST.filter((e) => e.group === g).flatMap((e) => e.primary))]

export default function Library({ profile }: { profile: Profile }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group | 'all'>('all')
  const [equip, setEquip] = useState<Equipment | 'all'>('all')
  const [mine, setMine] = useState(profile.gymType !== 'full_gym')
  const available = useMemo(() => availableEquipment(profile.gymType, profile.equipment), [profile])

  const list = searchExercises(q, EXERCISE_LIST).filter((e) => (group === 'all' || e.group === group) && (equip === 'all' || e.equipment.includes(equip)) && (!mine || canDo(e, available)))

  return (
    <div className="page">
      <BackHeader title="مكتبة التمارين" />
      <label className="row" style={{ background: 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: '0 14px', gap: 8 }}>
        <Search size={18} className="faint" />
        <input className="input" style={{ background: 'transparent', paddingInline: 0 }} placeholder="ابحث بالعربي أو الإنجليزي…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
      </label>
      <div className="chips-scroll" role="group" aria-label="العضلة">
        <button className="pill" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>الكل</button>
        {GROUPS.map((g) => <button key={g} className="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{GROUP_AR[g]}</button>)}
      </div>
      <div className="chips-scroll" role="group" aria-label="الأدوات">
        <button className="pill sm" aria-pressed={equip === 'all'} onClick={() => setEquip('all')}>كل الأدوات</button>
        {EQUIPS.map((q) => <button key={q} className="pill sm" aria-pressed={equip === q} onClick={() => setEquip(q)}>{EQUIP_AR[q]}</button>)}
      </div>
      {group === 'all' && !q.trim() && (
        <>
          <div className="section-title">تصفح حسب العضلة</div>
          <div className="muscle-grid">
            {GROUPS.map((g) => {
              const n = EXERCISE_LIST.filter((e) => e.group === g && (equip === 'all' || e.equipment.includes(equip)) && (!mine || canDo(e, available))).length
              return (
                <button key={g} className="muscle-tile" onClick={() => setGroup(g)}>
                  <MuscleMap primary={groupMuscles(g)} height={64} />
                  <div><b>{GROUP_AR[g]}</b><span className="faint"><span className="num">{n}</span> تمرين</span></div>
                </button>
              )
            })}
          </div>
          <div className="section-title">كل التمارين</div>
        </>
      )}
      <div className="row between">
        <span className="faint"><span className="num">{list.length}</span> تمرين</span>
        <label className="row small" style={{ gap: 6 }}>
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> المتاح بأدواتي فقط
        </label>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {list.map((e) => <ExCard key={e.id} e={e} to={`/train/ex/${e.id}`} />)}
        {list.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>لا توجد نتائج.</p>}
      </div>
    </div>
  )
}

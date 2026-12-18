import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Profile } from '../../../db/db'
import * as repo from '../../../db/repo'
import { planInput } from '../../../db/training'
import type { Exercise } from '../../../workouts/library'
import { MUSCLE_AR } from '../../../workouts/muscles'
import MuscleMap from '../../components/MuscleMap'

export function usePlanInput(profile: Profile) {
  const goal = useLiveQuery(repo.activeGoal, [], null)
  return useMemo(() => (goal === null ? null : planInput(profile, goal?.type ?? null)), [profile, goal])
}

export function fmtTarget(e: Exercise, min: number, max: number) {
  if (e.measure === 'time') {
    const f = (s: number) => (s >= 60 ? `${Math.round(s / 60)} د` : `${s} ث`)
    return min === max ? f(min) : `${f(min)}–${f(max)}`
  }
  return `${min}–${max}`
}

export function fmtRest(s: number) {
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} د` : `${s} ث`
}

export function ExCard(props: { e: Exercise; to?: string; onClick?: () => void; extra?: string; right?: React.ReactNode }) {
  const { e } = props
  const body = (
    <>
      <div className="ex-thumb"><MuscleMap primary={e.primary} secondary={e.secondary} height={58} /></div>
      <div className="grow">
        <div className="name">{e.ar}</div>
        <div className="sub" dir="ltr" style={{ textAlign: 'right' }}>{e.en}</div>
        {props.extra ? <div className="sub" style={{ marginTop: 2 }}>{props.extra}</div> : (
          <div className="muscle-dots">
            {e.primary.slice(0, 2).map((m) => <span key={m}><i className="dot" />{MUSCLE_AR[m]}</span>)}
            {e.secondary.slice(0, 2).map((m) => <span key={m} className="soft"><i className="dot soft" />{MUSCLE_AR[m]}</span>)}
          </div>
        )}
      </div>
      {props.right ?? <ChevronLeft size={18} className="faint" />}
    </>
  )
  if (props.to) return <Link to={props.to} className="ex-card">{body}</Link>
  return <button type="button" className="ex-card" onClick={props.onClick}>{body}</button>
}

export function BackHeader(props: { title: string; to?: string; right?: React.ReactNode }) {
  return (
    <header className="row between">
      <div className="row" style={{ gap: 8, minWidth: 0 }}>
        <Link to={props.to ?? '/train'} className="icon-btn" aria-label="رجوع"><ChevronLeft size={20} style={{ transform: 'scaleX(-1)' }} /></Link>
        <h1 className="page-title" style={{ fontSize: 22 }}>{props.title}</h1>
      </div>
      {props.right}
    </header>
  )
}

import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Profile } from '../../../db/db'
import * as repo from '../../../db/repo'
import * as nu from '../../../db/nutrition'

export const MACRO_COLORS = { kcal: 'var(--accent)', p: '#6fb6f5', c: '#f2b54a', f: '#f0709a' }

export function usePlan(profile: Profile) {
  const goal = useLiveQuery(repo.activeGoal, [], null)
  const last = useLiveQuery(repo.latestMeasurement, [], null)
  const [state, setState] = useState<Awaited<ReturnType<typeof nu.currentPlan>> | null>(null)
  useEffect(() => {
    if (goal === null || last === null) return
    let live = true
    nu.currentPlan(profile, goal?.type ?? null).then((s) => live && setState(s))
    return () => { live = false }
  }, [profile, goal, last])
  return { ...state, currentWeight: last?.weightKg ?? null }
}


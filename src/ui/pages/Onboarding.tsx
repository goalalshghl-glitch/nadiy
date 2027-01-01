import { googleReady, signInWithGoogle } from '../../auth/supabase'
import { currentSpace, GUEST } from '../../auth/space'
import { useEffect, useState } from 'react'
import { Dumbbell } from 'lucide-react'
import { BasicsFields, basicsErrors, GoalFields, goalError, goalTargetOrNull, TrainingFields, type BasicsValue, type GoalValue, type TrainingValue } from '../components/forms'
import { Field, Note } from '../components/ui'
import { validateWeight } from '../../engine/body'
import * as repo from '../../db/repo'

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [basics, setBasics] = useState<BasicsValue>({ name: '', birthDate: '', sex: null, heightCm: '' })
  const [weight, setWeight] = useState('')
  const [training, setTraining] = useState<TrainingValue>({ experience: 'beginner', trainingDays: 3, activity: 'moderate', gymType: 'full_gym', equipment: [] })
  const [goal, setGoal] = useState<GoalValue>({ type: null, target: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)

  // الرجوع من صفحة Google بزر الرجوع قد يعيد الصفحة من ذاكرة المتصفح بحالتها،
  // فيبقى الزر معطّلًا على «نفتح Google…» — نعيده لحالته عند كل ظهور للصفحة.
  useEffect(() => {
    const reset = () => setGoogleBusy(false)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  async function google() {
    if (googleBusy) return
    setGoogleBusy(true)
    setGoogleError(null)
    try {
      await signInWithGoogle() // نجاحها يعني أن المتصفح في طريقه إلى Google، فلا نعيد تفعيل الزر
    } catch {
      setGoogleBusy(false)
      setGoogleError('ما قدرنا نفتح Google. تأكد من اتصالك وحاول مرة ثانية.')
    }
  }

  const err0 = [...basicsErrors(basics), weight ? validateWeight(Number(weight)) : 'أدخل وزنك الحالي'].filter(Boolean) as string[]
  const err2 = step === 2 ? goalError(goal, basics.birthDate) : null
  const touched0 = basics.name || basics.birthDate || basics.heightCm || weight

  async function finish() {
    setBusy(true)
    try {
      await repo.saveProfile({
        name: basics.name.trim(), birthDate: basics.birthDate, sex: basics.sex, heightCm: Number(basics.heightCm),
        ...training, avatar: null,
      })
      await repo.addMeasurement({ date: repo.today(), weightKg: Number(weight), waistCm: null, chestCm: null, armCm: null, hipCm: null, thighCm: null, note: 'القياس الأول' })
      await repo.setGoal({ type: goal.type!, targetWeightKg: goalTargetOrNull(goal, basics.birthDate), note: goal.note.trim() })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app">
      <div className="page">
        <div className="hero stack">
          <div className="brand"><span className="brand-mark"><Dumbbell size={20} /></span>ناديي <span className="faint" style={{ fontWeight: 600 }}>NADIY</span></div>
          <div className="tagline">Your Body. Your Plan. Your Progress.</div>
        </div>
        {googleReady && currentSpace() === GUEST && step === 0 && (
          <>
            <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} disabled={googleBusy} aria-busy={googleBusy} onClick={google}>{googleBusy ? 'نفتح Google…' : 'عندي حساب — الدخول واسترجاع بياناتي'}</button>
            {googleError && <Note kind="danger">{googleError}</Note>}
          </>
        )}
        <div className="steps">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        <h1 className="page-title">{['خلنا نتعرف عليك', 'تدريبك ونشاطك', 'وش هدفك؟'][step]}</h1>

        {step === 0 && (
          <>
            <BasicsFields v={basics} set={setBasics} />
            <Field label="وزنك الحالي (كجم)">
              <input className="input" type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </Field>
            {touched0 && err0.length > 0 && <Note kind="warn">{err0[0]}</Note>}
          </>
        )}
        {step === 1 && <TrainingFields v={training} set={setTraining} />}
        {step === 2 && <GoalFields v={goal} set={setGoal} birthDate={basics.birthDate} />}

        <div className="row" style={{ marginTop: 'var(--s3)' }}>
          {step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>رجوع</button>}
          {step < 2 ? (
            <button className="btn btn-primary" style={{ flex: 1 }} disabled={step === 0 && err0.length > 0} onClick={() => setStep(step + 1)}>التالي</button>
          ) : (
            <button className="btn btn-primary" style={{ flex: 1 }} disabled={!!err2 || busy} onClick={finish}>ابدأ</button>
          )}
        </div>
        <p className="faint">بياناتك تُحفظ على جهازك أولًا. التطبيق لا يقدّم تشخيصًا طبيًا.</p>
      </div>
    </div>
  )
}

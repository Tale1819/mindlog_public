import { useEffect, useState } from 'react'
import { ClipboardList, Pill, TrendingUp, MessageCircle, Copy } from 'lucide-react'
import { listRecords, listMedicationLogs, listMedications, type CloudRecord, type CloudMedicationLog, type CloudMedication } from '../lib/mindlogApi'
import { symptoms } from '../data/symptoms'
import { getLocalDate } from '../utils/date'

function dateOffset(days: number) {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - days)
  return getLocalDate(d)
}
function nameOf(id: string) { return symptoms.find(s => s.id === id || s.name === id)?.name ?? id }
function counts(records: CloudRecord[]) {
  const result = new Map<string, number>()
  records.forEach(r => new Set(r.symptoms).forEach(id => {
    const key = symptoms.find(s => s.id === id || s.name === id)?.id ?? id
    result.set(key, (result.get(key) ?? 0) + 1)
  }))
  return result
}
const safetyIds = new Set(['self_harm_urge', 'self_harm_action', 'suicidal_thoughts', 'risky_urge'])
export default function VisitSummary() {
  const [weeks, setWeeks] = useState<1 | 2 | 3 | 4>(1)
  const [records, setRecords] = useState<CloudRecord[]>([])
  const [logs, setLogs] = useState<CloudMedicationLog[]>([])
  const [meds, setMeds] = useState<CloudMedication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    let active = true
    void Promise.all([listRecords(), listMedicationLogs(), listMedications()])
      .then(([r, l, m]) => { if (active) { setRecords(r); setLogs(l); setMeds(m) } })
      .catch(() => { if (active) setError('진료 요약을 불러오지 못했어.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const start = dateOffset(weeks * 7 - 1)
  const end = getLocalDate()
  const selected = records.filter(r => r.date >= start && r.date <= end)
  const symptomDays = selected.filter(r => r.symptoms.length > 0).length
  const symptomFreeDays = selected.filter(r => r.symptoms.length === 0).length
  const withNotes = selected.filter(r => !!r.note?.trim()).length
  const rated = selected.filter(r => r.severity != null)
  const averageSeverity = rated.length ? (rated.reduce((sum, r) => sum + (r.severity ?? 0), 0) / rated.length).toFixed(1) : null
  const current = counts(selected)
  const top = [...current.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const safety = selected.filter(r => r.symptoms.some(id => safetyIds.has(symptoms.find(s => s.name === id)?.id ?? id)))
  // Compare recorded-day proportions, not raw counts. Sparse logs cannot establish a trend.
  const recentDays = Math.ceil(weeks * 7 / 2)
  const earlierDays = weeks * 7 - recentDays
  const recent = selected.filter(r => r.date >= dateOffset(recentDays - 1))
  const earlier = selected.filter(r => r.date < dateOffset(recentDays - 1))
  const recentCounts = counts(recent)
  const earlierCounts = counts(earlier)
  const enoughForTrend = recent.length >= Math.max(2, Math.ceil(recentDays * 0.5))
    && earlier.length >= Math.max(2, Math.ceil(earlierDays * 0.5))
  const changes = enoughForTrend
    ? [...new Set([...recentCounts.keys(), ...earlierCounts.keys()])]
      .map(id => ({
        id, before: earlierCounts.get(id) ?? 0, after: recentCounts.get(id) ?? 0,
        beforeRate: (earlierCounts.get(id) ?? 0) / earlier.length,
        afterRate: (recentCounts.get(id) ?? 0) / recent.length,
      }))
      .filter(item => item.after >= 2 && item.after > item.before
        && item.afterRate - item.beforeRate >= 0.3)
      .sort((a, b) => (b.afterRate - b.beforeRate) - (a.afterRate - a.beforeRate))
    : []
  const increase = changes[0]
  const logged = logs.filter(l => l.date >= start && l.date <= end)
  const taken = new Set(logged.filter(l => l.status === 'taken').map(l => l.date)).size
  const missed = new Set(logged.filter(l => l.status === 'missed').map(l => l.date)).size
  const medicationCheckDays = new Set(logged.map(l => l.date)).size
  const focus = safety.length
    ? '안전과 관련된 생각이나 행동을 기록한 날이 있어요. 진료에서 이 기록을 먼저 공유해 주세요.'
    : increase
      ? `${nameOf(increase.id)} 을(를) 기록한 비율이 최근에 높아졌어요. 변화가 있었는지 이야기해 보세요.`
      : top.length ? `${nameOf(top[0][0])}을(를) ${top[0][1]}일 기록했어요. 일상에 미친 영향을 이야기해 보세요.`
        : '선택한 기간에 증상 기록이 없어요.'
  const lines = [
    `MindLog 진료 준비 요약 (${start} ~ ${end})`,
    `전체 기록 ${selected.length}일 / ${weeks * 7}일 (증상 기록 ${symptomDays}일, 증상 없음 ${symptomFreeDays}일)`,
    `일기 작성 ${withNotes}일`,
    `증상 강도: ${averageSeverity === null ? '평가한 기록 없음' : `평가한 ${rated.length}일 평균 ${averageSeverity}/4`}`,
    `먼저 말할 것: ${focus}`,
    `주요 증상: ${top.map(([id, count]) => `${nameOf(id)} ${count}일`).join(', ') || '기록 없음'}`,
    ...changes.slice(0, 3).map(c => `${nameOf(c.id)}: 이전 기록 ${earlier.length}일 중 ${c.before}일 → 최근 기록 ${recent.length}일 중 ${c.after}일 (기록한 날 기준)`),
    `복약 체크 ${medicationCheckDays}일, 복용 완료 표시 ${taken}일, 미복용 표시 ${missed}일 (두 상태가 같은 날짜에 함께 있을 수 있음; 미체크는 미복용으로 간주하지 않음)`,
    `등록된 약: ${meds.map(m => `${m.name}${m.dosage ? ' ' + m.dosage : ''}${m.active ? '' : ' (복용 중단)'}`).join(', ') || '없음'}`,
    '이 요약은 기록 기반 참고 자료이며 진단이나 의학적 판단이 아닙니다.',
  ]
  async function copySummary() {
    try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true) }
    catch { setError('복사하지 못했어. 브라우저 권한을 확인해 줘.') }
  }
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <div><p className="text-xs font-semibold tracking-wide text-[#688575]">MINDLOG · 진료 준비</p>
        <h2 className="mt-1 text-2xl font-bold">내 기록 요약</h2></div>
      <button type="button" onClick={() => void copySummary()} disabled={loading || !!error}
        className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs disabled:opacity-50">
        <Copy size={14}/>{copied ? '복사됨' : '요약 복사'}
      </button>
    </div>
    <div className="flex rounded-xl bg-white p-1" role="group" aria-label="진료 요약 기간">
      {([1, 2, 3, 4] as const).map(w => <button key={w} type="button" aria-pressed={weeks === w}
        onClick={() => { setWeeks(w); setCopied(false) }}
        className={`flex-1 rounded-lg py-2 text-sm ${weeks === w ? 'bg-[#688575] font-semibold text-white' : 'text-gray-500'}`}>{w}주</button>)}
    </div>
    <p className="text-xs text-gray-500">{start} ~ {end} · 기록을 바탕으로 만든 진료 준비 자료</p>
    {loading && <p role="status" className="text-sm text-gray-500">기록 불러오는 중...</p>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {!loading && !error && <>
      <div className="rounded-2xl border-l-4 border-[#688575] bg-white p-5">
        <p className="text-xs font-semibold text-[#688575]">먼저 말할 것</p>
        <h3 className="mt-2 text-lg font-bold leading-7">{focus}</h3>
      </div>
      <div className="space-y-3 rounded-2xl bg-white p-4">
        <div className="flex gap-3 border-t border-gray-100 pt-3"><ClipboardList className="shrink-0 text-[#688575]" size={20}/>
          <div><p className="font-semibold">자주 기록한 증상</p>
            <p className="mt-1 text-sm leading-6 text-gray-500">{top.map(([id, n]) => `${nameOf(id)} ${n}일`).join(' · ') || '선택한 기간에 기록된 증상이 없어요.'}</p></div></div>
        <div className="flex gap-3 border-t border-gray-100 pt-3"><MessageCircle className="shrink-0 text-[#688575]" size={20}/>
          <div><p className="font-semibold">일기 작성 {withNotes}일 · 강도 평가 {rated.length}일</p>
            <p className="mt-1 text-sm text-gray-500">{averageSeverity === null ? '증상 강도를 평가한 기록은 없어요.' : `기록된 강도의 평균은 ${averageSeverity}/4점이에요. 평가하지 않은 날은 제외했어요.`}</p></div></div>
        {increase && <div className="flex gap-3 border-t border-gray-100 pt-3"><TrendingUp className="shrink-0 text-[#688575]" size={20}/>
          <div><p className="font-semibold">{nameOf(increase.id)} 기록 비율이 높아졌어요.</p>
            <p className="mt-1 text-sm text-gray-500">이전 기록 {earlier.length}일 중 {increase.before}일 → 최근 기록 {recent.length}일 중 {increase.after}일</p></div></div>}
        <div className="flex gap-3 border-t border-gray-100 pt-3"><Pill className="shrink-0 text-[#688575]" size={20}/>
          <div><p className="font-semibold">복용 완료 {taken}일 · 미복용 기록 {missed}일</p>
            <p className="mt-1 text-sm text-gray-500">복약 체크 {medicationCheckDays}일. 같은 날 여러 약을 체크해도 날짜는 한 번만 세요. 복용·미복용이 같은 날 함께 표시될 수 있고, 미체크는 미복용으로 판단하지 않아요.</p></div></div>
        <div className="flex gap-3 border-t border-gray-100 pt-3"><MessageCircle className="shrink-0 text-[#688575]" size={20}/>
          <div><p className="font-semibold">진료에서 이야기하면 좋을 내용</p>
            <p className="mt-1 text-sm leading-6 text-gray-600">{focus} {top.length ? '증상이 일상생활과 수면, 집중에 어떤 영향을 주었는지도 함께 이야기해 보세요.' : '필요하면 최근 상태를 직접 설명해 주세요.'}</p></div></div>
      </div>
      <p className="text-xs leading-5 text-gray-500">기록되지 않은 날은 상태를 알 수 없어요. 이 화면은 AI 진단이 아닌 기록 기반 요약이며, 응급 위험이 있다면 진료일까지 기다리지 말고 즉시 도움을 요청해 주세요.</p>
    </>}
  </section>
}

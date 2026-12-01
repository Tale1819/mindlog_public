import { useEffect, useState } from 'react'
import { listRecords, listMedicationLogs, listMedications, type CloudRecord, type CloudMedicationLog, type CloudMedication } from '../lib/mindlogApi'
import { symptoms } from '../data/symptoms'
import { getLocalDate } from '../utils/date'

function daysAgo(days: number) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - days)
  return getLocalDate(date)
}

export default function Analytics() {
  const [period, setPeriod] = useState<7 | 30>(7)
  const [records, setRecords] = useState<CloudRecord[]>([])
  const [medicationLogs, setMedicationLogs] = useState<CloudMedicationLog[]>([])
  const [medications, setMedications] = useState<CloudMedication[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    void Promise.all([listRecords(), listMedicationLogs(), listMedications()])
      .then(([r, l, m]) => {
        if (!active) return
        setRecords(r); setMedicationLogs(l); setMedications(m)
      }).catch(() => {
        if (active) setError('분석 데이터를 불러오지 못했어. 다시 시도해 줘.')
      }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const start = daysAgo(period - 1)
  const end = getLocalDate()
  const selected = (records ?? []).filter(r => r.date >= start && r.date <= end)
  const logs = (medicationLogs ?? []).filter(l => l.date >= start && l.date <= end)
  const intensities = selected.filter(r => r.severity !== null).map(r => r.severity as number)
  const avg = intensities.length
    ? (intensities.reduce((sum, n) => sum + n, 0) / intensities.length).toFixed(1)
    : null
  const frequency = new Map<string, number>()
  for (const record of selected) {
    for (const id of new Set(record.symptoms)) frequency.set(id, (frequency.get(id) ?? 0) + 1)
  }
  const top = [...frequency.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const taken = logs.filter(l => l.status === 'taken')
  const takenDays = new Set(taken.map(l => l.date)).size

  return (
    <section>
      <h2 className="text-lg font-semibold">마음 리포트</h2>
      {loading && <p role="status" className="mt-2 text-sm text-gray-500">분석 불러오는 중...</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <p className="mt-1 text-sm text-gray-500">저장한 기록을 바탕으로 변화를 살펴봐.</p>
      <div className="mt-5 flex gap-2" role="group" aria-label="분석 기간">
        {([7, 30] as const).map(days => (
          <button key={days} type="button" aria-pressed={period === days}
            onClick={() => setPeriod(days)}
            className={`flex-1 rounded-xl py-3 text-sm font-medium ${period === days ? 'bg-[#688575] text-white' : 'bg-white text-gray-500'}`}>
            {days === 7 ? '최근 7일' : '최근 30일'}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-500">{start} ~ {end}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4">
          <p className="text-xs text-gray-500">증상 기록한 날</p>
          <p className="mt-2 text-2xl font-bold text-[#486755]">{selected.length}<span className="ml-1 text-sm font-normal text-gray-500">/ {period}일</span></p>
        </div>
        <div className="rounded-2xl bg-white p-4">
          <p className="text-xs text-gray-500">평균 증상 강도</p>
          <p className="mt-2 text-2xl font-bold text-[#486755]">{avg ?? '—'}<span className="ml-1 text-sm font-normal text-gray-500">/ 4</span></p>
          <p className="mt-1 text-xs text-gray-400">강도 입력 {intensities.length}건</p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl bg-white p-4">
        <h3 className="text-sm font-semibold">자주 기록한 증상</h3>
        {top.length ? (
          <div className="mt-4 space-y-4">
            {top.map(([id, count]) => (
              <div key={id}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span>{symptoms.find(s => s.id === id || s.name === id)?.name ?? id}</span>
                  <span className="shrink-0 text-gray-500">{count}일</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F0F3F0]">
                  <div className="h-full rounded-full bg-[#688575]" style={{ width: `${(count / period) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-gray-400">이 기간에 증상 기록이 없어.</p>}
      </div>
      <div className="mt-4 rounded-2xl bg-white p-4">
        <h3 className="text-sm font-semibold">증상 강도 기록</h3>
        {intensities.length ? (
          <div className="mt-4 space-y-3">
            {[...selected].filter(r => r.severity !== null).sort((a, b) => a.date.localeCompare(b.date)).map(r => (
              <div key={r.date} className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-xs text-gray-500">{r.date.slice(5)}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F0F3F0]">
                  <div className="h-full rounded-full bg-[#688575]" style={{ width: `${((r.severity ?? 0) / 4) * 100}%` }} />
                </div>
                <span className="w-7 text-right text-xs text-gray-500">{r.severity}/4</span>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-gray-400">강도를 입력한 기록이 없어.</p>}
      </div>
      <div className="mt-4 rounded-2xl bg-white p-4">
        <h3 className="text-sm font-semibold">복약 기록</h3>
        <p className="mt-3 text-sm text-gray-600">복용 완료 체크 <strong className="text-[#486755]">{taken.length}건</strong> · 체크한 날짜 <strong className="text-[#486755]">{takenDays}일</strong></p>
        {taken.length > 0 && (
          <div className="mt-3 space-y-2">
            {[...new Set(taken.map(l => l.medicationId))].map(id => {
              const med = medications?.find(m => m.id === id)
              const count = taken.filter(l => l.medicationId === id).length
              return <p key={id} className="flex justify-between text-sm text-gray-600"><span>{med?.name ?? '삭제된 약'}</span><span>{count}회 체크</span></p>
            })}
          </div>
        )}
        <p className="mt-3 text-xs leading-5 text-gray-400">체크하지 않은 날은 미복용으로 간주하지 않아. 복약률이나 의학적 판단을 의미하지 않아.</p>
      </div>
      <p className="mt-5 text-xs leading-5 text-gray-400">이 리포트는 자기 기록을 정리한 통계야. 증상에 대한 진단이나 치료 효과 판정은 아니야.</p>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Check, Pill, Plus, Settings2, X } from 'lucide-react'
import { listMedications, listMedicationLogs, addMedication as createMedication, setMedicationActive, setMedicationLog, deleteMedicationLog, type CloudMedication, type CloudMedicationLog } from '../lib/mindlogApi'

function getLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function MedicationTracker() {
  const today = getLocalDate()

  const [medications, setMedications] = useState<CloudMedication[]>([])
  const [logs, setLogs] = useState<CloudMedicationLog[]>([])
  const [loading, setLoading] = useState(true)

  async function refresh() {
    const [meds, medicationLogs] = await Promise.all([listMedications(), listMedicationLogs()])
    setMedications(meds)
    setLogs(medicationLogs.filter(log => log.date === today))
  }

  useEffect(() => {
    let active = true
    void Promise.all([listMedications(), listMedicationLogs()])
      .then(([meds, medicationLogs]) => {
        if (!active) return
        setMedications(meds)
        setLogs(medicationLogs.filter(log => log.date === today))
      }).catch(() => {
        if (active) setError('복약 정보를 불러오지 못했어.')
      }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [today])

  const [showSettings, setShowSettings] = useState(false)
  const [name, setName] = useState('')
  const [dosage, setDosage] = useState('')
  const [scheduledTime, setScheduledTime] = useState('08:00')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const activeMedications = medications.filter(med => med.active)

  const allTaken =
    activeMedications.length > 0 &&
    activeMedications.every(med =>
      logs?.some(
        log =>
          log.medicationId === med.id &&
          log.status === 'taken'
      )
    )

  async function toggleAllTaken() {
    if (!activeMedications.length || saving) return

    setSaving(true)
    setError('')

    try {
      for (const medication of activeMedications) {
        if (allTaken) await deleteMedicationLog(medication.id, today)
        else await setMedicationLog(medication.id, today, 'taken')
      }
      await refresh()
    } catch (err) {
      console.error(err)
      setError('복약 기록 저장에 실패했어.')
    } finally {
      setSaving(false)
    }
  }

  async function addMedication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || saving) return

    setSaving(true)
    setError('')

    try {
      await createMedication({
        name: name.trim(),
        dosage: dosage.trim(),
        scheduledTime,
      })
      await refresh()

      setName('')
      setDosage('')
      setScheduledTime('08:00')
    } catch (err) {
      console.error(err)
      setError('약을 등록하지 못했어.')
    } finally {
      setSaving(false)
    }
  }

  async function stopMedication(id: string) {
    setError('')

    try {
      await setMedicationActive(id, false)
      await refresh()
    } catch (err) {
      console.error(err)
      setError('약 목록을 변경하지 못했어.')
    }
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#28332E]">
            오늘 먹은 약
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            매일 복용 기록
          </p>
        </div>

        <button
          type="button"
          aria-label="약 목록 관리"
          onClick={() => setShowSettings(value => !value)}
          className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
        >
          <Settings2 size={19} />
        </button>
      </div>

      {loading ? <p className="text-sm text-gray-400">복약 정보 불러오는 중...</p> : activeMedications.length > 0 ? (
        <div className="flex items-center gap-3 border-b border-gray-100 pb-5">
          <Pill size={20} className="shrink-0 text-[#688575]" />

          <div className="min-w-0 flex-1">
            <p className="break-keep text-sm font-medium leading-6 text-[#514C4C]">
              {activeMedications.map(med => (
                <span key={med.id}>
                  {med.name}
                  {med.dosage && ` ${med.dosage}`}
                  {med.id !== activeMedications.at(-1)?.id && ' · '}
                </span>
              ))}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              하루 1회 ·{' '}
              {activeMedications[0]?.scheduledTime || '시간 미설정'}
            </p>

            {allTaken && (
              <p className="mt-1 text-xs text-[#688575]">
                오늘 복용 완료
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label={allTaken ? '복용 완료 취소' : '모두 복용 완료'}
            aria-pressed={allTaken}
            disabled={saving}
            onClick={() => void toggleAllTaken()}
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-colors disabled:opacity-50 ${
              allTaken
                ? 'border-[#688575] bg-[#E3EDE6] text-[#688575]'
                : 'border-gray-300 bg-white text-gray-300'
            }`}
          >
            <Check size={24} strokeWidth={2} />
          </button>
        </div>
      ) : (
        <p className="text-sm text-gray-400">
          등록된 약이 없어. 설정에서 한 번만 등록해 줘.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {showSettings && (
        <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold">복용 약 관리</h3>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              aria-label="닫기"
            >
              <X size={18} />
            </button>
          </div>

          <form
            onSubmit={event => void addMedication(event)}
            className="space-y-3"
          >
            <input
              required
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="약 이름"
              aria-label="약 이름"
              className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm"
            />

            <input
              value={dosage}
              onChange={event => setDosage(event.target.value)}
              placeholder="용량 (예: 10mg)"
              aria-label="용량"
              className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm"
            />

            <input
              type="time"
              value={scheduledTime}
              onChange={event => setScheduledTime(event.target.value)}
              aria-label="복용 예정 시간"
              className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm"
            />

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#688575] py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              <Plus size={16} />
              약 등록
            </button>
          </form>

          {medications.length > 0 && (
            <div className="mt-5 border-t border-gray-100 pt-4">
              <p className="mb-3 text-xs font-semibold text-gray-500">
                등록된 약 · 중단한 약
              </p>

              <div className="space-y-3">
                {medications.map(med => (
                  <div
                    key={med.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm">{med.name}{!med.active && <span className="ml-2 text-xs text-gray-400">중단됨</span>}</p>
                      <p className="text-xs text-gray-400">
                        {med.dosage} · {med.scheduledTime}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {med.active ? (
                        <button type="button" disabled={saving}
                          onClick={() => void stopMedication(med.id)}
                          className="rounded-lg px-2 py-2 text-xs text-gray-500 disabled:opacity-50">
                          복용 중단
                        </button>
                      ) : (
                        <button type="button" disabled={saving}
                          onClick={() => void setMedicationActive(med.id, true).then(refresh).catch(() => setError('복용 재개에 실패했어.'))}
                          className="rounded-lg px-2 py-2 text-xs text-[#486755] disabled:opacity-50">
                          복용 재개
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

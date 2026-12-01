import { useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { listRecords, saveRecord } from '../lib/mindlogApi'

interface RecordDetailsProps {
  recordId: string
  onComplete: () => void
  allowEmptyRecord?: boolean
}

export default function RecordDetails({
  recordId,
  onComplete,
  allowEmptyRecord = false,
}: RecordDetailsProps) {
  const [diary, setDiary] = useState('')
  const [severity, setSeverity] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const severityOptions = [
    { value: 1, label: '가벼웠어' },
    { value: 2, label: '보통이었어' },
    { value: 3, label: '꽤 힘들었어' },
    { value: 4, label: '일상생활이 어려울 정도였어' },
  ]

  async function saveDetails() {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      const existing = (await listRecords()).find(record => record.date === recordId)
      if (!existing && !allowEmptyRecord) throw new Error('저장할 기록을 찾지 못했어.')
      await saveRecord({
        date: recordId,
        symptoms: existing?.symptoms ?? [],
        severity,
        note: diary.trim() || null,
      })

      onComplete()
    } catch (err) {
      console.error(err)
      setError('추가 기록을 저장하지 못했어. 다시 시도해 줘.')
    } finally {
      setSaving(false)
    }
  }

  async function skipDetails() {
    if (saving) return
    if (!allowEmptyRecord) { onComplete(); return }
    setSaving(true)
    setError('')
    try {
      const existing = (await listRecords()).find(record => record.date === recordId)
      if (!existing) await saveRecord({ date: recordId, symptoms: [], severity: null, note: null })
      onComplete()
    } catch (err) {
      console.error(err)
      setError('기록을 저장하지 못했어. 다시 시도해 줘.')
    } finally { setSaving(false) }
  }

  return (
    <section className="space-y-6">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[#688575]">
          <Check size={18} />
          <span className="text-sm font-medium">
            {allowEmptyRecord ? '증상 없는 날이야' : '증상 기록이 저장됐어!'}
          </span>
        </div>

        <h2 className="text-xl font-semibold">
          오늘의 일기
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          오늘 있었던 일이나 기분을 자유롭게 적어 줘.
          아무것도 작성하지 않아도 괜찮아.
        </p>
      </div>

      <textarea
        value={diary}
        onChange={event => setDiary(event.target.value)}
        placeholder="오늘은 어떤 하루였어?"
        rows={6}
        className="w-full resize-y rounded-2xl border border-gray-200 bg-white p-4 text-sm leading-6 outline-none focus:border-[#688575]"
      />

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">증상의 강도</h3>
          <span className="text-xs text-gray-400">선택 사항</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {severityOptions.map(option => (
            <button
              key={option.value}
              type="button"
              aria-pressed={severity === option.value}
              onClick={() =>
                setSeverity(previous =>
                  previous === option.value ? null : option.value
                )
              }
              className={`min-h-16 rounded-xl border px-3 py-3 text-sm ${
                severity === option.value
                  ? 'border-[#688575] bg-[#E3EDE6] font-semibold text-[#486755]'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => void saveDetails()}
          disabled={saving}
          className="w-full rounded-xl bg-[#688575] py-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? '저장 중...' : '완료'}
        </button>

        <button
          type="button"
          onClick={() => void skipDetails()}
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 py-3 text-sm text-gray-500"
        >
          <ArrowLeft size={16} />
          건너뛰기
        </button>
      </div>
    </section>
  )
}

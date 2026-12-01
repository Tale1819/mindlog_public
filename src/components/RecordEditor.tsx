import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { saveRecord, type CloudRecord } from '../lib/mindlogApi'
import { symptoms, symptomCategories } from '../data/symptoms'

interface RecordEditorProps {
  record: CloudRecord
  onClose: () => void
}

export default function RecordEditor({
  record,
  onClose,
}: RecordEditorProps) {
  const [selected, setSelected] = useState<string[]>(
    record.symptoms.map(value =>
      symptoms.find(
        symptom => symptom.id === value || symptom.name === value
      )?.id ?? value
    )
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [diary, setDiary] = useState(record.note ?? '')
  const [severity, setSeverity] = useState<number | null>(
    record.severity ?? null
  )

  function toggleSymptom(id: string) {
    setSelected(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    )
  }

  async function handleSave() {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      await saveRecord({
        date: record.date,
        symptoms: selected,
        severity,
        note: diary.trim() || null,
      })
      onClose()
    } catch (error) {
      console.error(error)
      setError('저장에 실패했어. 다시 시도해 줘.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border border-[#C9D9CD] bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">기록 수정</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="수정 취소"
          className="rounded-lg p-2 text-gray-500"
        >
          <X size={20} />
        </button>
      </div>

      <div className="max-h-80 space-y-5 overflow-y-auto">
        {symptomCategories.map(category => (
          <section key={category.id}>
            <h4 className="mb-2 text-sm font-medium text-[#688575]">
              {category.name}
            </h4>

            <div className="grid grid-cols-3 gap-2">
              {symptoms
                .filter(symptom => symptom.category === category.id)
                .map(symptom => {
                  const active = selected.includes(symptom.id)

                  return (
                    <button
                      key={symptom.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSymptom(symptom.id)}
                      className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs ${
                        active
                          ? 'border-[#688575] bg-[#E3EDE6] text-[#28332E]'
                          : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      {active && <Check size={13} />}
                      {symptom.name}
                    </button>
                  )
                })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-3 text-xs text-gray-500">증상을 선택하지 않으면 ‘증상 없음’으로 저장돼.</div>

      <div className="mt-5 space-y-4 border-t border-gray-100 pt-4">
        <div>
          <label
            htmlFor={`diary-${record.date}`}
            className="mb-2 block text-sm font-medium"
          >
            일기 수정
          </label>
          <textarea
            id={`diary-${record.date}`}
            value={diary}
            onChange={event => setDiary(event.target.value)}
            rows={4}
            placeholder="오늘의 일기를 적어 줘."
            className="w-full rounded-xl border border-gray-200 p-3 text-sm"
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">
            증상 강도 (선택)
          </p>

          <div className="grid grid-cols-2 gap-2">
            {[
              { value: 1, label: '가벼웠어' },
              { value: 2, label: '보통이었어' },
              { value: 3, label: '꽤 힘들었어' },
              { value: 4, label: '일상생활이 어려울 정도였어' },
            ].map(option => (
              <button
                key={option.value}
                type="button"
                aria-pressed={severity === option.value}
                onClick={() =>
                  setSeverity(previous =>
                    previous === option.value ? null : option.value
                  )
                }
                className={`rounded-xl border px-2 py-3 text-xs ${
                  severity === option.value
                    ? 'border-[#688575] bg-[#E3EDE6]'
                    : 'border-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="flex-1 rounded-xl border border-gray-200 py-3 text-sm"
        >
          취소
        </button>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="flex-1 rounded-xl bg-[#688575] py-3 text-sm font-semibold text-white disabled:opacity-40"
        >
          {saving ? '저장 중...' : '변경 저장'}
        </button>
      </div>
    </div>
  )
}

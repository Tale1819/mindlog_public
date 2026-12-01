import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getLocalDate } from '../utils/date'

interface RecordCalendarProps {
  selectedDate: string
  recordedDates: string[]
  medicationDates: string[]
  onSelectDate: (date: string) => void
}

export default function RecordCalendar({
  selectedDate,
  recordedDates,
  medicationDates,
  onSelectDate,
}: RecordCalendarProps) {
  const [viewMonth, setViewMonth] = useState(() => {
    const [year, month] = selectedDate.split('-').map(Number)
    return new Date(year, month - 1, 1)
  })

  const year = viewMonth.getFullYear()
  const month = viewMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = getLocalDate()
  const recorded = new Set(recordedDates)
  const medicated = new Set(medicationDates)

  function moveMonth(amount: number) {
    setViewMonth(new Date(year, month + amount, 1))
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="이전 달"
          onClick={() => moveMonth(-1)}
          className="rounded-lg p-2"
        >
          <ChevronLeft size={18} />
        </button>

        <h3 className="font-semibold">
          {year}년 {month + 1}월
        </h3>

        <button
          type="button"
          aria-label="다음 달"
          onClick={() => moveMonth(1)}
          className="rounded-lg p-2"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['일', '월', '화', '수', '목', '금', '토'].map(day => (
          <div
            key={day}
            className="py-2 text-center text-xs text-gray-400"
          >
            {day}
          </div>
        ))}

        {Array.from({ length: firstDay }, (_, index) => (
          <div key={`empty-${index}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1
          const date =
            `${year}-${String(month + 1).padStart(2, '0')}` +
            `-${String(day).padStart(2, '0')}`

          const selected = date === selectedDate
          const hasRecord = recorded.has(date)
          const hasMedication = medicated.has(date)

          return (
            <button
              key={date}
              type="button"
              aria-current={date === today ? 'date' : undefined}
              onClick={() => onSelectDate(date)}
              className={`flex min-h-11 flex-col items-center justify-center rounded-xl text-sm ${
                selected
                  ? 'bg-[#E3EDE6] font-semibold text-[#486755]'
                  : 'text-gray-600'
              }`}
            >
              {day}
              <span className="mt-1 flex gap-1" aria-label={[
                hasRecord ? '증상 기록 있음' : '',
                hasMedication ? '복약 기록 있음' : '',
              ].filter(Boolean).join(', ') || '기록 없음'}>
                <span className={`h-1.5 w-1.5 rounded-full ${hasRecord ? 'bg-[#688575]' : 'bg-transparent'}`} />
                <span className={`h-1.5 w-1.5 rounded-full ${hasMedication ? 'bg-[#D6A86E]' : 'bg-transparent'}`} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex justify-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#688575]" /> 증상</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#D6A86E]" /> 복약</span>
      </div>
    </div>
  )
}

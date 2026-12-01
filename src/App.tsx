import { useEffect, useState } from 'react'
import {
  Check,
  Search,
  ChevronDown,
  ChevronUp,
  House,
  CalendarDays,
  HeartPulse,
  Star,
  Pencil,
  Trash2,
  Pill,
  Settings2,
  ChartNoAxesCombined,
} from 'lucide-react'
import { listFavorites, setFavorite, listRecords, saveRecord as saveCloudRecord, deleteRecord as deleteCloudRecord, type CloudRecord, type CloudFavorite, listMedicationLogs, listMedications, type CloudMedicationLog, type CloudMedication } from './lib/mindlogApi'
import RecordEditor from './components/RecordEditor'
import MedicationTracker from './components/MedicationTracker'
import RecordDetails from './components/RecordDetails'
import RecordCalendar from './components/RecordCalendar'
import DataBackup from './components/DataBackup'
import CombinedAnalytics from './components/CombinedAnalytics'
import AccountSettings from './components/AccountSettings'
import AuthGate from './components/AuthGate'

import {
  symptoms,
  symptomCategories,
  defaultFavoriteIds,
} from './data/symptoms'
import { getSymptomIcon } from './data/symptomIcons'
import { getLocalDate, getRelativeDateLabel } from './utils/date'



type Page = 'today' | 'history' | 'analytics' | 'settings'

export default function App() {
  return <AuthGate><MindLog /></AuthGate>
}

function MindLog() {
  const [selected, setSelected] = useState<string[]>([])
  const [page, setPage] = useState<Page>('today')
  const [showAll, setShowAll] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [historyError, setHistoryError] = useState('')
  const [detailsRecordId, setDetailsRecordId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState(getLocalDate())
  const [viewWeeks, setViewWeeks] = useState<1 | 2 | 4>(1)

  const [records, setRecords] = useState<CloudRecord[] | undefined>(undefined)
  const [recordLoadError, setRecordLoadError] = useState('')

  async function refreshRecords() {
    const fresh = await listRecords()
    setRecords(fresh)
  }

  useEffect(() => {
    let active = true
    void listRecords().then(data => {
      if (active) setRecords(data)
    }).catch(() => {
      if (active) setRecordLoadError('기록을 불러오지 못했어. 새로고침해 줘.')
    })
    return () => { active = false }
  }, [])

  const todayRecord = records?.find(record => record.date === getLocalDate())

  const [medicationLogs, setMedicationLogs] = useState<CloudMedicationLog[]>([])
  const [medications, setMedications] = useState<CloudMedication[]>([])
  useEffect(() => {
    let active = true
    void Promise.all([listMedicationLogs(), listMedications()])
      .then(([logs, meds]) => {
        if (active) { setMedicationLogs(logs); setMedications(meds) }
      }).catch(() => {
        if (active) setHistoryError('복약 내역을 불러오지 못했어.')
      })
    return () => { active = false }
  }, [page])

  const selectedDay = new Date(`${selectedDate}T12:00:00`)
  const weekStart = new Date(selectedDay)
  weekStart.setDate(selectedDay.getDate() - ((selectedDay.getDay() + 6) % 7) - (viewWeeks - 1) * 7)
  const rangeStart = getLocalDate(weekStart)
  const visibleDates = [...new Set([
    ...(records ?? []).map(record => record.date),
    ...(medicationLogs ?? []).map(log => log.date),
  ])]
    .filter(date => date >= rangeStart && date <= selectedDate)
    .sort((a, b) => b.localeCompare(a))

  const [favoriteSettings, setFavoriteSettings] = useState<CloudFavorite[] | null>(null)
  const [favoriteError, setFavoriteError] = useState('')

  useEffect(() => {
    let active = true
    void listFavorites().then(settings => {
      if (active) setFavoriteSettings(settings)
    }).catch(() => {
      if (active) setFavoriteError('즐겨찾기를 불러오지 못했어. 새로고침해 줘.')
    })
    return () => { active = false }
  }, [])

  const favoriteIds = favoriteSettings
    ? symptoms
        .filter(symptom => {
          const setting = favoriteSettings.find(
            item => item.id === symptom.id
          )

          return setting
            ? setting.enabled
            : defaultFavoriteIds.includes(symptom.id)
        })
        .map(symptom => symptom.id)
    : defaultFavoriteIds

  async function toggleFavorite(id: string) {
    const isFavorite = favoriteIds.includes(id)
    setFavoriteError('')
    try {
      await setFavorite(id, !isFavorite)
      setFavoriteSettings(previous => [
        ...(previous ?? []).filter(item => item.id !== id),
        { id, enabled: !isFavorite },
      ])
    } catch (error) {
      console.error(error)
      setFavoriteError('즐겨찾기 저장에 실패했어. 다시 시도해 줘.')
    }
  }

  function toggleSymptom(symptom: string) {
    setSelected(previous =>
      previous.includes(symptom)
        ? previous.filter(item => item !== symptom)
        : [...previous, symptom]
    )
    setMessage('')
  }

  async function saveRecord() {
    if (!selected.length || saving) return

    setSaving(true)
    setMessage('')

    const today = getLocalDate()

    try {
      const existing = records?.some(record => record.date === today)

      if (existing) {
        setMessage('오늘은 이미 기록했어. 기록 탭에서 수정할 수 있어.')
        return
      }

      await saveCloudRecord({
        date: today,
        symptoms: [...selected],
        severity: null,
        note: null,
      })
      await refreshRecords()
      setSelected([])
      setDetailsRecordId(today)
    } catch (error) {
      console.error(error)
      setMessage('기록을 저장하지 못했어.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteRecord(id: string) {
    setHistoryError('')

    try {
      await deleteCloudRecord(id)
      await refreshRecords()
      setDeletingId(null)

      if (editingId === id) {
        setEditingId(null)
      }
    } catch (error) {
      console.error(error)
      setHistoryError('기록을 삭제하지 못했어. 다시 시도해 줘.')
    }
  }

  const visibleSymptoms = symptoms.filter(symptom => {
    const matchesSearch = symptom.name.includes(search.trim())
    const matchesCategory =
      category === 'all' || symptom.category === category

    const matchesFavorite =
      showAll || favoriteIds.includes(symptom.id)

    return matchesSearch && matchesCategory && matchesFavorite
  })

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-[#F8F9F7] pb-28">
      {recordLoadError && <p role="alert" className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{recordLoadError}</p>}
      {favoriteError && <p role="alert" className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{favoriteError}</p>}
      <header className="px-5 pb-6 pt-10">
        <div className="flex items-center gap-2">
          <HeartPulse size={25} className="text-[#688575]" />
          <h1 className="text-2xl font-bold tracking-tight">
            MindLog
          </h1>
        </div>
        <p className="mt-2 text-sm text-gray-500">
          오늘의 상태를 편하게 기록해 봐.
        </p>
      </header>

      <main className="px-5">
        {page === 'today' ? (
          detailsRecordId !== null ? (
            <RecordDetails
              recordId={detailsRecordId}
              allowEmptyRecord
              onComplete={() => { setDetailsRecordId(null); void refreshRecords() }}
            />
          ) : (
            <>
            {records === undefined && !recordLoadError && (
              <div role="status" className="mb-5 rounded-2xl bg-white p-5 text-sm text-gray-500">오늘의 기록 확인 중...</div>
            )}
            {records !== undefined && (todayRecord ? (
              <section className="mb-6 rounded-2xl border border-[#C9D9CD] bg-white p-5" role="status">
                <div className="flex items-center gap-3 text-[#486755]">
                  <Check size={22} />
                  <h2 className="text-lg font-semibold">오늘의 기록이 등록됐어</h2>
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  오늘의 증상은 이미 기록했어. 기록 탭에서 확인하거나 수정할 수 있어.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(getLocalDate())
                    setPage('history')
                    setEditingId(null)
                    setDeletingId(null)
                  }}
                  className="mt-4 rounded-xl bg-[#E3EDE6] px-4 py-3 text-sm font-medium text-[#486755]"
                >
                  오늘 기록 보기
                </button>
              </section>
            ) : (
              <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold">
                오늘의 증상
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                해당하는 증상을 모두 선택해 줘.
              </p>
            </div>

            {showAll && (
              <div className="mb-5 space-y-3">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="증상 검색"
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#688575]"
                  />
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setCategory('all')}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                      category === 'all'
                        ? 'bg-[#688575] text-white'
                        : 'bg-white text-gray-600'
                    }`}
                  >
                    전체
                  </button>

                  {symptomCategories.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                        category === item.id
                          ? 'bg-[#688575] text-white'
                          : 'bg-white text-gray-600'
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-4 gap-x-1 gap-y-4 sm:gap-x-2 sm:gap-y-5">
              {visibleSymptoms.map(symptom => {
                const isSelected = selected.includes(symptom.id)
                const isFavorite = favoriteIds.includes(symptom.id)
                const SymptomIcon = getSymptomIcon(symptom.id)

                return (
                  <div
                    key={symptom.id}
                    className="relative flex min-w-0 flex-col items-center gap-2"
                  >
                    {/* 증상 선택 */}
                    <button
                      type="button"
                      aria-label={`${symptom.name} ${isSelected ? '선택 해제' : '선택'}`}
                      aria-pressed={isSelected}
                      onClick={() => toggleSymptom(symptom.id)}
                      className={`flex h-14 w-14 items-center justify-center rounded-full border-2 transition-colors sm:h-16 sm:w-16 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#688575] ${
                        isSelected
                          ? 'border-[#688575] bg-[#E3EDE6] text-[#486755]'
                          : 'border-[#E5EAE5] bg-white text-[#737D76]'
                      }`}
                    >
                      <SymptomIcon size={25} strokeWidth={1.8} />
                      {isSelected && (
                        <Check
                          size={13}
                          strokeWidth={3}
                          className="absolute bottom-10 right-1 rounded-full bg-[#688575] p-0.5 text-white"
                        />
                      )}
                    </button>

                    {/* 증상 이름 */}
                    <span className="min-h-8 break-keep text-center text-xs leading-4 text-[#414A44]">
                      {symptom.name}
                    </span>

                    {/* 즐겨찾기 */}
                    <button
                      type="button"
                      aria-label={`${symptom.name} 즐겨찾기 ${isFavorite ? '해제' : '추가'}`}
                      aria-pressed={isFavorite}
                      onClick={() => void toggleFavorite(symptom.id)}
                      className={`absolute -right-0.5 -top-1 flex h-7 w-7 items-center justify-center rounded-full border bg-white shadow-sm ${
                        isFavorite
                          ? 'border-[#C9D9CD] text-[#688575]'
                          : 'border-gray-200 text-gray-300'
                      }`}
                    >
                      <Star
                        size={13}
                        fill={isFavorite ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAll(!showAll)
                setSearch('')
                setCategory('all')
              }}
              className="mt-4 flex w-full items-center justify-center gap-1 py-3 text-sm font-medium text-[#688575]"
            >
              {showAll ? (
                <>
                  접기 <ChevronUp size={16} />
                </>
              ) : (
                <>
                  전체 증상 보기 <ChevronDown size={16} />
                </>
              )}
            </button>

            {selected.length > 0 && (
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#E3EDE6] px-4 py-3" role="status">
                <span className="text-sm font-medium text-[#486755]">{selected.length}개 선택했어</span>
                <button type="button" onClick={() => setSelected([])}
                  className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[#486755]">
                  선택 초기화
                </button>
              </div>
            )}

            {selected.length === 0 && (
              <button type="button" onClick={() => setDetailsRecordId(getLocalDate())}
                className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl border border-[#C9D9CD] bg-white px-4 py-3 font-semibold text-[#486755]">
                증상 없음 · 일기로 넘어가기
              </button>
            )}

            <button
              type="button"
              onClick={saveRecord}
              disabled={selected.length === 0 || saving}
              className="mt-5 flex min-h-14 w-full items-center justify-center rounded-2xl bg-[#688575] px-4 py-4 font-semibold text-white disabled:opacity-40"
            >
              {saving
                ? '저장 중...'
                : `${selected.length}개 증상 기록하기`}
            </button>

            {message && (
              <p role="status" className="mt-3 text-center text-sm text-gray-600">
                {message}
              </p>
            )}

            {selected.some(id =>
              ['self_harm_urge', 'self_harm_action', 'suicidal_thoughts'].includes(id)
            ) && (
              <div className="mt-5 rounded-2xl border border-gray-200 bg-white p-4">
                <p className="text-sm font-semibold">
                  지금 안전한 상태인가요?
                </p>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  위험하다고 느낀다면 기록보다 안전이 먼저야.
                  위험한 장소나 물건에서 벗어나고,
                  가까운 사람이나 119에 도움을 요청해 줘.
                </p>
              </div>
            )}

              </>
            ))}

            <MedicationTracker />
            </>
          )
        ) : page === 'history' ? (
          <>
            <h2 className="mb-5 text-lg font-semibold">
              나의 기록
            </h2>

            {historyError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {historyError}
              </p>
            )}

            <div className="mb-5 space-y-4">
              <RecordCalendar
                selectedDate={selectedDate}
                recordedDates={records?.map(record => record.date) ?? []}
                medicationDates={[...new Set((medicationLogs ?? []).map(log => log.date))]}
                onSelectDate={date => {
                  setSelectedDate(date)
                  setEditingId(null)
                  setDeletingId(null)
                }}
              />

              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">기록 보기</h3>
                <div className="flex rounded-xl bg-white p-1" role="group" aria-label="조회 기간">
                  {([1, 2, 4] as const).map(weeks => (
                    <button
                      key={weeks}
                      type="button"
                      aria-pressed={viewWeeks === weeks}
                      onClick={() => {
                        setViewWeeks(weeks)
                        setEditingId(null)
                        setDeletingId(null)
                      }}
                      className={`rounded-lg px-4 py-2 text-sm ${
                        viewWeeks === weeks
                          ? 'bg-[#688575] font-semibold text-white'
                          : 'text-gray-500'
                      }`}
                    >
                      {weeks}주
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-gray-500">
                {rangeStart} ~ {selectedDate} · {getRelativeDateLabel(selectedDate)} 기준
              </p>
            </div>

            {visibleDates.length === 0 ? (
              <p className="rounded-2xl bg-white p-5 text-center text-sm text-gray-400">
                선택한 기간에 기록이 없어.
              </p>
            ) : (
              visibleDates.map(date => {
                const record = records?.find(item => item.date === date)
                const dayLogs = (medicationLogs ?? []).filter(log => log.date === date)
                return (
                  <article key={date} className="mb-3 rounded-2xl border border-gray-100 bg-white p-4">
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{getRelativeDateLabel(date)}</p>
                        <p className="mt-1 text-xs text-gray-500">{date}</p>
                      </div>
                      {record && editingId !== record.date && (
                        <div className="flex gap-1">
                          <button type="button" aria-label="기록 수정"
                            onClick={() => { setDeletingId(null); setEditingId(record.date) }}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                            <Pencil size={17} />
                          </button>
                          <button type="button" aria-label="기록 삭제"
                            onClick={() => { setEditingId(null); setDeletingId(record.date) }}
                            className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">
                            <Trash2 size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                    {record && editingId === record.date ? (
                      <RecordEditor record={record} onClose={() => { setEditingId(null); void refreshRecords() }} />
                    ) : record ? (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {record.symptoms.length === 0 && <span className="rounded-lg bg-[#E3EDE6] px-2 py-1 text-xs text-[#486755]">증상 없음</span>}
                          {record.symptoms.map(id => {
                            const symptom = symptoms.find(item => item.id === id || item.name === id)
                            return <span key={id} className="rounded-lg bg-[#F0F3F0] px-2 py-1 text-xs">{symptom?.name ?? id}</span>
                          })}
                        </div>
                        {record.severity != null && (
                          <p className="mt-3 text-sm text-[#688575]">
                            증상 강도: {['', '가벼웠어', '보통이었어', '꽤 힘들었어', '일상생활이 어려울 정도였어'][record.severity] ?? `${record.severity}단계`}
                          </p>
                        )}
                        {record.note && (
                          <div className="mt-3 rounded-xl bg-[#F8F9F7] p-3">
                            <p className="mb-2 text-xs font-semibold text-gray-500">오늘의 일기</p>
                            <p className="whitespace-pre-wrap break-words text-sm leading-6">{record.note}</p>
                          </div>
                        )}
                        {deletingId === record.date && (
                          <div className="mt-4 rounded-xl bg-[#FFF4F2] p-3">
                            <p className="mb-3 text-sm text-gray-700">이 증상 기록을 삭제할까? 복약 기록은 유지돼.</p>
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setDeletingId(null)}
                                className="flex-1 rounded-lg border border-gray-200 bg-white py-2 text-sm">취소</button>
                              <button type="button" onClick={() => { if (record.date !== undefined) void deleteRecord(record.date) }}
                                className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-medium text-white">삭제하기</button>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-400">이 날짜에는 증상 기록이 없어.</p>
                    )}
                    {dayLogs.length > 0 && (
                      <div className="mt-4 border-t border-gray-100 pt-3">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#486755]">
                          <Pill size={16} /> 복약 기록
                        </div>
                        <div className="space-y-2">
                          {dayLogs.map(log => {
                            const med = medications?.find(item => item.id === log.medicationId)
                            return (
                              <div key={`${log.medicationId}-${log.date}`} className="flex items-center justify-between gap-2 text-sm">
                                <span className="min-w-0 break-words">
                                  {med ? `${med.name}${med.dosage ? ` ${med.dosage}` : ''}` : '삭제된 약'}
                                </span>
                                <span className={log.status === 'taken' ? 'shrink-0 text-[#688575]' : 'shrink-0 text-gray-500'}>
                                  {log.status === 'taken' ? '복용 완료' : '미복용 기록'}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </>
        ) : page === 'analytics' ? (
          <CombinedAnalytics />
        ) : (
          <section>
            <h2 className="mb-2 text-lg font-semibold">설정</h2>
            <p className="text-sm text-gray-500">내 기록과 데이터를 관리할 수 있어.</p>
            <AccountSettings />
            <DataBackup />
          </section>
        )}
      </main>

      <nav className="fixed bottom-0 left-1/2 flex w-full max-w-md -translate-x-1/2 border-t border-gray-200 bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setPage('today')}
          className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs ${
            page === 'today'
              ? 'font-semibold text-[#688575]'
              : 'text-gray-400'
          }`}
        >
          <House size={22} />
          오늘
        </button>

        <button
          type="button"
          onClick={() => setPage('history')}
          className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs ${
            page === 'history'
              ? 'font-semibold text-[#688575]'
              : 'text-gray-400'
          }`}
        >
          <CalendarDays size={22} />
          기록
        </button>

        <button
          type="button"
          onClick={() => setPage('analytics')}
          aria-current={page === 'analytics' ? 'page' : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs ${
            page === 'analytics' ? 'font-semibold text-[#688575]' : 'text-gray-400'
          }`}
        >
          <ChartNoAxesCombined size={22} />
          분석
        </button>

        <button
          type="button"
          onClick={() => setPage('settings')}
          aria-current={page === 'settings' ? 'page' : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs ${
            page === 'settings'
              ? 'font-semibold text-[#688575]'
              : 'text-gray-400'
          }`}
        >
          <Settings2 size={22} />
          설정
        </button>
      </nav>
    </div>
  )
}

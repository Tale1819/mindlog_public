import { useState } from 'react'
import Analytics from './Analytics'
import VisitSummary from './VisitSummary'

type View = 'summary' | 'stats'

export default function CombinedAnalytics() {
  const [view, setView] = useState<View>('summary')

  return (
    <section>
      <h2 className="text-xl font-bold text-[#28332E]">내 기록 분석</h2>
      <p className="mt-1 text-sm text-gray-500">내 기록을 한눈에 살펴보거나 자세히 확인해 봐.</p>
      <div className="mt-5 mb-5 flex rounded-xl bg-white p-1" role="group" aria-label="분석 화면 선택">
        <button type="button" aria-pressed={view === 'summary'}
          onClick={() => setView('summary')}
          className={`min-h-11 flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition-colors ${view === 'summary' ? 'bg-[#688575] text-white' : 'text-gray-500'}`}>
          한눈에 보기
        </button>
        <button type="button" aria-pressed={view === 'stats'}
          onClick={() => setView('stats')}
          className={`min-h-11 flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition-colors ${view === 'stats' ? 'bg-[#688575] text-white' : 'text-gray-500'}`}>
          상세 통계
        </button>
      </div>
      {view === 'summary' ? <VisitSummary /> : <Analytics />}
    </section>
  )
}

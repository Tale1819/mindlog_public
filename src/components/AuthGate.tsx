import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { clearMindLogCache } from '../lib/mindlogApi'

export default function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) { return }
    const client = supabase
    let active = true
    let currentUserId: string | null = null
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      if (!active) return
      const nextUserId = next?.user.id ?? null
      if (currentUserId !== nextUserId) {
        clearMindLogCache()
        currentUserId = nextUserId
      }
      setSession(next)
      setLoading(false)
    })
    void client.auth.getSession().then(({ data, error: authError }) => {
      if (!active) return
      if (authError) setError('로그인 상태를 확인하지 못했어. 다시 시도해 줘.')
      const nextUserId = data.session?.user.id ?? null
      if (currentUserId !== nextUserId) {
        clearMindLogCache()
        currentUserId = nextUserId
      }
      setSession(data.session)
      setLoading(false)
    }).catch(() => {
      if (active) { setError('로그인 상태를 확인하지 못했어. 새로고침해 줘.'); setLoading(false) }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  async function login() {
    if (!supabase || busy) return
    setBusy(true)
    setError('')
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (authError) throw authError
    } catch (err) {
      console.error(err)
      setError('Google 로그인을 시작하지 못했어. Supabase 설정을 확인해 줘.')
      setBusy(false)
    }
  }

  if (loading && supabase) return (
    <div className="flex min-h-dvh items-center justify-center bg-[#f8faf8] px-5 py-8 text-sm text-gray-500" role="status">
      로그인 확인 중...
    </div>
  )
  if (session) return <div key={session.user.id}>{children}</div>
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f8faf8] px-5 py-8">
      <section className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#688575]">MINDLOG</p>
        <h1 className="mt-4 text-2xl font-bold text-gray-800">나를 기록하는 작은 습관</h1>
        <p className="mt-3 text-sm leading-6 text-gray-500">
          내 마음과 몸의 상태를 간단히 기록해 봐. Google 계정으로 로그인하면 시작할 수 있어.
        </p>
        {!supabase ? (
          <p role="alert" className="mt-6 text-sm text-red-600">
            Supabase 연결 정보가 없어. .env.local의 VITE_SUPABASE_URL과 VITE_SUPABASE_PUBLISHABLE_KEY를 확인해 줘.
          </p>
        ) : (
          <button type="button" onClick={() => void login()} disabled={busy}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm font-semibold text-gray-700 disabled:opacity-50">
            <span aria-hidden="true" className="text-lg font-bold">G</span>
            {busy ? 'Google로 이동 중...' : 'Google 계정으로 로그인'}
          </button>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <p className="mt-6 text-xs leading-5 text-gray-400">
          기록은 로그인한 계정의 Supabase 데이터베이스에 저장돼. 공용 기기에서는 사용 후 로그아웃해 줘.
        </p>
      </section>
    </main>
  )
}

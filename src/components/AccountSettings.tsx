import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export default function AccountSettings() {
  const [session, setSession] = useState<Session | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let active = true
    void client.auth.getSession().then(({ data, error: authError }) => {
      if (!active) return
      if (authError) setError('로그인 상태를 확인하지 못했어.')
      else setSession(data.session)
    })
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  async function signInWithGoogle() {
    if (!supabase || busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (authError) throw authError
    } catch (err) {
      console.error(err)
      setError('Google 로그인을 시작하지 못했어. Supabase Google 제공자 설정을 확인해 줘.')
      setBusy(false)
    }
  }

  async function signOut() {
    if (!supabase || busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      const { error: authError } = await supabase.auth.signOut()
      if (authError) throw authError
      setMessage('로그아웃했어. 다시 로그인하면 계정의 기록을 불러올 수 있어.')
    } catch (err) {
      console.error(err)
      setError('로그아웃하지 못했어.')
    } finally { setBusy(false) }
  }

  return (
    <section className="mt-5 rounded-2xl border border-gray-100 bg-white p-4">
      <h3 className="font-semibold">계정 · 클라우드</h3>
      {!supabase ? (
        <p className="mt-2 text-sm leading-6 text-gray-500">
          Supabase 연결 정보가 없어. .env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_PUBLISHABLE_KEY를 설정해 줘.
        </p>
      ) : session ? (
        <>
          <p className="mt-2 break-all text-sm text-gray-600">로그인: {session.user.email ?? '이메일 없음'}</p>
          <p className="mt-2 text-xs leading-5 text-gray-500">
            증상·복약 기록은 로그인한 계정의 Supabase 데이터베이스에 저장되고 동기화돼.
          </p>
          <button type="button" disabled={busy} onClick={() => void signOut()}
            className="mt-4 rounded-xl border border-gray-200 px-4 py-3 text-sm disabled:opacity-50">
            로그아웃
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-xs leading-5 text-gray-500">
            Google 계정으로 로그인하면 계정에 저장된 기록을 불러올 수 있어.
          </p>
          <button type="button" disabled={busy} onClick={() => void signInWithGoogle()}
            className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 disabled:opacity-50">
            <span aria-hidden="true" className="text-lg font-bold">G</span>
            {busy ? 'Google로 이동 중...' : 'Google 계정으로 로그인'}
          </button>
        </>
      )}
      {message && <p role="status" className="mt-3 text-xs text-[#486755]">{message}</p>}
      {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
    </section>
  )
}

import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { exportMindLogBackup, restoreMindLogBackup, type MindLogBackupV2 } from '../lib/mindlogApi'

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const unique = (values: string[]) => new Set(values).size === values.length

function validate(v: unknown): v is MindLogBackupV2 {
  if (!isObject(v) || v.format !== 'mindlog-backup' || v.version !== 2 ||
      !isString(v.exportedAt)) return false
  const { records, favorites, medications, medicationLogs } = v
  if (!Array.isArray(records) || !Array.isArray(favorites) ||
      !Array.isArray(medications) || !Array.isArray(medicationLogs)) return false
  if (!records.every(r => isObject(r) && isDate(r.date) && isString(r.createdAt) &&
    Array.isArray(r.symptoms) && r.symptoms.every(isString) &&
    (r.severity === null || (Number.isInteger(r.severity) && Number(r.severity) >= 1 && Number(r.severity) <= 4)) &&
    (r.note === null || isString(r.note)))) return false
  if (!favorites.every(f => isObject(f) && isString(f.id) && typeof f.enabled === 'boolean')) return false
  if (!medications.every(m => isObject(m) && isUuid(m.id) && isString(m.name) &&
    isString(m.dosage) && isString(m.scheduledTime) &&
    typeof m.active === 'boolean' && isString(m.createdAt))) return false
  if (!medicationLogs.every(l => isObject(l) && isUuid(l.medicationId) &&
    isDate(l.date) && (l.status === 'taken' || l.status === 'missed') &&
    isString(l.recordedAt))) return false
  const rs = records as MindLogBackupV2['records']
  const fs = favorites as MindLogBackupV2['favorites']
  const ms = medications as MindLogBackupV2['medications']
  const ls = medicationLogs as MindLogBackupV2['medicationLogs']
  if (!unique(rs.map(r => r.date)) || !unique(fs.map(f => f.id)) ||
      !unique(ms.map(m => m.id)) ||
      !unique(ls.map(l => l.medicationId + ':' + l.date))) return false
  const medIds = new Set(ms.map(m => m.id))
  return ls.every(l => medIds.has(l.medicationId))
}

export default function DataBackup() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<MindLogBackupV2 | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function exportData() {
    setBusy(true); setError(''); setMessage('')
    try {
      const data = await exportMindLogBackup()
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'mindlog-backup-' + new Date().toISOString().slice(0, 10) + '.json'
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      setMessage('Supabase 기록을 백업했어. 파일은 안전하게 보관해 줘.')
    } catch (e) {
      console.error(e); setError('백업 파일을 만들지 못했어.')
    } finally { setBusy(false) }
  }

  async function selectFile(file?: File) {
    setPending(null); setMessage(''); setError('')
    if (!file) return
    if (file.size > 20 * 1024 * 1024) { setError('20MB 이하 파일만 가져올 수 있어.'); return }
    try {
      const data: unknown = JSON.parse(await file.text())
      if (!validate(data)) {
        setError(isObject(data) && data.version === 1
          ? '이전 버전 백업 파일이야. 현재는 Supabase 버전 2 백업만 복원할 수 있어.'
          : '백업 파일 형식이 올바르지 않아. 버전 2 백업 파일인지 확인해 줘.')
        return
      }
      setPending(data)
    } catch { setError('JSON 파일을 읽지 못했어.') }
  }

  async function restore() {
    if (!pending || busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      await restoreMindLogBackup(pending)
      setPending(null)
      setMessage('복원 완료! 기존 기록은 유지하고 없는 항목만 추가했어. 최신 내용을 보려면 새로고침해 줘.')
    } catch (e) {
      console.error(e)
      setError('복원 중 오류가 발생했어. 일부 항목은 이미 추가됐을 수 있어. 백업 파일을 보관하고 다시 확인해 줘.')
    } finally { setBusy(false) }
  }

  return (
    <section className="mt-7 rounded-2xl border border-gray-100 bg-white p-4">
      <h3 className="font-semibold">데이터 백업 · 복원</h3>
      <p className="mt-2 text-xs leading-5 text-gray-500">
        Supabase의 증상·일기·즐겨찾기·약 목록·복용 기록을 JSON 파일로 저장해.
        파일에는 민감한 건강 정보가 암호화되지 않은 상태로 들어 있으니 공유하거나 공개 저장소에 올리지 마.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => void exportData()}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#E3EDE6] px-2 py-3 text-sm font-medium text-[#486755] disabled:opacity-50">
          <Download size={16} /> 백업하기
        </button>
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-2 py-3 text-sm disabled:opacity-50">
          <Upload size={16} /> 파일 가져오기
        </button>
      </div>
      <input ref={inputRef} type="file" accept=".json,application/json" className="hidden"
        onChange={event => { void selectFile(event.target.files?.[0]); event.target.value = '' }} />
      {pending && (
        <div className="mt-4 rounded-xl border border-[#C9D9CD] bg-[#F4F8F4] p-3">
          <p className="text-sm font-semibold text-[#486755]">백업에 없는 기록만 추가할까?</p>
          <p className="mt-2 text-xs leading-5 text-gray-600">
            현재 데이터는 삭제하거나 덮어쓰지 않아. 같은 날짜의 기록과 동일한 약 ID는 기존 값을 유지해.
            복원 파일: 증상 {pending.records.length}건, 약 {pending.medications.length}개,
            복약 {pending.medicationLogs.length}건.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={() => setPending(null)}
              className="flex-1 rounded-lg bg-white py-2 text-sm">취소</button>
            <button type="button" disabled={busy} onClick={() => void restore()}
              className="flex-1 rounded-lg bg-[#688575] py-2 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? '복원 중...' : '없는 기록 추가'}
            </button>
          </div>
        </div>
      )}
      {message && <p role="status" className="mt-3 text-xs text-[#486755]">{message}</p>}
      {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
    </section>
  )
}

import { supabase } from './supabase'

/**
 * Supabase is the source of truth. Every write includes the signed-in user ID;
 * server-side RLS remains the authority for all access decisions.
 */
async function sessionClient() {
  if (!supabase) throw new Error('Supabase 연결 설정이 없어.')
  // getSession reads the locally cached session instead of calling Auth on every query.
  // Database RLS still validates the JWT and enforces row ownership server-side.
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.user) throw new Error('로그인이 필요해.')
  return { client: supabase, userId: data.session.user.id }
}


// Cache keys are scoped to the authenticated user. A generation counter prevents
// responses from in-flight requests repopulating a cleared or invalidated cache.
const cache = new Map<string, { expires: number; value: unknown }>()
const pending = new Map<string, Promise<unknown>>()
const generations = new Map<string, number>()
const CACHE_MS = 60_000
let cacheEpoch = 0

export function clearMindLogCache(): void {
  cacheEpoch += 1
  cache.clear()
  pending.clear()
  generations.clear()
}
async function cached<T>(userId: string, key: string, fetcher: () => Promise<T>): Promise<T> {
  const scoped = `${userId}:${key}`
  const entry = cache.get(scoped)
  if (entry && entry.expires > Date.now()) return entry.value as T
  const inFlight = pending.get(scoped)
  if (inFlight) return inFlight as Promise<T>
  const epoch = cacheEpoch
  const generation = generations.get(scoped) ?? 0
  const request = fetcher().then(value => {
    if (epoch === cacheEpoch && generation === (generations.get(scoped) ?? 0)) {
      cache.set(scoped, { value, expires: Date.now() + CACHE_MS })
    }
    return value
  }).finally(() => {
    if (pending.get(scoped) === request) pending.delete(scoped)
  })
  pending.set(scoped, request)
  return request
}
function invalidate(userId: string, ...keys: string[]) {
  for (const key of keys) {
    const scoped = `${userId}:${key}`
    cache.delete(scoped)
    pending.delete(scoped)
    generations.set(scoped, (generations.get(scoped) ?? 0) + 1)
  }
}

export interface CloudRecord {
  date: string
  createdAt: string
  symptoms: string[]
  severity: number | null
  note: string | null
}

export interface CloudFavorite {
  id: string
  enabled: boolean
}

export interface CloudMedication {
  id: string
  name: string
  dosage: string
  scheduledTime: string
  active: boolean
  createdAt: string
}

export interface CloudMedicationLog {
  medicationId: string
  date: string
  status: 'taken' | 'missed'
  recordedAt: string
}

export async function listRecords(): Promise<CloudRecord[]> {
  const { client, userId } = await sessionClient()
  return cached(userId, 'records', async () => {
  const { data, error } = await client.from('symptom_records')
    .select('date,created_at,symptoms,severity,note')
    .eq('user_id', userId).order('date', { ascending: false })
  if (error) throw error
  return (data ?? []).map(r => ({
    date: r.date, createdAt: r.created_at, symptoms: r.symptoms,
    severity: r.severity, note: r.note,
  }))
  })
}

export async function saveRecord(record: Omit<CloudRecord, 'createdAt'>): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('symptom_records').upsert({
    user_id: userId, date: record.date, symptoms: record.symptoms,
    severity: record.severity, note: record.note, updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,date' })
  if (error) throw error
  invalidate(userId, 'records')
}

export async function deleteRecord(date: string): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('symptom_records')
    .delete().eq('user_id', userId).eq('date', date)
  if (error) throw error
  invalidate(userId, 'records')
}

export async function listFavorites(): Promise<CloudFavorite[]> {
  const { client, userId } = await sessionClient()
  return cached(userId, 'favorites', async () => {
  const { data, error } = await client.from('favorite_settings')
    .select('symptom_id,enabled').eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map(r => ({ id: r.symptom_id, enabled: r.enabled }))
  })
}

export async function setFavorite(id: string, enabled: boolean): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('favorite_settings').upsert({
    user_id: userId, symptom_id: id, enabled, updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,symptom_id' })
  if (error) throw error
  invalidate(userId, 'favorites')
}

export async function listMedications(): Promise<CloudMedication[]> {
  const { client, userId } = await sessionClient()
  return cached(userId, 'medications', async () => {
  const { data, error } = await client.from('medications')
    .select('id,name,dosage,scheduled_time,active,created_at')
    .eq('user_id', userId).order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map(m => ({
    id: m.id, name: m.name, dosage: m.dosage,
    scheduledTime: m.scheduled_time, active: m.active, createdAt: m.created_at,
  }))
  })
}

export async function addMedication(medication: Pick<CloudMedication, 'name' | 'dosage' | 'scheduledTime'>): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('medications').insert({
    user_id: userId, name: medication.name, dosage: medication.dosage,
    scheduled_time: medication.scheduledTime,
  })
  if (error) throw error
  invalidate(userId, 'medications')
}

export async function setMedicationActive(id: string, active: boolean): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('medications').update({
    active, updated_at: new Date().toISOString(),
  }).eq('id', id).eq('user_id', userId)
  if (error) throw error
  invalidate(userId, 'medications')
}

export async function listMedicationLogs(): Promise<CloudMedicationLog[]> {
  const { client, userId } = await sessionClient()
  return cached(userId, 'medicationLogs', async () => {
  const { data, error } = await client.from('medication_logs')
    .select('medication_id,date,status,recorded_at').eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map(l => ({
    medicationId: l.medication_id, date: l.date,
    status: l.status as CloudMedicationLog['status'], recordedAt: l.recorded_at,
  }))
  })
}

export async function setMedicationLog(medicationId: string, date: string, status: CloudMedicationLog['status']): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('medication_logs').upsert({
    user_id: userId, medication_id: medicationId, date, status,
    recorded_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,medication_id,date' })
  if (error) throw error
  invalidate(userId, 'medicationLogs')
}

export async function deleteMedicationLog(medicationId: string, date: string): Promise<void> {
  const { client, userId } = await sessionClient()
  const { error } = await client.from('medication_logs').delete()
    .eq('user_id', userId).eq('medication_id', medicationId).eq('date', date)
  if (error) throw error
  invalidate(userId, 'medicationLogs')
}

export async function deleteMedication(id: string): Promise<void> {
  const { client, userId } = await sessionClient()
  // medication_logs references medications with ON DELETE CASCADE.
  const { data, error } = await client.from('medications')
    .delete().eq('id', id).eq('user_id', userId).select('id')
  if (error) throw error
  invalidate(userId, 'medications', 'medicationLogs')
  if (!data?.length) throw new Error('삭제할 약을 찾지 못했어.')
}


export interface MindLogBackupV2 {
  format: 'mindlog-backup'
  version: 2
  exportedAt: string
  records: CloudRecord[]
  favorites: CloudFavorite[]
  medications: CloudMedication[]
  medicationLogs: CloudMedicationLog[]
}

export async function exportMindLogBackup(): Promise<MindLogBackupV2> {
  const [records, favorites, medications, medicationLogs] = await Promise.all([
    listRecords(), listFavorites(), listMedications(), listMedicationLogs(),
  ])
  return {
    format: 'mindlog-backup', version: 2, exportedAt: new Date().toISOString(),
    records, favorites, medications, medicationLogs,
  }
}

// Non-destructive import: only missing rows are inserted. Existing entries are never
// deleted or overwritten. A failed network request may leave a partial import.
export async function restoreMindLogBackup(backup: MindLogBackupV2): Promise<void> {
  const { client, userId } = await sessionClient()
  const existing = await exportMindLogBackup()
  const recordDates = new Set(existing.records.map(r => r.date))
  const favoriteIds = new Set(existing.favorites.map(f => f.id))
  const medicationIds = new Set(existing.medications.map(m => m.id))
  const logKeys = new Set(existing.medicationLogs.map(l => l.medicationId + ':' + l.date))
  const records = backup.records.filter(r => !recordDates.has(r.date))
  const favorites = backup.favorites.filter(f => !favoriteIds.has(f.id))
  const medications = backup.medications.filter(m => !medicationIds.has(m.id))
  const logs = backup.medicationLogs.filter(l => !logKeys.has(l.medicationId + ':' + l.date))
  async function insert(table: 'symptom_records' | 'favorite_settings' | 'medications' | 'medication_logs', rows: Record<string, unknown>[]) {
    if (!rows.length) return
    const { error } = await client.from(table).insert(rows)
    if (error) throw error
  }
  try {
    await insert('symptom_records', records.map(r => ({
      user_id: userId, date: r.date, created_at: r.createdAt,
      symptoms: r.symptoms, severity: r.severity, note: r.note,
    })))
    await insert('favorite_settings', favorites.map(f => ({
      user_id: userId, symptom_id: f.id, enabled: f.enabled,
    })))
    await insert('medications', medications.map(m => ({
      id: m.id, user_id: userId, name: m.name, dosage: m.dosage,
      scheduled_time: m.scheduledTime, active: m.active, created_at: m.createdAt,
    })))
    await insert('medication_logs', logs.map(l => ({
      user_id: userId, medication_id: l.medicationId, date: l.date,
      status: l.status, recorded_at: l.recordedAt,
    })))
  } finally {
    invalidate(userId, 'records', 'favorites', 'medications', 'medicationLogs')
  }
}

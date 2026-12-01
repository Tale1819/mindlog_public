
import Dexie, { type Table } from 'dexie'

export interface SymptomRecord {
  id?: number
  date: string
  createdAt: string
  symptoms: string[]
  severity: number | null
  note: string | null
}

export interface FavoriteSetting {
  id: string
  enabled: boolean
}

export interface Medication {
  id?: number
  name: string
  dosage: string
  scheduledTime: string
  active: boolean
  createdAt: string
}

export interface MedicationLog {
  id?: number
  medicationId: number
  date: string // YYYY-MM-DD (현지 날짜)
  status: 'taken' | 'missed'
  recordedAt: string
}

class MindLogDB extends Dexie {
  records!: Table<SymptomRecord, number>
  favorites!: Table<FavoriteSetting, string>
  medications!: Table<Medication, number>
  medicationLogs!: Table<MedicationLog, number>

  constructor() {
    super('MindLogDB')

    this.version(1).stores({
      records: '++id, createdAt',
    })

    this.version(2).stores({
      records: '++id, createdAt',
      favorites: 'id',
    })

    this.version(3).stores({
      records: '++id, createdAt',
      favorites: 'id',
      medications: '++id, active',
      medicationLogs: '++id, &[medicationId+date], date',
    })

    this.version(4)
      .stores({
        records: '++id, &date, createdAt',
        favorites: 'id',
        medications: '++id, active',
        medicationLogs: '++id, &[medicationId+date], date',
      })
      .upgrade(async tx => {
        const records = await tx.table<SymptomRecord, number>('records').toArray()

        const groups = new Map<string, SymptomRecord[]>()

        for (const record of records) {
          const created = new Date(record.createdAt)

          // 기존 UTC 시각을 한국 날짜로 변환
          const date = Number.isNaN(created.getTime())
            ? 'unknown-' + record.id
            : new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Seoul',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
              }).format(created)

          const existing = groups.get(date) ?? []
          existing.push(record)
          groups.set(date, existing)
        }

        // 기존 records를 먼저 비워야 고유 date 인덱스 충돌을 피할 수 있음
        await tx.table('records').clear()

        for (const [date, items] of groups) {
          items.sort((a, b) => a.createdAt.localeCompare(b.createdAt))

          const mergedSymptoms = [
            ...new Set(items.flatMap(item => item.symptoms)),
          ]

          const diaries = items
            .filter(item => item.note?.trim())
            .map(item => item.note!.trim())

          await tx.table('records').add({
            date,
            createdAt: items[0].createdAt,
            symptoms: mergedSymptoms,
            severity:
              [...items].reverse().find(item => item.severity != null)
                ?.severity ?? null,
            note: diaries.length ? diaries.join('\n\n---\n\n') : null,
          })
        }
      })
  }
}

export const db = new MindLogDB()

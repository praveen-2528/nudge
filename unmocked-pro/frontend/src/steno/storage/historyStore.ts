import type { SpeechEngineMode } from '../dictation/speechEngine'
import type { EvaluationResult } from '../engine/types'

export interface AttemptRecord {
  id: string
  createdAt: string
  passageTitle: string
  masterText: string
  typedText: string
  dictationWpm: number
  result: EvaluationResult
}

const DRAFT_STORAGE_PREFIX = 'ssc_steno_setup_draft_v2'

export class StenoUnauthorizedError extends Error {
  constructor() {
    super('Authentication required for SSC Steno Skill Studio.')
    this.name = 'StenoUnauthorizedError'
  }
}

async function requestHistoryJson(
  url: string,
  init?: RequestInit,
): Promise<{ records?: AttemptRecord[]; error?: string }> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })

  if (res.status === 401) {
    throw new StenoUnauthorizedError()
  }

  let data: { records?: AttemptRecord[]; error?: string } = {}
  try {
    data = await res.json()
  } catch {
    data = {}
  }

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export async function loadAttemptHistory(): Promise<AttemptRecord[]> {
  const data = await requestHistoryJson('/api/steno/history', { method: 'GET' })
  return Array.isArray(data.records) ? data.records : []
}

export async function saveAttemptRecord(
  record: AttemptRecord,
): Promise<AttemptRecord[]> {
  const data = await requestHistoryJson('/api/steno/history', {
    method: 'POST',
    body: JSON.stringify(record),
  })
  return Array.isArray(data.records) ? data.records : []
}

export async function deleteAttemptRecord(id: string): Promise<AttemptRecord[]> {
  const data = await requestHistoryJson(
    `/api/steno/history/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return Array.isArray(data.records) ? data.records : []
}

export async function clearAttemptHistory(): Promise<AttemptRecord[]> {
  await requestHistoryJson('/api/steno/history', { method: 'DELETE' })
  return []
}

export interface SetupDraft {
  masterText: string
  passageTitle: string
  wpm: number
  grade: 'grade-d' | 'grade-c'
  category: 'UR' | 'OBC' | 'EWS' | 'SC' | 'ST' | 'ESM' | 'PwBD'
  language: 'en' | 'hi'
  engineMode?: SpeechEngineMode
  ssmlVoiceName?: string | null
  browserVoiceURI?: string | null
  pitch?: number
  dictationMinutes?: number
  targetWords?: number
  topicPresetId?: string
  customTopic?: string
  difficulty?: string
  includeBreakSymbols?: boolean
}

function draftKeyForUser(userId?: string | number | null): string {
  return userId ? `${DRAFT_STORAGE_PREFIX}:${userId}` : DRAFT_STORAGE_PREFIX
}

export function loadSetupDraft(userId?: string | number | null): Partial<SetupDraft> | null {
  try {
    const raw = localStorage.getItem(draftKeyForUser(userId))
    if (!raw) return null
    return JSON.parse(raw) as Partial<SetupDraft>
  } catch {
    return null
  }
}

export function saveSetupDraft(
  draft: SetupDraft,
  userId?: string | number | null,
): void {
  try {
    localStorage.setItem(draftKeyForUser(userId), JSON.stringify(draft))
  } catch {
    // Ignore storage errors
  }
}

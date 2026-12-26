import { collection, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore'
import { db } from './firebase.js'

// Layout:
//   users/{uid}                          profile, preferences, theme
//   users/{uid}/habits/{habitId}
//   users/{uid}/tasks/{taskId}
//   users/{uid}/focusSessions/{sessionId}
//   users/{uid}/completions/{YYYY-MM-DD} { habitIds: [] }

export const defaultHabits = [
  { id: 1, name: 'Morning Exercise', icon: '🏃' },
  { id: 2, name: 'Reading', icon: '📚' },
  { id: 3, name: 'Prayer', icon: '🤲' },
  { id: 4, name: 'Deep Work', icon: '🎯' },
  { id: 5, name: 'Meditation', icon: '🧘' },
]

export const defaultPreferences = {
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
}

// Data saved by the earlier browser-only version. It is read, never overwritten.
const legacyKeys = {
  habits: 'lifeAssistantHabits',
  completed: 'lifeAssistantCompleted',
  tasks: 'lifeAssistantTasks',
  focusHistory: 'lifeAssistantFocusSessions',
  preferences: 'lifeAssistantPreferences',
  theme: 'lifeAssistantTheme',
}
const CLAIMED_KEY = 'lifeAssistantMigratedTo'
const BATCH_LIMIT = 400
const WRITE_TIMEOUT_MS = 20_000

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const asList = (value) =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []

function normalizePreferences(saved) {
  return Object.fromEntries(
    Object.entries(defaultPreferences).map(([key, fallback]) => {
      const value = saved?.[key]
      return [key, Number.isInteger(value) && value >= 1 && value <= 120 ? value : fallback]
    })
  )
}

function readLegacyData() {
  if (localStorage.getItem(CLAIMED_KEY)) return null

  const habits = readJson(legacyKeys.habits)
  const completed = readJson(legacyKeys.completed)
  const data = {
    habits: Array.isArray(habits) ? asList(habits) : defaultHabits,
    completed: completed && typeof completed === 'object' && !Array.isArray(completed) ? completed : {},
    tasks: asList(readJson(legacyKeys.tasks)),
    focusHistory: asList(readJson(legacyKeys.focusHistory)),
    preferences: normalizePreferences(readJson(legacyKeys.preferences)),
    theme: localStorage.getItem(legacyKeys.theme) === 'dark' ? 'dark' : 'light',
  }

  const hasUserContent =
    data.tasks.length > 0 ||
    data.focusHistory.length > 0 ||
    Object.values(data.completed).some((ids) => Array.isArray(ids) && ids.length > 0) ||
    JSON.stringify(data.habits) !== JSON.stringify(defaultHabits)

  return hasUserContent ? data : null
}

const byId = (a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true })
const byNewest = (a, b) => String(b.completedAt).localeCompare(String(a.completedAt))

function toDocuments(data) {
  const documents = new Map()
  for (const [name, items] of [
    ['habits', data.habits],
    ['tasks', data.tasks],
    ['focusSessions', data.focusHistory],
  ]) {
    for (const item of items) {
      documents.set(`${name}/${encodeURIComponent(item.id)}`, item)
    }
  }
  for (const [date, habitIds] of Object.entries(data.completed)) {
    if (Array.isArray(habitIds) && habitIds.length > 0) {
      documents.set(`completions/${date}`, { habitIds })
    }
  }
  return documents
}

const toProfile = (data) => ({ preferences: data.preferences, theme: data.theme })

function withTimeout(promise) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Saving took too long.')), WRITE_TIMEOUT_MS)
    ),
  ])
}

export async function openUserStore(user) {
  const userRef = doc(db, 'users', user.id)
  const ref = (path) => doc(db, 'users', user.id, ...path.split('/'))
  const saved = new Map()
  let savedProfile = ''

  async function commit(operations) {
    for (let start = 0; start < operations.length; start += BATCH_LIMIT) {
      const batch = writeBatch(db)
      for (const [path, value] of operations.slice(start, start + BATCH_LIMIT)) {
        if (value === undefined) batch.delete(ref(path))
        else batch.set(ref(path), value)
      }
      await batch.commit()
    }
  }

  async function writeProfile(data, extra = {}) {
    const batch = writeBatch(db)
    batch.set(userRef, { ...toProfile(data), ...extra }, { merge: true })
    await batch.commit()
  }

  function remember(data) {
    saved.clear()
    for (const [path, value] of toDocuments(data)) saved.set(path, JSON.stringify(value))
    savedProfile = JSON.stringify(toProfile(data))
  }

  // Writes only what changed since the last load or save.
  function save(data) {
    const next = toDocuments(data)
    const operations = []
    for (const [path, value] of next) {
      const json = JSON.stringify(value)
      if (saved.get(path) !== json) {
        saved.set(path, json)
        operations.push([path, value])
      }
    }
    for (const path of saved.keys()) {
      if (!next.has(path)) {
        saved.delete(path)
        operations.push([path, undefined])
      }
    }

    const writes = []
    if (operations.length > 0) {
      writes.push(
        commit(operations).catch((error) => {
          // Forget the failed values so the next change retries them.
          for (const [path, value] of operations) saved.set(path, value === undefined ? 'retry' : '')
          throw error
        })
      )
    }
    const profile = JSON.stringify(toProfile(data))
    if (profile !== savedProfile) {
      savedProfile = profile
      writes.push(
        writeProfile(data).catch((error) => {
          savedProfile = ''
          throw error
        })
      )
    }
    return Promise.all(writes)
  }

  const profileSnapshot = await getDoc(userRef)
  let data

  if (profileSnapshot.exists()) {
    const [habits, tasks, focusSessions, completions] = await Promise.all(
      ['habits', 'tasks', 'focusSessions', 'completions'].map((name) =>
        getDocs(collection(db, 'users', user.id, name))
      )
    )
    const profile = profileSnapshot.data()
    data = {
      habits: habits.docs.map((item) => item.data()).sort(byId),
      tasks: tasks.docs.map((item) => item.data()).sort(byId),
      focusHistory: focusSessions.docs.map((item) => item.data()).sort(byNewest),
      completed: Object.fromEntries(completions.docs.map((item) => [item.id, item.data().habitIds])),
      preferences: normalizePreferences(profile.preferences),
      theme: profile.theme === 'dark' ? 'dark' : 'light',
    }
  } else {
    const legacy = readLegacyData()
    const useLegacy =
      legacy !== null &&
      window.confirm(
        `Copy the tasks, habits and focus history saved in this browser into ${user.email}?\n\nThe browser copy is kept either way.`
      )
    data = useLegacy
      ? legacy
      : {
          habits: defaultHabits,
          completed: {},
          tasks: [],
          focusHistory: [],
          preferences: defaultPreferences,
          theme: 'light',
        }

    // The profile is written last: if anything fails, the next sign-in retries.
    await withTimeout(
      commit([...toDocuments(data)]).then(() =>
        writeProfile(data, { name: user.name, email: user.email, createdAt: new Date().toISOString() })
      )
    )
    if (useLegacy) localStorage.setItem(CLAIMED_KEY, user.id)
  }

  remember(data)

  return {
    data,
    save,
    // "Clear all data" also removes the browser copy, but only this account's.
    clearBrowserCopy() {
      if (localStorage.getItem(CLAIMED_KEY) !== user.id) return
      Object.values(legacyKeys).forEach((key) => localStorage.removeItem(key))
    },
  }
}

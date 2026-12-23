
import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { useAuth } from './context/useAuth.js'

const initialHabits = [
  { id: 1, name: 'Morning Exercise', icon: '🏃' },
  { id: 2, name: 'Reading', icon: '📚' },
  { id: 3, name: 'Prayer', icon: '🤲' },
  { id: 4, name: 'Deep Work', icon: '🎯' },
  { id: 5, name: 'Meditation', icon: '🧘' },
]

const defaultPreferences = {
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
}

const appStorageKeys = [
  'lifeAssistantHabits',
  'lifeAssistantCompleted',
  'lifeAssistantTasks',
  'lifeAssistantFocusSessions',
  'lifeAssistantPreferences',
  'lifeAssistantTheme',
]

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function addDays(date, amount) {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
}

function getDateRange(startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return []

  const [year, month, day] = startKey.split('-').map(Number)
  let date = new Date(year, month - 1, day)
  const dates = []
  while (dateKey(date) <= endKey) {
    dates.push(date)
    date = addDays(date, 1)
  }
  return dates
}

function timestampDateKey(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : dateKey(date)
}

function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return dateKey(new Date(year, month - 1, day)) === value
}

function isValidDateOrTimestamp(value) {
  return typeof value === 'string' && (isValidDateKey(value) || Boolean(timestampDateKey(value)))
}

function isValidBackup(data) {
  if (
    !data ||
    data.version !== 1 ||
    !Array.isArray(data.habits) ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.focusHistory) ||
    !data.completed ||
    typeof data.completed !== 'object' ||
    Array.isArray(data.completed) ||
    !['light', 'dark'].includes(data.theme) ||
    !data.preferences ||
    typeof data.preferences !== 'object'
  ) {
    return false
  }

  const validHabits = data.habits.every(
    (habit) =>
      habit &&
      (typeof habit.id === 'number' || typeof habit.id === 'string') &&
      typeof habit.name === 'string' &&
      habit.name.trim().length > 0 &&
      typeof habit.icon === 'string' &&
      (habit.archived === undefined || typeof habit.archived === 'boolean') &&
      (habit.createdAt === undefined || isValidDateOrTimestamp(habit.createdAt)) &&
      (habit.archivedAt === undefined ||
        habit.archivedAt === null ||
        isValidDateOrTimestamp(habit.archivedAt))
  )
  const validTasks = data.tasks.every(
    (task) =>
      task &&
      (typeof task.id === 'number' || typeof task.id === 'string') &&
      typeof task.title === 'string' &&
      typeof task.done === 'boolean' &&
      (task.priority === undefined ||
        ['high', 'medium', 'low'].includes(task.priority)) &&
      (task.dueDate === undefined ||
        task.dueDate === '' ||
        Boolean(taskDueDateKey(task.dueDate))) &&
      (task.createdAt === undefined ||
        task.createdAt === null ||
        isValidDateOrTimestamp(task.createdAt)) &&
      (task.completedAt === undefined ||
        task.completedAt === null ||
        isValidDateOrTimestamp(task.completedAt))
  )
  const validCompletions = Object.entries(data.completed).every(
    ([key, ids]) =>
      isValidDateKey(key) &&
      Array.isArray(ids) &&
      ids.every((id) => typeof id === 'number' || typeof id === 'string')
  )
  const validFocusHistory = data.focusHistory.every(
    (session) =>
      session &&
      (typeof session.id === 'number' || typeof session.id === 'string') &&
      isValidDateOrTimestamp(session.completedAt) &&
      Number.isFinite(session.durationMinutes) &&
      session.durationMinutes > 0 &&
      (session.sessionNumber === undefined ||
        (Number.isInteger(session.sessionNumber) && session.sessionNumber > 0))
  )
  const validPreferences = ['focusMinutes', 'breakMinutes'].every(
    (key) =>
      Number.isInteger(data.preferences[key]) &&
      data.preferences[key] >= 1 &&
      data.preferences[key] <= 120
  )
  const validLongBreak =
    data.preferences.longBreakMinutes === undefined ||
    (Number.isInteger(data.preferences.longBreakMinutes) &&
      data.preferences.longBreakMinutes >= 1 &&
      data.preferences.longBreakMinutes <= 120)

  return (
    validHabits &&
    validTasks &&
    validCompletions &&
    validFocusHistory &&
    validPreferences &&
    validLongBreak
  )
}

function groupReportDates(dates, granularity) {
  const groups = new Map()
  dates.forEach((date) => {
    let start = date
    let key
    let label

    if (granularity === 'week') {
      start = addDays(date, -date.getDay())
      key = dateKey(start)
      label = start.toLocaleDateString('en', { month: 'short', day: 'numeric' })
    } else if (granularity === 'month') {
      key = `${date.getFullYear()}-${date.getMonth()}`
      label = date.toLocaleDateString('en', { month: 'short', year: '2-digit' })
    } else {
      key = dateKey(date)
      label = date.toLocaleDateString('en', { month: 'short', day: 'numeric' })
    }

    if (!groups.has(key)) groups.set(key, { key, label, dates: [] })
    groups.get(key).dates.push(date)
  })
  return Array.from(groups.values())
}

function taskDueDateKey(value) {
  if (typeof value !== 'string' || !value) return ''

  const datePrefix = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/)?.[1]
  if (datePrefix) {
    const [year, month, day] = datePrefix.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return dateKey(date) === datePrefix ? datePrefix : ''
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '' : dateKey(parsed)
}

function getTimerMinutes(mode, preferences) {
  if (mode === 'long-break') return preferences.longBreakMinutes
  if (mode === 'short-break') return preferences.breakMinutes
  return preferences.focusMinutes
}

function getHabitStreak(habitId, completed, today) {
  let date = new Date(today)
  if (!completed[dateKey(date)]?.includes(habitId)) {
    date = addDays(date, -1)
  }

  let streak = 0
  while (completed[dateKey(date)]?.includes(habitId)) {
    streak += 1
    date = addDays(date, -1)
  }
  return streak
}

function TaskRow({ task, todayKey, onToggle, onEdit, onDelete }) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState({
    title: task.title,
    priority: task.priority || 'medium',
    dueDate: taskDueDateKey(task.dueDate),
  })

  function startEditing() {
    setDraft({
      title: task.title,
      priority: task.priority || 'medium',
      dueDate: taskDueDateKey(task.dueDate),
    })
    setIsEditing(true)
  }

  function saveEdit(event) {
    event.preventDefault()
    const title = draft.title.trim()
    if (!title) return

    onEdit(task.id, { ...draft, title })
    setIsEditing(false)
  }

  const dueDateKey = taskDueDateKey(task.dueDate)
  const isOverdue = dueDateKey && dueDateKey < todayKey && !task.done

  return (
    <div className={`task-row ${task.done && !isEditing ? 'task-done' : ''}`}>
      {isEditing ? (
        <form className="task-edit-form" onSubmit={saveEdit}>
          <input
            className="task-edit-input"
            value={draft.title}
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
            aria-label={`Edit task: ${task.title}`}
          />
          <select
            className="task-edit-select"
            value={draft.priority}
            onChange={(event) =>
              setDraft((current) => ({ ...current, priority: event.target.value }))
            }
            aria-label="Task priority"
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input
            className="task-edit-date"
            type="date"
            value={draft.dueDate}
            onChange={(event) =>
              setDraft((current) => ({ ...current, dueDate: event.target.value }))
            }
            aria-label="Task due date"
          />
          <div className="task-edit-actions">
            <button type="submit" className="task-edit-save">Save</button>
            <button
              type="button"
              className="task-edit-cancel"
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <button
            type="button"
            className="task-toggle"
            onClick={() => onToggle(task.id)}
            aria-label={`${task.done ? 'Mark' : 'Complete'} task: ${task.title}`}
          >
            <span className="task-check">{task.done ? '✓' : ''}</span>
            <span className="task-copy">
              <span className="task-title">{task.title}</span>
              <span className="task-meta">
                <span className={`priority-badge priority-${task.priority || 'medium'}`}>
                  {task.priority || 'medium'}
                </span>
                {dueDateKey && (
                  <span className={isOverdue ? 'task-overdue' : ''}>
                    Due {new Date(`${dueDateKey}T00:00:00`).toLocaleDateString()}
                  </span>
                )}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="task-edit"
            onClick={startEditing}
            aria-label={`Edit task: ${task.title}`}
            title="Edit task"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
            </svg>
          </button>
        </>
      )}
      <button
        type="button"
        className="task-delete"
        onClick={() => onDelete(task.id)}
        aria-label={`Delete task: ${task.title}`}
        title="Delete task"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
        </svg>
      </button>
    </div>
  )
}

function App() {
  const { user, logout } = useAuth()
  const weekScrollRef = useRef(null)
  const fileInputRef = useRef(null)
  const timerLoggedRef = useRef(false)

  const [habits, setHabits] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lifeAssistantHabits'))
      return Array.isArray(saved) ? saved : initialHabits
    } catch {
      return initialHabits
    }
  })

  const [completed, setCompleted] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lifeAssistantCompleted'))
      return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
    } catch {
      return {}
    }
  })

  const [tasks, setTasks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lifeAssistantTasks'))
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const [focusHistory, setFocusHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lifeAssistantFocusSessions'))
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lifeAssistantPreferences')) || {}
      return {
        focusMinutes:
          Number.isInteger(saved.focusMinutes) && saved.focusMinutes >= 1 && saved.focusMinutes <= 120
            ? saved.focusMinutes
            : 25,
        breakMinutes:
          Number.isInteger(saved.breakMinutes) && saved.breakMinutes >= 1 && saved.breakMinutes <= 120
            ? saved.breakMinutes
            : 5,
        longBreakMinutes:
          Number.isInteger(saved.longBreakMinutes) &&
          saved.longBreakMinutes >= 1 &&
          saved.longBreakMinutes <= 120
            ? saved.longBreakMinutes
            : 15,
      }
    } catch {
      return { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15 }
    }
  })

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('lifeAssistantTheme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const [now, setNow] = useState(() => new Date())
  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [calendarView, setCalendarView] = useState('Month')
  const [newTask, setNewTask] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState('medium')
  const [newTaskDueDate, setNewTaskDueDate] = useState('')
  const [taskSearch, setTaskSearch] = useState('')
  const [taskStatusFilter, setTaskStatusFilter] = useState('all')
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('all')
  const [newHabitName, setNewHabitName] = useState('')
  const [newHabitIcon, setNewHabitIcon] = useState('✦')
  const [editingHabitId, setEditingHabitId] = useState(null)
  const [draftHabitName, setDraftHabitName] = useState('')
  const [draftHabitIcon, setDraftHabitIcon] = useState('')
  const [habitView, setHabitView] = useState('active')
  const [habitProgressRange, setHabitProgressRange] = useState('week')
  const [timerMode, setTimerMode] = useState('focus')
  const [secondsRemaining, setSecondsRemaining] = useState(
    () => getTimerMinutes('focus', preferences) * 60
  )
  const [timerSessionMinutes, setTimerSessionMinutes] = useState(
    () => getTimerMinutes('focus', preferences)
  )
  const [timerRunning, setTimerRunning] = useState(false)
  const [focusNotice, setFocusNotice] = useState('')
  const [reportRange, setReportRange] = useState('week')
  const [reportStartDate, setReportStartDate] = useState(() => dateKey(new Date()))
  const [reportEndDate, setReportEndDate] = useState(() => dateKey(new Date()))
  const [settingsMessage, setSettingsMessage] = useState('')

  useEffect(() => {
    localStorage.setItem('lifeAssistantHabits', JSON.stringify(habits))
  }, [habits])

  useEffect(() => {
    localStorage.setItem('lifeAssistantCompleted', JSON.stringify(completed))
  }, [completed])

  useEffect(() => {
    localStorage.setItem('lifeAssistantTasks', JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    localStorage.setItem('lifeAssistantFocusSessions', JSON.stringify(focusHistory))
  }, [focusHistory])

  useEffect(() => {
    localStorage.setItem('lifeAssistantPreferences', JSON.stringify(preferences))
  }, [preferences])

  useEffect(() => {
    localStorage.setItem('lifeAssistantTheme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(clock)
  }, [])

  useEffect(() => {
    if (!timerRunning) return undefined

    if (secondsRemaining === 0) {
      setTimerRunning(false)
      if (timerMode === 'focus' && !timerLoggedRef.current) {
        timerLoggedRef.current = true
        const sessionNumber = focusHistory.length + 1
        const nextMode = sessionNumber % 4 === 0 ? 'long-break' : 'short-break'
        const nextMinutes = getTimerMinutes(nextMode, preferences)
        const notice =
          nextMode === 'long-break'
            ? `Focus session complete. Enjoy your ${preferences.longBreakMinutes}-minute long break.`
            : `Focus session complete. Enjoy your ${preferences.breakMinutes}-minute short break.`

        setFocusHistory((current) => [
          {
            id: Date.now(),
            completedAt: new Date().toISOString(),
            durationMinutes: timerSessionMinutes,
            sessionNumber,
          },
          ...current,
        ])
        setTimerMode(nextMode)
        setTimerSessionMinutes(nextMinutes)
        setSecondsRemaining(nextMinutes * 60)
        setFocusNotice(notice)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Focus session complete', { body: notice })
        }
      } else {
        if (timerMode !== 'focus') {
          const notice =
            timerMode === 'long-break'
              ? 'Long break complete. Ready to focus again?'
              : 'Short break complete. Ready to focus again?'
          setTimerMode('focus')
          setTimerSessionMinutes(preferences.focusMinutes)
          setSecondsRemaining(preferences.focusMinutes * 60)
          setFocusNotice(notice)
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Break complete', { body: notice })
          }
        }
      }
      return undefined
    }

    const timeout = window.setTimeout(
      () => setSecondsRemaining((current) => Math.max(0, current - 1)),
      1000
    )
    return () => window.clearTimeout(timeout)
  }, [timerMode, timerRunning, secondsRemaining, preferences, timerSessionMinutes, focusHistory])

  const todayKey = dateKey(now)
  const todayFocusSessions = focusHistory.filter((session) => {
    if (!session.completedAt) return false
    const completedAt = new Date(session.completedAt)
    return !Number.isNaN(completedAt.getTime()) && dateKey(completedAt) === todayKey
  })
  const focusMinutesToday = todayFocusSessions.reduce(
    (total, session) => total + (Number.isFinite(session.durationMinutes) ? session.durationMinutes : 0),
    0
  )
  const selectedDateKey = dateKey(selectedDate)
  const selectedDateHabits = habits.filter(
    (habit) =>
      !habit.archived ||
      completed[selectedDateKey]?.includes(habit.id)
  )
  const activeHabits = habits.filter((habit) => !habit.archived)
  const visibleHabits = habits.filter((habit) =>
    habitView === 'active' ? !habit.archived : habit.archived
  )
  const todayCompleted = activeHabits.filter(
    (habit) => completed[todayKey]?.includes(habit.id)
  ).length

  const progress = activeHabits.length
    ? Math.round((todayCompleted / activeHabits.length) * 100)
    : 0

  const monthName = selectedDate.toLocaleString('en', {
    month: 'long',
    year: 'numeric',
  })
  const weekStart = addDays(selectedDate, -selectedDate.getDay())
  const weekEnd = addDays(weekStart, 6)
  const calendarTitle =
    calendarView === 'Month'
      ? monthName
      : calendarView === 'Week'
        ? `${weekStart.toLocaleDateString()} – ${weekEnd.toLocaleDateString()}`
        : selectedDate.toLocaleDateString('en', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })

  const calendarDays = useMemo(() => {
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()

    if (calendarView === 'Week') {
      const start = new Date(selectedDate)
      start.setDate(start.getDate() - start.getDay())

      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        return d
      })
    }

    if (calendarView === 'Day') return [new Date(selectedDate)]

    const firstDay = new Date(year, month, 1)
    const start = new Date(year, month, 1 - firstDay.getDay())

    return Array.from({ length: 42 }, (_, i) => {
      return addDays(start, i)
    })
  }, [selectedDate, calendarView])

  // Week view mein selected date ko automatically screen par lao.
  useEffect(() => {
    if (activePage !== 'Calendar' || calendarView !== 'Week') return

    const container = weekScrollRef.current
    if (!container) return

    const target =
      container.querySelector('.calendar-day.is-selected') ||
      container.querySelector('.calendar-day.is-today')

    if (!target) return

    const targetPosition =
      target.getBoundingClientRect().left -
      container.getBoundingClientRect().left +
      container.scrollLeft

    const centeredPosition =
      targetPosition - (container.clientWidth - target.clientWidth) / 2

    container.scrollTo({
      left: Math.max(0, centeredPosition),
      behavior: 'smooth',
    })
  }, [activePage, calendarView, selectedDate, calendarDays])

  function changeCalendarPeriod(amount) {
    setSelectedDate((current) => {
      const next = new Date(current)
      if (calendarView === 'Month') {
        const day = next.getDate()
        next.setDate(1)
        next.setMonth(next.getMonth() + amount)
        const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
        next.setDate(Math.min(day, lastDay))
      } else {
        next.setDate(next.getDate() + amount * (calendarView === 'Week' ? 7 : 1))
      }
      return next
    })
  }

  function toggleHabit(habitId, date) {
    const key = dateKey(date)

    setCompleted((current) => {
      const day = current[key] || []
      const updated = day.includes(habitId)
        ? day.filter((id) => id !== habitId)
        : [...day, habitId]

      return { ...current, [key]: updated }
    })
  }

  function addTask(e, quickAdd = false) {
    e.preventDefault()
    if (!newTask.trim()) return

    setTasks((current) => [
      ...current,
      {
        id: Date.now(),
        title: newTask.trim(),
        done: false,
        priority: quickAdd ? 'medium' : newTaskPriority,
        dueDate: quickAdd ? '' : newTaskDueDate,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
    ])
    setNewTask('')
    setNewTaskPriority('medium')
    setNewTaskDueDate('')
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? {
              ...task,
              done: !task.done,
              completedAt: task.done ? null : new Date().toISOString(),
            }
          : task
      )
    )
  }

  function updateTask(id, changes) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, ...changes } : task
      )
    )
  }

  function deleteTask(id) {
    if (!window.confirm('Delete this task?')) return
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  function addHabit(event) {
    event.preventDefault()
    const name = newHabitName.trim()
    if (!name) return

    setHabits((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        icon: newHabitIcon.trim() || '✦',
        archived: false,
        createdAt: todayKey,
      },
    ])
    setNewHabitName('')
    setNewHabitIcon('✦')
  }

  function startHabitEdit(habit) {
    setEditingHabitId(habit.id)
    setDraftHabitName(habit.name)
    setDraftHabitIcon(habit.icon)
  }

  function saveHabitEdit(event, habitId) {
    event.preventDefault()
    const name = draftHabitName.trim()
    if (!name) return

    setHabits((current) =>
      current.map((habit) =>
        habit.id === habitId
          ? { ...habit, name, icon: draftHabitIcon.trim() || '✦' }
          : habit
      )
    )
    setEditingHabitId(null)
  }

  function deleteHabit(habitId) {
    if (!window.confirm('Delete this habit? Its completion history will remain saved.')) return
    setHabits((current) => current.filter((habit) => habit.id !== habitId))
  }

  function setHabitArchived(habitId, archived) {
    setHabits((current) =>
      current.map((habit) =>
        habit.id === habitId
          ? {
              ...habit,
              archived,
              archivedAt: archived ? todayKey : null,
            }
          : habit
      )
    )
    if (editingHabitId === habitId) setEditingHabitId(null)
  }

  function startTimer() {
    timerLoggedRef.current = false
    setFocusNotice('')
    setTimerRunning(true)
  }

  function resetTimer() {
    setTimerRunning(false)
    timerLoggedRef.current = false
    setFocusNotice('')
    const minutes = getTimerMinutes(timerMode, preferences)
    setTimerSessionMinutes(minutes)
    setSecondsRemaining(minutes * 60)
  }

  function updatePreference(name, value) {
    const minutes = Number(value)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) return

    setPreferences((current) => ({ ...current, [name]: minutes }))
    if (!timerRunning) {
      const currentMode =
        timerMode === 'focus'
          ? 'focusMinutes'
          : timerMode === 'long-break'
            ? 'longBreakMinutes'
            : 'breakMinutes'
      if (name === currentMode) {
        setTimerSessionMinutes(minutes)
        setSecondsRemaining(minutes * 60)
      }
    }
  }

  function exportData() {
    try {
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        habits,
        completed,
        tasks,
        focusHistory,
        preferences,
        theme,
      }
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      )
      const link = document.createElement('a')
      link.href = url
      link.download = `life-assistant-${dateKey(now)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setSettingsMessage('Your data export has been downloaded.')
    } catch (error) {
      setSettingsMessage(`Export failed: ${error.message}`)
    }
  }

  async function importData(event) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const data = JSON.parse(await file.text())
      if (!isValidBackup(data)) {
        throw new Error('This file is not a valid Life Assistant backup.')
      }
      if (!window.confirm('Replace all current Life Assistant data with this backup?')) return

      const importedPreferences = {
        ...defaultPreferences,
        ...data.preferences,
      }
      setHabits(data.habits)
      setCompleted(data.completed)
      setTasks(data.tasks)
      setFocusHistory(data.focusHistory)
      setPreferences(importedPreferences)
      setTheme(data.theme)
      if (!timerRunning) {
        const minutes = getTimerMinutes(timerMode, importedPreferences)
        setTimerSessionMinutes(minutes)
        setSecondsRemaining(minutes * 60)
      }
      setSettingsMessage('Backup imported successfully.')
    } catch (error) {
      setSettingsMessage(`Import failed: ${error.message}`)
    } finally {
      event.target.value = ''
    }
  }

  function resetSettings() {
    if (!window.confirm('Reset appearance and focus preferences to their defaults? Your tasks and habits will be kept.')) {
      return
    }

    setTheme('light')
    setPreferences(defaultPreferences)
    if (!timerRunning) {
      const minutes = getTimerMinutes(timerMode, defaultPreferences)
      setTimerSessionMinutes(minutes)
      setSecondsRemaining(minutes * 60)
    }
    setSettingsMessage('Settings reset. Your tasks, habits, and history were kept.')
  }

  function clearAllData() {
    if (
      !window.confirm(
        'Clear all Life Assistant data? This removes tasks, habits, completion history, focus sessions, and preferences.'
      )
    ) {
      return
    }

    try {
      appStorageKeys.forEach((key) => localStorage.removeItem(key))
      setHabits([])
      setCompleted({})
      setTasks([])
      setFocusHistory([])
      setPreferences(defaultPreferences)
      setTheme('light')
      setTimerRunning(false)
      timerLoggedRef.current = false
      setTimerMode('focus')
      setTimerSessionMinutes(defaultPreferences.focusMinutes)
      setSecondsRemaining(defaultPreferences.focusMinutes * 60)
      setFocusNotice('')
      setNewTask('')
      setNewTaskPriority('medium')
      setNewTaskDueDate('')
      setTaskSearch('')
      setTaskStatusFilter('all')
      setTaskPriorityFilter('all')
      setNewHabitName('')
      setNewHabitIcon('✦')
      setEditingHabitId(null)
      setHabitView('active')
      setHabitProgressRange('week')
      setReportRange('week')
      const currentDate = new Date()
      setNow(currentDate)
      setSelectedDate(currentDate)
      setReportStartDate(dateKey(currentDate))
      setReportEndDate(dateKey(currentDate))
      setSettingsMessage('All app data has been cleared.')
    } catch (error) {
      setSettingsMessage(`Unable to clear app data: ${error.message}`)
    }
  }

  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(taskSearch.toLowerCase())
    const matchesStatus =
      taskStatusFilter === 'all' ||
      (taskStatusFilter === 'active' && !task.done) ||
      (taskStatusFilter === 'completed' && task.done) ||
      (taskStatusFilter === 'overdue' &&
        taskDueDateKey(task.dueDate) &&
        taskDueDateKey(task.dueDate) < todayKey &&
        !task.done)
    const matchesPriority =
      taskPriorityFilter === 'all' ||
      (task.priority || 'medium') === taskPriorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })

  function completedHabitCount(key) {
    const day = completed[key] || []
    return habits.filter((habit) => day.includes(habit.id)).length
  }

  const habitProgressStart =
    habitProgressRange === 'week'
      ? addDays(now, -now.getDay())
      : new Date(now.getFullYear(), now.getMonth(), 1)
  const habitProgressDates = Array.from(
    { length: habitProgressRange === 'week' ? 7 : now.getDate() },
    (_, index) => addDays(habitProgressStart, index)
  )
  const habitProgressBars =
    habitProgressRange === 'week'
      ? habitProgressDates.map((date) => ({
          label: date.toLocaleDateString('en', { weekday: 'short' }),
          value: completedHabitCount(dateKey(date)),
        }))
      : Array.from({ length: Math.ceil(habitProgressDates.length / 7) }, (_, index) => ({
          label: `Week ${index + 1}`,
          value: habitProgressDates
            .slice(index * 7, index * 7 + 7)
            .reduce((total, date) => total + completedHabitCount(dateKey(date)), 0),
        }))
  const habitProgressTotal = habitProgressBars.reduce((total, bar) => total + bar.value, 0)
  const habitProgressMax = Math.max(1, ...habitProgressBars.map((bar) => bar.value))
  const habitProgressRate =
    habits.length && habitProgressDates.length
      ? Math.round(
          (habitProgressTotal / (habits.length * habitProgressDates.length)) * 100
        )
      : 0

  const reportStartKey =
    reportRange === 'day'
      ? todayKey
      : reportRange === 'week'
        ? dateKey(addDays(now, -now.getDay()))
        : reportRange === 'month'
          ? dateKey(new Date(now.getFullYear(), now.getMonth(), 1))
          : reportStartDate
  const reportEndKey =
    reportRange === 'custom' && reportEndDate > todayKey ? todayKey : reportRange === 'custom' ? reportEndDate : todayKey
  const reportDates = getDateRange(reportStartKey, reportEndKey)
  const reportRangeValid = reportDates.length > 0

  function getHabitReportForDate(key) {
    const availableHabits = habits.filter((habit) => {
      const createdKey = habit.createdAt?.slice(0, 10)
      const archivedKey = habit.archivedAt?.slice(0, 10)
      return (!createdKey || createdKey <= key) && (!archivedKey || archivedKey >= key)
    })
    const done = completed[key] || []
    return {
      completed: availableHabits.filter((habit) => done.includes(habit.id)).length,
      possible: availableHabits.length,
    }
  }

  const dailyReportMetrics = reportDates.map((date) => {
    const key = dateKey(date)
    const habitMetrics = getHabitReportForDate(key)
    const tasksCompleted = tasks.filter(
      (task) => task.done && timestampDateKey(task.completedAt) === key
    ).length
    const sessions = focusHistory.filter(
      (session) => timestampDateKey(session.completedAt) === key
    )
    return {
      date,
      key,
      habits: habitMetrics.completed,
      possibleHabits: habitMetrics.possible,
      tasks: tasksCompleted,
      focusSessions: sessions.length,
      focusMinutes: sessions.reduce(
        (total, session) =>
          total + (Number.isFinite(session.durationMinutes) ? session.durationMinutes : 0),
        0
      ),
    }
  })
  const reportMetricsByDate = new Map(
    dailyReportMetrics.map((day) => [day.key, day])
  )

  const habitCompletionTotal = dailyReportMetrics.reduce((total, day) => total + day.habits, 0)
  const possibleHabitCompletions = dailyReportMetrics.reduce(
    (total, day) => total + day.possibleHabits,
    0
  )
  const habitCompletionRate = possibleHabitCompletions
    ? Math.round((habitCompletionTotal / possibleHabitCompletions) * 100)
    : 0
  const taskCompletionTotal = dailyReportMetrics.reduce((total, day) => total + day.tasks, 0)
  const pendingTaskTotal = tasks.filter((task) => !task.done).length
  const focusSessionsInRange = dailyReportMetrics.reduce(
    (total, day) => total + day.focusSessions,
    0
  )
  const focusMinutesTotal = dailyReportMetrics.reduce(
    (total, day) => total + day.focusMinutes,
    0
  )
  const activeHabitStreaks = activeHabits.map((habit) => ({
    habit,
    days: getHabitStreak(habit.id, completed, now),
  }))
  const habitsOnStreak = activeHabitStreaks.filter((item) => item.days > 0).length
  const bestCurrentStreak = Math.max(0, ...activeHabitStreaks.map((item) => item.days))
  const productiveDays = dailyReportMetrics
    .map((day) => ({
      ...day,
      activityTotal: day.habits + day.tasks + day.focusSessions,
    }))
    .filter((day) => day.activityTotal > 0)
    .sort((left, right) => right.activityTotal - left.activityTotal || right.key.localeCompare(left.key))
    .slice(0, 3)

  const chartGranularity =
    reportRange === 'day' ||
    (reportRange === 'custom' && reportDates.length <= 31)
      ? 'day'
      : reportRange === 'week' || reportDates.length <= 180
        ? 'week'
        : 'month'
  const reportChartData = groupReportDates(
    reportDates,
    reportRange === 'week' ? 'day' : chartGranularity
  ).map((group) => {
    const days = group.dates
      .map((date) => reportMetricsByDate.get(dateKey(date)))
      .filter(Boolean)
    return {
      label:
        reportRange === 'week'
          ? group.dates[0].toLocaleDateString('en', { weekday: 'short' })
          : group.label,
      habits: days.reduce((total, day) => total + day.habits, 0),
      tasks: days.reduce((total, day) => total + day.tasks, 0),
      focusMinutes: days.reduce((total, day) => total + day.focusMinutes, 0),
    }
  })
  const reportCharts = [
    { title: 'Habit check-ins', key: 'habits', unit: 'check-ins', className: 'habit-chart-bar' },
    { title: 'Tasks completed', key: 'tasks', unit: 'tasks', className: 'task-chart-bar' },
    { title: 'Focus time', key: 'focusMinutes', unit: 'minutes', className: 'focus-chart-bar' },
  ].map((chart) => ({
    ...chart,
    maximum: Math.max(1, ...reportChartData.map((item) => item[chart.key])),
    points: reportChartData.map((item) => ({
      label: item.label,
      value: item[chart.key],
    })),
  }))

  function updateReportStart(value) {
    setReportStartDate(value)
    if (value && reportEndDate && value > reportEndDate) setReportEndDate(value)
  }

  const navigation = [
    { name: 'Dashboard', icon: '⌂' },
    { name: 'Calendar', icon: '▦' },
    { name: 'Tasks', icon: '✓' },
    { name: 'Habits', icon: '✳' },
    { name: 'Focus', icon: '◷' },
    { name: 'Reports', icon: '▥' },
    { name: 'Settings', icon: '⚙' },
  ]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✦</div>
          <div>
            <h2>Life Assistant</h2>
            <span>Your personal space</span>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {user?.name?.trim()?.charAt(0).toUpperCase() || 'S'}
          </div>
          <div>
            <strong>{user?.name || 'My Workspace'}</strong>
            <span>Personal account</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-date">
              {now.toLocaleDateString('en', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </span>
            <h1>{activePage}</h1>
          </div>
          <div className="topbar-right">
            <span className="status-dot" />
            <span>Personal workspace</span>
            <div className="top-avatar">
              {user?.name?.trim()?.charAt(0).toUpperCase() || 'S'}
            </div>
            <button
              type="button"
              className="text-button auth-logout-button"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </header>

        {focusNotice && (
          <div className="focus-notice" role="status">
            <span>{focusNotice}</span>
            <button type="button" onClick={() => setFocusNotice('')} aria-label="Dismiss focus notification">
              ×
            </button>
          </div>
        )}

        {activePage === 'Dashboard' && (
          <>
            <section className="welcome-section">
              <div>
                <span className="eyebrow">YOUR DAILY OVERVIEW</span>
                <h2>Make today count.</h2>
                <p>Small steps every day create meaningful progress.</p>
              </div>
              <div className="welcome-date">
                <span>{now.toLocaleDateString('en', { weekday: 'long' })}</span>
                <strong>{now.getDate()}</strong>
                <span>{now.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</span>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon purple">✦</span>
                <span>Today's progress</span>
                <strong>{progress}%</strong>
                <small>{todayCompleted} of {activeHabits.length} active habits completed</small>
              </div>
              <div className="stat-card">
                <span className="stat-icon green">✓</span>
                <span>Completed habits</span>
                <strong>{todayCompleted}</strong>
                <small>Keep building your routine</small>
              </div>
              <div className="stat-card">
                <span className="stat-icon orange">◷</span>
                <span>Pending tasks</span>
                <strong>{tasks.filter((t) => !t.done).length}</strong>
                <small>
                  {tasks.filter((task) => taskDueDateKey(task.dueDate) === todayKey && !task.done).length} due today
                </small>
              </div>
              <div className="stat-card">
                <span className="stat-icon purple">✓</span>
                <span>Completed today</span>
                <strong>
                  {tasks.filter(
                    (task) => task.done && task.completedAt && dateKey(new Date(task.completedAt)) === todayKey
                  ).length}
                </strong>
                <small>Tasks finished today</small>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel habits-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">DAILY ROUTINE</span>
                    <h3>Today's habits</h3>
                  </div>
                  <button className="text-button" onClick={() => setActivePage('Habits')}>
                    View all →
                  </button>
                </div>

                <div className="habit-list">
                  {activeHabits.map((habit) => {
                    const done = completed[todayKey]?.includes(habit.id)
                    return (
                      <button
                        key={habit.id}
                        className={`habit-row ${done ? 'habit-done' : ''}`}
                        onClick={() => toggleHabit(habit.id, now)}
                      >
                        <span className="habit-emoji">{habit.icon}</span>
                        <span className="habit-name">{habit.name}</span>
                        <span className="habit-check">{done ? '✓' : ''}</span>
                      </button>
                    )
                  })}
                  {activeHabits.length === 0 && (
                    <p className="empty-state">No active habits. Add or restore a habit to begin.</p>
                  )}
                </div>
              </div>

              <div className="panel tasks-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">STAY ORGANIZED</span>
                    <h3>My tasks</h3>
                  </div>
                  <button className="text-button" onClick={() => setActivePage('Tasks')}>
                    View all →
                  </button>
                </div>

                <form className="task-form" onSubmit={(event) => addTask(event, true)}>
                  <input
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Add a new task..."
                  />
                  <button type="submit">+</button>
                </form>

                <div className="task-list">
                  {tasks.slice(0, 5).map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      todayKey={todayKey}
                      onToggle={toggleTask}
                      onEdit={updateTask}
                      onDelete={deleteTask}
                    />
                  ))}
                  {tasks.length === 0 && (
                    <p className="empty-state">No tasks yet. Add your first task.</p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {activePage === 'Calendar' && (
          <section className="panel calendar-panel">
            <div className="panel-heading calendar-heading">
              <div>
                <span className="eyebrow">PLAN YOUR DAYS</span>
                <h3>{calendarTitle}</h3>
              </div>
              <div className="calendar-controls">
                <button onClick={() => setSelectedDate(new Date(now))}>Today</button>
                <button aria-label="Previous period" onClick={() => changeCalendarPeriod(-1)}>‹</button>
                <button aria-label="Next period" onClick={() => changeCalendarPeriod(1)}>›</button>
              </div>
            </div>

            <div className="view-switch">
              {['Month', 'Week', 'Day'].map((view) => (
                <button
                  key={view}
                  className={calendarView === view ? 'selected' : ''}
                  onClick={() => setCalendarView(view)}
                >
                  {view}
                </button>
              ))}
            </div>

            <div
              className={`calendar-scroll-area ${calendarView === 'Week' ? 'week-scroll-area' : ''}`}
              ref={weekScrollRef}
            >
              {calendarView !== 'Day' && (
                <div className="calendar-weekdays">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>
              )}

              <div className={`calendar-grid ${calendarView.toLowerCase()}`}>
                {calendarDays.map((date) => {
                  const key = dateKey(date)
                  const isToday = key === todayKey
                  const isSelected = key === dateKey(selectedDate)
                  const isCurrentMonth = date.getMonth() === selectedDate.getMonth()
                  const done = habits.filter((h) => completed[key]?.includes(h.id)).length
                  const dueTasks = tasks.filter((task) => taskDueDateKey(task.dueDate) === key).length

                  return (
                    <button
                      key={key}
                      data-date={key}
                      className={`calendar-day ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${!isCurrentMonth && calendarView === 'Month' ? 'outside-month' : ''}`}
                      onClick={() => setSelectedDate(new Date(date))}
                    >
                      <span className="day-number">{date.getDate()}</span>
                      {done > 0 && <span className="day-activity">{done} habits</span>}
                      {dueTasks > 0 && <span className="day-task-activity">{dueTasks} tasks</span>}
                      {isToday && <span className="today-label">TODAY</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="selected-date-info">
              <strong>{selectedDate.toLocaleDateString('en', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}</strong>
              <span>Track your habits and review tasks due on this date.</span>
            </div>
            <div className="calendar-date-details">
              <div className="panel-heading">
                <h3>Daily habits</h3>
                <span>{selectedDateHabits.filter((habit) => completed[selectedDateKey]?.includes(habit.id)).length} of {selectedDateHabits.length} complete</span>
              </div>
              <div className="habit-list">
                {selectedDateHabits.map((habit) => {
                  const done = completed[selectedDateKey]?.includes(habit.id)
                  return (
                    <button
                      key={habit.id}
                      className={`habit-row ${done ? 'habit-done' : ''}`}
                      onClick={() => toggleHabit(habit.id, selectedDate)}
                      disabled={habit.archived}
                      title={habit.archived ? 'Archived habit history' : `Mark ${habit.name} complete`}
                    >
                      <span className="habit-emoji">{habit.icon}</span>
                      <span className="habit-name">{habit.name}</span>
                      <span className="habit-check">{done ? '✓' : ''}</span>
                      {habit.archived && <span className="calendar-habit-archived">Archived</span>}
                    </button>
                  )
                })}
                {selectedDateHabits.length === 0 && (
                  <p className="empty-state">No active habits to track on this date.</p>
                )}
              </div>
              <div className="calendar-due-tasks">
                <h3>Tasks due</h3>
                {tasks.filter((task) => taskDueDateKey(task.dueDate) === selectedDateKey).length ? (
                  tasks.filter((task) => taskDueDateKey(task.dueDate) === selectedDateKey).map((task) => (
                    <div className="calendar-task-item" key={task.id}>
                      <span className={task.done ? 'task-check task-check-done' : 'task-check'}>
                        {task.done ? '✓' : ''}
                      </span>
                      <span className={task.done ? 'calendar-task-done' : ''}>{task.title}</span>
                    </div>
                  ))
                ) : (
                  <p className="empty-state">No tasks due on this date.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {activePage === 'Tasks' && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">GET THINGS DONE</span>
                <h3>All tasks</h3>
                <span className="task-count">{visibleTasks.length} of {tasks.length} tasks</span>
              </div>
            </div>
            <form className="task-compose" onSubmit={addTask}>
              <input
                value={newTask}
                onChange={(event) => setNewTask(event.target.value)}
                placeholder="What needs to be done?"
                aria-label="Task title"
              />
              <select
                value={newTaskPriority}
                onChange={(event) => setNewTaskPriority(event.target.value)}
                aria-label="New task priority"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <input
                type="date"
                value={newTaskDueDate}
                onChange={(event) => setNewTaskDueDate(event.target.value)}
                aria-label="New task due date"
              />
              <button type="submit">+</button>
            </form>
            <div className="task-toolbar">
              <input
                type="search"
                value={taskSearch}
                onChange={(event) => setTaskSearch(event.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
              />
              <select
                value={taskStatusFilter}
                onChange={(event) => setTaskStatusFilter(event.target.value)}
                aria-label="Filter tasks by status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
              </select>
              <select
                value={taskPriorityFilter}
                onChange={(event) => setTaskPriorityFilter(event.target.value)}
                aria-label="Filter tasks by priority"
              >
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>
            <div className="task-list">
              {visibleTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  todayKey={todayKey}
                  onToggle={toggleTask}
                  onEdit={updateTask}
                  onDelete={deleteTask}
                />
              ))}
              {visibleTasks.length === 0 && (
                <p className="empty-state">
                  {tasks.length ? 'No tasks match your search and filters.' : 'Your task list is empty.'}
                </p>
              )}
            </div>
          </section>
        )}

        {activePage === 'Habits' && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">BUILD CONSISTENCY</span>
                <h3>Manage habits</h3>
                <span className="task-count">Track today and review your last 7 days</span>
              </div>
              <div className="view-switch habit-view-switch">
                <button
                  className={habitView === 'active' ? 'selected' : ''}
                  onClick={() => setHabitView('active')}
                >
                  Active ({activeHabits.length})
                </button>
                <button
                  className={habitView === 'archived' ? 'selected' : ''}
                  onClick={() => setHabitView('archived')}
                >
                  Archived ({habits.length - activeHabits.length})
                </button>
              </div>
            </div>
            <form className="habit-compose" onSubmit={addHabit}>
              <input
                value={newHabitIcon}
                onChange={(event) => setNewHabitIcon(event.target.value)}
                aria-label="Habit icon"
                maxLength={4}
              />
              <input
                value={newHabitName}
                onChange={(event) => setNewHabitName(event.target.value)}
                placeholder="Add a habit..."
                aria-label="New habit name"
              />
              <button className="primary-button" type="submit">Add habit</button>
            </form>
            <section className="habit-progress-panel">
              <div className="panel-heading">
                <div>
                  <h3>{habitProgressRange === 'week' ? 'Weekly progress' : 'Monthly progress'}</h3>
                  <span>{habitProgressTotal} saved check-ins · {habitProgressRate}% of possible completions</span>
                </div>
                <div className="view-switch">
                  {['week', 'month'].map((range) => (
                    <button
                      key={range}
                      className={habitProgressRange === range ? 'selected' : ''}
                      onClick={() => setHabitProgressRange(range)}
                    >
                      {range === 'week' ? 'Week' : 'Month'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="habit-progress-bars">
                {habitProgressBars.map((bar) => (
                  <div className="habit-progress-column" key={bar.label}>
                    <strong>{bar.value}</strong>
                    <div className="habit-progress-track">
                      <span style={{ height: `${Math.max(3, (bar.value / habitProgressMax) * 100)}%` }} />
                    </div>
                    <small>{bar.label}</small>
                  </div>
                ))}
              </div>
            </section>
            <div className="habit-manage-list">
              {visibleHabits.map((habit) => (
                <div className="habit-manage-card" key={habit.id}>
                  <div className="habit-manage-heading">
                    {editingHabitId === habit.id ? (
                      <form
                        className="habit-edit-form"
                        onSubmit={(event) => saveHabitEdit(event, habit.id)}
                      >
                        <input
                          value={draftHabitIcon}
                          onChange={(event) => setDraftHabitIcon(event.target.value)}
                          aria-label="Edit habit icon"
                          maxLength={4}
                        />
                        <input
                          value={draftHabitName}
                          onChange={(event) => setDraftHabitName(event.target.value)}
                          aria-label="Edit habit name"
                        />
                        <button className="small-primary-button" type="submit">Save</button>
                        <button
                          className="small-secondary-button"
                          type="button"
                          onClick={() => setEditingHabitId(null)}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="habit-emoji">{habit.icon}</span>
                        <strong className="habit-manage-name">{habit.name}</strong>
                        <button className="text-button" onClick={() => startHabitEdit(habit)}>Edit</button>
                        {habit.archived ? (
                          <button className="text-button" onClick={() => setHabitArchived(habit.id, false)}>Restore</button>
                        ) : (
                          <button className="text-button" onClick={() => setHabitArchived(habit.id, true)}>Archive</button>
                        )}
                        <button className="text-button danger-text" onClick={() => deleteHabit(habit.id)}>Delete</button>
                      </>
                    )}
                  </div>
                  <div className="habit-manage-meta">
                    <span>{getHabitStreak(habit.id, completed, now)} day streak</span>
                    {habit.archived ? (
                      <span className="habit-archived-label">Archived · history retained</span>
                    ) : (
                      <button
                        className={`habit-today-toggle ${completed[todayKey]?.includes(habit.id) ? 'is-complete' : ''}`}
                        onClick={() => toggleHabit(habit.id, now)}
                      >
                        {completed[todayKey]?.includes(habit.id) ? 'Completed today ✓' : 'Mark complete today'}
                      </button>
                    )}
                  </div>
                  <div className="habit-history-row">
                    <span className="habit-history-label">Last 7 days</span>
                    <div className="habit-history-days">
                      {Array.from({ length: 7 }, (_, index) => {
                        const date = addDays(now, index - 6)
                        const key = dateKey(date)
                        const wasDone = completed[key]?.includes(habit.id)
                        return (
                          <span className="habit-history-day" key={key} title={date.toLocaleDateString()}>
                            <small>{date.toLocaleDateString('en', { weekday: 'narrow' })}</small>
                            <strong className={wasDone ? 'history-complete' : ''}>{wasDone ? '✓' : '·'}</strong>
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ))}
              {visibleHabits.length === 0 && (
                <p className="empty-state">
                  {habitView === 'active'
                    ? 'No active habits. Add a habit or restore one from your archive.'
                    : 'No archived habits.'}
                </p>
              )}
            </div>
          </section>
        )}

        {activePage === 'Focus' && (
          <section className="panel focus-panel">
            <span className="eyebrow">STAY IN THE ZONE</span>
            <h3>
              {timerMode === 'focus'
                ? 'Focus session'
                : timerMode === 'long-break'
                  ? 'Long break'
                  : 'Short break'}
            </h3>
            <p className="focus-cycle">
              {timerMode === 'focus'
                ? `Focus session ${(focusHistory.length % 4) + 1} of 4`
                : `${focusHistory.length % 4 || 4} of 4 focus sessions completed`}
            </p>
            <div className="focus-clock" role="timer" aria-live="polite">
              {String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:
              {String(secondsRemaining % 60).padStart(2, '0')}
            </div>
            <p>
              {timerRunning
                ? timerMode === 'focus'
                  ? 'Timer running. Stay with one thing at a time.'
                  : 'Timer running. Take a moment to recharge.'
                : timerMode === 'focus'
                  ? `Focus for ${preferences.focusMinutes} ${
                      preferences.focusMinutes === 1 ? 'minute' : 'minutes'
                    }, then take a short break.`
                  : timerMode === 'long-break'
                    ? 'You completed four focus sessions. Enjoy a longer break.'
                    : 'Your focus session is complete. Take a short break.'}
            </p>
            <div className="focus-controls">
              <button className="primary-button" onClick={timerRunning ? () => setTimerRunning(false) : startTimer}>
                {timerRunning ? 'Pause' : secondsRemaining < timerSessionMinutes * 60 ? 'Resume' : 'Start'}
              </button>
              <button className="secondary-button" onClick={resetTimer}>Reset</button>
            </div>
            <div className="focus-today-total">
              <span>Today's focus time</span>
              <strong>
                {focusMinutesToday >= 60
                  ? `${Math.floor(focusMinutesToday / 60)}h ${focusMinutesToday % 60}m`
                  : `${focusMinutesToday} min`}
              </strong>
              <small>{todayFocusSessions.length} completed sessions</small>
            </div>
            <div className="focus-history">
              <div className="panel-heading">
                <h3>Completed focus sessions</h3>
                <span>{focusHistory.length} total</span>
              </div>
              {focusHistory.length ? (
                <ul>
                  {focusHistory.slice(0, 5).map((session) => (
                    <li key={session.id}>
                      <span>{new Date(session.completedAt).toLocaleString()}</span>
                      <strong>
                        Session {session.sessionNumber || '—'} · {session.durationMinutes} min
                      </strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">Completed focus sessions will appear here.</p>
              )}
            </div>
          </section>
        )}

        {activePage === 'Reports' && (
          <section className="panel">
            <div className="panel-heading reports-heading">
              <div>
                <span className="eyebrow">YOUR PROGRESS</span>
                <h3>Reports & insights</h3>
                <span className="report-period-label">
                  {reportRange === 'custom'
                    ? reportRangeValid
                      ? `${reportStartDate} to ${reportEndKey}`
                      : 'Choose a valid date range'
                    : reportRange === 'day'
                      ? `Today · ${todayKey}`
                      : reportRange === 'week'
                        ? 'This week to date'
                        : 'This month to date'}
                </span>
              </div>
              <div className="view-switch">
                {['day', 'week', 'month', 'custom'].map((range) => (
                  <button
                    key={range}
                    className={reportRange === range ? 'selected' : ''}
                    onClick={() => setReportRange(range)}
                  >
                    {range === 'day'
                      ? 'Day'
                      : range === 'week'
                        ? 'Week'
                        : range === 'month'
                          ? 'Month'
                          : 'Custom'}
                  </button>
                ))}
              </div>
            </div>
            {reportRange === 'custom' && (
              <div className="report-date-filters">
                <label>
                  From
                  <input
                    type="date"
                    value={reportStartDate}
                    max={todayKey}
                    onChange={(event) => updateReportStart(event.target.value)}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    value={reportEndDate}
                    min={reportStartDate}
                    max={todayKey}
                    onChange={(event) => setReportEndDate(event.target.value)}
                  />
                </label>
              </div>
            )}
            <div className="report-stats">
              <div className="report-stat"><span>Tasks completed in range</span><strong>{taskCompletionTotal}</strong></div>
              <div className="report-stat"><span>Pending tasks now</span><strong>{pendingTaskTotal}</strong></div>
              <div className="report-stat"><span>Habit completion</span><strong>{habitCompletionRate}%</strong></div>
              <div className="report-stat"><span>Habit check-ins</span><strong>{habitCompletionTotal}</strong></div>
              <div className="report-stat"><span>Habits on a streak</span><strong>{habitsOnStreak}</strong></div>
              <div className="report-stat"><span>Best current streak</span><strong>{bestCurrentStreak} days</strong></div>
              <div className="report-stat"><span>Focus time</span><strong>{focusMinutesTotal} min</strong></div>
              <div className="report-stat"><span>Focus sessions</span><strong>{focusSessionsInRange}</strong></div>
              <div className="report-stat"><span>Active habits</span><strong>{activeHabits.length}</strong></div>
              <div className="report-stat"><span>Archived habits</span><strong>{habits.length - activeHabits.length}</strong></div>
            </div>
            {!reportRangeValid && (
              <p className="report-range-error">Select a start and end date, with the start on or before the end.</p>
            )}
            {reportCharts.map((chart) => (
              <div className="report-chart" key={chart.key}>
                <div className="panel-heading">
                  <h3>{chart.title}</h3>
                  <span>{chart.unit} · {reportRange === 'week' ? 'daily' : chartGranularity}</span>
                </div>
                {reportRangeValid ? (
                  <div className={`chart-bars ${chart.points.length > 10 ? 'chart-bars-many' : ''}`}>
                    {chart.points.map((point) => (
                      <div className="chart-column" key={point.label}>
                        <strong>{point.value}</strong>
                        <div className="chart-track">
                          <span
                            className={`chart-bar ${chart.className}`}
                            style={{ height: `${Math.max(point.value ? 3 : 0, (point.value / chart.maximum) * 100)}%` }}
                          />
                        </div>
                        <small>{point.label}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-state">No report data for this date range.</p>
                )}
              </div>
            ))}
            <section className="productive-days">
              <div className="panel-heading">
                <h3>Most productive days</h3>
                <span>Habit, task, and focus completions</span>
              </div>
              {productiveDays.length ? (
                <ol>
                  {productiveDays.map((day) => (
                    <li key={day.key}>
                      <span>{day.date.toLocaleDateString('en', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}</span>
                      <span className="productive-breakdown">
                        {day.activityTotal} activities · {day.habits} habits · {day.tasks} tasks · {day.focusSessions} sessions
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-state">No completed activity was recorded in this period.</p>
              )}
            </section>
            <p className="report-note">
              Pending tasks are your current open tasks. Completed task analytics use saved completion dates; older completed tasks without a date are not assigned to a period.
            </p>
          </section>
        )}

        {activePage === 'Settings' && (
          <section className="panel settings-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">MAKE IT YOURS</span>
                <h3>Settings</h3>
              </div>
            </div>
            <section className="settings-section">
              <h3>Appearance</h3>
              <p>Choose the look that works best for you.</p>
              <div className="settings-choice-row">
                {['light', 'dark'].map((option) => (
                  <button
                    key={option}
                    className={`settings-choice ${theme === option ? 'selected' : ''}`}
                    onClick={() => setTheme(option)}
                  >
                    {option === 'light' ? '☀ Light' : '☾ Dark'}
                  </button>
                ))}
              </div>
            </section>
            <section className="settings-section">
              <h3>Focus preferences</h3>
              <p>Set your focus, short break, and long break durations in minutes.</p>
              <div className="preference-fields">
                <label>
                  Focus duration
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={preferences.focusMinutes}
                    onChange={(event) => updatePreference('focusMinutes', event.target.value)}
                  />
                </label>
                <label>
                  Break duration
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={preferences.breakMinutes}
                    onChange={(event) => updatePreference('breakMinutes', event.target.value)}
                  />
                </label>
                <label>
                  Long break duration
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={preferences.longBreakMinutes}
                    onChange={(event) => updatePreference('longBreakMinutes', event.target.value)}
                  />
                </label>
              </div>
            </section>
            <section className="settings-section">
              <h3>Reset settings</h3>
              <p>Restore the light theme and default Pomodoro durations without removing your tasks or habits.</p>
              <div className="settings-choice-row">
                <button className="secondary-button" onClick={resetSettings}>
                  Reset settings to defaults
                </button>
              </div>
            </section>
            <section className="settings-section">
              <h3>Your data</h3>
              <p>Export a backup, restore a previous backup, or clear this app's saved data.</p>
              <div className="settings-choice-row">
                <button className="primary-button" onClick={exportData}>Export data</button>
                <button className="secondary-button" onClick={() => fileInputRef.current?.click()}>
                  Import backup
                </button>
                <input
                  ref={fileInputRef}
                  className="visually-hidden"
                  type="file"
                  accept="application/json,.json"
                  onChange={importData}
                  aria-label="Choose a Life Assistant backup file"
                />
                <button className="danger-button" onClick={clearAllData}>
                  Clear all app data
                </button>
              </div>
              {settingsMessage && <p className="settings-message" role="status">{settingsMessage}</p>}
            </section>
          </section>
        )}

        <footer className="app-footer">
          <span>Life Assistant</span>
          <span>One day at a time ✦</span>
        </footer>
      </main>
    </div>
  )
}

export default App

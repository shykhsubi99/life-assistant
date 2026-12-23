
import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const initialHabits = [
  { id: 1, name: 'Morning Exercise', icon: '🏃' },
  { id: 2, name: 'Reading', icon: '📚' },
  { id: 3, name: 'Prayer', icon: '🤲' },
  { id: 4, name: 'Deep Work', icon: '🎯' },
  { id: 5, name: 'Meditation', icon: '🧘' },
]

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function addDays(date, amount) {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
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
    dueDate: task.dueDate || '',
  })

  function startEditing() {
    setDraft({
      title: task.title,
      priority: task.priority || 'medium',
      dueDate: task.dueDate || '',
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

  const isOverdue = task.dueDate && task.dueDate < todayKey && !task.done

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
                {task.dueDate && (
                  <span className={isOverdue ? 'task-overdue' : ''}>
                    Due {new Date(`${task.dueDate}T00:00:00`).toLocaleDateString()}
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
      }
    } catch {
      return { focusMinutes: 25, breakMinutes: 5 }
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
  const [secondsRemaining, setSecondsRemaining] = useState(() => preferences.focusMinutes * 60)
  const [timerSessionMinutes, setTimerSessionMinutes] = useState(preferences.focusMinutes)
  const [timerRunning, setTimerRunning] = useState(false)
  const [reportRange, setReportRange] = useState('week')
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
        setFocusHistory((current) => [
          {
            id: Date.now(),
            completedAt: new Date().toISOString(),
            durationMinutes: timerSessionMinutes,
          },
          ...current,
        ])
        setTimerMode('break')
        setTimerSessionMinutes(preferences.breakMinutes)
        setSecondsRemaining(preferences.breakMinutes * 60)
      } else {
        setTimerMode('focus')
        setTimerSessionMinutes(preferences.focusMinutes)
        setSecondsRemaining(preferences.focusMinutes * 60)
      }
      return undefined
    }

    const timeout = window.setTimeout(
      () => setSecondsRemaining((current) => Math.max(0, current - 1)),
      1000
    )
    return () => window.clearTimeout(timeout)
  }, [timerMode, timerRunning, secondsRemaining, preferences, timerSessionMinutes])

  const todayKey = dateKey(now)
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
    setTimerRunning(true)
  }

  function resetTimer() {
    setTimerRunning(false)
    timerLoggedRef.current = false
    const minutes = timerMode === 'focus' ? preferences.focusMinutes : preferences.breakMinutes
    setTimerSessionMinutes(minutes)
    setSecondsRemaining(minutes * 60)
  }

  function updatePreference(name, value) {
    const minutes = Number(value)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) return

    setPreferences((current) => ({ ...current, [name]: minutes }))
    if (!timerRunning) {
      const currentMode = timerMode === 'focus' ? 'focusMinutes' : 'breakMinutes'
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
      link.click()
      URL.revokeObjectURL(url)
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
      const valid =
        data &&
        Array.isArray(data.habits) &&
        data.habits.every(
          (habit) =>
            habit &&
            (typeof habit.id === 'number' || typeof habit.id === 'string') &&
            typeof habit.name === 'string' &&
            typeof habit.icon === 'string'
        ) &&
        Array.isArray(data.tasks) &&
        data.tasks.every(
          (task) =>
            task &&
            (typeof task.id === 'number' || typeof task.id === 'string') &&
            typeof task.title === 'string' &&
            typeof task.done === 'boolean'
        ) &&
        data.completed &&
        typeof data.completed === 'object' &&
        !Array.isArray(data.completed) &&
        Object.values(data.completed).every(Array.isArray) &&
        Array.isArray(data.focusHistory) &&
        ['light', 'dark'].includes(data.theme) &&
        Number.isInteger(data.preferences?.focusMinutes) &&
        Number.isInteger(data.preferences?.breakMinutes)

      if (!valid) throw new Error('This file is not a valid Life Assistant backup.')
      if (!window.confirm('Replace all current Life Assistant data with this backup?')) return

      setHabits(data.habits)
      setCompleted(data.completed)
      setTasks(data.tasks)
      setFocusHistory(data.focusHistory)
      setPreferences(data.preferences)
      setTheme(data.theme)
      if (!timerRunning) {
        const minutes =
          timerMode === 'focus' ? data.preferences.focusMinutes : data.preferences.breakMinutes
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

  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(taskSearch.toLowerCase())
    const matchesStatus =
      taskStatusFilter === 'all' ||
      (taskStatusFilter === 'active' && !task.done) ||
      (taskStatusFilter === 'completed' && task.done) ||
      (taskStatusFilter === 'overdue' && task.dueDate && task.dueDate < todayKey && !task.done)
    const matchesPriority =
      taskPriorityFilter === 'all' ||
      (task.priority || 'medium') === taskPriorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })

  const reportStart =
    reportRange === 'week'
      ? addDays(now, -now.getDay())
      : new Date(now.getFullYear(), now.getMonth(), 1)
  const reportDates = Array.from(
    { length: reportRange === 'week' ? now.getDay() + 1 : now.getDate() },
    (_, index) => addDays(reportStart, index)
  )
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

  const habitCompletionTotal = reportDates.reduce(
    (total, date) => total + completedHabitCount(dateKey(date)),
    0
  )
  const habitCompletionRate =
    habits.length && reportDates.length
      ? Math.round((habitCompletionTotal / (habits.length * reportDates.length)) * 100)
      : 0
  const taskCompletionTotal = tasks.filter((task) => {
    if (!task.completedAt) return false
    const completedKey = dateKey(new Date(task.completedAt))
    return completedKey >= dateKey(reportStart) && completedKey <= todayKey
  }).length
  const focusMinutesTotal = focusHistory.reduce((total, session) => {
    if (!session.completedAt || !session.durationMinutes) return total
    const completedKey = dateKey(new Date(session.completedAt))
    return completedKey >= dateKey(reportStart) && completedKey <= todayKey
      ? total + session.durationMinutes
      : total
  }, 0)
  const reportBars =
    reportRange === 'week'
      ? reportDates.map((date) => ({
          label: date.toLocaleDateString('en', { weekday: 'short' }),
          value: completedHabitCount(dateKey(date)),
        }))
      : Array.from({ length: Math.ceil(reportDates.length / 7) }, (_, index) => ({
          label: `Week ${index + 1}`,
          value: reportDates
            .slice(index * 7, index * 7 + 7)
            .reduce((total, date) => total + completedHabitCount(dateKey(date)), 0),
        }))
  const reportMax = Math.max(1, ...reportBars.map((bar) => bar.value))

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
          <div className="profile-avatar">S</div>
          <div>
            <strong>My Workspace</strong>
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
            <div className="top-avatar">S</div>
          </div>
        </header>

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
                  {tasks.filter((task) => task.dueDate === todayKey && !task.done).length} due today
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
                  const dueTasks = tasks.filter((task) => task.dueDate === key && !task.done).length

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
                <span>{activeHabits.filter((habit) => completed[dateKey(selectedDate)]?.includes(habit.id)).length} of {activeHabits.length} complete</span>
              </div>
              <div className="habit-list">
                {activeHabits.map((habit) => {
                  const done = completed[dateKey(selectedDate)]?.includes(habit.id)
                  return (
                    <button
                      key={habit.id}
                      className={`habit-row ${done ? 'habit-done' : ''}`}
                      onClick={() => toggleHabit(habit.id, selectedDate)}
                    >
                      <span className="habit-emoji">{habit.icon}</span>
                      <span className="habit-name">{habit.name}</span>
                      <span className="habit-check">{done ? '✓' : ''}</span>
                    </button>
                  )
                })}
                {activeHabits.length === 0 && (
                  <p className="empty-state">No active habits to track on this date.</p>
                )}
              </div>
              <div className="calendar-due-tasks">
                <h3>Tasks due</h3>
                {tasks.filter((task) => task.dueDate === dateKey(selectedDate)).length ? (
                  tasks.filter((task) => task.dueDate === dateKey(selectedDate)).map((task) => (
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
            <h3>{timerMode === 'focus' ? 'Focus session' : 'Short break'}</h3>
            <div className="focus-clock" role="timer" aria-live="polite">
              {String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:
              {String(secondsRemaining % 60).padStart(2, '0')}
            </div>
            <p>{timerRunning ? 'Timer running. Stay with one thing at a time.' : 'Take one task at a time. Give it your full attention.'}</p>
            <div className="focus-controls">
              <button className="primary-button" onClick={timerRunning ? () => setTimerRunning(false) : startTimer}>
                {timerRunning ? 'Pause' : secondsRemaining < (timerMode === 'focus' ? preferences.focusMinutes : preferences.breakMinutes) * 60 ? 'Resume' : 'Start'}
              </button>
              <button className="secondary-button" onClick={resetTimer}>Reset</button>
            </div>
            <div className="focus-history">
              <div className="panel-heading">
                <h3>Completed focus sessions</h3>
                <span>{focusHistory.length} total</span>
              </div>
              {focusHistory.slice(0, 5).length ? (
                <ul>
                  {focusHistory.slice(0, 5).map((session) => (
                    <li key={session.id}>
                      <span>{new Date(session.completedAt).toLocaleString()}</span>
                      <strong>{session.durationMinutes} min</strong>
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
              </div>
              <div className="view-switch">
                {['week', 'month'].map((range) => (
                  <button
                    key={range}
                    className={reportRange === range ? 'selected' : ''}
                    onClick={() => setReportRange(range)}
                  >
                    {range === 'week' ? 'This week' : 'This month'}
                  </button>
                ))}
              </div>
            </div>
            <div className="report-stats">
              <div className="report-stat"><span>Habit check-ins</span><strong>{habitCompletionTotal}</strong></div>
              <div className="report-stat"><span>Habit completion</span><strong>{habitCompletionRate}%</strong></div>
              <div className="report-stat"><span>Active habits</span><strong>{activeHabits.length}</strong></div>
              <div className="report-stat"><span>Archived habits</span><strong>{habits.length - activeHabits.length}</strong></div>
              <div className="report-stat"><span>Tasks completed</span><strong>{taskCompletionTotal}</strong></div>
              <div className="report-stat"><span>Focus minutes</span><strong>{focusMinutesTotal}</strong></div>
            </div>
            <div className="report-chart">
              <div className="panel-heading">
                <h3>Habit check-ins</h3>
                <span>{reportRange === 'week' ? 'Daily this week' : 'Weekly this month'}</span>
              </div>
              <div className="chart-bars">
                {reportBars.map((bar) => (
                  <div className="chart-column" key={bar.label}>
                    <strong>{bar.value}</strong>
                    <div className="chart-track">
                      <span className="chart-bar" style={{ height: `${Math.max(3, (bar.value / reportMax) * 100)}%` }} />
                    </div>
                    <small>{bar.label}</small>
                  </div>
                ))}
              </div>
            </div>
            <p className="report-note">Reports use saved habit history, task completion dates, and completed focus sessions.</p>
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
              <p>Set the length of your focus and break sessions in minutes.</p>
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
              </div>
            </section>
            <section className="settings-section">
              <h3>Your data</h3>
              <p>Export a backup or restore a previous Life Assistant backup.</p>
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

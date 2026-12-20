
import { useEffect, useMemo, useState } from 'react'
import './App.css'

const initialHabits = [
  { id: 1, name: 'Morning Exercise', icon: '🏃' },
  { id: 2, name: 'Reading', icon: '📚' },
  { id: 3, name: 'Prayer', icon: '🤲' },
  { id: 4, name: 'Deep Work', icon: '🎯' },
  { id: 5, name: 'Meditation', icon: '🧘' },
]

const today = new Date()
const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function App() {
  const [habits, setHabits] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lifeAssistantHabits')) || initialHabits
    } catch {
      return initialHabits
    }
  })

  const [completed, setCompleted] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lifeAssistantCompleted')) || {}
    } catch {
      return {}
    }
  })

  const [tasks, setTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lifeAssistantTasks')) || []
    } catch {
      return []
    }
  })

  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedDate, setSelectedDate] = useState(today)
  const [calendarView, setCalendarView] = useState('Month')
  const [newTask, setNewTask] = useState('')

  useEffect(() => {
    localStorage.setItem('lifeAssistantHabits', JSON.stringify(habits))
  }, [habits])

  useEffect(() => {
    localStorage.setItem('lifeAssistantCompleted', JSON.stringify(completed))
  }, [completed])

  useEffect(() => {
    localStorage.setItem('lifeAssistantTasks', JSON.stringify(tasks))
  }, [tasks])

  const todayKey = dateKey(today)
  const todayCompleted = habits.filter(
    (habit) => completed[todayKey]?.includes(habit.id)
  ).length

  const progress = habits.length
    ? Math.round((todayCompleted / habits.length) * 100)
    : 0

  const monthName = selectedDate.toLocaleString('en', {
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
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [selectedDate, calendarView])

  function changeMonth(amount) {
    setSelectedDate((current) => {
      const next = new Date(current)
      next.setMonth(next.getMonth() + amount)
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

  function addTask(e) {
    e.preventDefault()
    if (!newTask.trim()) return

    setTasks((current) => [
      ...current,
      { id: Date.now(), title: newTask.trim(), done: false },
    ])
    setNewTask('')
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    )
  }

  const navigation = [
    { name: 'Dashboard', icon: '⌂' },
    { name: 'Calendar', icon: '▦' },
    { name: 'Tasks', icon: '✓' },
    { name: 'Habits', icon: '✳' },
    { name: 'Focus', icon: '◷' },
    { name: 'Reports', icon: '▥' },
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
              {today.toLocaleDateString('en', {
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
                <span>{today.toLocaleDateString('en', { weekday: 'long' })}</span>
                <strong>{today.getDate()}</strong>
                <span>{today.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</span>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon purple">✦</span>
                <span>Today's progress</span>
                <strong>{progress}%</strong>
                <small>{todayCompleted} of {habits.length} habits completed</small>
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
                <small>Tasks waiting for you</small>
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
                  {habits.map((habit) => {
                    const done = completed[todayKey]?.includes(habit.id)
                    return (
                      <button
                        key={habit.id}
                        className={`habit-row ${done ? 'habit-done' : ''}`}
                        onClick={() => toggleHabit(habit.id, today)}
                      >
                        <span className="habit-emoji">{habit.icon}</span>
                        <span className="habit-name">{habit.name}</span>
                        <span className="habit-check">{done ? '✓' : ''}</span>
                      </button>
                    )
                  })}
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

                <form className="task-form" onSubmit={addTask}>
                  <input
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Add a new task..."
                  />
                  <button type="submit">+</button>
                </form>

                <div className="task-list">
                  {tasks.slice(0, 5).map((task) => (
                    <button
                      key={task.id}
                      className={`task-row ${task.done ? 'task-done' : ''}`}
                      onClick={() => toggleTask(task.id)}
                    >
                      <span className="task-check">{task.done ? '✓' : ''}</span>
                      <span>{task.title}</span>
                    </button>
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
                <h3>{monthName}</h3>
              </div>
              <div className="calendar-controls">
                <button onClick={() => setSelectedDate(new Date())}>Today</button>
                <button onClick={() => changeMonth(-1)}>‹</button>
                <button onClick={() => changeMonth(1)}>›</button>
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

                return (
                  <button
                    key={key}
                    className={`calendar-day ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${!isCurrentMonth && calendarView === 'Month' ? 'outside-month' : ''}`}
                    onClick={() => setSelectedDate(new Date(date))}
                  >
                    <span className="day-number">{date.getDate()}</span>
                    {done > 0 && <span className="day-activity">{done} habits</span>}
                    {isToday && <span className="today-label">TODAY</span>}
                  </button>
                )
              })}
            </div>

            <div className="selected-date-info">
              <strong>
                {selectedDate.toLocaleDateString('en', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </strong>
              <span>Select a date to view or track your day.</span>
            </div>
          </section>
        )}

        {activePage === 'Tasks' && (
          <section className="panel">
            <div className="panel-heading">
              <div><span className="eyebrow">GET THINGS DONE</span><h3>All tasks</h3></div>
            </div>
            <form className="task-form" onSubmit={addTask}>
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="What needs to be done?" />
              <button type="submit">+</button>
            </form>
            <div className="task-list">
              {tasks.map((task) => (
                <button key={task.id} className={`task-row ${task.done ? 'task-done' : ''}`} onClick={() => toggleTask(task.id)}>
                  <span className="task-check">{task.done ? '✓' : ''}</span>{task.title}
                </button>
              ))}
              {tasks.length === 0 && <p className="empty-state">Your task list is empty.</p>}
            </div>
          </section>
        )}

        {activePage === 'Habits' && (
          <section className="panel">
            <div className="panel-heading">
              <div><span className="eyebrow">BUILD CONSISTENCY</span><h3>Manage habits</h3></div>
              <button className="text-button" onClick={() => setHabits((current) => [...current, { id: Date.now(), name: 'New habit', icon: '✦' }])}>+ Add habit</button>
            </div>
            <div className="habit-list">
              {habits.map((habit) => (
                <div className="habit-row" key={habit.id}>
                  <span className="habit-emoji">{habit.icon}</span>
                  <span className="habit-name">{habit.name}</span>
                  <button className="text-button" onClick={() => setHabits((current) => current.filter((h) => h.id !== habit.id))}>Remove</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {activePage === 'Focus' && (
          <section className="panel focus-panel">
            <span className="eyebrow">STAY IN THE ZONE</span>
            <h3>Focus mode</h3>
            <div className="focus-clock">25:00</div>
            <p>Take one task at a time. Give it your full attention.</p>
            <button className="primary-button" onClick={() => alert('Focus timer will be added in the next development step.')}>Start focus session</button>
          </section>
        )}

        {activePage === 'Reports' && (
          <section className="panel">
            <span className="eyebrow">YOUR PROGRESS</span>
            <h3>Reports & insights</h3>
            <p className="empty-state">Your activity insights will appear here as you build your routine.</p>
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

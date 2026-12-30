import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  Leaf,
  ListTodo,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  X
} from 'lucide-react';

import {
  api,
  clearToken,
  getToken,
  setToken,
  type Profile,
  type Task
} from './api';

type AuthView = 'login' | 'register';
type Page = 'tasks' | 'overview';

export default function App() {
  const [token, setAuth] = useState<string | null>(getToken());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [view, setView] = useState<AuthView>('login');
  const [activePage, setActivePage] = useState<Page>('overview');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  async function load() {
    const [profileData, taskData] = await Promise.all([
      api.profile(),
      api.tasks()
    ]);

    setProfile(profileData);
    setTasks(taskData);
  }

  useEffect(() => {
    if (!token) return;

    load().catch((e: unknown) => {
      setError(
        e instanceof Error ? e.message : 'Could not load your workspace'
      );
      clearToken();
      setAuth(null);
    });
  }, [token]);

  const openCount = tasks.filter(task => !task.completed).length;
  const doneCount = tasks.length - openCount;

  const completion = tasks.length > 0
    ? Math.round((doneCount / tasks.length) * 100)
    : 0;

  const visible = useMemo(() => {
    const searchTerm = query.toLowerCase().trim();

    return tasks.filter(task =>
      `${task.title} ${task.description || ''}`
        .toLowerCase()
        .includes(searchTerm)
    );
  }, [tasks, query]);

  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (view === 'register') {
        await api.register({
          firstName,
          lastName,
          email,
          password
        });
      }

      const jwt = await api.login(email, password);

      setToken(jwt);
      setAuth(jwt);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearToken();
    setAuth(null);
    setProfile(null);
    setTasks([]);
    setPassword('');
    setQuery('');
    setActivePage('overview');
    setError('');
  }

  function startCreate() {
    setEditing(null);
    setTitle('');
    setDescription('');
    setError('');
    setModal(true);
  }

  function startEdit(task: Task) {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setError('');
    setModal(true);
  }

  async function saveTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    try {
      if (editing) {
        await api.updateTask({
          ...editing,
          title,
          description
        });
      } else {
        await api.createTask({
          title,
          description
        });
      }

      await load();
      setModal(false);
      setEditing(null);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : 'Could not save task'
      );
    }
  }

  async function toggle(task: Task) {
    setError('');

    try {
      await api.updateTask({
        ...task,
        completed: !task.completed
      });

      await load();
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : 'Could not update task'
      );
    }
  }

  async function remove(task: Task) {
    const confirmed = window.confirm(`Delete "${task.title}"?`);

    if (!confirmed) return;

    setError('');

    try {
      await api.deleteTask(task.id);
      setTasks(oldTasks =>
        oldTasks.filter(oldTask => oldTask.id !== task.id)
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : 'Could not delete task'
      );
    }
  }

  if (!token) {
    return (
      <main className="auth-wrap">
        <section className="auth-brand">
          <div className="brand">
            <span className="brand-mark">
              <Leaf size={22} />
            </span>
            <span>
              taskflow<span className="brand-dot">.</span>
            </span>
          </div>

          <div className="auth-message">
            <span className="eyebrow">A CLEARER WAY TO WORK</span>

            <h1>
              Make room for
              <br />
              <em>meaningful work.</em>
            </h1>

            <p>
              Bring your tasks together, find your focus,
              and make steady progress every day.
            </p>

            <div className="auth-proof">
              <span>
                <ShieldCheck size={17} /> Private by design
              </span>
              <span>
                <Sparkles size={17} /> Calm productivity
              </span>
            </div>
          </div>

          <div className="auth-foot">
            A little more focus. A lot less noise.
          </div>
        </section>

        <section className="auth-panel">
          <form className="auth-form" onSubmit={authenticate}>
            <span className="eyebrow">YOUR PERSONAL WORKSPACE</span>

            <h2>
              {view === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>

            <p className="muted">
              {view === 'login'
                ? 'Sign in to pick up where you left off.'
                : 'A fresh start for your best work.'}
            </p>

            {view === 'register' && (
              <div className="two-fields">
                <label>
                  First name
                  <input
                    required
                    maxLength={80}
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                  />
                </label>

                <label>
                  Last name
                  <input
                    required
                    maxLength={80}
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                  />
                </label>
              </div>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete={
                  view === 'login'
                    ? 'current-password'
                    : 'new-password'
                }
                placeholder="At least 12 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>

            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary wide"
              disabled={loading}
            >
              {loading
                ? 'Please wait…'
                : view === 'login'
                  ? 'Sign in'
                  : 'Create account'}
              <ArrowUpRight size={17} />
            </button>

            <p className="switch-auth">
              {view === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                type="button"
                onClick={() => {
                  setView(current =>
                    current === 'login' ? 'register' : 'login'
                  );
                  setError('');
                }}
              >
                {view === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </p>

            <p className="auth-note">
              <ShieldCheck size={14} />
              Secured with your Task Manager account
            </p>
          </form>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Leaf size={21} />
          </span>
          <span>
            taskflow<span className="brand-dot">.</span>
          </span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <button
          type="button"
          className={`nav-item ${activePage === 'tasks' ? 'active' : ''}`}
          onClick={() => {
            setActivePage('tasks');
            setError('');
          }}
        >
          <ClipboardList size={18} />
          My tasks
          <span className="nav-count">{openCount}</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activePage === 'overview' ? 'active' : ''}`}
          onClick={() => {
            setActivePage('overview');
            setError('');
          }}
        >
          <CalendarDays size={18} />
          Overview
        </button>

        <div className="sidebar-bottom">
          <div className="secure-card">
            <ShieldCheck size={18} />
            <strong>Your space is private</strong>
            <span>Your tasks are only visible to you.</span>
          </div>

          <button
            type="button"
            className="profile-row"
            onClick={logout}
            aria-label="Log out"
          >
            <span className="avatar">
              {profile?.firstName?.[0] || 'U'}
            </span>

            <span className="profile-name">
              <strong>
                {profile?.firstName} {profile?.lastName}
              </strong>
              <small>{profile?.email}</small>
            </span>

            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>
            <strong>
              {activePage === 'overview' ? 'Overview' : 'My tasks'}
            </strong>
          </div>

          <div className="top-actions">
            <span className="today">
              <CalendarDays size={15} />
              Personal workspace
            </span>

            <button
              type="button"
              className="icon-btn"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>

            <span className="avatar small">
              {profile?.firstName?.[0] || 'U'}
            </span>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                {activePage === 'overview'
                  ? 'YOUR WORKSPACE AT A GLANCE'
                  : 'YOUR DAILY SPACE'}
              </div>

              <h1>
                {activePage === 'overview'
                  ? 'Your overview'
                  : `Good to see you, ${profile?.firstName || 'there'}`}
                {' '}
                <span>✳</span>
              </h1>

              <p className="muted">
                {activePage === 'overview'
                  ? 'See your progress and keep track of what matters.'
                  : 'A little progress adds up. What matters today?'}
              </p>
            </div>

            <button
              type="button"
              className="primary"
              onClick={startCreate}
            >
              <Plus size={18} /> New task
            </button>
          </section>

          {error && (
            <div className="error page-error" role="alert">
              {error}
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Dismiss error"
              >
                <X size={15} />
              </button>
            </div>
          )}

          <section className="stats">
            <article className="stat-card">
              <span className="stat-icon sage">
                <ListTodo size={19} />
              </span>
              <span className="stat-label">Total tasks</span>
              <strong>{tasks.length}</strong>
              <small>Across your workspace</small>
            </article>

            <article className="stat-card">
              <span className="stat-icon amber">
                <Clock3 size={19} />
              </span>
              <span className="stat-label">In progress</span>
              <strong>{openCount}</strong>
              <small>Ready for your focus</small>
            </article>

            <article className="stat-card">
              <span className="stat-icon mint">
                <CheckCircle2 size={19} />
              </span>
              <span className="stat-label">Completed</span>
              <strong>{doneCount}</strong>
              <small>Good work adds up</small>
            </article>

            <article className="stat-card progress-card">
              <span className="stat-icon dark">
                <Target size={19} />
              </span>
              <span className="stat-label">Completion</span>
              <strong>{completion}%</strong>
              <div className="progress-track">
                <span style={{ width: `${completion}%` }} />
              </div>
            </article>
          </section>

          {activePage === 'overview' ? (
            <section className="task-section">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">YOUR WORKLOAD</div>
                  <h2>
                    Your tasks <span className="pill">{tasks.length}</span>
                  </h2>
                </div>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => setActivePage('tasks')}
                >
                  View all tasks <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="task-list">
                {tasks.length === 0 ? (
                  <div className="empty">
                    <span className="empty-icon">
                      <Sparkles size={24} />
                    </span>
                    <h3>A clean slate</h3>
                    <p>
                      Add your first task and make today count.
                    </p>
                    <button
                      type="button"
                      className="secondary"
                      onClick={startCreate}
                    >
                      <Plus size={16} /> Create a task
                    </button>
                  </div>
                ) : (
                  [...tasks]
                    .sort(
                      (a, b) =>
                        Number(a.completed) - Number(b.completed)
                    )
                    .slice(0, 5)
                    .map(task => (
                      <article
                        className={`task-row ${task.completed ? 'is-done' : ''}`}
                        key={task.id}
                      >
                        <button
                          type="button"
                          className="check-btn"
                          aria-label={
                            task.completed
                              ? 'Mark as in progress'
                              : 'Mark as completed'
                          }
                          onClick={() => toggle(task)}
                        >
                          {task.completed
                            ? <CheckCircle2 size={21} />
                            : <Circle size={21} />}
                        </button>

                        <button
                          type="button"
                          className="task-copy"
                          onClick={() => startEdit(task)}
                        >
                          <strong>{task.title}</strong>
                          <span>
                            {task.description || 'No description'}
                          </span>
                        </button>

                        <span
                          className={`status ${
                            task.completed ? 'complete' : 'progress'
                          }`}
                        >
                          {task.completed ? 'Completed' : 'In progress'}
                        </span>
                      </article>
                    ))
                )}
              </div>
            </section>
          ) : (
            <section className="task-section">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">THE IMPORTANT THINGS</div>
                  <h2>
                    Your tasks <span className="pill">{tasks.length}</span>
                  </h2>
                </div>

                <div className="search-box">
                  <Search size={16} />
                  <input
                    aria-label="Search tasks"
                    placeholder="Search tasks…"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
              </div>

              <div className="task-list">
                {visible.length === 0 ? (
                  <div className="empty">
                    <span className="empty-icon">
                      <Sparkles size={24} />
                    </span>

                    <h3>
                      {query ? 'No matching tasks' : 'A clean slate'}
                    </h3>

                    <p>
                      {query
                        ? 'Try another search term.'
                        : 'Add your first task and make today count.'}
                    </p>

                    {!query && (
                      <button
                        type="button"
                        className="secondary"
                        onClick={startCreate}
                      >
                        <Plus size={16} /> Create a task
                      </button>
                    )}
                  </div>
                ) : (
                  visible.map(task => (
                    <article
                      className={`task-row ${task.completed ? 'is-done' : ''}`}
                      key={task.id}
                    >
                      <button
                        type="button"
                        className="check-btn"
                        aria-label={
                          task.completed
                            ? 'Mark as in progress'
                            : 'Mark as completed'
                        }
                        onClick={() => toggle(task)}
                      >
                        {task.completed
                          ? <CheckCircle2 size={21} />
                          : <Circle size={21} />}
                      </button>

                      <button
                        type="button"
                        className="task-copy"
                        onClick={() => startEdit(task)}
                      >
                        <strong>{task.title}</strong>
                        <span>
                          {task.description || 'No description'}
                        </span>
                      </button>

                      <span
                        className={`status ${
                          task.completed ? 'complete' : 'progress'
                        }`}
                      >
                        {task.completed ? 'Completed' : 'In progress'}
                      </span>

                      <button
                        type="button"
                        className="row-action"
                        aria-label="Edit task"
                        onClick={() => startEdit(task)}
                      >
                        <ArrowUpRight size={17} />
                      </button>

                      <button
                        type="button"
                        className="row-action delete"
                        aria-label="Delete task"
                        onClick={() => remove(task)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))
                )}
              </div>
            </section>
          )}

          <footer className="footer">
            <span>
              <Activity size={14} />
              Keep your pace, not someone else's.
            </span>

            <span>
              Taskflow <span className="brand-dot">●</span>
            </span>
          </footer>
        </div>
      </main>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              setModal(false);
            }
          }}
        >
          <form className="modal" onSubmit={saveTask}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">MAKE IT HAPPEN</span>
                <h2>{editing ? 'Edit task' : 'Create a task'}</h2>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setModal(false)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <label>
              Task title
              <input
                autoFocus
                required
                maxLength={150}
                placeholder="What needs to get done?"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </label>

            <label>
              Description <span className="optional">Optional</span>
              <textarea
                maxLength={2000}
                rows={4}
                placeholder="Add a few details…"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>

              <button type="submit" className="primary">
                <Plus size={17} />
                {editing ? 'Save changes' : 'Create task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
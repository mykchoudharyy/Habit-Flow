import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Plus, Sparkles, ClipboardList, Flame, Calendar, Timer,
  Search, Download, ShieldCheck, Layers, Play, Pause, RotateCcw,
  CheckCircle2, ArrowRight, Zap, Award, BarChart3, Edit3,
  Trash2, Check, StickyNote, FilterX
} from 'lucide-react';
import HabitList from '../components/HabitList';
import ExtraProFeatures, { playChime } from '../components/ExtraProFeatures';
import { getHabits, addHabit, updateHabit, deleteHabit, getMe } from '../api';

const QUICK_TEMPLATES = [
  { name: 'DSA Practice (2 Problems)', timeOfDay: 'morning', category: 'Coding', priority: 'High', goalTarget: 2 },
  { name: 'Workout & Mobility', timeOfDay: 'morning', category: 'Fitness', priority: 'High', goalTarget: 1 },
  { name: 'Read 20 Pages', timeOfDay: 'evening', category: 'Study', priority: 'Medium', goalTarget: 20 },
  { name: 'Drink 3L Water', timeOfDay: 'any', category: 'Health', priority: 'Medium', goalTarget: 3 },
  { name: 'Project Commit & Notes', timeOfDay: 'night', category: 'Coding', priority: 'High', goalTarget: 1 },
];

const DEMO_HABITS = [
  { id: 1, title: 'DSA Practice — Graphs & DP', slot: 'Morning', streak: 14, done: true },
  { id: 2, title: 'Gym / 30m Cardio', slot: 'Morning', streak: 9, done: true },
  { id: 3, title: 'System Design / Tech Reading', slot: 'Evening', streak: 6, done: false },
  { id: 4, title: '3L Hydration Goal', slot: 'Anytime', streak: 21, done: true },
];

const FEATURES = [
  { icon: Flame, title: 'Streak Momentum Engine', desc: 'Automatic daily streak tracking with milestone badges so consistency feels rewarding every day.' },
  { icon: Calendar, title: 'Monthly Progress Calendar', desc: 'Visual calendar matrix highlighting completed days and monthly consistency trends at a glance.' },
  { icon: Layers, title: 'Time-Slot & Category Routines', desc: 'Organize habits across Morning, Afternoon, Evening, Night, or Anytime with Coding, Fitness, Study, and Health tags.' },
  { icon: Timer, title: 'Built-in Focus Timer', desc: 'Run 25m focus sprints, 15m deep blocks, or 5m breaks right inside your habit workspace.' },
  { icon: Award, title: 'Milestone Badges & XP Leveling', desc: 'Unlock 3d, 7d, 14d, and 30d streak badges while earning XP and leveling up.' },
  { icon: Download, title: 'One-Click JSON & CSV Export', desc: 'Export your complete habit list, streaks, and completion logs anytime in clean JSON or CSV format.' },
];

const MILESTONES = [
  { days: 3, label: '3-Day Spark' },
  { days: 7, label: '7-Day Warrior' },
  { days: 14, label: '14-Day Pro' },
  { days: 30, label: '30-Day Legend' },
];

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
};

const getLocalDate = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60 * 1000).toISOString().split('T')[0];
};

const formatTimer = (secs) => {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const DashboardPage = ({ isAuthenticated }) => {
  const [habits, setHabits] = useState([]);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('any');
  const [category, setCategory] = useState('Coding');
  const [priority, setPriority] = useState('High');
  const [goalTarget, setGoalTarget] = useState(1);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [searchQuery, setSearchQuery] = useState('');
  const [slotFilter, setSlotFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timerPreset, setTimerPreset] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pinnedIds, setPinnedIds] = useState(() => { try { return JSON.parse(localStorage.getItem("habitflow_pinned_v1") || "[]"); } catch { return []; } });
  const [previewItems, setPreviewItems] = useState(DEMO_HABITS);

  // Local metadata for targets, notes, categories, priorities
  const [metaMap, setMetaMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('habitflow_meta_v1') || '{}');
    } catch {
      return {};
    }
  });
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editTime, setEditTime] = useState('any');
  const [editCategory, setEditCategory] = useState('Coding');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editTarget, setEditTarget] = useState(1);
  const [editNote, setEditNote] = useState('');

  // Daily note & 7-day pulse state
  const [dailyNote, setDailyNote] = useState(() => localStorage.getItem('habitflow_note_' + getLocalDate()) || '');
  const [noteSaved, setNoteSaved] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('habitflow_meta_v1', JSON.stringify(metaMap));
  }, [metaMap]);
  useEffect(() => {
    localStorage.setItem('habitflow_pinned_v1', JSON.stringify(pinnedIds));
  }, [pinnedIds]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        const el = document.querySelector(".search-box input");
        if (el) el.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setDailyNote(localStorage.getItem('habitflow_note_' + selectedDate) || '');
  }, [selectedDate]);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    let active = true;
    const fetchAll = async () => {
      try {
        const [habitsData, userData] = await Promise.all([getHabits(), getMe()]);
        if (!active) return;
        if (Array.isArray(habitsData)) setHabits(habitsData);
        if (userData?.username) setUsername(userData.username);
      } catch (e) { console.error(e); }
      if (active) setLoading(false);
    };
    fetchAll();
    return () => { active = false; };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) { setTimerRunning(false); playChime(soundEnabled); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const isDoneOnSelectedDate = (h) =>
    (h.completions || []).some((d) => new Date(d).toDateString() === new Date(selectedDate).toDateString());

  const completedToday = useMemo(
    () => habits.filter((h) => isDoneOnSelectedDate(h)).length,
    [habits, selectedDate]
  );

  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.streak || 0), 0),
    [habits]
  );

  const completionPct = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0;

  const totalCompletions = useMemo(
    () => habits.reduce((sum, h) => sum + ((h.completions && h.completions.length) || 0), 0),
    [habits]
  );

  const xpPoints = totalCompletions * 25 + bestStreak * 15;
  const userLevel = Math.floor(xpPoints / 100) + 1;

  const bestSlotInsight = useMemo(() => {
    const counts = {};
    habits.forEach((h) => {
      const slot = h.timeOfDay || 'any';
      const doneCount = (h.completions && h.completions.length) || 0;
      counts[slot] = (counts[slot] || 0) + doneCount;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!entries.length || entries[0][1] === 0) return 'Morning (Default)';
    const label = entries[0][0];
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [habits]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const count = habits.filter((h) =>
        (h.completions || []).some((c) => new Date(c).toDateString() === d.toDateString())
      ).length;
      const pct = habits.length > 0 ? Math.min(100, Math.round((count / habits.length) * 100)) : 0;
      return {
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count,
        pct,
      };
    });
  }, [habits]);

  const togglePin = (id) => setPinnedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const filteredHabits = useMemo(() => {
    return habits.filter((h) => {
      const m = metaMap[h._id] || {};
      const hCat = m.category || 'Coding';
      const done = isDoneOnSelectedDate(h);
      const matchesSlot = slotFilter === 'all' || (h.timeOfDay || 'any') === slotFilter;
      const matchesCat = categoryFilter === 'all' || hCat === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'done' && done) ||
        (statusFilter === 'pending' && !done);
      const matchesSearch =
        !searchQuery.trim() ||
        (h.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        (m.note || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesSlot && matchesCat && matchesStatus && matchesSearch;
    }).sort((a, b) => (pinnedIds.includes(b._id) ? 1 : 0) - (pinnedIds.includes(a._id) ? 1 : 0));
  }, [habits, metaMap, slotFilter, categoryFilter, statusFilter, searchQuery, selectedDate, pinnedIds]);

  const handleAddHabit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { setShowAuthPrompt(true); return; }
    if (!name.trim()) { setMessage('Habit name cannot be empty.'); setMessageType('error'); return; }
    try {
      const data = await addHabit(name.trim(), timeOfDay);
      if (data._id) {
        setMetaMap((prev) => ({
          ...prev,
          [data._id]: {
            category,
            priority,
            goalTarget: Math.max(1, Number(goalTarget) || 1),
            progressCount: 0,
            note: '',
          },
        }));
        setHabits((prev) => [...prev, data]);
        setName('');
        setGoalTarget(1);
        setMessage('Habit added with target & tags!');
        setMessageType('success');
        setTimeout(() => setMessage(''), 2500);
      } else {
        setMessage(data.message || 'Failed to add habit.');
        setMessageType('error');
      }
    } catch {
      setMessage('Network error.');
      setMessageType('error');
    }
  };

  const handleIncrementGoal = (habitId) => {
    const dayKey = `${habitId}_${selectedDate}`;
    setMetaMap((prev) => {
      const item = prev[habitId] || { category: 'Coding', priority: 'Medium', goalTarget: 1, note: '' };
      const target = Math.max(1, Number(item.goalTarget) || 1);
      const current = (item.dailyCounts && item.dailyCounts[dayKey]) || 0;
      const nextCount = current + 1 > target ? 0 : current + 1;
      return {
        ...prev,
        [habitId]: {
          ...item,
          goalTarget: target,
          dailyCounts: { ...(item.dailyCounts || {}), [dayKey]: nextCount },
        },
      };
    });
  };

  const startEditHabit = (h) => {
    const m = metaMap[h._id] || {};
    setEditingId(h._id);
    setEditName(h.name || '');
    setEditTime(h.timeOfDay || 'any');
    setEditCategory(m.category || 'Coding');
    setEditPriority(m.priority || 'Medium');
    setEditTarget(m.goalTarget || 1);
    setEditNote(m.note || '');
  };

  const saveEditHabit = async (habitId) => {
    if (!editName.trim()) return;
    try {
      const updated = await updateHabit(habitId, editName.trim(), editTime);
      if (updated && updated._id) {
        setHabits((prev) => prev.map((item) => (item._id === habitId ? updated : item)));
      } else {
        setHabits((prev) => prev.map((item) => (item._id === habitId ? { ...item, name: editName.trim(), timeOfDay: editTime } : item)));
      }
    } catch {
      setHabits((prev) => prev.map((item) => (item._id === habitId ? { ...item, name: editName.trim(), timeOfDay: editTime } : item)));
    }
    setMetaMap((prev) => ({
      ...prev,
      [habitId]: {
        ...(prev[habitId] || {}),
        category: editCategory,
        priority: editPriority,
        goalTarget: Math.max(1, Number(editTarget) || 1),
        note: editNote.trim(),
      },
    }));
    setEditingId(null);
  };

  const handleQuickDelete = async (habitId) => {
    try { await deleteHabit(habitId); } catch {}
    setHabits((prev) => prev.filter((item) => item._id !== habitId));
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), user: username || 'habitflow-user', level: userLevel, xp: xpPoints, totalHabits: habits.length, bestStreak, habits, meta: metaMap }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitflow-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [['Name', 'TimeOfDay', 'Category', 'Priority', 'Streak', 'Completions', 'Note']];
    habits.forEach((h) => {
      const m = metaMap[h._id] || {};
      const safeName = '"' + String(h.name || '').split('"').join('""') + '"';
      const safeNote = '"' + String(m.note || '').split('"').join('""') + '"';
      rows.push([safeName, h.timeOfDay || 'any', m.category || 'Coding', m.priority || 'Medium', h.streak || 0, (h.completions && h.completions.length) || 0, safeNote]);
    });
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitflow-report-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveDailyJournal = () => {
    localStorage.setItem('habitflow_note_' + selectedDate, dailyNote);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1800);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSlotFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  const toggleDemoItem = (id) =>
    setPreviewItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, done: !item.done, streak: !item.done ? item.streak + 1 : Math.max(0, item.streak - 1) }
          : item
      )
    );

  const previewDoneCount = previewItems.filter((i) => i.done).length;
  const previewPct = Math.round((previewDoneCount / previewItems.length) * 100);
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const displayName = username ? username.charAt(0).toUpperCase() + username.slice(1) : '';

  return (
    <div className="container">
      {showAuthPrompt && (
        <div className="auth-prompt-overlay" onClick={() => setShowAuthPrompt(false)}>
          <div className="auth-prompt-card" onClick={(e) => e.stopPropagation()}>
            <div className="prompt-icon"></div>
            <h3>Create a free account to save habits</h3>
            <p>Sign up or log in to sync habits, build streaks, and view your monthly calendar in MongoDB.</p>
            <div className="auth-prompt-buttons">
              <button className="btn btn-outline" onClick={() => navigate('/login')}>Log in</button>
              <button className="btn" onClick={() => navigate('/register')}>Sign up free</button>
            </div>
          </div>
        </div>
      )}

      {!isAuthenticated ? (
        <>
          <section className="hero-grid">
            <div className="hero-copy">
              <div className="hero-badge"><Zap size={13} /> MERN Habit & Streak Workspace</div>
              <h1 className="hero-title">Build daily habits that <span>actually stick.</span></h1>
              <p className="hero-subtitle">Turn small daily actions into long streaks with categories, goal counters, a visual monthly calendar, focus sprints, and cloud sync.</p>
              <div className="hero-actions">
                <button className="btn btn-lg" onClick={() => navigate('/register')}>Get started free <ArrowRight size={16} /></button>
                <button className="btn btn-outline btn-lg" onClick={() => navigate('/login')}>Log in to workspace</button>
              </div>
              <div className="hero-metrics">
                <div><strong>100%</strong><span>Cloud Synced</span></div>
                <div><strong>25m</strong><span>Focus Timer</span></div>
                <div><strong>4 Badges</strong><span>Streak Tiers</span></div>
              </div>
            </div>
            <div className="card preview-card">
              <div className="preview-header">
                <div><span className="preview-tag">Interactive Demo</span><h3>Today&apos;s Habit Flow</h3></div>
                <span className="preview-pct">{previewPct}% done</span>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${previewPct}%` }} /></div>
              <div className="preview-list">
                {previewItems.map((item) => (
                  <button type="button" key={item.id} className={`preview-item ${item.done ? 'is-done' : ''}`} onClick={() => toggleDemoItem(item.id)}>
                    <span className="preview-check">{item.done ? <CheckCircle2 size={17} /> : <span className="ring" />}</span>
                    <span className="preview-meta"><span className="preview-title">{item.title}</span><span className="preview-slot">{item.slot}</span></span>
                    <span className="preview-streak"> {item.streak}d</span>
                  </button>
                ))}
              </div>
              <p className="preview-hint">Click any item above to test live completion &amp; streak updates.</p>
            </div>
          </section>

          <section className="landing-section">
            <div className="section-head">
              <span className="section-kicker">Core Capabilities</span>
              <h2>Everything you need to stay consistent</h2>
              <p>Designed for daily focus without clutter — track streaks, schedule time blocks, and back up your data.</p>
            </div>
            <div className="features-grid">
              {FEATURES.map((feat) => {
                const IconComp = feat.icon;
                return (
                  <div className="card feature-card" key={feat.title}>
                    <div className="feature-icon-box"><IconComp size={18} /></div>
                    <h3>{feat.title}</h3>
                    <p>{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="cta-banner">
            <div>
              <div className="cta-badge"><ShieldCheck size={14} /> Ready for Daily Execution</div>
              <h2>Start your next streak today.</h2>
              <p>Create a free account in seconds and start logging your habits.</p>
            </div>
            <div className="hero-actions"><Link to="/register" className="btn btn-lg">Create Free Account</Link></div>
          </section>

          <footer className="app-footer">
            <span>HabitFlow — MERN Habit &amp; Streak Tracker</span>
            <div className="footer-links"><Link to="/login">Log in</Link><Link to="/register">Sign up</Link></div>
          </footer>
        </>
      ) : (
        <>
          <div className="welcome-section">
            <div className="welcome-eyebrow">{dateLabel}</div>
            <div className="welcome-top-row">
              <h1 className="welcome-heading">{getGreeting()}, {displayName || 'Builder'}!</h1>
              <div className="welcome-actions-row">
                <span className="xp-pill"> Lvl {userLevel} • {xpPoints} XP</span>
                {bestStreak > 0 && <div className="welcome-streak-pill"> {bestStreak}d streak</div>}
                <button type="button" className="btn btn-outline btn-sm" onClick={handleExportJson}><Download size={14} /> JSON</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}><Download size={14} /> CSV</button>
              </div>
            </div>

            <div className="milestone-strip">
              {MILESTONES.map((m) => {
                const unlocked = bestStreak >= m.days;
                return (
                  <span key={m.days} className={`milestone-chip ${unlocked ? 'unlocked' : 'locked'}`}>
                    {unlocked ? '' : ''} {m.label} ({m.days}d+)
                  </span>
                );
              })}
            </div>

            <div className="daily-bar-wrap">
              <div className="daily-bar-label">
                <span>Daily Completion Progress ({selectedDate})</span>
                <strong>{completionPct}% ({completedToday}/{habits.length})</strong>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${completionPct}%` }} /></div>
            </div>
          </div>

          <div className="stats-row stats-row-4">
            <div className="stat-card"><div className="stat-number">{habits.length}</div><div className="stat-label">Total Habits</div></div>
            <div className="stat-card"><div className="stat-number">{completedToday}</div><div className="stat-label">Done on Date</div></div>
            <div className="stat-card"><div className="stat-number">{completionPct}%</div><div className="stat-label">Completion</div></div>
            <div className="stat-card"><div className="stat-number">{bestSlotInsight}</div><div className="stat-label">Peak Slot</div></div>
          </div>

          {/* Add Habit + Templates + Category + Priority + Goal */}
          <div className="card habit-form-card">
            <h3><Sparkles size={16} /> Add a new habit</h3>
            <div className="template-chips">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  type="button"
                  key={tpl.name}
                  className="template-chip"
                  onClick={() => {
                    setName(tpl.name);
                    setTimeOfDay(tpl.timeOfDay);
                    setCategory(tpl.category);
                    setPriority(tpl.priority);
                    setGoalTarget(tpl.goalTarget);
                  }}
                >
                  + {tpl.name}
                </button>
              ))}
            </div>
            {message && <div className={`message ${messageType}`}>{message}</div>}
            <form onSubmit={handleAddHabit}>
              <div className="habit-form-inline">
                <div className="form-group">
                  <label htmlFor="habitName">Habit Name</label>
                  <input type="text" id="habitName" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. DSA Practice, Drink 3L water, Read 20 pages..." />
                </div>
                <div className="form-group select-group">
                  <label htmlFor="category">Category</label>
                  <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Coding">Coding</option>
                    <option value="Fitness">Fitness</option>
                    <option value="Study">Study</option>
                    <option value="Health">Health</option>
                  </select>
                </div>
                <div className="form-group select-group">
                  <label htmlFor="priority">Priority</label>
                  <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group select-group">
                  <label htmlFor="goalTarget">Daily Goal</label>
                  <input type="number" min="1" max="100" id="goalTarget" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} />
                </div>
                <div className="form-group select-group">
                  <label htmlFor="timeOfDay">Time</label>
                  <select id="timeOfDay" value={timeOfDay} onChange={(e) => setTimeOfDay(e.target.value)}>
                    <option value="any">Anytime</option>
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                  </select>
                </div>
                <button type="submit" className="btn"><Plus size={15} /> Add</button>
              </div>
            </form>
          </div>

          {/* 7-Day Consistency Chart + Daily Reflection Journal */}
          <div className="extra-grid-2">
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 15.5, fontWeight: 800 }}>
                  <BarChart3 size={16} /> 7-Day Consistency Pulse
                </h3>
                <span className="xp-pill">{totalCompletions} Total Check-ins</span>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                Completed habits per day over the past week
              </p>
              <div className="weekly-bars">
                {last7Days.map((day) => (
                  <div className="week-col" key={day.label}>
                    <span className="week-val-lbl">{day.count}</span>
                    <div className="week-bar-wrap">
                      <div className="week-bar-fill" style={{ height: `${Math.max(10, day.pct)}%` }} />
                    </div>
                    <span className="week-day-lbl">{day.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 15.5, fontWeight: 800 }}>
                  <StickyNote size={16} /> Daily Reflection ({selectedDate})
                </h3>
                <button type="button" className="btn btn-sm" onClick={saveDailyJournal}>Save Note</button>
              </div>
              <textarea
                className="note-textarea"
                value={dailyNote}
                onChange={(e) => setDailyNote(e.target.value)}
                placeholder="Write today's wins, blockers, or key takeaways..."
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 12, color: 'var(--ink-3)' }}>
                <span>{noteSaved ? ' Saved for ' + selectedDate : 'Saved automatically per date'}</span>
                <span>{dailyNote.length} chars</span>
              </div>
            </div>
          </div>

          <ExtraProFeatures
            habits={habits}
            selectedDate={selectedDate}
            username={username}
            bestStreak={bestStreak}
            userLevel={userLevel}
            xpPoints={xpPoints}
            pinnedIds={pinnedIds}
            onTogglePin={togglePin}
            onHabitUpdate={(updated) => setHabits((prev) => prev.map((h) => (h._id === updated._id ? updated : h)))}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
          />

          {/* Focus Timer */}
          <div className="card focus-card">
            <div className="focus-left">
              <div className="focus-title"><Timer size={16} /> Focus Session Timer</div>
              <div className="focus-presets">
                {[25, 15, 5].map((mins) => (
                  <button
                    type="button"
                    key={mins}
                    className={`pill-btn ${timerPreset === mins * 60 ? 'active' : ''}`}
                    onClick={() => { setTimerRunning(false); setTimerPreset(mins * 60); setSecondsLeft(mins * 60); }}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
            <div className="focus-right">
              <span className="focus-clock">{formatTimer(secondsLeft)}</span>
              <button type="button" className="btn btn-sm" onClick={() => setTimerRunning((r) => !r)}>
                {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                {timerRunning ? 'Pause' : 'Start'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setTimerRunning(false); setSecondsLeft(timerPreset); }}>
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          </div>

          {/* Filters: Search, Date, Slot, Category, Status */}
          <div className="habits-section-header">
            <div className="habits-section-title">
              <ClipboardList size={14} /> Your habits ({filteredHabits.length})
            </div>
            <div className="filter-controls">
              <div className="search-box">
                <Search size={14} />
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search habits or notes..." />
              </div>
              <div className="date-picker-row">
                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} max={getLocalDate()} />
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
                <FilterX size={13} /> Reset
              </button>
            </div>
          </div>

          <div className="filter-rows-wrap">
            <div className="slot-pills">
              {['all', 'morning', 'afternoon', 'evening', 'night', 'any'].map((slot) => (
                <button
                  type="button"
                  key={slot}
                  className={`pill-btn ${slotFilter === slot ? 'active' : ''}`}
                  onClick={() => setSlotFilter(slot)}
                >
                  {slot === 'all' ? 'All Slots' : slot === 'any' ? 'Anytime' : slot.charAt(0).toUpperCase() + slot.slice(1)}
                </button>
              ))}
            </div>
            <div className="slot-pills">
              {['all', 'Coding', 'Fitness', 'Study', 'Health'].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  className={`pill-btn ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
              {['all', 'pending', 'done'].map((st) => (
                <button
                  type="button"
                  key={st}
                  className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'all' ? 'Any Status' : st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Goal Counter + Inline Edit/Notes Bar per Habit */}
          {habits.length > 0 && (
            <div className="card goal-strip-card">
              <div className="goal-strip-title">Target Counters &amp; Notes</div>
              <div className="goal-strip-list">
                {filteredHabits.map((h) => {
                  const m = metaMap[h._id] || { category: 'Coding', priority: 'Medium', goalTarget: 1, note: '' };
                  const target = Math.max(1, Number(m.goalTarget) || 1);
                  const current = (m.dailyCounts && m.dailyCounts[`${h._id}_${selectedDate}`]) || 0;
                  const isEditing = editingId === h._id;

                  return (
                    <div className="goal-row" key={h._id}>
                      {isEditing ? (
                        <div className="edit-inline-grid">
                          <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Habit name" />
                          <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                            <option value="Coding">Coding</option>
                            <option value="Fitness">Fitness</option>
                            <option value="Study">Study</option>
                            <option value="Health">Health</option>
                          </select>
                          <select value={editPriority} onChange={(e) => setEditPriority(e.target.value)}>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                          <input type="number" min="1" value={editTarget} onChange={(e) => setEditTarget(e.target.value)} placeholder="Target" />
                          <input type="text" value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Short note..." />
                          <button type="button" className="btn btn-sm" onClick={() => saveEditHabit(h._id)}><Check size={13} /> Save</button>
                        </div>
                      ) : (
                        <>
                          <div className="goal-row-left">
                            <span className="goal-name">{h.name}</span>
                            <span className="tag-badge">{m.category || 'Coding'}</span>
                            <span className={`prio-badge prio-${(m.priority || 'Medium').toLowerCase()}`}>{m.priority || 'Medium'}</span>
                            {m.note && <span className="goal-note">• {m.note}</span>}
                          </div>
                          <div className="goal-row-right">
                            <span className="goal-counter-txt">{current}/{target}</span>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleIncrementGoal(h._id)}>+1</button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => startEditHabit(h)}><Edit3 size={13} /></button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleQuickDelete(h._id)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {loading ? (
            <div className="loading">Loading your habits...</div>
          ) : filteredHabits.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"></div>
              <p>{habits.length === 0 ? 'No habits yet — pick a quick template or add your first habit above!' : 'No habits match your active filters.'}</p>
            </div>
          ) : (
            <HabitList
              habits={filteredHabits}
              onHabitUpdate={(updated) => setHabits((prev) => prev.map((h) => (h._id === updated._id ? updated : h)))}
              onHabitDelete={(id) => setHabits((prev) => prev.filter((h) => h._id !== id))}
              selectedDate={selectedDate}
            />
          )}
        </>
      )}
    </div>
  );
};

export default DashboardPage;

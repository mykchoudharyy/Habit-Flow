import React, { useMemo, useState } from 'react';
import { Copy, Check, Pin, RefreshCw, Sparkles, CheckCheck, Volume2, VolumeX } from 'lucide-react';
import { completeHabit } from '../api';

export const playChime = (enabled) => {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {}
};

const ExtraProFeatures = ({
  habits,
  selectedDate,
  username,
  bestStreak,
  userLevel,
  xpPoints,
  pinnedIds,
  onTogglePin,
  onHabitUpdate,
  soundEnabled,
  onToggleSound,
}) => {
  const [copied, setCopied] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const summaryStats = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 6);
    weekAgo.setHours(0, 0, 0, 0);

    let weekCheckins = 0;
    let monthCheckins = 0;
    const dayCounts = {};

    habits.forEach((h) => {
      (h.completions || []).forEach((d) => {
        const dt = new Date(d);
        if (dt >= weekAgo) weekCheckins += 1;
        if (dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear()) {
          monthCheckins += 1;
        }
        const dayKey = dt.toLocaleDateString('en-US', { weekday: 'short' });
        dayCounts[dayKey] = (dayCounts[dayKey] || 0) + 1;
      });
    });

    const bestDayEntry = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0];
    const bestDay = bestDayEntry ? `${bestDayEntry[0]} (${bestDayEntry[1]})` : '—';

    const doneToday = habits.filter((h) =>
      (h.completions || []).some((d) => new Date(d).toDateString() === new Date(selectedDate).toDateString())
    ).length;

    const attentionHabits = habits.filter((h) => {
      const comps = h.completions || [];
      if (!comps.length) return true;
      const latest = Math.max(...comps.map((c) => new Date(c).getTime()));
      const daysSince = Math.floor((Date.now() - latest) / (1000 * 60 * 60 * 24));
      return daysSince >= 2;
    });

    return { weekCheckins, monthCheckins, bestDay, doneToday, attentionHabits };
  }, [habits, selectedDate]);

  const handleCopySnapshot = async () => {
    const pct = habits.length > 0 ? Math.round((summaryStats.doneToday / habits.length) * 100) : 0;
    const text = `HabitFlow Snapshot (${selectedDate}) — ${username || 'Builder'}: ${summaryStats.doneToday}/${habits.length} done (${pct}%), Best Streak: ${bestStreak}d, Lvl ${userLevel} (${xpPoints} XP), Weekly Check-ins: ${summaryStats.weekCheckins}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleMarkAllPendingDone = async () => {
    const pending = habits.filter(
      (h) => !(h.completions || []).some((d) => new Date(d).toDateString() === new Date(selectedDate).toDateString())
    );
    if (!pending.length) return;
    setBulkBusy(true);
    for (const h of pending) {
      try {
        const updated = await completeHabit(h._id, selectedDate);
        if (updated && updated._id && onHabitUpdate) onHabitUpdate(updated);
      } catch {}
    }
    playChime(soundEnabled);
    setBulkBusy(false);
  };

  const handleComebackCheckIn = async (habit) => {
    try {
      const updated = await completeHabit(habit._id, selectedDate);
      if (updated && updated._id && onHabitUpdate) {
        onHabitUpdate(updated);
        playChime(soundEnabled);
      }
    } catch {}
  };

  return (
    <div className="pro-stack">
      {/* Weekly & Monthly Summary + Quick Actions */}
      <div className="card pro-summary-card">
        <div className="pro-summary-top">
          <div>
            <h3 className="pro-card-title"><Sparkles size={16} /> Weekly &amp; Monthly Insights</h3>
            <p className="pro-sub">Track volume trends, comeback habits, and share your daily progress.</p>
          </div>
          <div className="pro-actions-group">
            <button type="button" className="btn btn-outline btn-sm" onClick={onToggleSound}>
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {soundEnabled ? 'Chime On' : 'Chime Off'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCopySnapshot}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy Snapshot'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={bulkBusy || summaryStats.doneToday === habits.length}
              onClick={handleMarkAllPendingDone}
            >
              <CheckCheck size={14} />
              {bulkBusy ? 'Marking...' : 'Complete Pending'}
            </button>
          </div>
        </div>

        <div className="mini-metrics-row">
          <div className="mini-metric">
            <strong>{summaryStats.weekCheckins}</strong>
            <span>Last 7d Check-ins</span>
          </div>
          <div className="mini-metric">
            <strong>{summaryStats.monthCheckins}</strong>
            <span>This Month</span>
          </div>
          <div className="mini-metric">
            <strong>{summaryStats.bestDay}</strong>
            <span>Most Active Day</span>
          </div>
          <div className="mini-metric">
            <strong>{pinnedIds.length}</strong>
            <span>Pinned Habits</span>
          </div>
        </div>
      </div>

      {/* Comeback / Needs Attention + Pin Controls */}
      {habits.length > 0 && (
        <div className="card pro-comeback-card">
          <div className="pro-comeback-head">
            <h3 className="pro-card-title">
              <RefreshCw size={15} /> Comeback &amp; Pin Manager
            </h3>
            <span className="pro-hint-txt">Tip: Press &quot;/&quot; to jump to search</span>
          </div>

          {summaryStats.attentionHabits.length > 0 && (
            <div className="comeback-list">
              {summaryStats.attentionHabits.slice(0, 3).map((h) => (
                <div className="comeback-item" key={h._id}>
                  <div>
                    <span className="comeback-badge">Needs Attention</span>
                    <strong className="comeback-name">{h.name}</strong>
                    <span className="comeback-sub"> — Try a quick 5-min comeback today</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleComebackCheckIn(h)}
                  >
                    Comeback Done
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pin-chips-row">
            {habits.map((h) => {
              const isPinned = pinnedIds.includes(h._id);
              return (
                <button
                  type="button"
                  key={h._id}
                  className={`pin-chip ${isPinned ? 'pinned' : ''}`}
                  onClick={() => onTogglePin(h._id)}
                >
                  <Pin size={12} /> {h.name} {isPinned ? '(Pinned)' : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExtraProFeatures;

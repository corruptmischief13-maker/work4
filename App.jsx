import { useState, useEffect, useRef } from "react";

const CATEGORIES = ["開発", "ミーティング", "調査", "資料作成", "その他"];
const DAYS_JA = ["日", "月", "火", "水", "木", "金", "土"];

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h${m > 0 ? m + "m" : ""}`;
  return `${m}m`;
}

// Get Monday of the week containing `date`
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekDays(weekStart) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function toDateStr(date) {
  return date.toISOString().slice(0, 10);
}

export default function WorkTracker() {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [allSessions, setAllSessions] = useState([]);
  const [saved, setSaved] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0); // 0=this week, -1=last week...
  const intervalRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const result = await window.storage.get("worklog:all");
        if (result) setAllSessions(JSON.parse(result.value));
      } catch (_) {}
    })();
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  const handleStart = () => {
    setStartTime(new Date());
    setElapsed(0);
    setIsRunning(true);
    setSaved(false);
  };

  const handleStop = () => setIsRunning(false);

  const handleSave = async () => {
    const endTime = new Date();
    const start = startTime || new Date(Date.now() - elapsed * 1000);
    const session = {
      id: Date.now(),
      category,
      duration: elapsed,
      startTime: start.toISOString(),
      endTime: endTime.toISOString(),
    };
    const updated = [session, ...allSessions];
    setAllSessions(updated);
    setElapsed(0);
    setSaved(true);
    try {
      await window.storage.set("worklog:all", JSON.stringify(updated));
    } catch (_) {}
  };

  // Week calculations
  const now = new Date();
  const baseWeekStart = getWeekStart(now);
  baseWeekStart.setDate(baseWeekStart.getDate() + weekOffset * 7);
  const weekDays = getWeekDays(baseWeekStart);
  const weekEnd = new Date(weekDays[6]);
  weekEnd.setHours(23, 59, 59, 999);

  const weekSessions = allSessions.filter((s) => {
    const d = new Date(s.startTime);
    return d >= baseWeekStart && d <= weekEnd;
  });

  const weekTotal = weekSessions.reduce((sum, s) => sum + s.duration, 0);

  // Month total (current calendar month)
  const monthYear = now.getFullYear();
  const monthMonth = now.getMonth();
  const monthTotal = allSessions
    .filter((s) => {
      const d = new Date(s.startTime);
      return d.getFullYear() === monthYear && d.getMonth() === monthMonth;
    })
    .reduce((sum, s) => sum + s.duration, 0);

  // Daily totals for the week
  const dayTotals = weekDays.map((d) => {
    const key = toDateStr(d);
    return allSessions
      .filter((s) => s.startTime.slice(0, 10) === key)
      .reduce((sum, s) => sum + s.duration, 0);
  });

  const today = toDateStr(now);
  const todayTotal = allSessions
    .filter((s) => s.startTime.slice(0, 10) === today)
    .reduce((sum, s) => sum + s.duration, 0);

  const weekLabel = (() => {
    const s = weekDays[0];
    const e = weekDays[6];
    return `${s.getMonth() + 1}/${s.getDate()} — ${e.getMonth() + 1}/${e.getDate()}`;
  })();

  const monthLabel = `${monthYear}年${monthMonth + 1}月`;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0a0a",
      color: "#f0ede6",
      fontFamily: "'DM Mono', 'Courier New', monospace",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        borderBottom: "1px solid #1e1e1e",
        padding: "18px 24px",
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}>
        <span style={{ fontSize: "11px", letterSpacing: "0.2em", color: "#555" }}>WORK</span>
        <span style={{ fontSize: "11px", letterSpacing: "0.2em", color: "#e8c547" }}>TRACKER</span>
        <span style={{ marginLeft: "auto", fontSize: "11px", color: "#333", letterSpacing: "0.08em" }}>
          {now.toLocaleDateString("ja-JP", { month: "2-digit", day: "2-digit", weekday: "short" })}
        </span>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "36px 20px 24px" }}>

        {/* Today total */}
        {todayTotal > 0 && (
          <div style={{
            marginBottom: "24px", padding: "8px 20px",
            background: "#111", border: "1px solid #1e1e1e",
            borderRadius: "6px", display: "flex", alignItems: "center", gap: "14px",
          }}>
            <span style={{ fontSize: "10px", color: "#444", letterSpacing: "0.1em" }}>TODAY</span>
            <span style={{ fontSize: "18px", color: "#e8c547" }}>{formatDuration(todayTotal)}</span>
          </div>
        )}

        {/* Timer */}
        <div style={{
          fontSize: "clamp(52px, 14vw, 84px)",
          fontWeight: "400",
          letterSpacing: "-0.02em",
          color: isRunning ? "#e8c547" : "#f0ede6",
          transition: "color 0.4s ease",
          lineHeight: 1,
          marginBottom: "10px",
          fontVariantNumeric: "tabular-nums",
        }}>
          {formatTime(elapsed)}
        </div>

        {/* Status pill */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: "8px",
          padding: "5px 14px", borderRadius: "20px",
          background: isRunning ? "rgba(232,197,71,0.1)" : "#111",
          border: `1px solid ${isRunning ? "#e8c547" : "#2a2a2a"}`,
          marginBottom: "32px",
        }}>
          <div style={{
            width: "6px", height: "6px", borderRadius: "50%",
            background: isRunning ? "#e8c547" : "#333",
            boxShadow: isRunning ? "0 0 8px #e8c547" : "none",
            animation: isRunning ? "pulse 1.5s infinite" : "none",
          }} />
          <span style={{ fontSize: "11px", letterSpacing: "0.12em", color: isRunning ? "#e8c547" : "#444" }}>
            {isRunning ? "計測中" : elapsed > 0 ? "停止中" : "待機中"}
          </span>
        </div>

        {/* Category selector — shown while timer active */}
        {(isRunning || elapsed > 0) && (
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center", marginBottom: "24px" }}>
            {CATEGORIES.map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} style={{
                padding: "5px 12px", borderRadius: "4px",
                border: `1px solid ${category === cat ? "#e8c547" : "#2a2a2a"}`,
                background: category === cat ? "rgba(232,197,71,0.1)" : "transparent",
                color: category === cat ? "#e8c547" : "#444",
                fontSize: "12px", cursor: "pointer", fontFamily: "inherit",
              }}>{cat}</button>
            ))}
          </div>
        )}

        {/* Controls */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "32px", flexWrap: "wrap", justifyContent: "center" }}>
          {!isRunning && elapsed === 0 && (
            <button onClick={handleStart} style={btn("#e8c547", "#0a0a0a")}>▶ 開始</button>
          )}
          {isRunning && (
            <button onClick={handleStop} style={btn("#f0ede6", "#111", "#2a2a2a")}>■ 停止</button>
          )}
          {!isRunning && elapsed > 0 && (
            <>
              <button onClick={handleStart} style={btn("#555", "#111", "#2a2a2a")}>▶ 再開</button>
              <button onClick={handleSave} style={btn("#e8c547", "#0a0a0a")}>✓ 記録</button>
              <button onClick={() => { setElapsed(0); setSaved(false); }} style={btn("#1e1e1e", "#555", "#2a2a2a")}>✕</button>
            </>
          )}
        </div>

        {saved && (
          <div style={{
            padding: "8px 18px", background: "rgba(232,197,71,0.07)",
            border: "1px solid rgba(232,197,71,0.2)", borderRadius: "6px",
            fontSize: "11px", color: "#e8c547", letterSpacing: "0.05em", marginBottom: "28px",
          }}>
            ✓ 記録しました
          </div>
        )}

        {/* ── Weekly view ── */}
        <div style={{ width: "100%", maxWidth: "480px" }}>
          {/* Week nav */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: "14px",
          }}>
            <button onClick={() => setWeekOffset((o) => o - 1)} style={navBtn()}>‹</button>
            <span style={{ fontSize: "11px", color: "#555", letterSpacing: "0.1em" }}>{weekLabel}</span>
            <button onClick={() => setWeekOffset((o) => Math.min(o + 1, 0))} style={navBtn()} disabled={weekOffset === 0}>›</button>
          </div>

          {/* Day bars */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "24px" }}>
            {weekDays.map((d, i) => {
              const key = toDateStr(d);
              const isToday = key === today;
              const dur = dayTotals[i];
              const maxDur = Math.max(...dayTotals, 1);
              const pct = dur / maxDur;
              const isFuture = d > now && !isToday;

              return (
                <div key={key} style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  padding: "8px 12px",
                  background: isToday ? "#131313" : "transparent",
                  borderRadius: "5px",
                  border: isToday ? "1px solid #1e1e1e" : "1px solid transparent",
                }}>
                  <span style={{
                    fontSize: "11px", width: "20px", textAlign: "center",
                    color: isToday ? "#e8c547" : isFuture ? "#222" : "#444",
                    letterSpacing: "0.05em",
                  }}>
                    {DAYS_JA[d.getDay()]}
                  </span>
                  <span style={{ fontSize: "10px", color: isToday ? "#666" : "#2a2a2a", width: "28px" }}>
                    {d.getMonth() + 1}/{d.getDate()}
                  </span>
                  {/* Bar */}
                  <div style={{ flex: 1, height: "4px", background: "#1a1a1a", borderRadius: "2px", overflow: "hidden" }}>
                    {dur > 0 && (
                      <div style={{
                        height: "100%",
                        width: `${pct * 100}%`,
                        background: isToday ? "#e8c547" : "#3a3a3a",
                        borderRadius: "2px",
                        transition: "width 0.4s ease",
                      }} />
                    )}
                  </div>
                  <span style={{
                    fontSize: "12px", width: "52px", textAlign: "right",
                    color: dur > 0 ? (isToday ? "#e8c547" : "#666") : "#2a2a2a",
                  }}>
                    {dur > 0 ? formatDuration(dur) : "—"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Week & Month totals */}
          <div style={{
            borderTop: "1px solid #1e1e1e",
            paddingTop: "16px",
            display: "flex",
            gap: "0",
          }}>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: "10px", color: "#444", letterSpacing: "0.12em", marginBottom: "6px" }}>今週</div>
              <div style={{ fontSize: "22px", color: weekTotal > 0 ? "#f0ede6" : "#2a2a2a" }}>
                {weekTotal > 0 ? formatDuration(weekTotal) : "—"}
              </div>
            </div>
            <div style={{ width: "1px", background: "#1e1e1e", margin: "0 4px" }} />
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: "10px", color: "#444", letterSpacing: "0.12em", marginBottom: "6px" }}>{monthLabel}</div>
              <div style={{ fontSize: "22px", color: monthTotal > 0 ? "#e8c547" : "#2a2a2a" }}>
                {monthTotal > 0 ? formatDuration(monthTotal) : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        * { box-sizing: border-box; }
        button:hover:not(:disabled) { opacity: 0.75; }
      `}</style>
    </div>
  );
}

function btn(bg, color, border) {
  return {
    padding: "11px 22px", background: bg, color,
    border: border ? `1px solid ${border}` : "none",
    borderRadius: "6px", fontSize: "13px", letterSpacing: "0.08em",
    cursor: "pointer", fontFamily: "inherit", transition: "opacity 0.2s",
  };
}

function navBtn() {
  return {
    background: "transparent", border: "1px solid #1e1e1e",
    borderRadius: "4px", color: "#444", fontSize: "16px",
    cursor: "pointer", padding: "2px 10px", fontFamily: "inherit",
    lineHeight: 1.5,
  };
}

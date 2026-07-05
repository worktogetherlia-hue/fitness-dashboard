import React, { useState, useMemo, useEffect, useRef } from "react";
import { Dumbbell, Waves, Activity, Trash2, Pencil, Check, X } from "lucide-react";

const STORAGE_KEY = "exercise-tracker-records";

const TYPES = [
  { key: "重訓", icon: Dumbbell, color: "#B98A6F", tint: "#F3E7DC" },
  { key: "游泳", icon: Waves, color: "#6F97A8", tint: "#E3EEF1" },
  { key: "有氧", icon: Activity, color: "#9AA86B", tint: "#EAEEDD" },
];

const typeMeta = (key) => TYPES.find((t) => t.key === key) || TYPES[0];

function toISODate(d) {
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDateLabel(iso) {
  const d = new Date(iso + "T00:00:00");
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  return `${d.getMonth() + 1}月${d.getDate()}日．週${weekdays[d.getDay()]}`;
}

const emptyForm = {
  date: toISODate(new Date()),
  type: "重訓",
  content: "",
  sets: "",
  reps: "",
  weight: "",
  duration: "",
  note: "",
};

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [records, setRecords] = useState(loadRecords);
  const [form, setForm] = useState(emptyForm);
  const [filter, setFilter] = useState("全部");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const idCounter = useRef(0);
  const formRef = useRef(null);

  // 每次 records 改變就存回 localStorage，重新整理後不會消失
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const stats = useMemo(() => {
    const today = new Date();
    const todayISO = toISODate(today);
    const weekStart = startOfWeek(today);
    const monthPrefix = todayISO.slice(0, 7);

    const dateSet = new Set(records.map((r) => r.date));
    const weekDays = new Set();
    const monthDays = new Set();
    let totalMinutes = 0;

    records.forEach((r) => {
      const d = new Date(r.date + "T00:00:00");
      if (d >= weekStart) weekDays.add(r.date);
      if (r.date.slice(0, 7) === monthPrefix) monthDays.add(r.date);
      const m = parseFloat(r.duration);
      if (!isNaN(m)) totalMinutes += m;
    });

    let streak = 0;
    let cursor = new Date(today);
    if (!dateSet.has(todayISO)) cursor.setDate(cursor.getDate() - 1);
    while (dateSet.has(toISODate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const trainedToday = dateSet.has(todayISO);
    const hours = Math.floor(totalMinutes / 60);
    const mins = Math.round(totalMinutes % 60);

    const weekDots = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const iso = toISODate(d);
      return {
        label: "一二三四五六日"[i],
        iso,
        done: records.some((r) => r.date === iso),
        isToday: iso === todayISO,
      };
    });

    return {
      weekDayCount: weekDays.size,
      monthDayCount: monthDays.size,
      totalTimeLabel: hours > 0 ? `${hours}時${mins > 0 ? mins + "分" : ""}` : `${mins}分`,
      streak,
      trainedToday,
      weekDots,
    };
  }, [records]);

  const grouped = useMemo(() => {
    const filtered = filter === "全部" ? records : records.filter((r) => r.type === filter);
    const map = new Map();
    filtered.forEach((r) => {
      if (!map.has(r.date)) map.set(r.date, []);
      map.get(r.date).push(r);
    });
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [records, filter]);

  function updateForm(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openFormFor(type) {
    setEditingId(null);
    setForm({ ...emptyForm, type });
    setFormOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  function startEdit(record) {
    setEditingId(record.id);
    setForm({ ...record });
    setFormOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.content.trim()) return;
    if (editingId) {
      setRecords((prev) => prev.map((r) => (r.id === editingId ? { ...form, id: editingId } : r)));
      setEditingId(null);
    } else {
      idCounter.current += 1;
      setRecords((prev) => [...prev, { ...form, id: `r-${Date.now()}-${idCounter.current}` }]);
    }
    setForm({ ...emptyForm, date: form.date });
    setFormOpen(false);
  }

  function deleteRecord(id) {
    if (!window.confirm("確定要刪除這筆紀錄嗎？")) return;
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (editingId === id) cancelEdit();
  }

  return (
    <div className="app">
      <div className="shell">
        <div className="header">
          <div className="eyebrow">Daily Movement Journal</div>
          <h1>每日運動紀錄</h1>
          <p>溫柔地記住每一次為自己努力的時刻</p>
        </div>

        {stats.trainedToday ? (
          <div className="encourage">
            <span className="badge">🌸</span>
            <span>今日已完成運動，辛苦了！身體正在悄悄變得更強韌。</span>
          </div>
        ) : (
          <div className="encourage">
            <span className="badge">☁️</span>
            <span>今天還沒有紀錄，點下方按鈕花 1 分鐘記一下吧。</span>
          </div>
        )}

        <div className="week-track">
          <h3>本週足跡{stats.streak > 0 ? `．連續 ${stats.streak} 天 🔥` : ""}</h3>
          <div className="dots-row">
            {stats.weekDots.map((d) => (
              <div key={d.iso} className={`dot-col ${d.isToday ? "today" : ""}`}>
                <div className={`dot ${d.done ? "done" : ""}`}>{d.done ? "✓" : ""}</div>
                <div className="dot-label">{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="stats-hero">
          <div className="stat-tile">
            <div className="icon-badge" style={{ background: "#F3E7DC" }}>📅</div>
            <div className="num">{stats.weekDayCount} 天</div>
            <div className="label">本週運動天數</div>
          </div>
          <div className="stat-tile">
            <div className="icon-badge" style={{ background: "#E3EEF1" }}>🗓️</div>
            <div className="num">{stats.monthDayCount} 天</div>
            <div className="label">本月運動天數</div>
          </div>
          <div className="stat-tile">
            <div className="icon-badge" style={{ background: "#F5DCD6" }}>⏱️</div>
            <div className="num">{stats.totalTimeLabel}</div>
            <div className="label">總運動時間</div>
          </div>
        </div>

        <div className="quick-title">快速新增</div>
        <div className="quick-row">
          {TYPES.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.key} className="quick-btn" style={{ background: t.tint }} onClick={() => openFormFor(t.key)}>
                <div className="qicon" style={{ background: t.color }}>
                  <Icon size={20} />
                </div>
                {t.key}
              </button>
            );
          })}
        </div>

        {formOpen && (
          <div className="form-card" ref={formRef}>
            {editingId && (
              <div className="editing-banner">
                <span>正在編輯這筆紀錄</span>
                <span onClick={cancelEdit}>取消</span>
              </div>
            )}
            <div className="form-top">
              <h2>✏️ {editingId ? "編輯運動紀錄" : "新增運動紀錄"}</h2>
              <button className="close-form" onClick={cancelEdit}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-body">
                <div className="type-row">
                  {TYPES.map((t) => {
                    const active = form.type === t.key;
                    return (
                      <button
                        type="button"
                        key={t.key}
                        className={`type-chip ${active ? "active" : ""}`}
                        style={active ? { background: t.color } : {}}
                        onClick={() => updateForm("type", t.key)}
                      >
                        {t.key}
                      </button>
                    );
                  })}
                </div>

                <div className="field-grid">
                  <div className="field">
                    <label>日期</label>
                    <input type="date" value={form.date} onChange={(e) => updateForm("date", e.target.value)} />
                  </div>
                  <div className="field">
                    <label>時間（分鐘）</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="45"
                      value={form.duration}
                      onChange={(e) => updateForm("duration", e.target.value)}
                    />
                  </div>
                  <div className="field full">
                    <label>運動內容</label>
                    <input
                      type="text"
                      placeholder="例如：深蹲、自由式 800m、快走..."
                      value={form.content}
                      onChange={(e) => updateForm("content", e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>組數</label>
                    <input type="text" inputMode="numeric" placeholder="4" value={form.sets} onChange={(e) => updateForm("sets", e.target.value)} />
                  </div>
                  <div className="field">
                    <label>次數</label>
                    <input type="text" inputMode="numeric" placeholder="10" value={form.reps} onChange={(e) => updateForm("reps", e.target.value)} />
                  </div>
                  <div className="field full">
                    <label>重量 (kg)</label>
                    <input type="text" inputMode="numeric" placeholder="20" value={form.weight} onChange={(e) => updateForm("weight", e.target.value)} />
                  </div>
                  <div className="field full">
                    <label>備註</label>
                    <textarea placeholder="今天的小感想..." value={form.note} onChange={(e) => updateForm("note", e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="submit-btn">
                  <Check size={17} />
                  {editingId ? "更新紀錄" : "儲存紀錄"}
                </button>
                {editingId && (
                  <button type="button" className="cancel-btn" onClick={cancelEdit}>
                    取消
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        <div className="section-title">📖 歷史紀錄</div>
        <div className="filter-row">
          {["全部", ...TYPES.map((t) => t.key)].map((key) => (
            <div key={key} className={`filter-chip ${filter === key ? "active" : ""}`} onClick={() => setFilter(key)}>
              {key}
            </div>
          ))}
        </div>

        {grouped.length === 0 ? (
          <div className="empty-state">還沒有符合條件的紀錄，點上方按鈕開始新增第一筆吧 🌱</div>
        ) : (
          grouped.map(([date, entries]) => (
            <div key={date} className="day-card">
              <div className="day-card-head">
                <span className="date-label">{formatDateLabel(date)}</span>
              </div>
              {entries.map((r) => {
                const meta = typeMeta(r.type);
                const Icon = meta.icon;
                const details = [
                  r.sets && `${r.sets} 組`,
                  r.reps && `${r.reps} 次`,
                  r.weight && `${r.weight} kg`,
                  r.duration && `${r.duration} 分鐘`,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <div className="entry" key={r.id}>
                    <div className="entry-icon" style={{ background: meta.color }}>
                      <Icon size={17} />
                    </div>
                    <div className="entry-body">
                      <div className="entry-top">
                        <span className="entry-type">
                          {r.type}　{r.content}
                        </span>
                        <div className="entry-actions">
                          <button className="icon-btn" onClick={() => startEdit(r)}>
                            <Pencil size={14} />
                          </button>
                          <button className="icon-btn danger" onClick={() => deleteRecord(r.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      {details && <div className="entry-meta">{details}</div>}
                      {r.note && <div className="entry-note">「{r.note}」</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

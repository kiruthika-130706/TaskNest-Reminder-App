import { useEffect, useMemo, useState } from "react";
import {
  Bell, CalendarDays, Check, CheckCircle2, Circle, Clock3, CloudSun,
  ListTodo, Plus, Search, Sparkles, Trash2, Pencil, X, ArrowUpRight,
  LayoutDashboard, Leaf, ChevronDown, AlertCircle
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8001";
const emptyForm = () => ({
  title: "", description: "", category: "Personal", priority: "medium",
  status: "pending", due_at: "", reminder_minutes: 10
});
const localInput = (value) => {
  const d = new Date(value);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
};
const prettyDate = (value) => new Date(value).toLocaleString([], {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
});
const dueLabel = (value) => {
  const diff = new Date(value).getTime() - Date.now();
  if (diff < 0) return "Overdue";
  if (diff < 3600000) return `In ${Math.max(1, Math.round(diff / 60000))} min`;
  if (diff < 86400000) return `In ${Math.round(diff / 3600000)} hours`;
  return prettyDate(value);
};

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Something went wrong. Please try again.");
  }
  if (response.status === 204) return null;
  return response.json();
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, in_progress: 0, completed: 0, due_soon: 0 });
  const [notifications, setNotifications] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const load = async () => {
    try {
      const [taskData, dashboard, noteData] = await Promise.all([
        request(`/api/tasks?q=${encodeURIComponent(query)}&status=${filter}`),
        request("/api/dashboard"),
        request("/api/notifications")
      ]);
      setTasks(taskData); setStats(dashboard); setNotifications(noteData);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { load(); }, [query, filter]);
  useEffect(() => {
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [query, filter]);
  useEffect(() => {
    if (!("Notification" in window)) return;
    const unread = notifications.filter(n => !n.is_read);
    if (Notification.permission === "granted") {
      unread.slice(0, 1).forEach(n => {
        const key = `tasknest-notified-${n.id}`;
        if (!sessionStorage.getItem(key)) {
          new Notification("TaskNest reminder", { body: n.message, icon: "https://cdn-icons-png.flaticon.com/512/1827/1827392.png" });
          sessionStorage.setItem(key, "1");
        }
      });
    }
  }, [notifications]);

  const upcoming = useMemo(() => tasks.filter(t => t.status !== "completed").slice(0, 4), [tasks]);
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm(), due_at: localInput(new Date(Date.now() + 86400000)) });
    setError(""); setModal(true);
  };
  const openEdit = (task) => {
    setEditing(task.id);
    setForm({ title: task.title, description: task.description, category: task.category,
      priority: task.priority, status: task.status, due_at: localInput(task.due_at),
      reminder_minutes: task.reminder_minutes });
    setError(""); setModal(true);
  };
  const saveTask = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const payload = { ...form, due_at: `${form.due_at}:00`, reminder_minutes: Number(form.reminder_minutes) };
      await request(editing ? `/api/tasks/${editing}` : "/api/tasks", {
        method: editing ? "PUT" : "POST", body: JSON.stringify(payload)
      });
      setModal(false); setToast(editing ? "Your task was updated." : "New task saved successfully.");
      await load();
      setTimeout(() => setToast(""), 2800);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const updateStatus = async (task) => {
    try {
      await request(`/api/tasks/${task.id}`, { method: "PUT", body: JSON.stringify({
        title: task.title, description: task.description, category: task.category,
        priority: task.priority, status: task.status === "completed" ? "pending" : "completed",
        due_at: task.due_at, reminder_minutes: task.reminder_minutes
      }) });
      await load();
    } catch (e) { setError(e.message); }
  };
  const deleteTask = async (id) => {
    if (!window.confirm("Delete this task permanently?")) return;
    try { await request(`/api/tasks/${id}`, { method: "DELETE" }); await load(); }
    catch (e) { setError(e.message); }
  };
  const enableNotifications = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      setToast(permission === "granted" ? "Browser notifications enabled." : "Browser notifications were not enabled.");
      setTimeout(() => setToast(""), 2800);
    } else {
      setToast("This browser does not support notifications."); setTimeout(() => setToast(""), 2800);
    }
  };
  const markRead = async (id) => {
    try { await request(`/api/notifications/${id}/read`, { method: "PATCH" }); await load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div className="app-bg min-h-screen relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="star left-[12%] top-24 h-1 w-1" /><span className="star right-[16%] top-36 h-1.5 w-1.5" />
        <span className="star right-[30%] top-16 h-1 w-1" /><span className="star left-[42%] top-12 h-1 w-1" />
        <div className="absolute -right-24 top-48 h-72 w-72 rounded-full bg-sky-200/30 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-emerald-200/30 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-4 py-5 sm:px-7 lg:px-10">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-200"><Leaf size={22}/></div>
            <div><div className="font-display text-xl font-extrabold tracking-tight text-slate-800">tasknest<span className="text-emerald-500">.</span></div><div className="text-[11px] font-semibold tracking-[.18em] text-slate-400">PLAN A LITTLE LIGHTER</div></div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={enableNotifications} className="hidden rounded-full border border-white bg-white/70 px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-white sm:flex"><Bell size={15} className="mr-2"/> Enable alerts</button>
            <div className="relative">
              <button onClick={() => setShowNotifications(!showNotifications)} className="relative grid h-11 w-11 place-items-center rounded-full border border-white bg-white/80 text-slate-600 shadow-sm hover:bg-white"><Bell size={18}/>{unreadCount > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"/>}</button>
              {showNotifications && <div className="absolute right-0 z-30 mt-3 w-[min(88vw,350px)] rounded-2xl border border-white bg-white p-4 shadow-2xl">
                <div className="mb-3 flex items-center justify-between"><b className="text-sm">Reminders</b><button onClick={() => setShowNotifications(false)}><X size={16}/></button></div>
                {notifications.length === 0 ? <p className="text-sm text-slate-400">No reminders yet. We'll let you know when a task is due.</p> : notifications.map(n => <div key={n.id} className="mb-2 rounded-xl bg-emerald-50 p-3 text-sm"><p>{n.message}</p><div className="mt-2 flex items-center justify-between text-xs text-slate-400"><span>{prettyDate(n.created_at)}</span>{!n.is_read && <button onClick={() => markRead(n.id)} className="font-bold text-emerald-700">Mark read</button>}</div></div>)}
              </div>}
            </div>
            <div className="hidden h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-sky-200 to-emerald-200 text-sm font-extrabold text-teal-800 sm:grid">TN</div>
          </div>
        </header>

        <section className="mb-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0f766e] via-[#168b83] to-[#61b9a2] p-7 text-white shadow-xl shadow-emerald-900/10 sm:p-10">
            <div className="absolute -right-8 -top-16 h-64 w-64 rounded-full border-[1px] border-white/15"/><div className="absolute right-12 top-12 h-32 w-32 rounded-full border border-white/15"/>
            <Sparkles className="absolute right-10 top-10 text-emerald-100/70" size={22}/>
            <div className="relative max-w-xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-50"><CloudSun size={14}/> A fresh start, one task at a time</div>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-[42px]">Make room for<br/><span className="text-emerald-100">what matters.</span></h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-emerald-50/90">Your plans, priorities and little reminders — all in one calm place. You've got this.</p>
              <button onClick={openNew} className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-teal-800 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"><Plus size={17}/> Create a task</button>
            </div>
            <div className="absolute -bottom-12 right-8 hidden h-44 w-44 rounded-full bg-gradient-to-br from-white/20 to-white/0 blur-sm md:block"/>
          </div>
          <div className="glass rounded-[30px] p-6 sm:p-7">
            <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Your overview</p><h2 className="font-display mt-1 text-xl font-extrabold text-slate-800">A little progress</h2></div><div className="grid h-10 w-10 place-items-center rounded-2xl bg-sky-50 text-sky-600"><LayoutDashboard size={19}/></div></div>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="All tasks" value={stats.total} tint="bg-slate-50 text-slate-700"/>
              <Stat label="To do" value={stats.pending} tint="bg-amber-50 text-amber-700"/>
              <Stat label="In progress" value={stats.in_progress} tint="bg-sky-50 text-sky-700"/>
              <Stat label="Completed" value={stats.completed} tint="bg-emerald-50 text-emerald-700"/>
            </div>
            <div className="mt-5 rounded-2xl bg-gradient-to-r from-sky-50 to-emerald-50 p-3.5"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Due in the next 24 hours</span><span className="text-teal-700">{stats.due_soon}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{width: `${stats.total ? Math.min(100, stats.due_soon / stats.total * 100) : 0}%`}}/></div></div>
          </div>
        </section>

        <section className="grid items-start gap-6 xl:grid-cols-[1fr_330px]">
          <div className="glass rounded-[28px] p-5 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-emerald-700"><ListTodo size={14}/> Your workspace</div><h2 className="font-display mt-2 text-2xl font-extrabold text-slate-800">Your tasks</h2><p className="mt-1 text-sm text-slate-400">Small steps add up to big things.</p></div>
              <button onClick={openNew} className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-300/40 transition hover:bg-teal-800"><Plus size={16}/> Add new task</button>
            </div>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your tasks..." className="w-full rounded-xl border border-slate-100 bg-white/80 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"/></div>
              <div className="relative"><select value={filter} onChange={e => setFilter(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-100 bg-white/80 px-4 py-3 pr-9 text-sm font-semibold text-slate-600 outline-none sm:w-44"><option value="all">All tasks</option><option value="pending">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"/></div>
            </div>
            {error && <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16}/>{error}<button onClick={() => setError("")} className="ml-auto"><X size={15}/></button></div>}
            <div className="space-y-3">
              {tasks.length === 0 ? <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-5 py-12 text-center"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-emerald-600 shadow-sm"><Sparkles size={22}/></div><h3 className="font-display font-extrabold text-slate-700">A clean slate!</h3><p className="mt-1 text-sm text-slate-400">Add your first task and make today count.</p><button onClick={openNew} className="mt-4 text-sm font-bold text-emerald-700">Create your first task →</button></div> :
              tasks.map(task => <TaskRow key={task.id} task={task} onEdit={openEdit} onDelete={deleteTask} onToggle={updateStatus}/>)}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="glass rounded-[26px] p-6">
              <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-slate-400">Coming up</p><h3 className="font-display mt-1 text-lg font-extrabold text-slate-800">On your horizon</h3></div><CalendarDays className="text-sky-600" size={20}/></div>
              {upcoming.length === 0 ? <p className="text-sm text-slate-400">Your next steps will show up here.</p> : <div className="space-y-4">{upcoming.map(t => <div key={t.id} className="flex gap-3"><div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 ring-4 ring-emerald-50"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-700">{t.title}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Clock3 size={12}/>{dueLabel(t.due_at)}</p></div></div>)}</div>}
              <div className="mt-5 rounded-2xl bg-sky-50/80 p-4"><div className="flex items-center gap-2 text-xs font-extrabold text-sky-800"><Bell size={14}/> Gentle nudges</div><p className="mt-1 text-xs leading-5 text-sky-700/80">We'll keep an eye on your deadlines and create a reminder when it's time.</p></div>
            </div>
            <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#dff7ee] to-[#e3f2ff] p-6"><Sparkles className="absolute right-5 top-5 text-emerald-500/50" size={20}/><p className="text-xs font-bold uppercase tracking-[.14em] text-emerald-800/60">A note to self</p><p className="font-display mt-3 text-xl font-extrabold leading-snug text-teal-900">Progress, not perfection.</p><p className="mt-2 text-sm leading-6 text-teal-800/70">Take a breath. Pick one thing. Begin.</p></div>
          </aside>
        </section>
        <footer className="py-8 text-center text-xs font-medium text-slate-400">Made for calmer days <span className="text-emerald-500">✦</span> TaskNest</footer>
      </div>

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/35 p-4 backdrop-blur-sm">
        <form onSubmit={saveTask} className="my-6 w-full max-w-xl rounded-[28px] border border-white bg-[#fbfefd] p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-start justify-between"><div><div className="text-xs font-extrabold uppercase tracking-[.15em] text-emerald-700">{editing ? "Refine your plan" : "A new beginning"}</div><h2 className="font-display mt-1 text-2xl font-extrabold text-slate-800">{editing ? "Edit task" : "Create a task"}</h2></div><button type="button" onClick={() => setModal(false)} className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"><X size={18}/></button></div>
          <div className="space-y-4">
            <Field label="Task name"><input required maxLength="160" value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="e.g. Prepare project presentation" className="field"/></Field>
            <Field label="A few details"><textarea rows="3" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="Add a note or a little context..." className="field resize-none"/></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Category"><select value={form.category} onChange={e => setForm({...form,category:e.target.value})} className="field"><option>Personal</option><option>Work</option><option>Study</option><option>Health</option><option>Other</option></select></Field><Field label="Priority"><select value={form.priority} onChange={e => setForm({...form,priority:e.target.value})} className="field"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></Field></div>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Due date & time"><input required type="datetime-local" value={form.due_at} onChange={e => setForm({...form,due_at:e.target.value})} className="field"/></Field><Field label="Remind me"><select value={form.reminder_minutes} onChange={e => setForm({...form,reminder_minutes:e.target.value})} className="field"><option value="0">At due time</option><option value="10">10 minutes before</option><option value="60">1 hour before</option><option value="1440">1 day before</option></select></Field></div>
            {editing && <Field label="Status"><select value={form.status} onChange={e => setForm({...form,status:e.target.value})} className="field"><option value="pending">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></Field>}
          </div>
          {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
          <div className="mt-7 flex gap-3"><button type="button" onClick={() => setModal(false)} className="flex-1 rounded-full border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={busy} className="flex-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-200 disabled:opacity-60">{busy ? "Saving..." : editing ? "Save changes" : "Save task"}</button></div>
        </form>
      </div>}
      {toast && <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}

function Field({label, children}) { return <label className="block"><span className="mb-1.5 block text-xs font-extrabold text-slate-600">{label}</span>{children}</label>; }
function Stat({label,value,tint}) { return <div className={`rounded-2xl p-3.5 ${tint}`}><div className="font-display text-2xl font-extrabold">{value}</div><div className="mt-0.5 text-xs font-semibold opacity-70">{label}</div></div>; }
function TaskRow({task,onEdit,onDelete,onToggle}) {
  const done = task.status === "completed";
  const priority = {high:"bg-rose-50 text-rose-600",medium:"bg-amber-50 text-amber-700",low:"bg-sky-50 text-sky-700"}[task.priority];
  return <div className={`group flex items-start gap-3 rounded-2xl border border-slate-100/80 bg-white/75 p-4 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg hover:shadow-emerald-900/5 ${done ? "opacity-65" : ""}`}>
    <button onClick={() => onToggle(task)} aria-label="Toggle completed" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent hover:border-emerald-500"}`}>{done ? <Check size={14}/> : <Circle size={14}/>}</button>
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`font-bold text-slate-800 ${done ? "line-through" : ""}`}>{task.title}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${priority}`}>{task.priority}</span></div>
      {task.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">{task.description}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-400"><span className="inline-flex items-center gap-1"><CalendarDays size={12}/>{prettyDate(task.due_at)}</span><span className="rounded-md bg-slate-100 px-2 py-0.5">{task.category}</span><span className={new Date(task.due_at) < new Date() && !done ? "font-extrabold text-rose-500" : "text-emerald-700"}>{done ? "Completed" : dueLabel(task.due_at)}</span></div>
    </div>
    <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><button onClick={() => onEdit(task)} title="Edit" className="rounded-lg p-2 text-slate-400 hover:bg-sky-50 hover:text-sky-700"><Pencil size={15}/></button><button onClick={() => onDelete(task.id)} title="Delete" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button></div>
  </div>;
}
export default App;

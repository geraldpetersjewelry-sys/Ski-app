import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Check, Bell, BellOff } from "lucide-react";
import { supabase } from "../lib/supabase";
import { playAlarm } from "../lib/alarms";
import { Card, SkiButton, Field, inputClass, inputStyle, EmptyHint, Tag } from "./ui";

interface Task {
  id: string;
  title: string;
  priority: string;
  due_at: string | null;
  completed: boolean;
  reminded: boolean;
  created_at: string;
}

const PRIORITIES = ["low", "medium", "high"] as const;

function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>("medium");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("tasks")
      .select("id, title, priority, due_at, completed, reminded, created_at")
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (data) setTasks(data);
        setLoading(false);
      });
    requestNotificationPermission();
  }, []);

  // Reminder checks every 30 seconds; also plays the Ski alarm sound so the
  // reminder is actually noticeable (notifications alone can be silent).
  useEffect(() => {
    const interval = setInterval(async () => {
      const now = Date.now();
      const { data: due } = await supabase
        .from("tasks")
        .select("id, title")
        .eq("completed", false)
        .eq("reminded", false)
        .not("due_at", "is", null)
        .lte("due_at", new Date(now).toISOString());
      if (!due || due.length === 0) return;
      for (const task of due) {
        playAlarm("bell");
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Ski reminder", { body: task.title });
        }
        await supabase.from("tasks").update({ reminded: true }).eq("id", task.id);
      }
      setTasks((prev) => prev.map((t) => (due.some((d) => d.id === t.id) ? { ...t, reminded: true } : t)));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  async function addTask() {
    if (!title.trim()) return;
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title: title.trim(),
        priority,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
      })
      .select("id, title, priority, due_at, completed, reminded, created_at")
      .maybeSingle();
    if (!error && data) {
      setTasks((prev) => [data, ...prev]);
      setTitle("");
      setDueAt("");
    }
  }

  async function toggleDone(task: Task) {
    const completed = !task.completed;
    await supabase.from("tasks").update({ completed }).eq("id", task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed } : t)));
  }

  async function removeTask(id: string) {
    await supabase.from("tasks").delete().eq("id", id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const sorted = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const aDue = a.due_at ? new Date(a.due_at).getTime() : Infinity;
      const bDue = b.due_at ? new Date(b.due_at).getTime() : Infinity;
      return aDue - bDue;
    });
  }, [tasks]);

  const priorityColor: Record<string, string> = { high: "#C0392B", medium: "var(--ski-accent)", low: "#1E7D46" };

  return (
    <div className="space-y-4">
      <Card>
        <div className="space-y-3">
          <Field label="New task">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              placeholder="What needs doing?"
              className={inputClass}
              style={inputStyle()}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className="rounded-full px-3 py-1.5 text-[11px] font-bold capitalize transition-transform active:scale-95"
                  style={
                    priority === p
                      ? { backgroundColor: priorityColor[p], color: "#fff" }
                      : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }
                  }
                >
                  {p}
                </button>
              ))}
            </div>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className={`${inputClass} min-w-0 flex-1`}
              style={{ ...inputStyle(), minWidth: "10rem" }}
            />
          </div>
          <SkiButton onClick={addTask} disabled={!title.trim()} className="w-full">
            <Plus size={16} /> Add task
          </SkiButton>
        </div>
      </Card>

      {loading ? (
        <EmptyHint>Loading tasks...</EmptyHint>
      ) : sorted.length === 0 ? (
        <EmptyHint>No tasks yet. Add your first one above or tell Ski AI "add task...".</EmptyHint>
      ) : (
        sorted.map((task) => (
          <Card key={task.id} style={{ opacity: task.completed ? 0.55 : 1 }}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => toggleDone(task)}
                className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full transition-colors"
                style={{
                  border: `2px solid ${task.completed ? "#1E7D46" : "var(--ski-border)"}`,
                  backgroundColor: task.completed ? "#1E7D46" : "transparent",
                  color: "#fff",
                }}
                aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
              >
                {task.completed && <Check size={13} strokeWidth={3} />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold"
                  style={{ color: "var(--ski-text)", textDecoration: task.completed ? "line-through" : "none" }}
                >
                  {task.title}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <Tag color={priorityColor[task.priority]}>{task.priority}</Tag>
                  {task.due_at && (
                    <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
                      {task.reminded ? <BellOff size={11} /> : <Bell size={11} />}
                      {new Date(task.due_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => removeTask(task.id)}
                className="rounded-lg p-2"
                style={{ color: "#C0392B" }}
                aria-label="Delete task"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

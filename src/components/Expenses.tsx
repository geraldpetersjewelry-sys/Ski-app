import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Card, SkiButton, Field, inputClass, inputStyle, EmptyHint, Tag } from "./ui";

interface Expense {
  id: string;
  kind: string;
  amount: number;
  category: string;
  note: string;
  created_at: string;
}

const CATEGORIES = ["Food", "Transport", "Bills", "Shopping", "Business", "Salary", "Other"];

export default function Expenses() {
  const [entries, setEntries] = useState<Expense[]>([]);
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("expenses")
      .select("id, kind, amount, category, note, created_at")
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (data) setEntries(data);
        setLoading(false);
      });
  }, []);

  async function addEntry() {
    const value = parseFloat(amount);
    if (!value || value < 0) return;
    const { data, error } = await supabase
      .from("expenses")
      .insert({ kind, amount: value, category, note: note.trim() })
      .select("id, kind, amount, category, note, created_at")
      .maybeSingle();
    if (!error && data) {
      setEntries((prev) => [data, ...prev]);
      setAmount("");
      setNote("");
    }
  }

  async function removeEntry(id: string) {
    await supabase.from("expenses").delete().eq("id", id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const { income, spent, balance } = useMemo(() => {
    let inc = 0;
    let sp = 0;
    entries.forEach((e) => {
      if (e.kind === "income") inc += Number(e.amount);
      else sp += Number(e.amount);
    });
    return { income: inc, spent: sp, balance: inc - sp };
  }, [entries]);

  const money = (n: number) =>
    n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Card className="!p-3 text-center">
          <TrendingUp size={16} style={{ color: "#1E7D46", margin: "0 auto 4px" }} />
          <p className="text-[10px] font-bold" style={{ color: "var(--ski-subtext)" }}>INCOME</p>
          <p className="text-sm font-bold" style={{ color: "#1E7D46" }}>{money(income)}</p>
        </Card>
        <Card className="!p-3 text-center">
          <TrendingDown size={16} style={{ color: "#C0392B", margin: "0 auto 4px" }} />
          <p className="text-[10px] font-bold" style={{ color: "var(--ski-subtext)" }}>SPENT</p>
          <p className="text-sm font-bold" style={{ color: "#C0392B" }}>{money(spent)}</p>
        </Card>
        <Card className="!p-3 text-center">
          <Wallet size={16} style={{ color: "var(--ski-accent)", margin: "0 auto 4px" }} />
          <p className="text-[10px] font-bold" style={{ color: "var(--ski-subtext)" }}>BALANCE</p>
          <p className="text-sm font-bold" style={{ color: "var(--ski-text)" }}>{money(balance)}</p>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex gap-1 rounded-xl p-1" style={{ backgroundColor: "var(--ski-bg)" }}>
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              onClick={() => { setKind(k); setCategory(k === "income" ? "Salary" : "Food"); }}
              className="flex-1 rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-all"
              style={
                kind === k
                  ? { backgroundColor: k === "income" ? "#1E7D46" : "#C0392B", color: "#fff" }
                  : { color: "var(--ski-subtext)" }
              }
            >
              {k}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="w-32">
              <Field label="Amount">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  inputMode="decimal"
                  className={inputClass}
                  style={inputStyle()}
                />
              </Field>
            </div>
            <div className="min-w-0 flex-1">
              <Field label="Category">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} style={inputStyle()}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
          <Field label="Note (optional)">
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was it for?" className={inputClass} style={inputStyle()} />
          </Field>
          <SkiButton onClick={addEntry} disabled={!amount} className="w-full">
            <Plus size={16} /> Log {kind}
          </SkiButton>
        </div>
      </Card>

      {loading ? (
        <EmptyHint>Loading entries...</EmptyHint>
      ) : entries.length === 0 ? (
        <EmptyHint>No entries yet. Log income or an expense above, or tell Ski AI "log expense 12 lunch".</EmptyHint>
      ) : (
        entries.map((e) => (
          <Card key={e.id} className="!p-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: "var(--ski-highlight)" }}
              >
                {e.kind === "income" ? <TrendingUp size={16} style={{ color: "#1E7D46" }} /> : <TrendingDown size={16} style={{ color: "#C0392B" }} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold" style={{ color: "var(--ski-text)" }}>
                  {e.note || e.category}
                </p>
                <div className="flex items-center gap-1.5">
                  <Tag>{e.category}</Tag>
                  <span className="text-[11px]" style={{ color: "var(--ski-subtext)" }}>
                    {new Date(e.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>
              <p className="flex-shrink-0 text-sm font-bold" style={{ color: e.kind === "income" ? "#1E7D46" : "#C0392B" }}>
                {e.kind === "income" ? "+" : "-"}{money(Number(e.amount))}
              </p>
              <button onClick={() => removeEntry(e.id)} className="rounded-lg p-1.5" style={{ color: "#C0392B" }} aria-label="Delete entry">
                <Trash2 size={14} />
              </button>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

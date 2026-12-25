import { useMemo, useRef, useState } from "react";
import { Download, FilePlus2, Search, Trash2 } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeMenu } from "@/components/exam/ThemeMenu";
import { Backdrop } from "@/components/ui/backdrop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { studentName, toCsv, type View } from "@/lib/viewer";
import { cn } from "@/lib/utils";

type Sort = "name" | "score" | "date";

export function ListScreen({ views, onOpen, onAdd, onClear, errors }: { views: View[]; onOpen: (i: number) => void; onAdd: (f: File[]) => void; onClear: () => void; errors: string[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("score");
  const input = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const list = views.map((v, i) => ({ v, i })).filter(({ v }) => `${studentName(v.payload.student)} ${v.payload.student?.nickname ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));
    list.sort((a, b) => {
      if (sort === "name") return studentName(a.v.payload.student).localeCompare(studentName(b.v.payload.student));
      if (sort === "date") return (Date.parse(b.v.payload.finishedAt ?? "") || 0) - (Date.parse(a.v.payload.finishedAt ?? "") || 0);
      return b.v.results.percent - a.v.results.percent;
    });
    return list;
  }, [views, q, sort]);

  const passed = views.filter((v) => v.results.passed).length;
  const avg = views.length ? Math.round(views.reduce((s, v) => s + v.results.percent, 0) / views.length) : 0;

  const exportCsv = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCsv(rows.map((r) => r.v))], { type: "text/csv;charset=utf-8" }));
    a.download = "natijalar.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => input.current?.click()}>
            <FilePlus2 /> <span className="hidden sm:inline">Fayl qoʻshish</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={exportCsv}>
            <Download /> <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={onClear}>
            <Trash2 /> <span className="hidden sm:inline">Tozalash</span>
          </Button>
          <ThemeMenu />
        </div>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) onAdd(files);
          }}
        />
      </header>

      <main id="main" className="mx-auto max-w-6xl space-y-6 px-5 pb-20 sm:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Natijalar jadvali</h1>
          <p className="mt-1 text-sm text-muted-foreground">Talabani bosing — savollar tahlili ochiladi.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { k: "Fayllar", v: String(views.length) },
            { k: "Oʻrtacha natija", v: `${avg}%` },
            { k: "Oʻtganlar", v: `${passed} / ${views.length}` },
          ].map((s) => (
            <div key={s.k} className="surface p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{s.k}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{s.v}</div>
            </div>
          ))}
        </div>

        {errors.length > 0 && (
          <ul role="alert" className="space-y-2">
            {errors.map((e, i) => (
              <li key={i} className="rounded-xl border border-destructive/30 bg-destructive-soft/50 p-3 text-sm text-destructive">
                {e}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ism yoki familiya boʻyicha qidirish"
              aria-label="Qidirish"
              className="h-11 w-full rounded-xl border bg-card pl-10 pr-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </label>
          <div role="tablist" className="flex gap-1 rounded-xl bg-secondary/70 p-1">
            {([["score", "Ball"], ["name", "Ism"], ["date", "Sana"]] as const).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={sort === id} onClick={() => setSort(id)} className={cn("rounded-lg px-3.5 py-1.5 text-[0.8125rem] font-semibold transition", sort === id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <ul className="space-y-2.5">
          {rows.map(({ v, i }) => (
            <li key={v.payload.attemptId + i}>
              <button type="button" onClick={() => onOpen(i)} className="surface flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:border-primary/50 sm:px-5" data-testid="row">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", v.results.passed ? "bg-success-soft text-success" : "bg-destructive-soft text-destructive")}>{v.results.percent}%</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{studentName(v.payload.student)}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {v.payload.exam}
                    {v.payload.finishedAt ? ` · ${formatDate(Date.parse(v.payload.finishedAt))}` : ""}
                  </span>
                </span>
                <span className="hidden text-sm tabular-nums text-muted-foreground sm:block">
                  {v.results.points} / {v.results.maxPoints} ball
                </span>
                <Badge tone={v.results.passed ? "success" : "destructive"}>{v.results.passed ? "Oʻtdi" : "Oʻtmadi"}</Badge>
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Hech narsa topilmadi.</li>}
        </ul>
      </main>
    </div>
  );
}

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ClipboardPaste, FileJson, ShieldCheck, Upload } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeMenu } from "@/components/exam/ThemeMenu";
import { Backdrop } from "@/components/ui/backdrop";
import { Button } from "@/components/ui/button";

export function UploadScreen({ onFiles, onText, errors, busy }: { onFiles: (f: File[]) => void; onText: (t: string) => void; errors: string[]; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState("");

  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <ThemeMenu />
      </header>
      <main id="main" className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:px-8 lg:pt-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground shadow-soft backdrop-blur">
            <ShieldCheck className="size-3.5 text-success" /> Fayl hech qayerga yuborilmaydi — faqat brauzeringizda ochiladi
          </div>
          <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.05] tracking-[-0.035em] sm:text-5xl">Natija faylini yuklang</h1>
          <p className="mt-4 max-w-xl text-pretty text-lg text-muted-foreground">
            Telegramga kelgan <code className="inline-code">natija_….json</code> faylini (yoki bir nechtasini) tanlang — ball, mavzular tahlili va har bir savolning toʻgʻri javobi bilan koʻrasiz.
          </p>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const files = [...e.dataTransfer.files];
              if (files.length) onFiles(files);
            }}
            className={`mt-8 grid place-items-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${drag ? "border-primary bg-primary-soft/50" : "bg-card/60"}`}
          >
            <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
              <FileJson className="size-7" />
            </div>
            <p className="mt-4 text-lg font-semibold">JSON faylni shu yerga tashlang</p>
            <p className="mt-1 text-sm text-muted-foreground">yoki quyidagi tugma orqali tanlang (bir nechta fayl mumkin)</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button size="lg" onClick={() => input.current?.click()} disabled={busy}>
                <Upload /> {busy ? "Ochilmoqda…" : "Fayl tanlash"}
              </Button>
              <Button size="lg" variant="outline" onClick={() => setPaste((p) => !p)}>
                <ClipboardPaste /> Matn qoʻyish
              </Button>
            </div>
            <input
              ref={input}
              type="file"
              accept="application/json,.json"
              multiple
              hidden
              data-testid="file-input"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                if (files.length) onFiles(files);
              }}
            />
          </div>

          {paste && (
            <div className="mt-4 space-y-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="JSON matni"
                placeholder='{ "exam": "…", "score": { … }, "parts": [ … ] }'
                className="h-48 w-full rounded-2xl border bg-card p-4 font-mono text-[0.8125rem] outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
              />
              <Button onClick={() => onText(text)} disabled={!text.trim() || busy}>
                Natijani koʻrish
              </Button>
            </div>
          )}

          {errors.length > 0 && (
            <ul role="alert" className="mt-6 space-y-2">
              {errors.map((e, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive-soft/50 p-3.5 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" /> <span>{e}</span>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      </main>
    </div>
  );
}

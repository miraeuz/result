import { useCallback, useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useApplyTheme } from "@/hooks/useTheme";
import { parseFileText, PayloadError, viewOf, type View } from "@/lib/viewer";
import { DetailScreen } from "@/screens/DetailScreen";
import { ListScreen } from "@/screens/ListScreen";
import { UploadScreen } from "@/screens/UploadScreen";

export default function App() {
  useApplyTheme();
  const [views, setViews] = useState<View[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const addTexts = useCallback(async (items: { name: string; text: string }[]) => {
    setBusy(true);
    const errs: string[] = [];
    const added: View[] = [];
    for (const it of items) {
      try {
        for (const p of parseFileText(it.text)) added.push(await viewOf(p));
      } catch (e) {
        errs.push(`${it.name}: ${e instanceof PayloadError ? e.message : "faylni ochib boʻlmadi."}`);
      }
    }
    setErrors(errs);
    setViews((cur) => {
      // the same attempt uploaded twice replaces the older copy
      const ids = new Set(added.map((v) => v.payload.attemptId));
      const next = [...cur.filter((v) => !ids.has(v.payload.attemptId)), ...added];
      if (next.length === 1 || (cur.length === 0 && added.length === 1)) setSelected(0);
      return next;
    });
    setBusy(false);
  }, []);

  const onFiles = useCallback(
    async (files: File[]) => {
      const items = await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() })));
      await addTexts(items);
    },
    [addTexts],
  );

  const reset = () => {
    setViews([]);
    setSelected(null);
    setErrors([]);
  };

  return (
    <TooltipProvider>
      <a href="#main" className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Asosiy qismga oʻtish
      </a>
      {views.length === 0 ? (
        <UploadScreen onFiles={onFiles} onText={(t) => addTexts([{ name: "Qoʻyilgan matn", text: t }])} errors={errors} busy={busy} />
      ) : selected !== null && views[selected] ? (
        <DetailScreen view={views[selected]} onBack={() => (views.length === 1 ? reset() : setSelected(null))} backLabel={views.length === 1 ? "Boshqa fayl" : "Jadvalga qaytish"} />
      ) : (
        <ListScreen views={views} onOpen={setSelected} onAdd={onFiles} onClear={reset} errors={errors} />
      )}
    </TooltipProvider>
  );
}

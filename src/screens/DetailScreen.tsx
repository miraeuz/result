import { ArrowLeft, Printer, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeMenu } from "@/components/exam/ThemeMenu";
import { PartBreakdown, TopicBars } from "@/components/results/Breakdown";
import { ReviewList } from "@/components/results/ReviewList";
import { ScoreHero } from "@/components/results/ScoreHero";
import { Backdrop } from "@/components/ui/backdrop";
import { Button } from "@/components/ui/button";
import { sectionNames } from "@/data/banks";
import type { View } from "@/lib/viewer";

export function DetailScreen({ view, onBack, backLabel }: { view: View; onBack: () => void; backLabel: string }) {
  const { results, attempt, payload } = view;
  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8 print:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft /> <span className="hidden sm:inline">{backLabel}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer /> <span className="hidden sm:inline">Chop etish</span>
          </Button>
          <ThemeMenu />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl space-y-8 px-5 pb-20 sm:px-8">
        <p className="-mb-4 text-sm font-semibold text-muted-foreground">
          {payload.exam} · {view.section}-boʻlim: {sectionNames[view.section]}
        </p>
        {view.missing > 0 && (
          <div role="status" className="flex gap-3 rounded-xl border border-warning/40 bg-warning-soft/60 p-3.5 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{view.missing} ta savol/masala bankdan topilmadi — natija fayli ushbu koʻruvchidagi bankdan yangiroq boʻlishi mumkin. Ballar fayldagi maʼlumotga koʻra koʻrsatilgan.</span>
          </div>
        )}
        <ScoreHero attempt={attempt} results={results} />
        <PartBreakdown results={results} />
        {results.topics.length > 0 && <TopicBars results={results} />}
        <ReviewList results={results} attempt={attempt} />
        <p className="text-center text-xs text-muted-foreground">
          Ballar va hukmlar (toʻgʻri/xato) imtihon paytida hisoblangan va fayldan olingan; savol matni va izohlar bankdan koʻrsatiladi. Masalalarning testlari bu yerda qayta ishga tushirilmaydi.
        </p>
      </main>
    </div>
  );
}

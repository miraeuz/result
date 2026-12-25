import { loadBank, type BankKind, type Section } from "@/data/banks";
import { normalizeBank, type Bank, type Problem, type Question, type RawBank } from "@/data/schema";
import type { Answer } from "@/lib/grading";
import type { ExamResults, ItemResult, ItemVerdict, PartResult, TopicResult } from "@/lib/results";
import { itemKey, type Attempt, type PartRuntime, type Student, type TestSummary } from "@/store/examStore";

/** What the exam apps write into result.json (see buildPayload in the exam apps). */
export interface PayloadItem {
  n: number;
  id: number;
  verdict: ItemVerdict;
  answer?: Answer | null;
  code?: string | null;
  tests?: string;
}
export interface PayloadPart {
  title: string;
  correct: number;
  wrong: number;
  unanswered: number;
  points: number;
  maxPoints: number;
  timeSpentMinutes: number;
  carriedOverMinutes: number;
  items: PayloadItem[];
}
export interface Payload {
  exam: string;
  examId: string;
  student: Student | null;
  attemptId: string;
  startedAt: string;
  finishedAt: string | null;
  score: { points: number; maxPoints: number; percent: number; passed: boolean };
  parts: PayloadPart[];
  topics: TopicResult[];
}

export class PayloadError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);

/** Checks the shape strictly enough that the rest of the app can trust it. */
export function parsePayload(v: unknown): Payload {
  if (!isObj(v)) throw new PayloadError("Fayl natija obyekti emas.");
  const score = v.score;
  if (!isObj(score) || !num(score.points) || !num(score.maxPoints) || !num(score.percent) || typeof score.passed !== "boolean") throw new PayloadError("Bu natija fayli emas (`score` topilmadi).");
  if (!Array.isArray(v.parts) || v.parts.length === 0) throw new PayloadError("Natijada qismlar (`parts`) yoʻq.");
  for (const p of v.parts) {
    if (!isObj(p) || !Array.isArray(p.items) || typeof p.title !== "string") throw new PayloadError("Qism tuzilmasi notoʻgʻri.");
    for (const it of p.items) if (!isObj(it) || !num(it.id) || typeof it.verdict !== "string") throw new PayloadError("Savol yozuvi notoʻgʻri.");
  }
  return {
    exam: typeof v.exam === "string" ? v.exam : "Imtihon",
    examId: typeof v.examId === "string" ? v.examId : "exam",
    student: isObj(v.student) ? (v.student as unknown as Student) : null,
    attemptId: typeof v.attemptId === "string" ? v.attemptId : String(Date.now()),
    startedAt: typeof v.startedAt === "string" ? v.startedAt : "",
    finishedAt: typeof v.finishedAt === "string" ? v.finishedAt : null,
    score: score as Payload["score"],
    parts: v.parts as PayloadPart[],
    topics: Array.isArray(v.topics) ? (v.topics as TopicResult[]) : [],
  };
}

/** Accepts one result, or an array of results. */
export function parseFileText(text: string): Payload[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new PayloadError("Fayl yaroqli JSON emas.");
  }
  return (Array.isArray(data) ? data : [data]).map(parsePayload);
}

const SECTIONS: Section[] = ["2", "3", "4"];

function detectSection(p: Payload): Section | null {
  const m = /([234])\s*-\s*bo/i.exec(p.exam);
  return m ? (m[1] as Section) : null;
}

const idsOf = (p: Payload) => p.parts.flatMap((part) => part.items.map((i) => i.id));
const kindOfPart = (part: PayloadPart): "questions" | "problems" => {
  const first = part.items[0];
  if (!first) return "questions";
  if ("answer" in first) return "questions";
  return "code" in first || "tests" in first ? "problems" : "questions";
};

function coverage(p: Payload, bank: Bank): number {
  const q = new Set(bank.questions.map((x) => x.id));
  const pr = new Set(bank.problems.map((x) => x.id));
  let found = 0;
  let total = 0;
  for (const part of p.parts) {
    const kind = kindOfPart(part);
    for (const it of part.items) {
      total++;
      if ((kind === "questions" ? q : pr).has(it.id)) found++;
    }
  }
  return total ? found / total : 1;
}

/** Finds the question bank this result belongs to (title first, then by how many ids it contains). */
export async function pickBank(p: Payload): Promise<{ bank: Bank; section: Section; coverage: number }> {
  const kind: BankKind = p.examId === "sample" ? "sample" : "exam";
  const first = detectSection(p);
  const order = first ? [first, ...SECTIONS.filter((s) => s !== first)] : SECTIONS;
  let best: { bank: Bank; section: Section; coverage: number } | null = null;
  for (const section of order) {
    const bank = await loadBank(section, kind);
    const c = coverage(p, bank);
    if (!best || c > best.coverage) best = { bank, section, coverage: c };
    if (c === 1) break;
  }
  return best!;
}

const placeholderRaw = (id: number) =>
  ({
    meta: {},
    questions: [{ id, topic: "Nomaʼlum", type: "output", difficulty: "easy", question: `Savol #${id} bankda topilmadi (natija fayli yangiroq boʻlishi mumkin).`, correct_answer: "—", explanation: "" }],
    practical_problems: [{ id, title: `Masala #${id} bankda topilmadi`, description: "Bu masala bankda topilmadi.", input_example: "", output_example: "", topics_used: [], difficulty: "easy" }],
  }) as unknown as RawBank;

export interface View {
  payload: Payload;
  attempt: Attempt;
  results: ExamResults;
  section: Section;
  missing: number;
}

export function buildView(p: Payload, bank: Bank, section: Section): View {
  const qById = new Map(bank.questions.map((q) => [q.id, q]));
  const pById = new Map(bank.problems.map((x) => [x.id, x]));
  let missing = 0;
  const answers: Record<string, Answer> = {};
  const code: Record<string, string> = {};
  const finalTests: Record<string, TestSummary> = {};

  const parts: PartRuntime[] = [];
  const partResults: PartResult[] = p.parts.map((part, pi) => {
    const partId = `p${pi}`;
    const kind = kindOfPart(part);
    const items: ItemResult[] = part.items.map((it, index) => {
      const key = itemKey(partId, it.id);
      const verdict: ItemVerdict = it.verdict === "correct" || it.verdict === "wrong" || it.verdict === "unanswered" ? it.verdict : "unchecked";
      if (kind === "problems") {
        let problem: Problem | undefined = pById.get(it.id);
        if (!problem) {
          missing++;
          problem = normalizeBank(placeholderRaw(it.id)).problems[0];
        }
        if (typeof it.code === "string") code[key] = it.code;
        let tests: TestSummary | undefined;
        const m = it.tests ? /^(\d+)\s*\/\s*(\d+)$/.exec(it.tests) : null;
        if (m) {
          tests = { passed: Number(m[1]), total: Number(m[2]), results: [] };
          finalTests[key] = tests;
        }
        return { key, partIndex: pi, index, verdict, problem, tests };
      }
      let question: Question | undefined = qById.get(it.id);
      if (!question) {
        missing++;
        question = normalizeBank(placeholderRaw(it.id)).questions[0];
      }
      if (it.answer) answers[key] = it.answer;
      return { key, partIndex: pi, index, verdict, question };
    });
    parts.push({
      id: partId,
      itemIds: part.items.map((i) => i.id),
      optionOrders: {},
      remainingMs: 0,
      allottedMs: 0,
      carriedMs: (part.carriedOverMinutes ?? 0) * 60_000,
      activeSince: null,
      status: "submitted",
      cursor: 0,
    });
    const total = items.length;
    return {
      index: pi,
      title: part.title,
      subtitle: "",
      kind,
      total,
      correct: part.correct,
      wrong: part.wrong,
      unanswered: part.unanswered,
      pending: Math.max(0, total - part.correct - part.wrong - part.unanswered),
      points: part.points,
      maxPoints: part.maxPoints,
      percent: part.maxPoints ? Math.round((part.points * 100) / part.maxPoints) : 0,
      timeSpentMs: Math.max(0, (part.timeSpentMinutes ?? 0) * 60_000),
      items,
    };
  });

  const started = Date.parse(p.startedAt);
  const finished = p.finishedAt ? Date.parse(p.finishedAt) : NaN;
  const attempt: Attempt = {
    id: p.attemptId,
    examId: p.examId,
    seed: 0,
    createdAt: Number.isFinite(started) ? started : Date.now(),
    student: p.student,
    phase: "results",
    parts,
    activePart: 0,
    answers,
    visited: {},
    marked: {},
    code,
    runs: {},
    finalRuns: {},
    finalTests,
    checked: {},
    finishedAt: Number.isFinite(finished) ? finished : undefined,
  };
  const results: ExamResults = {
    parts: partResults,
    topics: p.topics,
    points: p.score.points,
    maxPoints: p.score.maxPoints,
    percent: p.score.percent,
    passed: p.score.passed,
    timeSpentMs: partResults.reduce((s, x) => s + x.timeSpentMs, 0),
    checking: false,
  };
  return { payload: p, attempt, results, section, missing };
}

export async function viewOf(p: Payload): Promise<View> {
  const { bank, section } = await pickBank(p);
  return buildView(p, bank, section);
}

export const studentName = (s: Student | null) => (s ? `${s.lastName} ${s.firstName}`.trim() : "Nomaʼlum");

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function toCsv(views: View[]): string {
  const maxParts = Math.max(...views.map((v) => v.results.parts.length), 0);
  const head = ["Familiya", "Ism", "Laqab", "Imtihon", "Ball", "Maks. ball", "Foiz", "Natija", ...Array.from({ length: maxParts }, (_, i) => `${i + 1}-qism ball`), "Vaqt (daq)", "Yakunlangan", "ID"];
  const rows = views.map((v) => {
    const s = v.payload.student;
    return [
      s?.lastName ?? "",
      s?.firstName ?? "",
      s?.nickname ?? "",
      v.payload.exam,
      v.results.points,
      v.results.maxPoints,
      v.results.percent,
      v.results.passed ? "Oʻtdi" : "Oʻtmadi",
      ...Array.from({ length: maxParts }, (_, i) => (v.results.parts[i] ? `${v.results.parts[i].points}/${v.results.parts[i].maxPoints}` : "")),
      Math.round(v.results.timeSpentMs / 60000),
      v.payload.finishedAt ?? "",
      v.payload.attemptId,
    ];
  });
  return "\ufeff" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export { idsOf };

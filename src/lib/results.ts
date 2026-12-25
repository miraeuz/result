import type { Problem, Question } from "@/data/schema";
import type { TestSummary } from "@/store/examStore";

export interface RunResult {
  status: "ok" | "error" | "timeout" | "unavailable";
  stdout: string;
  stderr: string;
  ms?: number;
  at: number;
}

export type ItemVerdict = "correct" | "wrong" | "unanswered" | "checking" | "unchecked";

export interface ItemResult {
  key: string;
  partIndex: number;
  index: number;
  verdict: ItemVerdict;
  question?: Question;
  problem?: Problem;
  run?: RunResult;
  tests?: TestSummary;
}

export interface PartResult {
  index: number;
  title: string;
  subtitle: string;
  kind: "questions" | "problems";
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  pending: number;
  points: number;
  maxPoints: number;
  percent: number;
  timeSpentMs: number;
  items: ItemResult[];
}

export interface TopicResult {
  topic: string;
  number?: string;
  correct: number;
  total: number;
  percent: number;
}

export interface ExamResults {
  parts: PartResult[];
  topics: TopicResult[];
  points: number;
  maxPoints: number;
  percent: number;
  passed: boolean;
  timeSpentMs: number;
  checking: boolean;
}

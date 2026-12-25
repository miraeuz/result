import type { Answer } from "@/lib/grading";
import type { RunResult } from "@/lib/results";

/** Types only — the viewer rebuilds an attempt from result.json, it never runs an exam. */
export interface TestSummary {
  passed: number;
  total: number;
  results: boolean[];
  unavailable?: boolean;
}

export interface Student {
  firstName: string;
  lastName: string;
  nickname?: string;
}

export interface PartRuntime {
  id: string;
  itemIds: number[];
  optionOrders: Record<number, string[]>;
  remainingMs: number;
  allottedMs: number;
  carriedMs: number;
  untimed?: boolean;
  activeSince: number | null;
  status: "submitted";
  cursor: number;
  startedAt?: number;
  submittedAt?: number;
}

export interface Attempt {
  id: string;
  examId: string;
  seed: number;
  createdAt: number;
  student: Student | null;
  phase: "results";
  parts: PartRuntime[];
  activePart: number;
  answers: Record<string, Answer>;
  visited: Record<string, 1>;
  marked: Record<string, 1>;
  code: Record<string, string>;
  runs: Record<string, RunResult>;
  finalRuns: Record<string, RunResult>;
  finalTests: Record<string, TestSummary>;
  checked: Record<string, 1>;
  finishedAt?: number;
}

export const itemKey = (partId: string, id: number) => `${partId}:${id}`;

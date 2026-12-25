import type { Bank, RawBank } from "./schema";
import { normalizeBank } from "./schema";

export type Section = "2" | "3" | "4";
export type BankKind = "exam" | "sample";

const loaders: Record<`${Section}:${BankKind}`, () => Promise<{ default: unknown }>> = {
  "2:exam": () => import("./banks/b2-exam.json"),
  "2:sample": () => import("./banks/b2-sample.json"),
  "3:exam": () => import("./banks/b3-exam.json"),
  "3:sample": () => import("./banks/b3-sample.json"),
  "4:exam": () => import("./banks/b4-exam.json"),
  "4:sample": () => import("./banks/b4-sample.json"),
};

export const sectionNames: Record<Section, string> = { "2": "Python asoslari", "3": "Operatorlar", "4": "Boshqaruv oqimi" };
const cache = new Map<string, Bank>();

/** Sample-bank ids are shifted by 10000 inside the exam apps (so ids never collide) — the same shift is applied here. */
export async function loadBank(section: Section, kind: BankKind): Promise<Bank> {
  const key = `${section}:${kind}` as const;
  const hit = cache.get(key);
  if (hit) return hit;
  const raw = (await loaders[key]()).default as unknown as RawBank;
  const bank = normalizeBank(raw, kind === "sample" ? 10000 : 0);
  cache.set(key, bank);
  return bank;
}

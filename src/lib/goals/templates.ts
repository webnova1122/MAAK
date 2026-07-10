import type { GoalKind } from "./types";

/**
 * Path proposals — maak lays out the path from what the user gives it,
 * the user edits/approves before anything counts. Structuring a GOAL is
 * help; structuring the day was the crime.
 */

export interface PathProposal {
  unitWord: string;
  items: { title: string; units: number }[];
}

export interface TemplateInput {
  /** exam */
  chapters?: number;
  topics?: string[];
  /** memorize */
  mode?: "surahs" | "pages";
  surahs?: string[];
  pages?: number;
  /** project / custom */
  lines?: string[];
}

export const PATH_CAP = 60;

const clean = (xs: string[] | undefined): string[] =>
  (xs ?? []).map((s) => s.trim()).filter(Boolean).slice(0, PATH_CAP);

export function proposePath(kind: GoalKind, input: TemplateInput): PathProposal {
  switch (kind) {
    case "exam": {
      const topics = clean(input.topics);
      if (topics.length > 0) {
        return { unitWord: "topic", items: topics.map((t) => ({ title: t, units: 1 })) };
      }
      const n = Math.min(PATH_CAP, Math.max(0, Math.round(input.chapters ?? 0)));
      return {
        unitWord: "chapter",
        items: Array.from({ length: n }, (_, i) => ({ title: `Ch ${i + 1}`, units: 1 })),
      };
    }
    case "memorize": {
      if (input.mode === "pages") {
        const n = Math.min(PATH_CAP, Math.max(0, Math.round(input.pages ?? 0)));
        return {
          unitWord: "page",
          items: Array.from({ length: n }, (_, i) => ({ title: `p ${i + 1}`, units: 1 })),
        };
      }
      const surahs = clean(input.surahs);
      return { unitWord: "surah", items: surahs.map((s) => ({ title: s, units: 1 })) };
    }
    case "project": {
      const lines = clean(input.lines);
      return { unitWord: "milestone", items: lines.map((l) => ({ title: l, units: 1 })) };
    }
    default: {
      const lines = clean(input.lines);
      return { unitWord: "step", items: lines.map((l) => ({ title: l, units: 1 })) };
    }
  }
}

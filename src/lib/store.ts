"use client";

import { create } from "zustand";
import { format } from "date-fns";
import type { Intent, Profile } from "./types";
import type {
  Commitment,
  CommitmentInstance,
  Debt,
  HabitProposal,
  LedgerEntry,
  LedgerType,
  MissChoice,
  MissResolution,
  PartnerNote,
  Pledge,
  Privilege,
} from "./commitments/types";
import type { Goal, PathItem } from "./goals/types";
import type { Catchup } from "./goals/engine";
import { getBag } from "./repo/bag";
import { uid } from "./rng";
import { fmtDate, fmtMin, minOfDay } from "./time";

const D = (d: string) => format(new Date(d + "T12:00:00"), "d MMM");

/**
 * App state v2 — your commitments and the record.
 * Every mutation writes through to the active bag repo and, when it
 * matters, onto the permanent ledger. Edits are free; edits are logged.
 */

const bag = getBag();

interface AppState {
  hydrated: boolean;
  profile: Profile | null;
  commitments: Commitment[];
  intents: Intent[];
  manualDone: Record<string, number>; // instanceId → minute kept
  missResolutions: Record<string, MissResolution>;
  debts: Debt[];
  pledges: Pledge[];
  partnerNotes: PartnerNote[];
  privileges: Privilege[];
  proposalDecisions: Record<string, "adopted" | "dismissed">;
  ledger: LedgerEntry[];
  countermoves: Record<string, boolean>;
  goals: Goal[];
  pathItems: PathItem[];

  hydrate(): Promise<void>;
  completeOnboarding(p: Profile, commitments: Commitment[]): Promise<void>;
  addCommitment(c: Omit<Commitment, "id" | "createdAt">, now: Date): Promise<void>;
  editCommitment(id: string, patch: Partial<Commitment>, why: string, now: Date): Promise<void>;
  archiveCommitment(id: string, now: Date): Promise<void>;
  addTask(title: string, now: Date, stakeSar?: number, goalId?: string): Promise<void>;
  markManualKept(instanceId: string, title: string, now: Date): Promise<void>;
  resolveMiss(inst: CommitmentInstance, choice: MissChoice, now: Date, excuse?: string): Promise<void>;
  clearDebt(id: string, now: Date): Promise<void>;
  settlePledge(id: string, now: Date): Promise<void>;
  markPartnerSent(id: string, now: Date): Promise<void>;
  adoptProposal(p: HabitProposal, now: Date): Promise<void>;
  dismissProposal(id: string): Promise<void>;
  addPrivilege(title: string, targetCleanDays: number, now: Date): Promise<void>;
  claimPrivilege(id: string, now: Date): Promise<void>;
  addIntent(label: string, amountSar: number, now: Date): Promise<void>;
  reviewIntent(id: string, decision: "deferred" | "dropped" | "done", now: Date): Promise<void>;
  toggleCountermove(patternId: string, armed: boolean): Promise<void>;
  updateProfile(patch: Partial<Profile>): Promise<void>;

  addGoal(
    g: Omit<Goal, "id" | "createdAt">,
    items: { title: string; units: number }[],
    now: Date,
  ): Promise<string>;
  editGoal(id: string, patch: Partial<Goal>, why: string, now: Date): Promise<void>;
  retireGoal(id: string, now: Date): Promise<void>;
  advanceItem(itemId: string, witness: string | undefined, now: Date): Promise<void>;
  strikeItem(itemId: string, now: Date): Promise<void>;
  addPathItem(goalId: string, title: string, now: Date): Promise<void>;
  removePathItem(itemId: string, now: Date): Promise<void>;
  linkCommitment(commitmentId: string, goalId: string | null, now: Date): Promise<void>;
  approveCatchup(c: Catchup, now: Date): Promise<void>;

  resetAll(): Promise<void>;
}

function entry(type: LedgerType, text: string): LedgerEntry {
  return { id: uid("lg-"), at: new Date().toISOString(), type, text };
}

export const useApp = create<AppState>((set, get) => {
  /** update state + persist the named keys + optionally append to ledger */
  async function commit(
    patch: Partial<AppState>,
    ledgerEntry?: LedgerEntry,
  ): Promise<void> {
    const ledger = ledgerEntry ? [...get().ledger, ledgerEntry] : undefined;
    set({ ...patch, ...(ledger ? { ledger } : {}) } as AppState);
    const s = get();
    const writes: Promise<void>[] = [];
    for (const key of Object.keys(patch) as (keyof AppState)[]) {
      if (key === "hydrated") continue;
      writes.push(bag.set(key, s[key]));
    }
    if (ledger) writes.push(bag.set("ledger", s.ledger));
    await Promise.all(writes);
  }

  return {
    hydrated: false,
    profile: null,
    commitments: [],
    intents: [],
    manualDone: {},
    missResolutions: {},
    debts: [],
    pledges: [],
    partnerNotes: [],
    privileges: [],
    proposalDecisions: {},
    ledger: [],
    countermoves: {},
    goals: [],
    pathItems: [],

    async hydrate() {
      const [
        profile,
        commitments,
        intents,
        manualDone,
        missResolutions,
        debts,
        pledges,
        partnerNotes,
        privileges,
        proposalDecisions,
        ledger,
        countermoves,
        goals,
        pathItems,
      ] = await Promise.all([
        bag.get<Profile | null>("profile", null),
        bag.get<Commitment[]>("commitments", []),
        bag.get<Intent[]>("intents", []),
        bag.get<Record<string, number>>("manualDone", {}),
        bag.get<Record<string, MissResolution>>("missResolutions", {}),
        bag.get<Debt[]>("debts", []),
        bag.get<Pledge[]>("pledges", []),
        bag.get<PartnerNote[]>("partnerNotes", []),
        bag.get<Privilege[]>("privileges", []),
        bag.get<Record<string, "adopted" | "dismissed">>("proposalDecisions", {}),
        bag.get<LedgerEntry[]>("ledger", []),
        bag.get<Record<string, boolean>>("countermoves", {}),
        bag.get<Goal[]>("goals", []),
        bag.get<PathItem[]>("pathItems", []),
      ]);
      set({
        hydrated: true,
        profile,
        commitments,
        intents,
        manualDone,
        missResolutions,
        debts,
        pledges,
        partnerNotes,
        privileges,
        proposalDecisions,
        ledger,
        countermoves,
        goals,
        pathItems,
      });
    },

    async completeOnboarding(p, commitments) {
      // the founding declarations are the first thing on the record
      const entries = commitments.map((c) =>
        entry("edit", `COMMITTED · ${c.title}${c.dueDate ? " — due today" : ""}`),
      );
      const ledger = [...get().ledger, ...entries];
      set({ profile: p, commitments, ledger });
      await Promise.all([
        bag.set("profile", p),
        bag.set("commitments", commitments),
        bag.set("ledger", ledger),
      ]);
    },

    async addCommitment(c, now) {
      const full: Commitment = {
        ...c,
        id: uid(`${c.source}-`),
        createdAt: now.toISOString(),
      };
      await commit(
        { commitments: [...get().commitments, full] },
        entry("edit", `COMMITTED · ${full.title}`),
      );
    },

    async editCommitment(id, patch, why, now) {
      const commitments = get().commitments.map((c) =>
        c.id === id ? { ...c, ...patch } : c,
      );
      const t = get().commitments.find((c) => c.id === id)?.title ?? id;
      void now;
      await commit(
        { commitments },
        entry("edit", `EDITED · ${t} — ${why}`),
      );
    },

    async archiveCommitment(id, now) {
      const c = get().commitments.find((x) => x.id === id);
      void now;
      await commit(
        {
          commitments: get().commitments.map((x) =>
            x.id === id ? { ...x, archived: true } : x,
          ),
        },
        entry("edit", `RETIRED · ${c?.title ?? id}`),
      );
    },

    async addTask(title, now, stakeSar, goalId) {
      const full: Commitment = {
        id: uid("task-"),
        title,
        source: "declared",
        dueDate: fmtDate(now),
        verify: "manual",
        stakeSar,
        goalId,
        createdAt: now.toISOString(),
      };
      await commit(
        { commitments: [...get().commitments, full] },
        entry("edit", `COMMITTED · ${title} — due today`),
      );
    },

    async markManualKept(instanceId, title, now) {
      await commit(
        { manualDone: { ...get().manualDone, [instanceId]: minOfDay(now) } },
        entry("task-done", `KEPT · ${title} — ${fmtMin(minOfDay(now))}`),
      );
    },

    async resolveMiss(inst, choice, now, excuse) {
      const res: MissResolution = {
        instanceId: inst.id,
        choice,
        excuse,
        at: now.toISOString(),
      };
      const missResolutions = { ...get().missResolutions, [inst.id]: res };
      const patch: Partial<AppState> = { missResolutions };
      const entries: LedgerEntry[] = [];

      if (choice === "excused") {
        entries.push(
          entry("excused", `EXCUSED · ${inst.title} — “${excuse ?? "no reason given"}”`),
        );
      }

      if (choice === "debt") {
        const base =
          inst.endMin !== undefined && inst.startMin !== undefined
            ? inst.endMin - inst.startMin
            : 45;
        // every day a miss goes unanswered, the makeup grows — capped at 2×
        const daysLate = Math.max(
          0,
          Math.round(
            (new Date(fmtDate(now) + "T12:00:00").getTime() -
              new Date(inst.date + "T12:00:00").getTime()) /
              86_400_000,
          ),
        );
        const escalations = inst.escalate ? 1 + daysLate : 0;
        const minutes = Math.min(
          base * 2,
          Math.round(base * (inst.escalate ? Math.pow(4 / 3, escalations) : 1)),
        );
        const debt: Debt = {
          id: uid("debt-"),
          createdOn: fmtDate(now),
          title: inst.title,
          minutes,
          escalations,
          status: "owed",
        };
        patch.debts = [...get().debts, debt];
        entries.push(
          entry("debt", `DEBT · ${inst.title} — ${minutes}m owed${inst.escalate ? " (escalated)" : ""}`),
        );
      }

      if (choice === "accepted") {
        entries.push(entry("broken", `BROKEN · ${inst.title} — accepted`));
        if (inst.stakeSar) {
          const pledge: Pledge = {
            id: uid("plg-"),
            createdOn: fmtDate(now),
            title: inst.title,
            sar: inst.stakeSar,
            status: "owed",
          };
          patch.pledges = [...get().pledges, pledge];
          entries.push(entry("pledge", `PLEDGE · ${inst.stakeSar} SAR — ${inst.title}`));
        }
        if (inst.partnerFlag && get().profile?.partnerName) {
          const note: PartnerNote = {
            id: uid("pn-"),
            createdOn: fmtDate(now),
            text: `${get().profile!.name} broke a commitment: ${inst.title}.`,
            status: "pending",
          };
          patch.partnerNotes = [...get().partnerNotes, note];
          entries.push(
            entry("partner", `PARTNER · draft to ${get().profile!.partnerName} — ${inst.title}`),
          );
        }
      }

      // write all entries; commit persists ledger once
      const ledger = [...get().ledger, ...entries];
      set({ ...patch, ledger } as AppState);
      const s = get();
      await Promise.all([
        ...Object.keys(patch).map((k) =>
          bag.set(k, s[k as keyof AppState]),
        ),
        bag.set("ledger", s.ledger),
      ]);
    },

    async clearDebt(id, now) {
      const d = get().debts.find((x) => x.id === id);
      await commit(
        {
          debts: get().debts.map((x) =>
            x.id === id ? { ...x, status: "cleared", clearedOn: fmtDate(now) } : x,
          ),
        },
        entry("debt-cleared", `CLEARED · ${d?.title ?? id} — ${d?.minutes ?? "?"}m paid back`),
      );
    },

    async settlePledge(id, now) {
      const p = get().pledges.find((x) => x.id === id);
      await commit(
        {
          pledges: get().pledges.map((x) =>
            x.id === id ? { ...x, status: "settled", settledOn: fmtDate(now) } : x,
          ),
        },
        entry("pledge-settled", `SETTLED · ${p?.sar ?? "?"} SAR — ${p?.title ?? id}`),
      );
    },

    async markPartnerSent(id, now) {
      void now;
      const n = get().partnerNotes.find((x) => x.id === id);
      await commit(
        {
          partnerNotes: get().partnerNotes.map((x) =>
            x.id === id ? { ...x, status: "sent" } : x,
          ),
        },
        entry("partner", `SENT · “${n?.text ?? ""}”`),
      );
    },

    async adoptProposal(p, now) {
      const c: Commitment = {
        id: uid("learned-"),
        title: p.title,
        source: "learned",
        days: p.days,
        startMin: p.startMin,
        durationMin: p.durationMin,
        verify: p.verify,
        createdAt: now.toISOString(),
      };
      await commit(
        {
          commitments: [...get().commitments, c],
          proposalDecisions: { ...get().proposalDecisions, [p.id]: "adopted" },
        },
        entry("adopt", `RECOGNIZED · ${p.title} — you were already doing it (${p.occurrences}/${p.window})`),
      );
    },

    async dismissProposal(id) {
      await commit({
        proposalDecisions: { ...get().proposalDecisions, [id]: "dismissed" },
      });
    },

    async addPrivilege(title, targetCleanDays, now) {
      const p: Privilege = {
        id: uid("prv-"),
        title,
        targetCleanDays,
        createdAt: now.toISOString(),
      };
      await commit({ privileges: [...get().privileges, p] });
    },

    async claimPrivilege(id, now) {
      const p = get().privileges.find((x) => x.id === id);
      await commit(
        {
          privileges: get().privileges.map((x) =>
            x.id === id ? { ...x, claimedAt: now.toISOString() } : x,
          ),
        },
        entry("edit", `EARNED · ${p?.title ?? id}`),
      );
    },

    async addIntent(label, amountSar, now) {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      const intent: Intent = {
        id: uid("int-"),
        label,
        amountSar,
        status: "open",
        createdAt: now.toISOString(),
        reviewOn: fmtDate(d),
      };
      await commit({ intents: [...get().intents, intent] });
    },

    async reviewIntent(id, decision, now) {
      const i = get().intents.find((x) => x.id === id);
      const intents = get().intents.map((x) => {
        if (x.id !== id) return x;
        if (decision === "deferred") {
          const d = new Date(now);
          d.setDate(d.getDate() + 1);
          return { ...x, status: "deferred" as const, reviewOn: fmtDate(d) };
        }
        return { ...x, status: decision, resolvedAt: now.toISOString() };
      });
      await commit(
        { intents },
        entry(
          "edit",
          decision === "dropped"
            ? `KEPT MONEY · ${i?.amountSar ?? "?"} SAR — dropped “${i?.label}”`
            : decision === "deferred"
              ? `DEFERRED · “${i?.label}” — one more night`
              : `BOUGHT · “${i?.label}” — ${i?.amountSar ?? "?"} SAR`,
        ),
      );
    },

    async toggleCountermove(patternId, armed) {
      await commit({
        countermoves: { ...get().countermoves, [patternId]: armed },
      });
    },

    async updateProfile(patch) {
      const p = get().profile;
      if (!p) return;
      await commit({ profile: { ...p, ...patch } });
    },

    async addGoal(g, items, now) {
      const goal: Goal = { ...g, id: uid("goal-"), createdAt: now.toISOString() };
      const pathItems: PathItem[] = items.map((it, i) => ({
        id: uid("pi-"),
        goalId: goal.id,
        title: it.title,
        order: i,
        units: it.units,
      }));
      const total = pathItems.reduce((s, i) => s + i.units, 0);
      await commit(
        {
          goals: [...get().goals, goal],
          pathItems: [...get().pathItems, ...pathItems],
        },
        entry(
          "goal",
          `GOAL · ${goal.title} — ${total} ${goal.unitWord}${total === 1 ? "" : "s"}${goal.deadline ? ` · by ${D(goal.deadline)}` : " · no deadline"}`,
        ),
      );
      return goal.id;
    },

    async editGoal(id, patch, why, now) {
      void now;
      const g = get().goals.find((x) => x.id === id);
      await commit(
        {
          goals: get().goals.map((x) => (x.id === id ? { ...x, ...patch } : x)),
        },
        entry("edit", `EDITED · ${g?.title ?? id} — ${why}`),
      );
    },

    async retireGoal(id, now) {
      const g = get().goals.find((x) => x.id === id);
      if (!g) return;
      const items = get().pathItems.filter((i) => i.goalId === id);
      const done = items.filter((i) => i.doneAt).length;
      const patch: Partial<AppState> = {
        goals: get().goals.map((x) =>
          x.id === id ? { ...x, archivedAt: now.toISOString() } : x,
        ),
      };
      const entries = [
        entry("edit", `RETIRED · ${g.title} — ${done}/${items.length} kept`),
      ];
      const pastDeadline = g.deadline !== undefined && g.deadline < fmtDate(now);
      if (g.stakeSar && pastDeadline && done < items.length) {
        patch.pledges = [
          ...get().pledges,
          {
            id: uid("plg-"),
            createdOn: fmtDate(now),
            title: g.title,
            sar: g.stakeSar,
            status: "owed",
          },
        ];
        entries.push(entry("pledge", `PLEDGE · ${g.stakeSar} SAR — ${g.title}`));
      }
      const ledger = [...get().ledger, ...entries];
      set({ ...patch, ledger } as AppState);
      const s = get();
      await Promise.all([
        ...Object.keys(patch).map((k) => bag.set(k, s[k as keyof AppState])),
        bag.set("ledger", s.ledger),
      ]);
    },

    async advanceItem(itemId, witness, now) {
      const item = get().pathItems.find((i) => i.id === itemId);
      if (!item || item.doneAt) return;
      const goal = get().goals.find((g) => g.id === item.goalId);
      if (!goal) return;
      const pathItems = get().pathItems.map((i) =>
        i.id === itemId
          ? { ...i, doneAt: now.toISOString(), doneNote: witness ?? "your tap" }
          : i,
      );
      const mine = pathItems.filter((i) => i.goalId === goal.id);
      const total = mine.reduce((s, i) => s + i.units, 0);
      const done = mine.filter((i) => i.doneAt).reduce((s, i) => s + i.units, 0);
      const pct = total > 0 ? done / total : 0;
      const achieved = pct >= 1 && !goal.achievedAt;

      const patch: Partial<AppState> = { pathItems };
      const entries = [
        entry(
          "advanced",
          `ADVANCED · ${goal.title} — ${item.title} · ${Math.round(pct * 100)}%`,
        ),
      ];
      if (achieved) {
        patch.goals = get().goals.map((g) =>
          g.id === goal.id ? { ...g, achievedAt: now.toISOString() } : g,
        );
        let timing = "";
        if (goal.deadline) {
          const dl = new Date(goal.deadline + "T12:00:00");
          const diff = Math.round((dl.getTime() - now.getTime()) / 86_400_000);
          timing = diff >= 0 ? ` · ${diff}d early` : ` · ${-diff}d late`;
        }
        entries.push(
          entry(
            "achieved",
            `ACHIEVED · ${goal.title} — ${mine.length}/${mine.length}${timing}`,
          ),
        );
      }
      const ledger = [...get().ledger, ...entries];
      set({ ...patch, ledger } as AppState);
      const s = get();
      await Promise.all([
        ...Object.keys(patch).map((k) => bag.set(k, s[k as keyof AppState])),
        bag.set("ledger", s.ledger),
      ]);
    },

    async strikeItem(itemId, now) {
      void now;
      const item = get().pathItems.find((i) => i.id === itemId);
      if (!item) return;
      const goal = get().goals.find((g) => g.id === item.goalId);
      const patch: Partial<AppState> = {
        pathItems: get().pathItems.map((i) =>
          i.id === itemId ? { ...i, doneAt: undefined, doneNote: undefined } : i,
        ),
      };
      if (goal?.achievedAt) {
        patch.goals = get().goals.map((g) =>
          g.id === goal.id ? { ...g, achievedAt: undefined } : g,
        );
      }
      const ledger = [
        ...get().ledger,
        entry("edit", `STRUCK · ${goal?.title ?? ""} — ${item.title} undone`),
      ];
      set({ ...patch, ledger } as AppState);
      const s = get();
      await Promise.all([
        ...Object.keys(patch).map((k) => bag.set(k, s[k as keyof AppState])),
        bag.set("ledger", s.ledger),
      ]);
    },

    async addPathItem(goalId, title, now) {
      void now;
      const goal = get().goals.find((g) => g.id === goalId);
      const mine = get().pathItems.filter((i) => i.goalId === goalId);
      const order = mine.length ? Math.max(...mine.map((i) => i.order)) + 1 : 0;
      await commit(
        {
          pathItems: [
            ...get().pathItems,
            { id: uid("pi-"), goalId, title, order, units: 1 },
          ],
          // more path un-achieves a finished goal
          goals: get().goals.map((g) =>
            g.id === goalId ? { ...g, achievedAt: undefined } : g,
          ),
        },
        entry("edit", `EDITED · ${goal?.title ?? goalId} — +${title}`),
      );
    },

    async removePathItem(itemId, now) {
      void now;
      const item = get().pathItems.find((i) => i.id === itemId);
      if (!item) return;
      const goal = get().goals.find((g) => g.id === item.goalId);
      await commit(
        { pathItems: get().pathItems.filter((i) => i.id !== itemId) },
        entry("edit", `EDITED · ${goal?.title ?? ""} — removed ${item.title}`),
      );
    },

    async linkCommitment(commitmentId, goalId, now) {
      void now;
      const c = get().commitments.find((x) => x.id === commitmentId);
      const g = goalId ? get().goals.find((x) => x.id === goalId) : null;
      await commit(
        {
          commitments: get().commitments.map((x) =>
            x.id === commitmentId ? { ...x, goalId: goalId ?? undefined } : x,
          ),
        },
        entry(
          "edit",
          goalId
            ? `LINKED · ${c?.title ?? commitmentId} → ${g?.title ?? goalId}`
            : `UNLINKED · ${c?.title ?? commitmentId}`,
        ),
      );
    },

    async approveCatchup(c, now) {
      if (c.kind === "dose") {
        const g = get().goals.find((x) => x.id === c.goalId);
        await commit(
          {
            goals: get().goals.map((x) =>
              x.id === c.goalId
                ? { ...x, boostUnits: c.extraPerDay, boostUntil: c.until }
                : x,
            ),
          },
          entry("edit", `DOSE · ${g?.title ?? ""} — ${c.line}`),
        );
      } else {
        const commitment = { ...c.commitment, createdAt: now.toISOString() };
        await commit(
          { commitments: [...get().commitments, commitment] },
          entry("edit", `COMMITTED · ${c.line} · catch-up`),
        );
      }
    },

    async resetAll() {
      await bag.reset();
      set({
        profile: null,
        commitments: [],
        intents: [],
        manualDone: {},
        missResolutions: {},
        debts: [],
        pledges: [],
        partnerNotes: [],
        privileges: [],
        proposalDecisions: {},
        ledger: [],
        countermoves: {},
        goals: [],
        pathItems: [],
      });
    },
  };
});

export function repoInfo() {
  return { id: bag.id, label: bag.label, cloud: bag.cloud };
}

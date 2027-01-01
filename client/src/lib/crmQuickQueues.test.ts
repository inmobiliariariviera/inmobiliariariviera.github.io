import { describe, expect, it } from "vitest";
import { getCRMQuickQueues } from "@/lib/crmQuickQueues";

const now = Date.parse("2027-01-01T12:00:00.000Z");

describe("getCRMQuickQueues", () => {
  it("separa consultas nuevas y contactos activos sin próximo paso pendiente", () => {
    const queues = getCRMQuickQueues(
      [
        { id: "new-without-task", stage: "new" },
        { id: "contacted-without-task", stage: "contacted" },
        { id: "visit-with-task", stage: "visit" },
        { id: "won-without-task", stage: "won" },
        { id: "lost-without-task", stage: "lost" },
      ],
      [
        { lead_id: "visit-with-task", status: "pending", due_at: "2027-01-02T12:00:00.000Z" },
        { lead_id: "won-without-task", status: "done", due_at: "2026-12-30T12:00:00.000Z" },
      ],
      now,
    );

    expect(queues.newLeadIds).toEqual(new Set(["new-without-task"]));
    expect(queues.noNextStepLeadIds).toEqual(new Set(["new-without-task", "contacted-without-task"]));
    expect(queues.newCount).toBe(1);
    expect(queues.noNextStepCount).toBe(2);
  });

  it("cuenta una vez cada contacto con seguimiento pendiente vencido", () => {
    const queues = getCRMQuickQueues(
      [
        { id: "lead-a", stage: "contacted" },
        { id: "lead-b", stage: "visit" },
      ],
      [
        { lead_id: "lead-a", status: "pending", due_at: "2027-01-01T10:00:00.000Z" },
        { lead_id: "lead-a", status: "pending", due_at: "2027-01-01T11:00:00.000Z" },
        { lead_id: "lead-b", status: "pending", due_at: "2027-01-01T12:00:00.000Z" },
        { lead_id: "lead-b", status: "done", due_at: "2026-12-31T10:00:00.000Z" },
        { lead_id: null, status: "pending", due_at: "2027-01-01T09:00:00.000Z" },
      ],
      now,
    );

    expect(queues.overdueLeadIds).toEqual(new Set(["lead-a"]));
    expect(queues.overdueCount).toBe(1);
  });
});

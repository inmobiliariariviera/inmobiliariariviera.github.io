export type CRMQuickFilter = "all" | "new" | "no-next-step" | "overdue";

export type CRMQueueLead = {
  id: string;
  stage: string;
};

export type CRMQueueTask = {
  lead_id: string | null;
  due_at: string;
  status: string;
};

export type CRMQuickQueues = {
  newLeadIds: Set<string>;
  noNextStepLeadIds: Set<string>;
  overdueLeadIds: Set<string>;
  newCount: number;
  noNextStepCount: number;
  overdueCount: number;
};

/** Builds actionable, deduplicated work queues for the CRM summary shortcuts. */
export function getCRMQuickQueues(
  leads: CRMQueueLead[],
  tasks: CRMQueueTask[],
  now = Date.now(),
): CRMQuickQueues {
  const newLeadIds = new Set(leads.filter((lead) => lead.stage === "new").map((lead) => lead.id));
  const pendingLeadIds = new Set(
    tasks.filter((task) => task.status === "pending" && task.lead_id).map((task) => task.lead_id as string),
  );
  const overdueLeadIds = new Set(
    tasks
      .filter((task) => task.status === "pending" && task.lead_id && Date.parse(task.due_at) < now)
      .map((task) => task.lead_id as string),
  );
  const noNextStepLeadIds = new Set(
    leads
      .filter((lead) => !["won", "lost"].includes(lead.stage) && !pendingLeadIds.has(lead.id))
      .map((lead) => lead.id),
  );

  return {
    newLeadIds,
    noNextStepLeadIds,
    overdueLeadIds,
    newCount: newLeadIds.size,
    noNextStepCount: noNextStepLeadIds.size,
    overdueCount: overdueLeadIds.size,
  };
}

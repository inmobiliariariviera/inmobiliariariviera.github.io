import { useMemo, useState, type FormEvent } from "react";
import { CalendarPlus, LayoutGrid, List, Mail, MessageCircle, Phone, Plus, Search, Tag, Trash2, UserRound } from "lucide-react";
import LeadPipeline from "@/components/real-estate/LeadPipeline";
import type { PropertyRow } from "@/lib/supabase";
import { getCRMQuickQueues, type CRMQuickFilter } from "@/lib/crmQuickQueues";

type Stage = "new" | "contacted" | "visit" | "negotiation" | "won" | "lost";
export type CRMLead = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string;
  property_id: string | null;
  stage: string;
  source: string;
  created_at: string;
  budget_max: number | string | null;
  budget_currency: "USD" | "ARS" | null;
  financing: string | null;
  urgency: string | null;
  preferred_operation: string | null;
  preferred_zone: string | null;
  priority: "high" | "normal" | "low";
  tags: string[] | null;
  assigned_to: string | null;
};
export type CRMLeadDraft = {
  name: string;
  email: string;
  phone: string;
  message: string;
  property_id: string;
  budget_max: string;
  budget_currency: "USD" | "ARS";
  financing: string;
  urgency: string;
  preferred_operation: string;
  preferred_zone: string;
  priority: "high" | "normal" | "low";
  tags: string;
};
type CRMTask = { id: string; title: string; due_at: string; status: "pending" | "done" | "cancelled"; lead_id: string | null };
type CRMTeamMember = { id: string; email: string | null; full_name: string | null; role: string };
type Props = {
  leads: CRMLead[];
  allLeads: CRMLead[];
  properties: PropertyRow[];
  team: CRMTeamMember[];
  tasks: CRMTask[];
  query: string;
  setQuery: (value: string) => void;
  draft: CRMLeadDraft;
  setDraft: (value: CRMLeadDraft) => void;
  canManageStages: boolean;
  canDeleteLeads: boolean;
  onAddLead: (event: FormEvent<HTMLFormElement>) => Promise<boolean>;
  onStageChange: (id: string, stage: string) => void;
  onAssigneeChange: (id: string, assignedTo: string | null) => void;
  onScheduleFollowUp: (lead: CRMLead) => void;
  onDeleteLead: (lead: CRMLead) => void;
};

const stages: Record<Stage, string> = {
  new: "Nuevo",
  contacted: "Contactado",
  visit: "Visita",
  negotiation: "Negociación",
  won: "Ganado",
  lost: "Perdido",
};
const stageOrder: Stage[] = ["new", "contacted", "visit", "negotiation", "won", "lost"];
const priorities = { high: "Alta", normal: "Normal", low: "Baja" } as const;
const urgencyNames: Record<string, string> = { high: "Alta", medium: "Media", low: "Baja" };
const financingNames: Record<string, string> = { cash: "Contado", mortgage: "Crédito", installments: "Cuotas", to_define: "A definir" };
const dateLabel = (value: string) => new Date(value).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
const dateTimeLabel = (value: string) => new Date(value).toLocaleString("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const phoneLink = (value: string) => value.replace(/[^\d+]/g, "");
const whatsappLink = (value: string) => `https://wa.me/${value.replace(/\D/g, "")}`;

export default function CRMWorkspace({
  leads, allLeads, properties, team, tasks, query, setQuery, draft, setDraft,
  canManageStages, canDeleteLeads, onAddLead, onStageChange, onAssigneeChange, onScheduleFollowUp, onDeleteLead,
}: Props) {
  const [view, setView] = useState<"pipeline" | "list">("pipeline");
  const [stageFilter, setStageFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [quickFilter, setQuickFilter] = useState<CRMQuickFilter>("all");
  const staff = useMemo(() => team.filter((member) => member.role !== "user"), [team]);
  const propertyById = useMemo(() => new Map(properties.map((property) => [property.id, property.title])), [properties]);
  const teamById = useMemo(() => new Map(team.map((member) => [member.id, member.full_name || member.email || "Integrante del equipo"])), [team]);
  const pendingTasksByLead = useMemo(() => {
    const map = new Map<string, CRMTask>();
    tasks.filter((task) => task.status === "pending" && task.lead_id).sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime()).forEach((task) => {
      if (task.lead_id && !map.has(task.lead_id)) map.set(task.lead_id, task);
    });
    return map;
  }, [tasks]);
  const quickQueues = useMemo(() => getCRMQuickQueues(allLeads, tasks), [allLeads, tasks]);
  const visibleLeads = useMemo(() => leads.filter((lead) =>
    (quickFilter === "all" ||
      (quickFilter === "new" && quickQueues.newLeadIds.has(lead.id)) ||
      (quickFilter === "no-next-step" && quickQueues.noNextStepLeadIds.has(lead.id)) ||
      (quickFilter === "overdue" && quickQueues.overdueLeadIds.has(lead.id))) &&
    (stageFilter === "all" || lead.stage === stageFilter) &&
    (priorityFilter === "all" || lead.priority === priorityFilter) &&
    (assigneeFilter === "all" || (assigneeFilter === "unassigned" ? !lead.assigned_to : lead.assigned_to === assigneeFilter)),
  ), [leads, stageFilter, priorityFilter, assigneeFilter, quickFilter, quickQueues]);
  const toggleQuickFilter = (filter: Exclude<CRMQuickFilter, "all">) => {
    setQuickFilter((current) => current === filter ? "all" : filter);
    setStageFilter("all");
  };
  const quickFilterLabels: Record<CRMQuickFilter, string> = {
    all: "",
    new: "Consultas nuevas",
    "no-next-step": "Activas sin próximo paso",
    overdue: "Contactos con seguimiento vencido",
  };

  const submitLead = async (event: FormEvent<HTMLFormElement>) => {
    const created = await onAddLead(event);
    if (created) setLeadFormOpen(false);
  };
  const assigneeControl = (lead: CRMLead) => canManageStages ? (
    <select
      className="crm-assignee-select"
      value={lead.assigned_to ?? ""}
      onChange={(event) => onAssigneeChange(lead.id, event.target.value || null)}
      aria-label={`Responsable de ${lead.name}`}
    >
      <option value="">Sin asignar</option>
      {lead.assigned_to && !staff.some((member) => member.id === lead.assigned_to) && <option value={lead.assigned_to}>Cuenta anterior</option>}
      {staff.map((member) => <option key={member.id} value={member.id}>{member.full_name || member.email || "Integrante del equipo"}</option>)}
    </select>
  ) : <span className="crm-assignee-name"><UserRound size={13} />{lead.assigned_to ? teamById.get(lead.assigned_to) ?? "Asignado" : "Sin asignar"}</span>;

  return <section className="admin-panel-card crm-workspace">
    <div className="admin-panel-heading crm-heading">
      <div><h2>CRM comercial</h2><p>Un solo lugar para ordenar consultas, contactar y acordar el próximo paso.</p></div>
      <div className="crm-heading-actions"><span className="admin-count-pill">{allLeads.length} contactos</span><button type="button" className="admin-primary-button" onClick={() => setLeadFormOpen((open) => !open)} aria-expanded={leadFormOpen}><Plus size={15} />{leadFormOpen ? "Cerrar alta" : "Nuevo contacto"}</button></div>
    </div>

    <div className="crm-summary-strip" aria-label="Filtros rápidos de trabajo CRM">
      <button type="button" className={quickFilter === "new" ? "is-active" : ""} aria-pressed={quickFilter === "new"} aria-label={`Filtrar ${quickQueues.newCount} consultas nuevas`} onClick={() => toggleQuickFilter("new")}><strong>{quickQueues.newCount}</strong> consultas nuevas</button>
      <button type="button" className={quickFilter === "no-next-step" ? "is-active" : ""} aria-pressed={quickFilter === "no-next-step"} aria-label={`Filtrar ${quickQueues.noNextStepCount} contactos activos sin próximo paso`} onClick={() => toggleQuickFilter("no-next-step")}><strong>{quickQueues.noNextStepCount}</strong> activas sin próximo paso</button>
      <button type="button" className={`${quickQueues.overdueCount ? "is-warning" : ""} ${quickFilter === "overdue" ? "is-active" : ""}`} aria-pressed={quickFilter === "overdue"} aria-label={`Filtrar ${quickQueues.overdueCount} contactos con seguimiento vencido`} onClick={() => toggleQuickFilter("overdue")}><strong>{quickQueues.overdueCount}</strong> contactos con seguimiento vencido</button>
    </div>

    {leadFormOpen && <form className="admin-inline-form crm-contact-form crm-contact-form-expanded" onSubmit={(event) => void submitLead(event)}>
      <strong><Plus size={15} /> Agregar consulta o contacto</strong>
      <input required minLength={2} maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nombre y apellido" />
      <input type="email" maxLength={320} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} placeholder="Correo (opcional)" />
      <input maxLength={80} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="Teléfono" />
      <input required minLength={3} maxLength={4000} value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} placeholder="Interés o nota inicial" />
      <select value={draft.property_id} onChange={(event) => setDraft({ ...draft, property_id: event.target.value })}><option value="">Sin propiedad relacionada</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}</select>
      <input type="number" min="0" step="0.01" value={draft.budget_max} onChange={(event) => setDraft({ ...draft, budget_max: event.target.value })} placeholder="Presupuesto máximo" />
      <select value={draft.budget_currency} onChange={(event) => setDraft({ ...draft, budget_currency: event.target.value as "USD" | "ARS" })}><option value="USD">USD</option><option value="ARS">ARS</option></select>
      <select value={draft.financing} onChange={(event) => setDraft({ ...draft, financing: event.target.value })}><option value="to_define">Pago a definir</option><option value="cash">Contado</option><option value="mortgage">Crédito</option><option value="installments">Cuotas</option></select>
      <select value={draft.urgency} onChange={(event) => setDraft({ ...draft, urgency: event.target.value })}><option value="high">Urgencia alta</option><option value="medium">Urgencia media</option><option value="low">Urgencia baja</option></select>
      <select value={draft.preferred_operation} onChange={(event) => setDraft({ ...draft, preferred_operation: event.target.value })}><option value="">Operación preferida</option><option value="Venta">Venta</option><option value="Alquiler">Alquiler</option><option value="Ambas">Ambas</option></select>
      <input maxLength={180} value={draft.preferred_zone} onChange={(event) => setDraft({ ...draft, preferred_zone: event.target.value })} placeholder="Zona de interés" />
      <select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as CRMLeadDraft["priority"] })}><option value="high">Prioridad alta</option><option value="normal">Prioridad normal</option><option value="low">Prioridad baja</option></select>
      <input maxLength={500} value={draft.tags} onChange={(event) => setDraft({ ...draft, tags: event.target.value })} placeholder="Etiquetas separadas por coma" />
      <button className="admin-primary-button" type="submit"><Plus size={15} />Agregar</button>
    </form>}

    <div className="crm-toolbar">
      <label className="admin-search crm-search"><Search size={15} /><input aria-label="Buscar contactos CRM" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar persona, teléfono, interés, zona o etiqueta" /></label>
      <label className="crm-filter"><span>Etapa</span><select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)} aria-label="Filtrar por etapa"><option value="all">Todas</option>{stageOrder.map((stage) => <option key={stage} value={stage}>{stages[stage]}</option>)}</select></label>
      <label className="crm-filter"><span>Prioridad</span><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filtrar por prioridad"><option value="all">Todas</option>{Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="crm-filter"><span>Responsable</span><select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)} aria-label="Filtrar por responsable"><option value="all">Todos</option><option value="unassigned">Sin asignar</option>{staff.map((member) => <option key={member.id} value={member.id}>{member.full_name || member.email || "Integrante del equipo"}</option>)}</select></label>
      <div className="crm-view-toggle" role="group" aria-label="Vista del CRM">
        <button type="button" className={view === "pipeline" ? "is-active" : ""} aria-pressed={view === "pipeline"} onClick={() => setView("pipeline")}><LayoutGrid size={15} /> Pipeline</button>
        <button type="button" className={view === "list" ? "is-active" : ""} aria-pressed={view === "list"} onClick={() => setView("list")}><List size={15} /> Lista</button>
      </div>
    </div>
    <div className="crm-results-caption"><span>{quickFilter !== "all" && <><strong>Vista:</strong> {quickFilterLabels[quickFilter]} · </>}{visibleLeads.length} de {leads.length} resultados{leads.length !== allLeads.length ? ` · ${allLeads.length} totales` : ""}</span>{(query.trim() || stageFilter !== "all" || priorityFilter !== "all" || assigneeFilter !== "all" || quickFilter !== "all") && <button type="button" onClick={() => { setQuery(""); setStageFilter("all"); setPriorityFilter("all"); setAssigneeFilter("all"); setQuickFilter("all"); }}>Limpiar filtros</button>}</div>

    {!visibleLeads.length ? <div className="admin-empty"><span className="admin-empty-icon"><Search size={20} /></span><strong>{query.trim() || stageFilter !== "all" || priorityFilter !== "all" || assigneeFilter !== "all" ? "No hay contactos con esos filtros" : "Todavía no hay contactos"}</strong><p>{query.trim() || stageFilter !== "all" || priorityFilter !== "all" || assigneeFilter !== "all" ? "Probá con otra búsqueda o quitá alguno de los filtros." : "Las consultas del sitio y los contactos del equipo aparecerán aquí."}</p></div> : view === "pipeline" ? <LeadPipeline
      leads={visibleLeads}
      stages={stages}
      canManageStages={canManageStages}
      onStageChange={onStageChange}
      propertyTitle={(propertyId) => propertyById.get(propertyId) ?? null}
      onScheduleFollowUp={(pipelineLead) => {
        const lead = visibleLeads.find((item) => item.id === pipelineLead.id);
        if (lead) onScheduleFollowUp(lead);
      }}
      assigneeName={(assignedTo) => assignedTo ? teamById.get(assignedTo) ?? "Sin asignar" : "Sin asignar"}
    /> : <div className="admin-table-wrap crm-table-wrap"><table className="admin-table crm-table"><thead><tr><th>Contacto</th><th>Interés y segmentación</th><th>Etapa</th><th>Responsable</th><th>Próximo paso</th><th>Origen · alta</th><th>Acciones</th></tr></thead><tbody>
      {visibleLeads.map((lead) => {
        const task = pendingTasksByLead.get(lead.id);
        const propertyTitle = lead.property_id ? propertyById.get(lead.property_id) : null;
        return <tr key={lead.id}>
          <td><strong>{lead.name}</strong><small className="admin-contact-details">{lead.email && <span><Mail size={12} />{lead.email}</span>}{lead.phone && <span><Phone size={12} />{lead.phone}</span>}</small>
            <div className="crm-contact-actions">{lead.phone && <><a href={`tel:${phoneLink(lead.phone)}`} aria-label={`Llamar a ${lead.name}`} title="Llamar"><Phone size={14} />Llamar</a><a href={whatsappLink(lead.phone)} target="_blank" rel="noreferrer" aria-label={`Abrir WhatsApp para ${lead.name}`} title="Abrir WhatsApp"><MessageCircle size={14} />WhatsApp</a></>}{lead.email && <a href={`mailto:${lead.email}`} aria-label={`Enviar correo a ${lead.name}`} title="Enviar correo"><Mail size={14} />Email</a>}</div>
          </td>
          <td><span className="admin-message">{lead.message}</span>{propertyTitle && <small className="admin-subline">Propiedad: {propertyTitle}</small>}{lead.preferred_operation && <small className="admin-subline">Operación: {lead.preferred_operation}</small>}{lead.preferred_zone && <small className="admin-subline">Zona: {lead.preferred_zone}</small>}{lead.budget_max != null && Number(lead.budget_max) > 0 && <small className="admin-subline">Presupuesto: {lead.budget_currency ?? "USD"} {Number(lead.budget_max).toLocaleString("es-AR")}</small>}{lead.financing && <small className="admin-subline">Pago: {financingNames[lead.financing] ?? lead.financing}</small>}{lead.urgency && <small className="admin-subline">Urgencia: {urgencyNames[lead.urgency] ?? lead.urgency}</small>}<div className="crm-tags">{(lead.tags ?? []).map((tag) => <span key={tag}><Tag size={11} />{tag}</span>)}</div></td>
          <td><select className={`status-select lead-${lead.stage}`} value={lead.stage} disabled={!canManageStages} onChange={(event) => onStageChange(lead.id, event.target.value)} aria-label={`Etapa de ${lead.name}`}>{stageOrder.map((stage) => <option key={stage} value={stage}>{stages[stage]}</option>)}</select><small className={`lead-priority-pill priority-${lead.priority}`}>Prioridad {priorities[lead.priority]}</small></td>
          <td>{assigneeControl(lead)}</td>
          <td>{task ? <span className={`crm-next-step ${new Date(task.due_at).getTime() < Date.now() ? "is-overdue" : ""}`}><CalendarPlus size={14} /><span>{task.title}<small>{dateTimeLabel(task.due_at)}</small></span></span> : <span className="crm-no-next-step">Sin tarea pendiente</span>}</td>
          <td><span>{lead.source === "website" ? "Sitio web" : lead.source === "manual" ? "Manual" : lead.source}</span><small className="admin-subline">{dateLabel(lead.created_at)}</small></td>
          <td><div className="crm-row-actions"><button type="button" className="crm-schedule-button" onClick={() => onScheduleFollowUp(lead)} title="Agendar próximo paso"><CalendarPlus size={15} /><span>Agendar</span></button>{canDeleteLeads && <button type="button" className="admin-row-delete" aria-label={`Eliminar contacto ${lead.name}`} onClick={() => onDeleteLead(lead)}><Trash2 size={15} /></button>}</div></td>
        </tr>;
      })}
    </tbody></table></div>}
  </section>;
}

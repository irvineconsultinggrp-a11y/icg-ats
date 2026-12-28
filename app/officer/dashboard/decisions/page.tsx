"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  decisionToPatch,
  fetchPipelineApplicants,
  patchApplicant,
  rowToDecision,
} from "@/lib/applicants/stages";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { TableSkeleton } from "@/components/ui/TableSkeleton";
import { SendTransactionalEmailModal } from "@/components/email/SendTransactionalEmailModal";
import { ConfirmStatusDialog } from "@/components/email/ConfirmStatusDialog";
import { RejectionEmailActions } from "@/components/email/RejectionEmailActions";
import { StatusChangeWithEmailDialog } from "@/components/email/StatusChangeWithEmailDialog";
import { DECISION_EMAIL_UI } from "@/lib/email/transactional-templates";
import { OFFICER_DETAIL_PANEL_CLASS } from "@/components/layout/DashboardMobileShell";
import { LazyEmailTemplatesModal } from "../_components/LazyEmailTemplatesModal";

// --- Icons ---

function CheckSquareIcon({ className }: { className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polyline points="9 11 12 14 22 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
      <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="m9 18 6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} className={className} aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// --- Types ---

type DecisionStatus = "pending" | "accepted" | "rejected";

type Decision = ReturnType<typeof rowToDecision>;

// --- Status config ---

const STATUS_CONFIG: Record<DecisionStatus, { label: string; bg: string; text: string; dot: string }> = {
  pending:  { label: "Pending",  bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-400" },
  accepted: { label: "Accepted", bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  rejected: { label: "Rejected", bg: "bg-red-50",   text: "text-red-700",   dot: "bg-red-400" },
};

function StatusBadge({ status }: { status: DecisionStatus }) {
  const c = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

function ScoreStars({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-[#a1a1aa] italic">—</span>;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} filled={n <= value} className={n <= value ? "text-amber-400" : "text-[#e4e4e7]"} />
      ))}
    </div>
  );
}

// --- Detail panel ---

function DetailPanel({
  decision,
  onClose,
  onUpdate,
  onAcceptClick,
  onRejectClick,
  saveError,
}: {
  decision: Decision;
  onClose: () => void;
  onUpdate: (patch: Partial<Decision>) => void;
  onAcceptClick: () => void;
  onRejectClick: () => void;
  saveError?: string;
}) {
  const [notes, setNotes] = useState(decision.notes);
  const initials = `${decision.firstName[0]}${decision.lastName[0]}`;
  const avgScore =
    decision.r1Score !== null && decision.r2Score !== null
      ? ((decision.r1Score + decision.r2Score) / 2).toFixed(1)
      : null;

  return (
    <div className={OFFICER_DETAIL_PANEL_CLASS}>
      <div className="flex items-center justify-between px-6 py-5 border-b border-[#e4e4e7]">
        <h3 className="text-base font-semibold text-[#111827]">Decision Detail</h3>
        <button type="button" onClick={onClose} className="text-[#a1a1aa] hover:text-[#374151] transition-colors" aria-label="Close">
          <XIcon />
        </button>
      </div>

      <div className="flex flex-col gap-6 p-6">
        {saveError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {saveError}
          </div>
        )}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#061c2a] flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
            {initials}
          </div>
          <div>
            <p className="text-lg font-semibold text-[#111827]">{decision.firstName} {decision.lastName}</p>
            <p className="text-sm text-[#6b7280]">{decision.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Year",  value: `Year ${decision.year}` },
            { label: "GPA",   value: decision.gpa },
            { label: "Major", value: decision.major },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-0.5 bg-[#f9fafb] rounded-lg p-3">
              <p className="text-xs text-[#a1a1aa] font-medium uppercase tracking-wide">{label}</p>
              <p className="text-sm font-semibold text-[#111827]">{value}</p>
            </div>
          ))}
        </div>

        {/* Score summary */}
        <div className="flex flex-col gap-3 bg-[#f9fafb] rounded-xl p-4">
          <p className="text-sm font-semibold text-[#374151]">Score Summary</p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6b7280]">Round 1</span>
              <ScoreStars value={decision.r1Score} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6b7280]">Round 2</span>
              <ScoreStars value={decision.r2Score} />
            </div>
            {avgScore && (
              <div className="flex items-center justify-between pt-2 border-t border-[#e4e4e7] mt-1">
                <span className="text-xs font-semibold text-[#374151]">Average</span>
                <span className="text-sm font-bold text-[#061c2a]">{avgScore} / 5</span>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-[#374151]">Officer Notes</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => onUpdate({ notes })}
            rows={4}
            placeholder="Add notes to support this decision…"
            className="w-full border border-[#e4e4e7] rounded-lg px-4 py-3 text-sm text-[#111827] placeholder-[#a1a1aa] outline-none focus:border-[#061c2a] focus:ring-2 focus:ring-[#061c2a]/10 transition resize-none"
          />
        </div>

        {decision.status === "rejected" ? (
          <RejectionEmailActions
            applicantId={decision.id}
            templateId="decision-reject"
            refreshKey={`${decision.id}-${decision.status}`}
          />
        ) : null}

        {/* Decision actions */}
        <div className="flex flex-col gap-2 pt-1">
          <p className="text-xs text-[#6b7280] font-medium">Current: <span className={`font-semibold ${STATUS_CONFIG[decision.status].text}`}>{STATUS_CONFIG[decision.status].label}</span></p>
          <button
            type="button"
            onClick={onAcceptClick}
            disabled={decision.status === "accepted"}
            className="flex items-center justify-center h-11 w-full bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Accept — Send Offer
          </button>
          <button
            type="button"
            onClick={onRejectClick}
            disabled={decision.status === "rejected"}
            className="flex items-center justify-center h-11 w-full border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Reject Applicant
          </button>
          {decision.status !== "pending" && (
            <button
              type="button"
              onClick={() => onUpdate({ status: "pending" })}
              className="flex items-center justify-center h-9 w-full border border-[#e4e4e7] text-[#6b7280] text-xs font-medium rounded-lg hover:bg-[#f9fafb] transition-colors"
            >
              Reset to Pending
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Status tabs ---

const STATUS_TABS = [
  { key: "all",      label: "All" },
  { key: "pending",  label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
] as const;

type StatusTab = (typeof STATUS_TABS)[number]["key"];

const PAGE_SIZE = 50;

// --- Main page ---

export default function DecisionsPage() {
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [acceptDialogOpen, setAcceptDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  const selected = decisions.find((d) => d.id === selectedId) ?? null;

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, activeTab]);

  const loadDecisions = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const result = await fetchPipelineApplicants("decisions", {
      search: debouncedSearch,
      decisionStatus: activeTab,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    });
    if (result.error) {
      setLoadError(result.error);
      setDecisions([]);
      setTotal(0);
    } else {
      setDecisions((result.data ?? []).map(rowToDecision));
      setTotal(result.total ?? 0);
    }
    setLoading(false);
  }, [debouncedSearch, activeTab, page]);

  useEffect(() => {
    void loadDecisions();
  }, [loadDecisions]);

  async function updateDecision(id: string, patch: Partial<Decision>): Promise<boolean> {
    const previous = decisions;
    setDecisions((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

    const apiPatch = decisionToPatch(patch);
    if (Object.keys(apiPatch).length === 0) return true;

    setSaveError("");
    const result = await patchApplicant(id, apiPatch);
    if (result.error || !result.data) {
      setDecisions(previous);
      setSaveError(result.error ?? "Failed to save.");
      return false;
    }
    setDecisions((prev) =>
      prev.map((d) => (d.id === id ? rowToDecision(result.data!) : d)),
    );
    if (patch.status !== undefined && activeTab !== "all") {
      setSelectedId(null);
      void loadDecisions();
    }
    return true;
  }

  const counts: Record<StatusTab, number> = useMemo(
    () => ({
      all: total,
      pending: decisions.filter((d) => d.status === "pending").length,
      accepted: decisions.filter((d) => d.status === "accepted").length,
      rejected: decisions.filter((d) => d.status === "rejected").length,
    }),
    [total, decisions],
  );

  const visible = decisions;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const canPrev = page > 0;
  const canNext = page + 1 < pageCount;

  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
      {/* Top bar */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-0 flex flex-col gap-4 lg:gap-6">
        <div className="flex items-center gap-1.5 text-sm text-[#6b7280]">
          <span>Recruitment</span>
          <ChevronRightIcon />
          <span className="font-medium text-[#111827]">Decisions</span>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#061c2a]">Decisions</h1>
            <p className="text-sm text-[#6b7280] mt-1">Winter 2027 · Junior Associate</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              className="flex items-center gap-2 h-9 px-3 sm:px-4 border border-[#e4e4e7] bg-white rounded-lg text-sm font-medium text-[#374151] hover:border-[#9ca3af] hover:bg-[#f9fafb] transition-colors"
            >
              <MailIcon />
              Email Templates
            </button>

            {[
              { label: "Total",    value: counts.all,      color: "text-[#111827]" },
              { label: "Pending",  value: counts.pending,  color: "text-amber-600" },
              { label: "Accepted", value: counts.accepted, color: "text-green-600" },
              { label: "Rejected", value: counts.rejected, color: "text-red-600" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex flex-col items-center bg-[#f9fafb] border border-[#e4e4e7] rounded-lg px-4 py-2.5 min-w-[72px]">
                <span className={`text-xl font-bold ${color}`}>{value}</span>
                <span className="text-xs text-[#a1a1aa] font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex items-center gap-1 border-b border-[#e4e4e7] -mb-px overflow-x-auto max-w-full">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 h-10 px-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "border-[#061c2a] text-[#061c2a]"
                    : "border-transparent text-[#6b7280] hover:text-[#374151]"
                }`}
              >
                {tab.label}
                <span className={`inline-flex items-center justify-center h-5 min-w-[20px] px-1 rounded-full text-xs font-bold ${
                  activeTab === tab.key ? "bg-[#061c2a] text-white" : "bg-[#f4f4f5] text-[#6b7280]"
                }`}>
                  {counts[tab.key]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative flex-shrink-0 w-full sm:w-[260px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicants…"
              className="h-9 w-full border border-[#d4d4d8] rounded-lg px-4 pr-10 text-sm text-[#111827] placeholder-[#a1a1aa] outline-none focus:border-[#061c2a] focus:ring-2 focus:ring-[#061c2a]/10 transition"
            />
            <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a1a1aa]" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex flex-1 min-h-0 overflow-hidden flex-col lg:flex-row">
        <div
          className={`flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-4 min-h-0 ${selectedId ? "max-lg:hidden" : ""}`}
        >
            {loading ? (
              <TableSkeleton rows={10} />
            ) : loadError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-red-600 font-medium">{loadError}</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <CheckSquareIcon className="text-[#d4d4d8] w-10 h-10 mb-3" />
              <p className="text-[#374151] font-medium">
                {total === 0 ? "No decisions yet" : "No applicants match your filters"}
              </p>
              <p className="text-sm text-[#a1a1aa] mt-1">
                {total === 0
                  ? "Applicants accepted to the BBQ Social will appear here for a final decision."
                  : "Try adjusting your filters or search."}
              </p>
            </div>
          ) : (
            <div className="border border-[#e4e4e7] rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#f9fafb] border-b border-[#e4e4e7]">
                  <tr>
                    {["Applicant", "Year / Major", "Round 1", "Round 2", "Status", ""].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-[#6b7280] uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f4f5]">
                  {visible.map((d) => {
                    const initials   = `${d.firstName[0]}${d.lastName[0]}`;
                    const isSelected = selectedId === d.id;

                    return (
                      <tr
                        key={d.id}
                        onClick={() => setSelectedId(isSelected ? null : d.id)}
                        className={`cursor-pointer transition-colors ${isSelected ? "bg-[#061c2a]/5" : "bg-white hover:bg-[#f9fafb]"}`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#061c2a] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                              {initials}
                            </div>
                            <div>
                              <p className="font-semibold text-[#111827]">{d.firstName} {d.lastName}</p>
                              <p className="text-xs text-[#6b7280]">{d.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-[#374151] font-medium">Year {d.year}</p>
                          <p className="text-xs text-[#6b7280] mt-0.5 max-w-[160px] truncate">{d.major}</p>
                        </td>
                        <td className="px-5 py-4">
                          <ScoreStars value={d.r1Score} />
                        </td>
                        <td className="px-5 py-4">
                          <ScoreStars value={d.r2Score} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={d.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateDecision(d.id, { status: "accepted" });
                              }}
                              disabled={d.status === "accepted"}
                              className="h-7 px-3 bg-green-50 text-green-700 text-xs font-medium rounded-lg border border-green-200 hover:bg-green-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(d.id);
                                setRejectDialogOpen(true);
                              }}
                              disabled={d.status === "rejected"}
                              className="h-7 px-3 bg-red-50 text-red-600 text-xs font-medium rounded-lg border border-red-200 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !loadError && total > PAGE_SIZE && (
            <div className="flex items-center justify-between mt-4 px-1">
              <p className="text-sm text-[#6b7280]">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPrev}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-9 px-4 border border-[#e4e4e7] rounded-lg text-sm font-medium text-[#374151] disabled:opacity-40 hover:border-[#061c2a] transition-colors"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!canNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-9 px-4 border border-[#e4e4e7] rounded-lg text-sm font-medium text-[#374151] disabled:opacity-40 hover:border-[#061c2a] transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {selected && (
          <DetailPanel
            decision={selected}
            onClose={() => setSelectedId(null)}
            onUpdate={(patch) => void updateDecision(selected.id, patch)}
            onAcceptClick={() => setAcceptDialogOpen(true)}
            onRejectClick={() => setRejectDialogOpen(true)}
            saveError={saveError}
          />
        )}
      </div>

      {selected && (
        <>
          <StatusChangeWithEmailDialog
            open={acceptDialogOpen}
            onClose={() => setAcceptDialogOpen(false)}
            applicantId={selected.id}
            templateId="decision-accept"
            actionLabel="Accept and send offer"
            onConfirmStatus={async () => {
              const ok = await updateDecision(selected.id, { status: "accepted" });
              if (!ok) throw new Error("Could not update status.");
            }}
          />
          <ConfirmStatusDialog
            open={rejectDialogOpen}
            onClose={() => setRejectDialogOpen(false)}
            title="Reject applicant?"
            description="This marks the final decision as rejected. Send the rejection email from the detail panel when you are ready."
            confirmLabel="Mark as rejected"
            onConfirm={async () => {
              const ok = await updateDecision(selected.id, { status: "rejected" });
              if (!ok) throw new Error("Could not update status.");
            }}
          />
        </>
      )}

      <LazyEmailTemplatesModal
        isOpen={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        templates={DECISION_EMAIL_UI}
        title="Decision Email Templates"
      />
    </main>
  );
}

"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { fileDamageReport, setDamageReportStatus } from "@/app/actions/damage";
import { DAMAGE_PRESETS } from "@/lib/damagePricing";
import { formatCents } from "@/lib/format";
import Card, { Badge } from "@/components/ui/Card";
import { Input, Textarea, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import type { DamageReport } from "@/lib/supabase/types";

function ReportActions({
  report,
  bookingId,
  isRenter,
}: {
  report: DamageReport;
  bookingId: string;
  isRenter: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function update(status: "disputed" | "resolved") {
    setError(null);
    startTransition(async () => {
      try {
        await setDamageReportStatus(report.id, bookingId, status);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {isRenter && report.status === "reported" && (
          <Button variant="secondary" size="sm" disabled={isPending} onClick={() => update("disputed")}>
            Dispute
          </Button>
        )}
        {report.status !== "resolved" && (
          <Button variant="secondary" size="sm" disabled={isPending} onClick={() => update("resolved")}>
            Mark resolved
          </Button>
        )}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

function NewReportForm({ bookingId }: { bookingId: string }) {
  const fileReportForBooking = fileDamageReport.bind(null, bookingId);
  const [state, action, pending] = useActionState(fileReportForBooking, undefined);
  const [preset, setPreset] = useState<string>(DAMAGE_PRESETS[0].label);

  const selectedPreset = DAMAGE_PRESETS.find((p) => p.label === preset);
  const showCustomCost = !selectedPreset || selectedPreset.costDollars === null;

  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="issue" className="block text-sm font-medium text-gray-700 mb-1.5">
          Issue
        </label>
        <select
          id="issue"
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
        >
          {DAMAGE_PRESETS.map((p) => (
            <option key={p.label} value={p.label}>
              {p.label}
              {p.costDollars != null ? ` — $${p.costDollars} (suggested)` : ""}
            </option>
          ))}
        </select>
      </div>
      <Textarea
        id="description"
        name="description"
        label="What happened?"
        rows={2}
        required
        placeholder="e.g. Rear tire was flat at drop-off, wasn't like that at pickup."
      />
      <Input
        id="estimatedCost"
        name="estimatedCost"
        label="Estimated cost (USD)"
        type="number"
        min="0"
        step="0.5"
        defaultValue={
          showCustomCost ? "" : selectedPreset?.costDollars?.toString()
        }
        placeholder={showCustomCost ? "Enter an amount" : undefined}
      />
      <Input id="photo" name="photo" label="Photo (optional)" type="file" accept="image/*" />
      {state?.error && <FieldError>{state.error}</FieldError>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Filing report..." : "File report"}
      </Button>
    </form>
  );
}

export default function DamageReportSection({
  bookingId,
  reports,
  isOwner,
  isRenter,
}: {
  bookingId: string;
  reports: DamageReport[];
  isOwner: boolean;
  isRenter: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-medium text-gray-900">Condition &amp; damage reports</h2>
        <Link href="/policy" className="text-xs text-teal-700 hover:underline">
          Cost guide
        </Link>
      </div>

      {reports.length === 0 ? (
        <p className="text-sm text-gray-500 mb-4">No issues reported for this rental.</p>
      ) : (
        <div className="flex flex-col gap-3 mb-5">
          {reports.map((report) => (
            <div key={report.id} className="border border-gray-200 rounded-lg p-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-900">{report.description}</p>
                  {report.estimated_cost_cents != null && (
                    <p className="text-sm text-gray-600 mt-1">
                      Estimated cost: {formatCents(report.estimated_cost_cents)}
                    </p>
                  )}
                  {report.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={report.photo_url}
                      alt="Reported damage"
                      className="mt-2 h-24 w-24 object-cover rounded-md"
                    />
                  )}
                  <div className="mt-2">
                    <Badge tone={report.status === "disputed" ? "red" : report.status === "resolved" ? "teal" : "amber"}>
                      {report.status}
                    </Badge>
                  </div>
                </div>
                <ReportActions report={report} bookingId={bookingId} isRenter={isRenter} />
              </div>
            </div>
          ))}
        </div>
      )}

      {isOwner && (
        <>
          <h3 className="text-sm font-medium text-gray-700 mb-3">Report an issue</h3>
          <NewReportForm bookingId={bookingId} />
        </>
      )}
    </Card>
  );
}

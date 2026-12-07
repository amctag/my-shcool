"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import {
  appreciationForAverage,
  appreciationIssues,
  buildAppreciationDistribution,
  exampleForScale,
  formatScale,
  formatThreshold,
  sortLevels,
  upperBound,
  validateAppreciation,
} from "@/features/school/appreciation";
import {
  useCopyGradeFormAppreciationMutation,
  useGetGradeFormAppreciationQuery,
  useGetGradeFormAppreciationSourcesQuery,
  useSaveGradeFormAppreciationMutation,
} from "@/features/school/api/gradeFormsApi";
import type {
  AppreciationLevel,
  DashboardGradeForm,
} from "@/features/school/types";

const DISTRIBUTION_COLORS = [
  "#f1612d",
  "#e08a4f",
  "#d4a84b",
  "#a3a85a",
  "#7a9a7a",
  "#5f9a8f",
  "#5f8fa8",
  "#7d7aa8",
  "#a06f9a",
  "#b06f7f",
];

function sameLevels(a: AppreciationLevel[], b: AppreciationLevel[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return a.every(
    (level, index) =>
      Number(level.min) === Number(b[index].min) && level.label === b[index].label,
  );
}

function StatusPill({
  tone,
  children,
}: {
  tone: "success" | "warning" | "muted";
  children: ReactNode;
}) {
  const styles =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-border bg-primary-soft/50 text-muted";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}
    >
      {children}
    </span>
  );
}

export function GradeFormAppreciationDrawer({
  form,
  onClose,
}: {
  form: DashboardGradeForm;
  onClose: () => void;
}) {
  const { data, error, isLoading } = useGetGradeFormAppreciationQuery(form.id);
  const sourcesQuery = useGetGradeFormAppreciationSourcesQuery(form.id);
  const [save, saveState] = useSaveGradeFormAppreciationMutation();
  const [copy, copyState] = useCopyGradeFormAppreciationMutation();

  const [enabled, setEnabled] = useState(false);
  const [levels, setLevels] = useState<AppreciationLevel[]>([]);
  const [baseline, setBaseline] = useState<{
    enabled: boolean;
    levels: AppreciationLevel[];
  }>({ enabled: false, levels: [] });
  const [preview, setPreview] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState<string | null>(null);
  const [scaleReviewConfirmed, setScaleReviewConfirmed] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const initialized = useRef<number | null>(null);

  const scale = Number(data?.averageScale ?? form.average) > 0
    ? Number(data?.averageScale ?? form.average)
    : 0;

  useEffect(() => {
    if (!data || initialized.current === data.gradeFormId) {
      return;
    }
    initialized.current = data.gradeFormId;
    const sorted = sortLevels(data.levels);
    setEnabled(data.enabled);
    setLevels(sorted);
    setBaseline({ enabled: data.enabled, levels: sorted });
    setPreview(0);
  }, [data]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const sorted = useMemo(() => sortLevels(levels), [levels]);
  const issues = useMemo(
    () => appreciationIssues(sorted, scale, enabled),
    [sorted, scale, enabled],
  );
  const validation = validateAppreciation(sorted, scale, enabled);
  const dirty = data != null
    && (enabled !== baseline.enabled || !sameLevels(sorted, baseline.levels));
  const distribution = buildAppreciationDistribution(sorted, scale);
  const previewValue = Math.min(scale, Math.max(0, preview));
  const previewLabel = enabled
    ? appreciationForAverage(sorted, previewValue)
    : null;
  const example = exampleForScale(scale);
  const sources = sourcesQuery.data?.items.filter((item) => item.hasConfig) ?? [];
  const busy = saveState.isLoading || copyState.isLoading;

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  function requestClose() {
    if (!dirty || window.confirm("Discard unsaved appreciation changes?")) {
      onClose();
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }
      if (!dirty || window.confirm("Discard unsaved appreciation changes?")) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dirty, onClose]);

  function issueFor(index: number, field: "min" | "label"): string | null {
    return issues.find((issue) => issue.index === index && issue.field === field)?.message ?? null;
  }

  function updateLevel(index: number, change: Partial<AppreciationLevel>) {
    setLevels((current) =>
      sortLevels(
        current.map((level, position) =>
          position === index ? { ...level, ...change } : level,
        ),
      ),
    );
    setMessage(null);
    setNotice(null);
  }

  function addLevel() {
    setLevels((current) => {
      const last = current[current.length - 1];
      const nextMin = last == null
        ? 0
        : Math.min(scale > 0 ? scale : last.min + 1, Number((last.min + 1).toFixed(2)));
      return sortLevels([...current, { min: nextMin, label: "" }]);
    });
    setMessage(null);
    setNotice(null);
  }

  function removeLevel(index: number) {
    setLevels((current) => current.filter((_, position) => position !== index));
    setMessage(null);
    setNotice(null);
  }

  function loadExample() {
    if (!example) {
      return;
    }
    if (
      (dirty || levels.length > 0) &&
      !window.confirm("Replace the current levels with the 20-point example?")
    ) {
      return;
    }
    setEnabled(true);
    setLevels(sortLevels(example));
    setMessage(null);
    setNotice("Example loaded. Review the values, then save.");
    setReviewNote(null);
    setScaleReviewConfirmed(false);
  }

  async function handleCopy() {
    if (!sourceId) {
      setMessage("Choose a Grade Form to copy from.");
      return;
    }
    const source = sources.find((item) => item.id === Number(sourceId));
    if (!source) {
      setMessage("The selected Grade Form is no longer available.");
      return;
    }
    if (
      (dirty || levels.length > 0) &&
      !window.confirm(
        `Replace the current appreciation levels with the values from “${source.title}”? You can review them before saving.`,
      )
    ) {
      return;
    }
    setMessage(null);
    setNotice(null);
    setReviewNote(null);
    setScaleReviewConfirmed(false);
    try {
      const copied = await copy({
        id: form.id,
        body: { sourceGradeFormId: source.id },
      }).unwrap();
      setEnabled(copied.enabled);
      setLevels(sortLevels(copied.levels));
      setMessage(null);
      setNotice(
        `Copied from “${copied.source.title}” (${copied.source.yearTitle}) for review. Nothing is saved until you press Save settings.`,
      );
      setReviewNote(
        copied.scaleChanged
          ? `The source uses a 0–${formatScale(copied.source.averageScale)} scale and this form uses 0–${formatScale(scale)}. Thresholds were copied exactly, never rescaled; review every level before saving.`
          : null,
      );
      if (copied.levels.length === 0) {
        setPreview(0);
      }
    } catch (caught) {
      setMessage(getApiErrorMessage(caught, "Could not copy appreciation settings"));
    }
  }

  async function handleSave() {
    setNotice(null);
    if (reviewNote && !scaleReviewConfirmed) {
      setMessage("Confirm that you reviewed the copied thresholds against this form’s scale.");
      return;
    }
    if (validation) {
      setMessage(validation);
      return;
    }
    setMessage(null);
    try {
      await save({
        id: form.id,
        body: { enabled, levels: sorted },
      }).unwrap();
      initialized.current = null;
      onClose();
    } catch (caught) {
      setMessage(getApiErrorMessage(caught, "Could not save appreciation settings"));
    }
  }

  const statusTone: "success" | "warning" | "muted" = !data || !data.hasConfig
    ? "muted"
    : !data.valid
      ? "warning"
      : data.enabled
        ? "success"
        : "muted";
  const statusText = !data
    ? "Loading"
    : !data.hasConfig
      ? "Not configured"
      : !data.valid
        ? "Review needed"
        : data.enabled
          ? "Active"
          : "Disabled";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close appreciation settings"
        className="absolute inset-0 cursor-pointer bg-black/40"
        onClick={requestClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="appreciation-title"
        className="relative z-10 flex h-full w-full max-w-3xl flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden
              className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
            >
              <Award className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Appreciation settings
              </p>
              <h2 id="appreciation-title" className="mt-1 truncate text-xl font-semibold text-foreground">
                {form.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {form.yearTitle} · Scale 0–{formatScale(scale)} ·{" "}
                {form.classNames.length > 0
                  ? form.classNames.join(", ")
                  : "No classes assigned"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusPill tone={statusTone}>{statusText}</StatusPill>
            <button
              type="button"
              aria-label="Close"
              onClick={requestClose}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-primary-soft hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <p className="text-sm text-muted">Loading settings…</p>
          ) : error ? (
            <p role="alert" className="text-sm text-red-600">
              {getApiErrorMessage(error, "Could not load appreciation settings")}
            </p>
          ) : (
            <>
              {data && !data.valid ? (
                <div
                  role="alert"
                  className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Review needed</p>
                    <p className="mt-1">
                      {data.validationError ??
                        "The saved levels no longer fit this Grade Form’s average scale."}{" "}
                      Grade cards ignore the saved configuration until it is corrected and saved;
                      letter-grade forms keep showing their letter average.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-border p-4 sm:col-span-1">
                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      Custom appreciation
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      Calculated from this form’s average.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(event) => {
                      setEnabled(event.target.checked);
                      setMessage(null);
                      setNotice(null);
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                  />
                </label>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Average scale
                  </p>
                  <p className="mt-1 text-lg font-semibold text-foreground">0–{formatScale(scale)}</p>
                  <p className="mt-1 text-xs text-muted">Set by the Grade Form.</p>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Levels
                  </p>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {sorted.length} {sorted.length === 1 ? "level" : "levels"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {enabled ? "Calculated on every grade card." : "Kept but not calculated."}
                  </p>
                </div>
              </div>

              <section className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-foreground">Copy from another form</h3>
                    <p className="mt-1 text-sm text-muted">
                      Same school, including previous years. Values are copied, never linked, and
                      thresholds are never rescaled.
                    </p>
                  </div>
                  <StatusPill tone="muted">{sources.length} available</StatusPill>
                </div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <select
                    aria-label="Copy appreciation from"
                    value={sourceId}
                    onChange={(event) => setSourceId(event.target.value)}
                    disabled={sourcesQuery.isLoading || sources.length === 0}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-white px-3 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {sourcesQuery.isLoading
                        ? "Loading forms…"
                        : sources.length === 0
                          ? "No other configured forms"
                          : "Choose a Grade Form"}
                    </option>
                    {sources.map((source) => (
                      <option key={source.id} value={source.id}>
                        {source.yearTitle} — {source.title} (0–{formatScale(source.averageScale)}, {source.levelCount} levels
                        {source.enabled ? "" : ", disabled"})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    disabled={!sourceId || busy}
                    className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Copy aria-hidden className="h-4 w-4" />
                    {copyState.isLoading ? "Copying…" : "Copy for review"}
                  </button>
                </div>
                {sourcesQuery.error ? (
                  <p role="alert" className="mt-2 text-sm text-red-600">
                    {getApiErrorMessage(sourcesQuery.error, "Could not load copy sources")}
                  </p>
                ) : null}
              </section>

              <section>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">Levels</h3>
                    <p className="text-sm text-muted">
                      Enter only the minimum and the label. The maximum is the next threshold, or
                      the form scale for the last level.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {example ? (
                      <button
                        type="button"
                        onClick={loadExample}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-primary-soft"
                      >
                        <Sparkles aria-hidden className="h-4 w-4" />
                        Load example
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={addLevel}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-primary-soft"
                    >
                      <Plus aria-hidden className="h-4 w-4" />
                      Add level
                    </button>
                  </div>
                </div>

                {sorted.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center">
                    <p className="text-sm font-medium text-foreground">No levels yet</p>
                    <p className="mt-1 text-sm text-muted">
                      Add a level{example ? " or load the reviewed 20-point example." : "."}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-primary-soft/40 text-left text-xs uppercase tracking-wide text-muted">
                          <th className="px-3 py-3">#</th>
                          <th className="px-3 py-3">From</th>
                          <th className="px-3 py-3">To</th>
                          <th className="px-3 py-3">Appreciation</th>
                          <th className="px-3 py-3">
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((level, index) => {
                          const minIssue = issueFor(index, "min");
                          const labelIssue = issueFor(index, "label");
                          const last = index === sorted.length - 1;
                          return (
                            <tr key={index} className="border-b border-stone-100 last:border-0">
                              <td className="px-3 py-2 text-xs font-semibold text-muted">{index + 1}</td>
                              <td className="px-3 py-2 align-top">
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min="0"
                                  max={scale}
                                  step="0.01"
                                  aria-label={`Minimum for level ${index + 1}`}
                                  aria-invalid={minIssue ? true : undefined}
                                  value={Number.isFinite(level.min) ? level.min : ""}
                                  onChange={(event) =>
                                    updateLevel(index, { min: Number(event.target.value) })
                                  }
                                  className={`h-10 w-24 rounded-lg border px-2 text-sm ${
                                    minIssue ? "border-red-400 bg-red-50" : "border-border"
                                  }`}
                                />
                                {minIssue ? (
                                  <p className="mt-1 max-w-36 text-xs text-red-600">{minIssue}</p>
                                ) : null}
                              </td>
                              <td className="px-3 py-2 align-top text-sm text-muted">
                                <span className="inline-flex h-10 items-center">
                                  {last
                                    ? formatThreshold(scale)
                                    : formatThreshold(upperBound(sorted, index, scale))}
                                </span>
                                <span className="block text-[11px] text-muted">
                                  {last ? "scale maximum" : "next threshold − 0.01"}
                                </span>
                              </td>
                              <td className="px-3 py-2 align-top">
                                <input
                                  value={level.label}
                                  maxLength={100}
                                  dir="auto"
                                  aria-label={`Appreciation label for level ${index + 1}`}
                                  aria-invalid={labelIssue ? true : undefined}
                                  onChange={(event) =>
                                    updateLevel(index, { label: event.target.value })
                                  }
                                  placeholder="e.g. ممتاز"
                                  className={`h-10 w-full min-w-40 rounded-lg border px-2 text-sm ${
                                    labelIssue ? "border-red-400 bg-red-50" : "border-border"
                                  }`}
                                />
                                {labelIssue ? (
                                  <p className="mt-1 text-xs text-red-600">{labelIssue}</p>
                                ) : null}
                              </td>
                              <td className="px-3 py-2 align-top">
                                <button
                                  type="button"
                                  aria-label={`Remove level ${index + 1}`}
                                  onClick={() => removeLevel(index)}
                                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 aria-hidden className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">Distribution</h3>
                    <p className="mt-1 text-sm text-muted">
                      Every value from 0 to {formatScale(scale)} belongs to exactly one level.
                    </p>
                  </div>
                  <StatusPill tone={validation ? "warning" : "success"}>
                    {validation ? (
                      <>
                        <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
                        Needs review
                      </>
                    ) : (
                      <>
                        <Check aria-hidden className="h-3.5 w-3.5" />
                        {enabled ? "Ready to save" : "Valid levels"}
                      </>
                    )}
                  </StatusPill>
                </div>
                {distribution.length > 0 ? (
                  <>
                    <div
                      role="img"
                      aria-label="Appreciation distribution across the average scale"
                      className="mt-4 flex h-6 overflow-hidden rounded-full bg-stone-100"
                    >
                      {distribution.map((segment) => (
                        <div
                          key={segment.index}
                          title={`${formatThreshold(segment.from)}–${formatThreshold(segment.to)}: ${segment.level.label || "No label"}`}
                          style={{
                            width: `${segment.widthPercent}%`,
                            backgroundColor:
                              DISTRIBUTION_COLORS[segment.index % DISTRIBUTION_COLORS.length],
                          }}
                        />
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      {distribution.map((segment) => (
                        <span key={segment.index} className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                DISTRIBUTION_COLORS[segment.index % DISTRIBUTION_COLORS.length],
                            }}
                          />
                          {segment.level.label || "No label"} ({formatThreshold(segment.from)}–
                          {formatThreshold(segment.to)})
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-muted">Add levels to see the distribution.</p>
                )}
              </section>

              <section className="rounded-xl border border-border p-4">
                <h3 className="font-semibold text-foreground">Live preview</h3>
                <p className="mt-1 text-sm text-muted">
                  A fictional average, calculated with the same rule as every grade card.
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max={scale || 20}
                    step="0.01"
                    value={previewValue}
                    aria-label="Preview average"
                    onChange={(event) => setPreview(Number(event.target.value))}
                    className="min-w-0 flex-1 accent-primary"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max={scale}
                    step="0.01"
                    value={previewValue}
                    aria-label="Preview average value"
                    onChange={(event) => setPreview(Number(event.target.value))}
                    className="h-10 w-24 rounded-lg border border-border px-2 text-sm"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-primary-soft/50 px-4 py-3">
                  <span className="text-sm text-muted">
                    Average <span className="font-semibold text-foreground">{formatThreshold(previewValue)}</span>
                  </span>
                  <span aria-hidden className="text-muted">→</span>
                  <span className="text-lg font-semibold text-primary">
                    {!enabled
                      ? "Custom appreciation is disabled"
                      : previewLabel ?? "No matching appreciation"}
                  </span>
                </div>
              </section>

              {reviewNote ? (
                <div
                  role="status"
                  className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p>{reviewNote}</p>
                    <label className="mt-3 flex cursor-pointer items-start gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={scaleReviewConfirmed}
                        onChange={(event) => setScaleReviewConfirmed(event.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-primary"
                      />
                      I reviewed every threshold against the 0–{formatScale(scale)} scale.
                    </label>
                  </div>
                </div>
              ) : null}
              {notice ? (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  {notice}
                </p>
              ) : null}
              {message ? (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </p>
              ) : null}
            </>
          )}
        </div>

        <footer className="border-t border-stone-100 px-6 py-4">
          {validation && (dirty || enabled) ? (
            <p className="mb-3 text-sm text-red-600">{validation}</p>
          ) : null}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={requestClose}
              className="h-11 flex-1 cursor-pointer rounded-xl border border-border font-medium hover:bg-primary-soft"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={
                busy ||
                isLoading ||
                Boolean(error) ||
                (reviewNote != null && !scaleReviewConfirmed)
              }
              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-medium text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saveState.isLoading ? "Saving…" : "Save settings"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

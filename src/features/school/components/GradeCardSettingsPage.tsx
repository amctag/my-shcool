"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Printer, RotateCcw, Save } from "lucide-react";
import { ConfirmWarningDialog } from "@/components/dashboard/ConfirmWarningDialog";
import { FilterSelect } from "@/components/dashboard/FilterSelect";
import { LoadingDots } from "@/components/dashboard/TableLoading";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/getApiErrorMessage";
import { selectAuthReady } from "@/features/auth/authSlice";
import {
  useCopyGradeCardSettingsMutation,
  useGetGradeCardSettingsQuery,
  useSaveGradeCardSettingsMutation,
} from "@/features/school/api/gradeCardSettingsApi";
import { useGetSchoolSettingsQuery } from "@/features/school/api/schoolSettingsApi";
import { useGetYearsQuery } from "@/features/school/api/sectionsApi";
import { useUploadDashboardMediaMutation } from "@/features/school/api/uploadsApi";
import {
  buildPreviewGradeCard,
  defaultDraft,
  draftFromPresentation,
  draftToBody,
  draftToPresentation,
  isDraftDirty,
  resolveCardLayout,
  safeImageUrl,
  validateDraft,
  type GradeCardSettingsDraft,
} from "@/features/school/gradeCardSettings";
import { selectSelectedYearId } from "@/features/school/schoolYearSlice";
import { useAppSelector } from "@/store/hooks";
import {
  AppearanceTab,
  FooterTab,
  HeaderTab,
  LabelsTab,
  LayoutTab,
  SETTINGS_TABS,
  VisibilityTab,
  type SettingsTab,
} from "./GradeCardSettingsFields";
import { GradeCardDocument } from "./OpenGradeTable";
import "./grade-card-document.css";
import "./grade-card-settings.css";

type Notice = { tone: "success" | "error"; text: string } | null;
type PendingAction =
  | { kind: "switchYear"; yearId: number }
  | { kind: "reset" }
  | { kind: "copy" }
  | null;

const buttonClass =
  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium text-foreground hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50";

export function GradeCardSettingsPage() {
  const authReady = useAppSelector(selectAuthReady);
  const globalYearId = useAppSelector(selectSelectedYearId);
  const { data: years = [], isLoading: yearsLoading } = useGetYearsQuery(undefined, {
    skip: !authReady,
  });
  const { data: schoolSettings } = useGetSchoolSettingsQuery(undefined, {
    skip: !authReady,
  });
  const [yearId, setYearId] = useState<number | null>(null);

  // Start on the year selected elsewhere in the dashboard, else the current year.
  useEffect(() => {
    if (yearId != null || years.length === 0) return;
    const initial =
      years.find((year) => year.id === globalYearId) ??
      years.find((year) => year.isCurrent) ??
      years[0];
    setYearId(initial.id);
  }, [globalYearId, yearId, years]);

  const { data, isFetching, isError, error, refetch } = useGetGradeCardSettingsQuery(
    yearId ?? 0,
    { skip: !authReady || yearId == null, refetchOnMountOrArgChange: true },
  );
  const [saveSettings, saveState] = useSaveGradeCardSettingsMutation();
  const [copySettings, copyState] = useCopyGradeCardSettingsMutation();
  const [uploadMedia, uploadState] = useUploadDashboardMediaMutation();

  const [draft, setDraft] = useState<GradeCardSettingsDraft | null>(null);
  const [baseline, setBaseline] = useState<GradeCardSettingsDraft | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [tab, setTab] = useState<SettingsTab>("header");
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [copySource, setCopySource] = useState<number | null>(null);
  const [copyOverwrite, setCopyOverwrite] = useState(false);
  const [previewDirection, setPreviewDirection] = useState<"rtl" | "ltr">("rtl");
  const [previewFormat, setPreviewFormat] = useState<"grade_on_top" | "course_on_top">(
    "grade_on_top",
  );

  // Load the server state into the form once per year/version.
  useEffect(() => {
    if (!data || data.year.id !== yearId) return;
    const version = `${data.year.id}:${data.updatedAt ?? "default"}`;
    if (loadedFor === version) return;
    const next = draftFromPresentation(data.settings);
    setDraft(next);
    setBaseline(next);
    setLoadedFor(version);
    setServerErrors({});
  }, [data, loadedFor, yearId]);

  const dirty = draft != null && isDraftDirty(draft, baseline);
  const clientErrors = useMemo(() => (draft ? validateDraft(draft) : {}), [draft]);
  const errors = { ...serverErrors, ...clientErrors };
  const hasErrors = Object.keys(clientErrors).length > 0;

  // Leaving the page (reload, close, external link) with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    // In-app links: ask before navigating away from unsaved changes.
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest?.("a[href]");
      if (!anchor || anchor.getAttribute("target") === "_blank") return;
      if (!window.confirm("You have unsaved grade card settings. Leave without saving?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const update = useCallback(
    (change: (current: GradeCardSettingsDraft) => GradeCardSettingsDraft) => {
      setDraft((current) => (current ? change(current) : current));
      setNotice(null);
    },
    [],
  );

  const yearTitle = data?.year.title ?? years.find((year) => year.id === yearId)?.title ?? "";
  const previewSettings = useMemo(
    () => (draft && yearId ? draftToPresentation(draft, yearId) : null),
    [draft, yearId],
  );
  // Same resolution as real cards: saved override, else the (sample) form.
  const previewLayout = resolveCardLayout(previewSettings, {
    direction: previewDirection,
    tableFormat: previewFormat,
  });
  const previewCard = useMemo(
    () =>
      previewSettings
        ? buildPreviewGradeCard({
            settings: previewSettings,
            direction: previewDirection,
            tableFormat: previewFormat,
            yearTitle,
          })
        : null,
    [previewDirection, previewFormat, previewSettings, yearTitle],
  );

  function switchYear(next: number) {
    if (next === yearId) return;
    if (dirty) {
      setPending({ kind: "switchYear", yearId: next });
      return;
    }
    applyYear(next);
  }

  function applyYear(next: number) {
    setYearId(next);
    setDraft(null);
    setBaseline(null);
    setLoadedFor(null);
    setNotice(null);
    setServerErrors({});
  }

  async function save() {
    if (!draft || yearId == null || hasErrors) return;
    setServerErrors({});
    try {
      const saved = await saveSettings({ yearId, body: draftToBody(draft) }).unwrap();
      const next = draftFromPresentation(saved.settings);
      setDraft(next);
      setBaseline(next);
      setLoadedFor(`${saved.year.id}:${saved.updatedAt ?? "default"}`);
      setNotice({ tone: "success", text: `Grade card settings saved for ${saved.year.title}.` });
    } catch (caught) {
      setServerErrors(getApiFieldErrors(caught));
      setNotice({ tone: "error", text: getApiErrorMessage(caught, "Could not save the settings") });
    }
  }

  async function uploadLogo(file: File) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setServerErrors((current) => ({
        ...current,
        logoUrl: "Logo must be PNG, JPG or WebP and no larger than 5 MB.",
      }));
      return;
    }
    try {
      const result = await uploadMedia({ file, kind: "image" }).unwrap();
      update((current) => ({ ...current, header: { ...current.header, logoUrl: result.url } }));
      setServerErrors((current) => {
        const next = { ...current };
        delete next.logoUrl;
        return next;
      });
    } catch (caught) {
      setServerErrors((current) => ({
        ...current,
        logoUrl: getApiErrorMessage(caught, "Could not upload the logo"),
      }));
    }
  }

  const copyCandidates = (data?.years ?? []).filter(
    (year) => year.hasSettings && year.id !== yearId,
  );

  async function runCopy() {
    if (yearId == null || copySource == null) return;
    try {
      const copied = await copySettings({
        sourceYearId: copySource,
        targetYearId: yearId,
        overwrite: data?.saved ? copyOverwrite : false,
      }).unwrap();
      const next = draftFromPresentation(copied.settings);
      setDraft(next);
      setBaseline(next);
      setLoadedFor(`${copied.year.id}:${copied.updatedAt ?? "default"}`);
      setPending(null);
      const source = copyCandidates.find((year) => year.id === copySource);
      setNotice({
        tone: "success",
        text: `Settings copied from ${source?.title ?? "the selected year"} to ${copied.year.title}.`,
      });
    } catch (caught) {
      setNotice({ tone: "error", text: getApiErrorMessage(caught, "Could not copy the settings") });
      setPending(null);
    }
  }

  function printPreview() {
    document.body.classList.add("gc-printing-preview");
    const cleanup = () => {
      document.body.classList.remove("gc-printing-preview");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  if (!authReady || yearsLoading || (yearId != null && !draft && !isError)) {
    return <LoadingDots label="Loading grade card settings" />;
  }
  if (years.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-white p-6 text-sm text-muted">
        Create an academic year first.
      </p>
    );
  }
  if (isError || !draft || !data) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6">
        <p className="text-sm text-red-600" role="alert">
          {getApiErrorMessage(error, "Could not load grade card settings")}
        </p>
        <button type="button" className={`${buttonClass} mt-4`} onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const status = dirty
    ? { text: "Unsaved changes", className: "bg-amber-100 text-amber-800" }
    : data.saved
      ? { text: "Saved", className: "bg-emerald-100 text-emerald-800" }
      : { text: "Not saved yet — using defaults", className: "bg-zinc-100 text-zinc-700" };
  const busy = saveState.isLoading || copyState.isLoading;
  const absenceAvailable = schoolSettings?.attendanceMode !== "teacher_course";
  const profileLogo = safeImageUrl(data.schoolProfile.logo);

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-56">
            <FilterSelect
              label="Academic year"
              value={yearId}
              disabled={busy || isFetching}
              options={years.map((year) => ({
                value: year.id,
                label: year.isCurrent ? `${year.title} (current)` : year.title,
              }))}
              onChange={switchYear}
            />
          </div>
          <div className="pb-1">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
              role="status"
            >
              {status.text}
            </span>
            <p className="mt-1 text-xs text-muted">
              {data.schoolProfile.name} · settings apply to {data.year.title} only
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={busy || copyCandidates.length === 0}
            title={copyCandidates.length === 0 ? "No other year has saved settings" : undefined}
            onClick={() => {
              setCopySource(copyCandidates[0]?.id ?? null);
              setCopyOverwrite(false);
              setPending({ kind: "copy" });
            }}
          >
            <Copy aria-hidden className="h-4 w-4" /> Copy previous year
          </button>
          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            onClick={() => setPending({ kind: "reset" })}
          >
            <RotateCcw aria-hidden className="h-4 w-4" /> Reset to defaults
          </button>
          <button type="button" className={buttonClass} onClick={printPreview}>
            <Printer aria-hidden className="h-4 w-4" /> Preview / Print
          </button>
          <button
            type="button"
            disabled={busy || hasErrors || (!dirty && data.saved)}
            onClick={() => void save()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save aria-hidden className="h-4 w-4" />
            {saveState.isLoading ? "Saving…" : "Save settings"}
          </button>
        </div>
      </section>

      {notice ? (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.tone === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.text}
        </p>
      ) : null}
      {hasErrors ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
          Fix the highlighted fields before saving.
        </p>
      ) : null}

      <div className="grid gap-4 2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section className="rounded-2xl border border-border bg-white p-4">
          <div role="tablist" aria-label="Grade card settings" className="mb-4 flex flex-wrap gap-1 border-b border-border">
            {SETTINGS_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`gcs-tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls={`gcs-panel-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
                  tab === item.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`gcs-panel-${tab}`} aria-labelledby={`gcs-tab-${tab}`}>
            {tab === "header" ? (
              <HeaderTab
                draft={draft}
                update={update}
                errors={errors}
                profileLogo={profileLogo}
                uploading={uploadState.isLoading}
                onUploadLogo={(file) => void uploadLogo(file)}
              />
            ) : tab === "layout" ? (
              <LayoutTab draft={draft} update={update} />
            ) : tab === "labels" ? (
              <LabelsTab draft={draft} update={update} errors={errors} />
            ) : tab === "appearance" ? (
              <AppearanceTab draft={draft} update={update} errors={errors} />
            ) : tab === "visibility" ? (
              <VisibilityTab draft={draft} update={update} />
            ) : (
              <FooterTab
                draft={draft}
                update={update}
                errors={errors}
                absenceAvailable={absenceAvailable}
              />
            )}
          </div>
        </section>

        <section className="gc-settings-preview rounded-2xl border border-border bg-white p-4 2xl:sticky 2xl:top-4 2xl:self-start">
          <div className="mb-3 space-y-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Live preview</h2>
              <p className="text-xs text-muted">
                Fictional sample student — no real grades are used or changed. Drawn
                by the same component as real cards.
              </p>
            </div>
            <p className="text-xs text-foreground">
              <span className="font-medium">Saved layout:</span>{" "}
              {draft.appearance.direction === "form"
                ? "direction from each Grade Form"
                : draft.appearance.direction === "rtl"
                  ? "Arabic (RTL)"
                  : "French / English (LTR)"}
              {" · "}
              {draft.appearance.tableOrientation === "form"
                ? "table from each Grade Form"
                : draft.appearance.tableOrientation === "grade_on_top"
                  ? "courses as rows"
                  : "courses as columns"}
            </p>
            {draft.appearance.direction === "form" ||
            draft.appearance.tableOrientation === "form" ? (
              <div className="rounded-lg border border-dashed border-border p-2">
                <p className="mb-1 text-xs text-muted">
                  Preview only (not saved): sample Grade Form used where the
                  layout follows the Grade Form.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {draft.appearance.direction === "form"
                    ? (
                        [
                          ["rtl", "Form: Arabic (RTL)"],
                          ["ltr", "Form: French / English (LTR)"],
                        ] as const
                      ).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={previewDirection === value}
                          onClick={() => setPreviewDirection(value)}
                          className={`rounded-lg border px-2 py-1 ${
                            previewDirection === value
                              ? "border-primary bg-primary/5 font-semibold"
                              : "border-border"
                          }`}
                        >
                          {label}
                        </button>
                      ))
                    : null}
                  {draft.appearance.tableOrientation === "form"
                    ? (
                        [
                          ["grade_on_top", "Form: courses as rows"],
                          ["course_on_top", "Form: courses as columns"],
                        ] as const
                      ).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={previewFormat === value}
                          onClick={() => setPreviewFormat(value)}
                          className={`rounded-lg border px-2 py-1 ${
                            previewFormat === value
                              ? "border-primary bg-primary/5 font-semibold"
                              : "border-border"
                          }`}
                        >
                          {label}
                        </button>
                      ))
                    : null}
                </div>
              </div>
            ) : null}
          </div>
          {/* Scroll from the card's start side (right for Arabic). */}
          <div className="gc-settings-preview-frame" dir={previewLayout.direction}>
            <div className="gc-settings-preview-card grade-card-page">
              {previewCard && previewSettings ? (
                <GradeCardDocument
                  data={previewCard}
                  settingsOverride={previewSettings}
                  showConflictWarnings={false}
                />
              ) : null}
            </div>
          </div>
        </section>
      </div>

      {pending?.kind === "switchYear" ? (
        <ConfirmWarningDialog
          title="Discard unsaved changes?"
          description={`Your changes for ${data.year.title} have not been saved. Switching years discards them.`}
          confirmLabel="Discard and switch"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            const next = pending.yearId;
            setPending(null);
            applyYear(next);
          }}
        />
      ) : null}
      {pending?.kind === "reset" ? (
        <ConfirmWarningDialog
          title="Reset to defaults?"
          description={`The form returns to the standard settings, with the header taken from the current school profile. Nothing changes for ${data.year.title} until you save.`}
          confirmLabel="Reset form"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            setPending(null);
            update(() => defaultDraft(data.schoolProfile));
            setNotice({ tone: "success", text: "Defaults loaded. Save to apply them." });
          }}
        />
      ) : null}
      {pending?.kind === "copy" ? (
        <ConfirmWarningDialog
          title={`Copy settings to ${data.year.title}`}
          description="Copies the header, labels, colours, visibility and footer of another year of this school. The source year is not changed, and no student data or grades are copied."
          confirmLabel={copyState.isLoading ? "Copying…" : "Copy settings"}
          busy={copyState.isLoading}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            if (copySource == null) return;
            if (data.saved && !copyOverwrite) {
              setNotice({
                tone: "error",
                text: `Confirm that the saved settings of ${data.year.title} may be replaced.`,
              });
              return;
            }
            void runCopy();
          }}
        >
          <div className="mt-4 space-y-3">
            <FilterSelect
              label="Copy from"
              value={copySource}
              options={copyCandidates.map((year) => ({ value: year.id, label: year.title }))}
              onChange={setCopySource}
            />
            {data.saved ? (
              <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={copyOverwrite}
                  onChange={(event) => setCopyOverwrite(event.target.checked)}
                />
                {data.year.title} already has saved settings. Replace them with the copied
                settings.
              </label>
            ) : null}
            {dirty ? (
              <p className="text-xs text-amber-800">Your unsaved changes on this page will be replaced.</p>
            ) : null}
          </div>
        </ConfirmWarningDialog>
      ) : null}
    </div>
  );
}

"use client";

import { useId, type ReactNode } from "react";
import {
  GRADE_CARD_FONT_SCALE,
  GRADE_CARD_LABEL_MAX,
  GRADE_CARD_LOGO_SIZE,
  GRADE_CARD_TEXT_LIMITS,
  GRADE_CARD_LABEL_FIELDS,
  SUGGESTED_ARABIC_LABELS,
  isHexColor,
  safeImageUrl,
  type GradeCardColorKey,
  type GradeCardHeader,
  type GradeCardLabelKey,
  type GradeCardSettingsDraft,
  type GradeCardVisibilityKey,
} from "@/features/school/gradeCardSettings";

export type SettingsTab =
  | "header"
  | "layout"
  | "labels"
  | "appearance"
  | "visibility"
  | "footer";

export const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: "header", label: "School header" },
  { id: "layout", label: "Layout" },
  { id: "labels", label: "Labels" },
  { id: "appearance", label: "Appearance" },
  { id: "visibility", label: "Visibility" },
  { id: "footer", label: "Footer & signatures" },
];

type Update = (change: (draft: GradeCardSettingsDraft) => GradeCardSettingsDraft) => void;

const inputClass =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-[invalid=true]:border-red-500";

function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  htmlFor: string;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  max,
  error,
  hint,
  multiline,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  error?: string;
  hint?: string;
  multiline?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const common = {
    id,
    value,
    maxLength: max,
    placeholder,
    dir: "auto" as const,
    "aria-invalid": error ? true : undefined,
    className: inputClass,
  };
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint}>
      {multiline ? (
        <textarea
          {...common}
          rows={2}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input {...common} type="text" onChange={(event) => onChange(event.target.value)} />
      )}
    </Field>
  );
}

export function SettingSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description ? <p className="text-xs text-muted">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
          checked ? "bg-emerald-600" : "bg-zinc-300"
        }`}
      >
        <span
          aria-hidden
          className={`pointer-events-none mt-1 inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-2xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

/* ---------------------------------------------------------------- */

export function HeaderTab({
  draft,
  update,
  errors,
  profileLogo,
  uploading,
  onUploadLogo,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
  errors: Record<string, string>;
  profileLogo: string | null;
  uploading: boolean;
  onUploadLogo: (file: File) => void;
}) {
  const setHeader = (key: keyof GradeCardHeader, value: string | null) =>
    update((current) => ({ ...current, header: { ...current.header, [key]: value } }));
  const header = draft.header;
  const logo = safeImageUrl(header.logoUrl);
  const limits = GRADE_CARD_TEXT_LIMITS;
  const side = (prefix: "left" | "right", title: string) => (
    <Section title={title}>
      <TextInput
        label="School name"
        value={header[`${prefix}SchoolName`]}
        max={limits.schoolName}
        error={errors[`${prefix}SchoolName`]}
        onChange={(value) => setHeader(`${prefix}SchoolName`, value)}
      />
      <TextInput
        label="Address"
        multiline
        value={header[`${prefix}SchoolAddress`]}
        max={limits.address}
        error={errors[`${prefix}SchoolAddress`]}
        onChange={(value) => setHeader(`${prefix}SchoolAddress`, value)}
      />
      <TextInput
        label="Phone numbers"
        multiline
        value={header[`${prefix}SchoolPhones`]}
        max={limits.phones}
        error={errors[`${prefix}SchoolPhones`]}
        onChange={(value) => setHeader(`${prefix}SchoolPhones`, value)}
      />
    </Section>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Each side accepts any language (for example French on the left and Arabic
        on the right). Line breaks are kept.
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        {side("left", "Left side")}
        {side("right", "Right side")}
      </div>
      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-32 items-center justify-center rounded-lg border border-dashed border-border bg-zinc-50">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploaded school logo
              <img src={logo} alt="Grade card logo" className="max-h-16 max-w-28 object-contain" />
            ) : (
              <span className="text-xs text-muted">No logo</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-zinc-50">
              {uploading ? "Uploading…" : "Upload logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) onUploadLogo(file);
                }}
              />
            </label>
            {profileLogo && profileLogo !== header.logoUrl ? (
              <button
                type="button"
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-zinc-50"
                onClick={() => setHeader("logoUrl", profileLogo)}
              >
                Use school profile logo
              </button>
            ) : null}
            {header.logoUrl ? (
              <button
                type="button"
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-zinc-50"
                onClick={() => setHeader("logoUrl", null)}
              >
                Remove logo
              </button>
            ) : null}
          </div>
        </div>
        {errors.logoUrl ? (
          <p className="text-xs text-red-600" role="alert">
            {errors.logoUrl}
          </p>
        ) : (
          <p className="text-xs text-muted">
            PNG, JPG or WebP up to 5 MB. A new logo is uploaded as a new file, so
            cards of earlier years keep their own logo.
          </p>
        )}
      </Section>
      <p className="text-xs text-muted">
        The grade card title is edited in the Labels tab.
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        <TextInput
          label="Slogan"
          multiline
          value={header.slogan}
          max={limits.slogan}
          error={errors.slogan}
          onChange={(value) => setHeader("slogan", value)}
        />
      </div>
    </div>
  );
}

function LabelInputs({
  keys,
  draft,
  update,
  errors,
}: {
  keys: Array<{ key: GradeCardLabelKey | "cardTitle"; name: string }>;
  draft: GradeCardSettingsDraft;
  update: Update;
  errors: Record<string, string>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {keys.map(({ key, name }) =>
        key === "cardTitle" ? (
          <TextInput
            key={key}
            label={name}
            value={draft.header.cardTitle}
            max={GRADE_CARD_TEXT_LIMITS.cardTitle}
            error={errors.cardTitle}
            placeholder={SUGGESTED_ARABIC_LABELS.cardTitle}
            hint="Key: cardTitle"
            onChange={(value) =>
              update((current) => ({
                ...current,
                header: { ...current.header, cardTitle: value },
              }))
            }
          />
        ) : (
          <TextInput
            key={key}
            label={name}
            value={draft.labels[key]}
            max={GRADE_CARD_LABEL_MAX}
            error={errors[`labels.${key}`]}
            placeholder={SUGGESTED_ARABIC_LABELS[key]}
            hint={`Key: labels.${key}`}
            onChange={(value) =>
              update((current) => ({
                ...current,
                labels: { ...current.labels, [key]: value },
              }))
            }
          />
        ),
      )}
    </div>
  );
}

export function LabelsTab({
  draft,
  update,
  errors,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
  errors: Record<string, string>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Empty fields use the standard wording in the card language (Arabic,
          French or English). Custom result labels only change the text printed;
          pass and fail are still decided by the grade form minimum.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-zinc-50"
            onClick={() =>
              update((current) => {
                const { cardTitle, ...labels } = SUGGESTED_ARABIC_LABELS;
                return {
                  ...current,
                  labels,
                  header: { ...current.header, cardTitle },
                };
              })
            }
          >
            Fill Arabic labels
          </button>
          <button
            type="button"
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-zinc-50"
            onClick={() =>
              update((current) => ({
                ...current,
                labels: Object.fromEntries(
                  Object.keys(current.labels).map((key) => [key, ""]),
                ) as GradeCardSettingsDraft["labels"],
              }))
            }
          >
            Clear labels
          </button>
        </div>
      </div>
      <p className="text-xs text-muted">
        Every label stays editable here even when its item is hidden in the
        Visibility or Footer tabs.
      </p>
      {GRADE_CARD_LABEL_FIELDS.map((group) => (
        <Section key={group.title} title={group.title}>
          <LabelInputs keys={group.fields} draft={draft} update={update} errors={errors} />
        </Section>
      ))}
    </div>
  );
}

function ColorInput({
  label,
  value,
  fallback,
  onChange,
  error,
}: {
  label: string;
  value: string | null;
  fallback: string;
  onChange: (value: string | null) => void;
  error?: string;
}) {
  const id = useId();
  const shown = isHexColor(value) ? value : fallback;
  const swatch = shown.length === 4 ? `#${[...shown.slice(1)].map((c) => c + c).join("")}` : shown;
  return (
    <Field label={label} htmlFor={id} error={error} hint={value == null ? "Default" : undefined}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} colour picker`}
          value={swatch}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-11 cursor-pointer rounded border border-border bg-white p-0.5"
        />
        <input
          id={id}
          type="text"
          inputMode="text"
          spellCheck={false}
          placeholder={fallback}
          value={value ?? ""}
          maxLength={7}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            const next = event.target.value.trim();
            onChange(next === "" ? null : next.startsWith("#") ? next : `#${next}`);
          }}
          className={`${inputClass} font-mono uppercase`}
        />
        {value != null ? (
          <button
            type="button"
            className="shrink-0 rounded-lg border border-border px-2 py-2 text-xs hover:bg-zinc-50"
            onClick={() => onChange(null)}
          >
            Default
          </button>
        ) : null}
      </div>
    </Field>
  );
}

const COLOR_FIELDS: Array<[GradeCardColorKey, string, string]> = [
  ["headerBackground", "Header background", "#8ecdb3"],
  ["headerText", "Header text", "#000000"],
  ["courseColumnBackground", "Course column background", "#8ecdb3"],
  ["studentInfoBackground", "Student information background", "#8ecdb3"],
  ["parentSubtotalBackground", "Parent course subtotal", "#d7ece3"],
  ["totalRowBackground", "Total rows background", "#6eb89a"],
  ["alternateRowBackground", "Alternating rows", "#ffffff"],
  ["textColor", "Main text", "#000000"],
  ["borderColor", "Table borders", "#000000"],
  ["passedColor", "Passed text", "#000000"],
  ["failedColor", "Failed text", "#000000"],
  ["incompleteColor", "Incomplete text", "#44403c"],
];

export function AppearanceTab({
  draft,
  update,
  errors,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
  errors: Record<string, string>;
}) {
  const appearance = draft.appearance;
  const set = <K extends keyof GradeCardSettingsDraft["appearance"]>(
    key: K,
    value: GradeCardSettingsDraft["appearance"][K],
  ) =>
    update((current) => ({
      ...current,
      appearance: { ...current.appearance, [key]: value },
    }));
  const fontId = useId();
  const logoId = useId();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Colours left on “Default” use the class grade form background, then the
        standard palette. Only hexadecimal colours are accepted.
      </p>
      <Section title="Colours">
        <div className="grid gap-3 sm:grid-cols-2">
          {COLOR_FIELDS.map(([key, label, fallback]) => (
            <ColorInput
              key={key}
              label={label}
              value={appearance[key]}
              fallback={fallback}
              error={errors[`appearance.${key}`]}
              onChange={(value) => set(key, value)}
            />
          ))}
        </div>
      </Section>
      <Section title="Size and layout">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={`Text size: ${appearance.fontScale}%`}
            htmlFor={fontId}
            error={errors["appearance.fontScale"]}
            hint={`${GRADE_CARD_FONT_SCALE.min}–${GRADE_CARD_FONT_SCALE.max}% keeps the A4 layout printable.`}
          >
            <input
              id={fontId}
              type="range"
              min={GRADE_CARD_FONT_SCALE.min}
              max={GRADE_CARD_FONT_SCALE.max}
              step={5}
              value={appearance.fontScale}
              onChange={(event) => set("fontScale", Number(event.target.value))}
              className="w-full accent-emerald-600"
            />
          </Field>
          <Field
            label={`Logo height: ${appearance.logoSize}px`}
            htmlFor={logoId}
            error={errors["appearance.logoSize"]}
            hint={`${GRADE_CARD_LOGO_SIZE.min}–${GRADE_CARD_LOGO_SIZE.max} px.`}
          >
            <input
              id={logoId}
              type="range"
              min={GRADE_CARD_LOGO_SIZE.min}
              max={GRADE_CARD_LOGO_SIZE.max}
              step={4}
              value={appearance.logoSize}
              onChange={(event) => set("logoSize", Number(event.target.value))}
              className="w-full accent-emerald-600"
            />
          </Field>
        </div>
        <div role="radiogroup" aria-label="Header alignment" className="flex flex-wrap gap-2">
          {(
            [
              ["split", "Left and right, logo centred"],
              ["center", "Everything centred"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={appearance.headerAlignment === value}
              onClick={() => set("headerAlignment", value)}
              className={`rounded-lg border px-3 py-2 text-sm ${
                appearance.headerAlignment === value
                  ? "border-primary bg-primary/5 font-medium ring-2 ring-primary/30"
                  : "border-border hover:bg-zinc-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}

const VISIBILITY_GROUPS: Array<{
  title: string;
  items: Array<[GradeCardVisibilityKey, string, string?]>;
}> = [
  {
    title: "Header",
    items: [
      ["logo", "School logo"],
      ["schoolInfo", "School names and contact details"],
      ["slogan", "Slogan"],
    ],
  },
  {
    title: "Student information",
    items: [
      ["studentNameLabel", "“Student name” label", "The student’s name is always shown."],
      ["classSectionLabel", "“Class and section” label", "The class and section are always shown."],
      ["academicYearLabel", "“Academic year” label", "The year is always shown."],
      ["studentNumber", "Student number"],
      ["exportDate", "Export date"],
    ],
  },
  {
    title: "Summary (also the Class Grade Report columns)",
    items: [
      ["totalGrades", "Total grades"],
      ["average", "Average"],
      ["result", "Result"],
      ["ranking", "Ranking", "Rank in the section by average; incomplete results are not ranked."],
      ["appreciation", "Appreciation", "Displays the Grade Form appreciation when a complete result exists; this setting controls visibility and heading only."],
    ],
  },
];

export function VisibilityTab({
  draft,
  update,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Hidden items are only left off the printed card. Grades, averages, results
        and ranks are calculated the same way.
      </p>
      {VISIBILITY_GROUPS.map((group) => (
        <Section key={group.title} title={group.title}>
          <div className="divide-y divide-border">
            {group.items.map(([key, label, description]) => (
              <SettingSwitch
                key={key}
                label={label}
                description={description}
                checked={draft.visibility[key]}
                onChange={(checked) =>
                  update((current) => ({
                    ...current,
                    visibility: { ...current.visibility, [key]: checked },
                  }))
                }
              />
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}

export function FooterTab({
  draft,
  update,
  errors,
  absenceAvailable,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
  errors: Record<string, string>;
  absenceAvailable: boolean;
}) {
  const toggle = (key: GradeCardVisibilityKey, checked: boolean) =>
    update((current) => ({
      ...current,
      visibility: { ...current.visibility, [key]: checked },
    }));
  return (
    <div className="space-y-4">
      <Section title="Shown on the card">
        <div className="divide-y divide-border">
          <SettingSwitch
            label="Notice"
            description="A blank area for a handwritten remark."
            checked={draft.visibility.notice}
            onChange={(checked) => toggle("notice", checked)}
          />
          <SettingSwitch
            label="Absence days"
            description={
              absenceAvailable
                ? "Counted from the section's daily attendance (absent and excused)."
                : "Left blank: this school records attendance per course, which has no reliable daily count."
            }
            checked={draft.visibility.absenceDays}
            onChange={(checked) => toggle("absenceDays", checked)}
          />
          <SettingSwitch
            label="School signature"
            checked={draft.visibility.schoolSignature}
            onChange={(checked) => toggle("schoolSignature", checked)}
          />
          <SettingSwitch
            label="Parent signature"
            checked={draft.visibility.parentSignature}
            onChange={(checked) => toggle("parentSignature", checked)}
          />
          <SettingSwitch
            label="Signature boxes"
            description="Draw an empty box for each signature instead of a line."
            checked={draft.visibility.signatureBoxes}
            onChange={(checked) => toggle("signatureBoxes", checked)}
          />
        </div>
      </Section>
      <p className="text-xs text-muted">
        Signature, notice and absence labels are edited in the Labels tab.
      </p>
      <TextInput
        label="Footer text"
        multiline
        value={draft.footerText}
        max={GRADE_CARD_TEXT_LIMITS.footerText}
        error={errors.footerText}
        hint="Printed at the bottom of every individual card."
        onChange={(value) => update((current) => ({ ...current, footerText: value }))}
      />
    </div>
  );
}

function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; title: string; description?: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-3">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-xl border px-3 py-2 text-start text-sm ${
            value === option.value
              ? "border-primary bg-primary/5 font-medium ring-2 ring-primary/30"
              : "border-border hover:bg-zinc-50"
          }`}
        >
          <span className="block">{option.title}</span>
          {option.description ? (
            <span className="mt-0.5 block text-xs font-normal text-muted">
              {option.description}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/**
 * Saved layout overrides for this school and year. "Use Grade Form
 * settings" keeps each class's own Grade Form direction / table format;
 * Grade Form records are never changed.
 */
export function LayoutTab({
  draft,
  update,
}: {
  draft: GradeCardSettingsDraft;
  update: Update;
}) {
  const set = <K extends "direction" | "tableOrientation">(
    key: K,
    value: GradeCardSettingsDraft["appearance"][K],
  ) =>
    update((current) => ({
      ...current,
      appearance: { ...current.appearance, [key]: value },
    }));
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Saved with the other settings and applied to every individual grade card
        of this year: admin cards, online and parent cards, bulk printing and
        Print/PDF. The Class Grade Report keeps its one-student-per-row table.
      </p>
      <Section title="Direction">
        <ChoiceGroup
          label="Direction"
          value={draft.appearance.direction}
          onChange={(value) => set("direction", value)}
          options={[
            { value: "form", title: "Use Grade Form settings", description: "Default" },
            { value: "rtl", title: "Arabic (RTL)" },
            { value: "ltr", title: "French or English (LTR)", description: "French when the viewer’s browser is French" },
          ]}
        />
      </Section>
      <Section title="Table orientation">
        <ChoiceGroup
          label="Table orientation"
          value={draft.appearance.tableOrientation}
          onChange={(value) => set("tableOrientation", value)}
          options={[
            { value: "form", title: "Use Grade Form settings", description: "Default" },
            { value: "grade_on_top", title: "Courses as rows" },
            { value: "course_on_top", title: "Courses as columns" },
          ]}
        />
      </Section>
      <p className="text-xs text-muted">
        Custom labels are not changed by switching direction.
      </p>
    </div>
  );
}

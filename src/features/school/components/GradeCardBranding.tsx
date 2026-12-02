"use client";

import {
  safeImageUrl,
  visibilityOf,
  type GradeCardPresentation,
} from "@/features/school/gradeCardSettings";
import "./grade-card-branding.css";

function Lines({ text, className }: { text: string; className: string }) {
  if (!text.trim()) {
    return null;
  }
  // Text is rendered as text (React escapes it); line breaks are kept by CSS.
  return (
    <p className={className} dir="auto">
      {text}
    </p>
  );
}

function SchoolSide({
  name,
  address,
  phones,
  side,
}: {
  name: string;
  address: string;
  phones: string;
  side: "left" | "right";
}) {
  if (!name.trim() && !address.trim() && !phones.trim()) {
    return <div className={`gc-school-side gc-school-side--${side}`} />;
  }
  return (
    <div className={`gc-school-side gc-school-side--${side}`}>
      <Lines text={name} className="gc-school-name" />
      <Lines text={address} className="gc-school-line" />
      <Lines text={phones} className="gc-school-line gc-school-phones" />
    </div>
  );
}

/**
 * School identity block for grade cards and class reports: left and right
 * school details (any language on either side) with the logo centred, plus
 * the slogan. Renders nothing when every part is hidden or empty.
 */
export function GradeCardSchoolHeader({
  settings,
  title,
}: {
  settings: GradeCardPresentation | null | undefined;
  /** Card title row inside the frame (individual cards). */
  title?: string;
}) {
  const visibility = visibilityOf(settings);
  const header = settings?.header;
  const alignment = settings?.appearance.headerAlignment ?? "split";
  const logo = header && visibility.logo ? safeImageUrl(header.logoUrl) : null;
  const slogan = header && visibility.slogan ? header.slogan.trim() : "";
  const hasInfo =
    header != null &&
    visibility.schoolInfo &&
    [
      header.leftSchoolName,
      header.rightSchoolName,
      header.leftSchoolAddress,
      header.rightSchoolAddress,
      header.leftSchoolPhones,
      header.rightSchoolPhones,
    ].some((value) => value.trim());
  const hasIdentity = Boolean(logo || hasInfo || slogan);
  const titleText = title?.trim() ?? "";

  if (!hasIdentity && !titleText) {
    return null;
  }

  const logoElement = logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- school upload URL, printed as-is
    <img className="gc-school-logo" src={logo} alt="" />
  ) : null;
  const side = (position: "left" | "right") =>
    hasInfo && header ? (
      <SchoolSide
        side={position}
        name={position === "left" ? header.leftSchoolName : header.rightSchoolName}
        address={
          position === "left" ? header.leftSchoolAddress : header.rightSchoolAddress
        }
        phones={
          position === "left" ? header.leftSchoolPhones : header.rightSchoolPhones
        }
      />
    ) : (
      <div className={`gc-school-side gc-school-side--${position}`} />
    );

  return (
    <section
      className={`gc-school-header gc-school-header--${alignment}`}
      aria-label="School"
    >
      {hasIdentity ? (
        <div className="gc-school-identity">
          {alignment === "center" ? (
            <div className="gc-school-center">
              {logoElement}
              {side("left")}
              {side("right")}
            </div>
          ) : (
            // Physical left / centre / right, whatever the card direction.
            <div className="gc-school-split" dir="ltr">
              {side("left")}
              <div className="gc-school-logo-cell">{logoElement}</div>
              {side("right")}
            </div>
          )}
          {slogan ? <Lines text={slogan} className="gc-school-slogan" /> : null}
        </div>
      ) : null}
      {titleText ? <h1 className="gc-card-title">{titleText}</h1> : null}
    </section>
  );
}

/**
 * Notice, absence days, static footer text and signature boxes of an
 * individual card. The notice is a blank area to fill in by hand: student
 * notices are not stored in grade card settings.
 */
export function GradeCardFooter({
  settings,
  labels,
  absenceDays,
}: {
  settings: GradeCardPresentation | null | undefined;
  labels: {
    notice: string;
    absenceDays: string;
    schoolSignature: string;
    parentSignature: string;
  };
  absenceDays: number | null | undefined;
}) {
  if (!settings) {
    return null;
  }
  const visibility = visibilityOf(settings);
  const footerText = settings.footerText.trim();
  const showNotice = visibility.notice;
  const showAbsence = visibility.absenceDays;
  // Parent first: right-hand box in Arabic, left-hand box in French/English.
  const signatures = [
    visibility.parentSignature ? labels.parentSignature : null,
    visibility.schoolSignature ? labels.schoolSignature : null,
  ].filter((label): label is string => Boolean(label));

  if (!showNotice && !showAbsence && !footerText && signatures.length === 0) {
    return null;
  }

  return (
    <footer className="gc-card-footer">
      {showNotice || showAbsence ? (
        <div className="gc-card-remarks">
          {showNotice ? (
            <div className="gc-card-remark gc-card-remark--notice">
              <span className="gc-card-remark-label">{labels.notice}</span>
              <span className="gc-card-remark-value gc-card-remark-blank" />
            </div>
          ) : null}
          {showAbsence ? (
            <div className="gc-card-remark gc-card-remark--absence">
              <span className="gc-card-remark-label">{labels.absenceDays}</span>
              <span className="gc-card-remark-value">
                {absenceDays == null ? "" : absenceDays}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
      {signatures.length > 0 ? (
        <div
          className={`gc-card-signatures ${
            visibility.signatureBoxes ? "gc-card-signatures--boxed" : ""
          }`}
        >
          {signatures.map((label, index) => (
            <div key={`${index}-${label}`} className="gc-card-signature">
              <span className="gc-card-signature-label">{label}</span>
              <span className="gc-card-signature-box" />
            </div>
          ))}
        </div>
      ) : null}
      {footerText ? <Lines text={footerText} className="gc-card-footer-text" /> : null}
    </footer>
  );
}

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
}: {
  settings: GradeCardPresentation | null | undefined;
}) {
  if (!settings) {
    return null;
  }
  const visibility = visibilityOf(settings);
  const { header, appearance } = settings;
  const logo = visibility.logo ? safeImageUrl(header.logoUrl) : null;
  const showInfo = visibility.schoolInfo;
  const slogan = visibility.slogan ? header.slogan.trim() : "";
  const hasInfo =
    showInfo &&
    [
      header.leftSchoolName,
      header.rightSchoolName,
      header.leftSchoolAddress,
      header.rightSchoolAddress,
      header.leftSchoolPhones,
      header.rightSchoolPhones,
    ].some((value) => value.trim());

  if (!logo && !hasInfo && !slogan) {
    return null;
  }

  const logoElement = logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- school upload URL, printed as-is
    <img className="gc-school-logo" src={logo} alt="" />
  ) : null;

  return (
    <section
      className={`gc-school-header gc-school-header--${appearance.headerAlignment}`}
      aria-label="School"
    >
      {appearance.headerAlignment === "center" ? (
        <div className="gc-school-center">
          {logoElement}
          {hasInfo ? (
            <>
              <SchoolSide
                side="left"
                name={header.leftSchoolName}
                address={header.leftSchoolAddress}
                phones={header.leftSchoolPhones}
              />
              <SchoolSide
                side="right"
                name={header.rightSchoolName}
                address={header.rightSchoolAddress}
                phones={header.rightSchoolPhones}
              />
            </>
          ) : null}
        </div>
      ) : (
        // Physical left/right, independent of the card's reading direction.
        <div className="gc-school-split" dir="ltr">
          {hasInfo ? (
            <SchoolSide
              side="left"
              name={header.leftSchoolName}
              address={header.leftSchoolAddress}
              phones={header.leftSchoolPhones}
            />
          ) : (
            <div />
          )}
          <div className="gc-school-logo-cell">{logoElement}</div>
          {hasInfo ? (
            <SchoolSide
              side="right"
              name={header.rightSchoolName}
              address={header.rightSchoolAddress}
              phones={header.rightSchoolPhones}
            />
          ) : (
            <div />
          )}
        </div>
      )}
      {slogan ? <Lines text={slogan} className="gc-school-slogan" /> : null}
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
  const signatures = [
    visibility.schoolSignature ? labels.schoolSignature : null,
    visibility.parentSignature ? labels.parentSignature : null,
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
          {signatures.map((label) => (
            <div key={label} className="gc-card-signature">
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

# Print All Grade Cards Design

## Goal

Add an all-or-nothing bulk print workflow to `/export-grade-card` that includes every registration matching the authenticated school, academic year, class, and section while preserving the existing individual grade-card document and calculations.

## Architecture

The existing dashboard page remains the filter and student-list surface. It gains a student count and a **Print All Grade Cards** link beside Search. The link opens a dedicated route under the existing grade-card layout, so dashboard navigation is absent from both preview and print output.

The bulk route fetches registrations from the existing authenticated registrations API in pages of 100. It uses the exact year, class, and section filters, deduplicates by registration ID, and treats a count mismatch as an error. It then loads each registration through the existing grade-card API with bounded concurrency and renders successful payloads with the unchanged `GradeCardDocument` component.

No backend or database change is required. The registrations service is already scoped by the authenticated school, and the grade-card service looks up an active registration by authenticated `schoolId` and validates the supplied year, class, and section.

## Loading and Failure Model

Bulk preparation tracks each registration as pending, loaded, or failed. Successful payloads remain in memory. A failure displays the student's name and error. **Retry Failed** schedules only failed registrations.

The print control is disabled unless all of these invariants hold:

- The complete paginated registration list was fetched.
- Unique fetched registrations equal the API's filtered total.
- No registration is pending or failed.
- Loaded grade cards equal the filtered registration total.

An empty selection reports that no students match and cannot print. The workflow never omits a failed student or generates a partial document.

## Print Layout

Each payload is wrapped in a bulk page container while the inner `GradeCardDocument` remains unchanged. Print rules use A4 portrait, a white background, print margins, `break-before: page` for every page after the first, and `break-inside: avoid` for each student document. Toolbars, progress UI, errors, and application controls are hidden in print.

## Performance

Registration pages are fetched sequentially so expected totals can be validated deterministically. Grade cards use a small fixed worker pool to avoid a request burst while still preparing typical classes quickly. RTK Query's existing cache is used through endpoint initiation, avoiding duplicate requests and preserving successful results during targeted retry.

## Testing and Verification

Pure orchestration helpers are tested first for pagination, deduplication, count mismatch detection, bounded concurrency, retained successes, and targeted retry inputs. Component behavior is kept thin around those helpers. Verification includes ESLint, TypeScript `tsc --noEmit`, tests, and the Next.js production build. The existing individual route and `GradeCardDocument` are not behaviorally changed.

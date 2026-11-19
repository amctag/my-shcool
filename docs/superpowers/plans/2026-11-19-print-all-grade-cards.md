# Print All Grade Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dedicated, complete, retry-safe bulk grade-card preview and A4 print flow.

**Architecture:** Add tested bulk-loading helpers, a dedicated client preview route that reuses `GradeCardDocument`, and a dashboard launch control driven by the filtered registration total. Existing authenticated APIs remain the only data sources.

**Tech Stack:** Next.js 16, React 19, TypeScript, Redux Toolkit Query, CSS print media rules, Node's built-in test runner.

## Global Constraints

- Do not change the individual grade-card appearance, calculations, or Open grade behavior.
- Print only when loaded grade cards exactly equal the complete filtered registration count.
- Fetch registrations with exact year, class, and section filters and never hardcode a school ID.
- Keep successful grade cards in memory and retry only failures.
- Do not add dependencies or modify backend/database code unless an isolation gap is discovered.
- Do not commit or push.

---

### Task 1: Bulk orchestration helpers

**Files:**
- Create: `src/features/school/components/bulkGradeCards.ts`
- Create: `src/features/school/components/bulkGradeCards.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces `fetchAllFilteredRegistrations(fetchPage)`, which returns a unique ordered registration list only when its length equals the filtered API total.
- Produces `loadGradeCards(registrations, loadOne, concurrency)`, which returns separate loaded and failed records while never exceeding the worker limit.

- [ ] Write tests with two registration pages containing a repeated boundary item and assert unique stable output.
- [ ] Run the focused test and confirm failure because the helper module does not exist.
- [ ] Implement paginated fetching with `limit: 100`, total-page traversal, ID deduplication, and an explicit expected-count mismatch error.
- [ ] Test and implement bounded grade-card workers that associate errors with registration records.
- [ ] Run the focused tests and confirm all helper behaviors pass.

### Task 2: Dedicated bulk preview

**Files:**
- Create: `src/app/(grade-card)/export-grade-card/print-all/page.tsx`
- Create: `src/features/school/components/PrintAllGradeCardsView.tsx`
- Modify: `src/features/school/api/gradesApi.ts`
- Modify: `src/features/school/components/grade-card-document.css`

**Interfaces:**
- Consumes the helper interfaces from Task 1 and `GradeCardDocument` from `OpenGradeTable.tsx`.
- Produces `/export-grade-card/print-all?yearId=…&classId=…&sectionId=…`.

- [ ] Add a lazy grade-card API hook/export for imperative bounded loading.
- [ ] Validate positive integer route parameters and render the standalone preview client.
- [ ] Fetch every filtered registration with the existing registrations endpoint via the Redux store, then load all grade cards with bounded concurrency.
- [ ] Show total/loaded/failed progress, named errors, Back, Retry Failed, and Print / PDF controls.
- [ ] Keep successful payloads in component state during targeted retry and enable print only at exact equality with zero failures or pending work.
- [ ] Render one unchanged `GradeCardDocument` per registration in deterministic registration order.
- [ ] Add A4 portrait rules, white background, hidden controls, page breaks after the first document, and break-inside protection.

### Task 3: Dashboard launch control and count

**Files:**
- Modify: `src/features/school/components/ExportGradeCardPanel.tsx`

**Interfaces:**
- Consumes the applied filter values and `pagination.total` already returned by the registrations query.
- Produces the dedicated bulk-route link and selected student count.

- [ ] Add a printer icon and Print All link beside Search without changing Open grade links.
- [ ] Disable the control until filters are applied, loading is complete, there is no list error, and filtered total is positive.
- [ ] Display the selected class/section student count from the server pagination total.
- [ ] Ensure the link uses applied rather than draft filters.

### Task 4: Verification

**Files:**
- Review all changed files from Tasks 1–3.

- [ ] Run focused tests with `npm test`.
- [ ] Run `npm run lint`.
- [ ] Run `npx tsc --noEmit`.
- [ ] Run `npm run build`.
- [ ] Inspect the final diff for unrelated edits and confirm backend remains unchanged.
- [ ] Report exact commands, outcomes, modified files, and remaining limitations.

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Printer, RefreshCw } from "lucide-react";
import { BackLink } from "@/components/dashboard/BackLink";
import { LoadingDots } from "@/components/dashboard/TableLoading";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { useLazyGetGradeCardQuery } from "@/features/school/api/gradesApi";
import { useLazyGetRegistrationsQuery } from "@/features/school/api/registrationsApi";
import type {
  DashboardGradeCardResponse,
  DashboardRegistration,
} from "@/features/school/types";
import {
  fetchAllFilteredRegistrations,
  loadGradeCards,
  type FailedGradeCard,
} from "./bulkGradeCards";
import { GradeCardDocument } from "./OpenGradeTable";
import "./grade-card-document.css";
import "./print-all-grade-cards.css";

const GRADE_CARD_CONCURRENCY = 5;

type PrintAllGradeCardsViewProps = {
  yearId: number;
  classId: number;
  sectionId: number;
};

export function PrintAllGradeCardsView({
  yearId,
  classId,
  sectionId,
}: PrintAllGradeCardsViewProps) {
  const [getRegistrations] = useLazyGetRegistrationsQuery();
  const [getGradeCard] = useLazyGetGradeCardQuery();
  const [registrations, setRegistrations] = useState<DashboardRegistration[]>([]);
  const [loadedCards, setLoadedCards] = useState(
    () => new Map<number, DashboardGradeCardResponse>(),
  );
  const [failedCards, setFailedCards] = useState<FailedGradeCard[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const runId = useRef(0);

  const loadOne = useCallback(
    async (registration: DashboardRegistration) => {
      try {
        return await getGradeCard(
          {
            registrationId: registration.id,
            yearId,
            classId,
            sectionId,
          },
          true,
        ).unwrap();
      } catch (error) {
        throw new Error(
          getApiErrorMessage(error, "Could not load grade card"),
        );
      }
    },
    [classId, getGradeCard, sectionId, yearId],
  );

  const loadBatch = useCallback(
    async (registrationsToLoad: DashboardRegistration[], currentRunId: number) => {
      setPreparing(true);
      const loadOutcome = await loadGradeCards(
        registrationsToLoad,
        async (registration) => {
          const card = await loadOne(registration);
          if (runId.current === currentRunId) {
            setLoadedCards((current) => {
              const next = new Map(current);
              next.set(registration.id, card);
              return next;
            });
          }
          return card;
        },
        GRADE_CARD_CONCURRENCY,
      );

      if (runId.current === currentRunId) {
        setFailedCards(loadOutcome.failed);
        setPreparing(false);
      }
    },
    [loadOne],
  );

  useEffect(() => {
    const currentRunId = runId.current + 1;
    runId.current = currentRunId;

    void (async () => {
      try {
        const filteredRegistrations = await fetchAllFilteredRegistrations((page) =>
          getRegistrations(
            {
              page,
              limit: 100,
              yearId,
              classId,
              sectionId,
              sortBy: "student",
              sortOrder: "asc",
            },
            true,
          ).unwrap(),
        );
        if (runId.current !== currentRunId) {
          return;
        }
        setRegistrations(filteredRegistrations);
        setLoadingStudents(false);
        if (filteredRegistrations.length > 0) {
          await loadBatch(filteredRegistrations, currentRunId);
        }
      } catch (error) {
        if (runId.current === currentRunId) {
          setFatalError(getApiErrorMessage(error, "Could not load students"));
          setLoadingStudents(false);
          setPreparing(false);
        }
      }
    })();

    return () => {
      if (runId.current === currentRunId) {
        runId.current += 1;
      }
    };
  }, [classId, getRegistrations, loadBatch, sectionId, yearId]);

  const retryFailed = useCallback(() => {
    if (preparing || failedCards.length === 0) {
      return;
    }
    const currentRunId = runId.current + 1;
    runId.current = currentRunId;
    const failedRegistrations = failedCards.map(
      (failedCard) => failedCard.registration,
    );
    setFailedCards([]);
    void loadBatch(failedRegistrations, currentRunId);
  }, [failedCards, loadBatch, preparing]);

  const cardsInOrder = useMemo(
    () =>
      registrations.flatMap((registration) => {
        const card = loadedCards.get(registration.id);
        return card ? [card] : [];
      }),
    [loadedCards, registrations],
  );
  const total = registrations.length;
  const loaded = loadedCards.size;
  const canPrint =
    total > 0 &&
    loaded === total &&
    failedCards.length === 0 &&
    !loadingStudents &&
    !preparing &&
    !fatalError;
  const backHref = `/export-grade-card?yearId=${yearId}&classId=${classId}&sectionId=${sectionId}`;

  return (
    <main className="bulk-grade-card-view">
      <div className="grade-card-toolbar bulk-grade-card-toolbar">
        <BackLink href={backHref}>Back</BackLink>
        <div className="bulk-grade-card-progress" aria-live="polite">
          {loadingStudents ? (
            <LoadingDots label="Loading filtered students" />
          ) : preparing ? (
            <LoadingDots label={`Preparing grade cards: ${loaded} of ${total}`} />
          ) : (
            <span>
              Loaded students: {loaded} / {total}
            </span>
          )}
        </div>
        {failedCards.length > 0 ? (
          <button type="button" onClick={retryFailed} disabled={preparing}>
            <RefreshCw aria-hidden className="h-4 w-4" />
            Retry Failed ({failedCards.length})
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!canPrint}
          title={canPrint ? "Print all grade cards" : "All grade cards must load before printing"}
        >
          <Printer aria-hidden className="h-4 w-4" />
          Print / PDF
        </button>
      </div>

      <section className="bulk-grade-card-status" aria-live="polite">
        {fatalError ? (
          <p className="bulk-grade-card-fatal" role="alert">
            <AlertTriangle aria-hidden className="h-5 w-5" />
            {fatalError}
          </p>
        ) : null}
        {!loadingStudents && !fatalError && total === 0 ? (
          <p>No students found for this class and section.</p>
        ) : null}
        {failedCards.length > 0 ? (
          <div className="bulk-grade-card-errors" role="alert">
            <p>
              Printing is disabled until every failed grade card is loaded.
            </p>
            <ul>
              {failedCards.map(({ registration, message }) => (
                <li key={registration.id}>
                  <strong>{registration.studentName}:</strong> {message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <div className="bulk-grade-card-documents">
        {cardsInOrder.map((card, index) => (
          <section
            key={card.student.registrationId}
            className="bulk-grade-card-sheet"
            data-page-number={index + 1}
          >
            <GradeCardDocument data={card} />
          </section>
        ))}
      </div>
    </main>
  );
}

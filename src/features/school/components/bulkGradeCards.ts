import type {
  DashboardGradeCardResponse,
  DashboardRegistration,
  DashboardRegistrationsResponse,
} from "@/features/school/types";

export type FailedGradeCard = {
  registration: DashboardRegistration;
  message: string;
};

export type GradeCardLoadResult = {
  loaded: Map<number, DashboardGradeCardResponse>;
  failed: FailedGradeCard[];
};

type RegistrationPageLoader = (
  page: number,
) => Promise<DashboardRegistrationsResponse>;

type GradeCardLoader = (
  registration: DashboardRegistration,
) => Promise<DashboardGradeCardResponse>;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load grade card";
}

export async function fetchAllFilteredRegistrations(
  fetchPage: RegistrationPageLoader,
): Promise<DashboardRegistration[]> {
  const firstPage = await fetchPage(1);
  const expectedTotal = firstPage.pagination.total;
  const byId = new Map<number, DashboardRegistration>();

  for (const registration of firstPage.items) {
    byId.set(registration.id, registration);
  }

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const response = await fetchPage(page);
    if (response.pagination.total !== expectedTotal) {
      throw new Error(
        "The filtered student list changed while grade cards were being prepared. Please try again.",
      );
    }
    for (const registration of response.items) {
      byId.set(registration.id, registration);
    }
  }

  if (byId.size !== expectedTotal) {
    throw new Error(
      `Expected ${expectedTotal} filtered students but received ${byId.size} unique students. Please try again.`,
    );
  }

  return [...byId.values()];
}

export async function loadGradeCards(
  registrations: DashboardRegistration[],
  loadOne: GradeCardLoader,
  concurrency = 5,
): Promise<GradeCardLoadResult> {
  const loaded = new Map<number, DashboardGradeCardResponse>();
  const failed: FailedGradeCard[] = [];
  let nextIndex = 0;
  const workerCount = Math.min(
    registrations.length,
    Math.max(1, Math.floor(concurrency)),
  );

  async function worker(): Promise<void> {
    while (nextIndex < registrations.length) {
      const registration = registrations[nextIndex];
      nextIndex += 1;
      if (!registration) {
        continue;
      }

      try {
        loaded.set(registration.id, await loadOne(registration));
      } catch (error) {
        failed.push({ registration, message: errorMessage(error) });
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return { loaded, failed };
}

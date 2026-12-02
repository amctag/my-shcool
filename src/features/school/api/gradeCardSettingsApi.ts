import { baseApi } from "@/store/api/baseApi";
import { toQueryString } from "@/lib/toQueryString";
import type {
  CopyGradeCardSettingsBody,
  GradeCardSettingsResponse,
  UpdateGradeCardSettingsBody,
} from "@/features/school/gradeCardSettings";

/**
 * Grade card presentation settings, one configuration per school and
 * academic year. Saving invalidates cached grade cards and class reports so
 * every output picks up the new presentation (grades are not recalculated).
 */
export const gradeCardSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getGradeCardSettings: builder.query<GradeCardSettingsResponse, number>({
      query: (yearId) =>
        `/dashboard/grade-card-settings${toQueryString({ yearId })}`,
      providesTags: (_result, _error, yearId) => [
        { type: "GradeCardSettings", id: yearId },
      ],
    }),
    saveGradeCardSettings: builder.mutation<
      GradeCardSettingsResponse,
      { yearId: number; body: UpdateGradeCardSettingsBody }
    >({
      query: ({ yearId, body }) => ({
        url: `/dashboard/grade-card-settings${toQueryString({ yearId })}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { yearId }) => [
        { type: "GradeCardSettings", id: yearId },
        "DashboardGrades",
      ],
    }),
    copyGradeCardSettings: builder.mutation<
      GradeCardSettingsResponse,
      CopyGradeCardSettingsBody
    >({
      query: (body) => ({
        url: "/dashboard/grade-card-settings/copy",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { targetYearId }) => [
        { type: "GradeCardSettings", id: targetYearId },
        "DashboardGrades",
      ],
    }),
  }),
});

export const {
  useGetGradeCardSettingsQuery,
  useSaveGradeCardSettingsMutation,
  useCopyGradeCardSettingsMutation,
} = gradeCardSettingsApi;

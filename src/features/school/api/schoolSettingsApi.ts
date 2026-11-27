import { baseApi } from "@/store/api/baseApi";

export type AttendanceMode = "school" | "teacher" | "teacher_course";

export type DashboardSchoolSettings = {
  schoolId: number;
  name: string | null;
  logo: string | null;
  phone: string | null;
  address: string | null;
  teachersSeeAllClassCourses: boolean;
  attendanceMode: AttendanceMode;
  teachersCanPublishAgenda: boolean;
  teachersCanPublishGrades: boolean;
  gradesVisibleToParentsAndStudents: boolean;
};

export const schoolSettingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSchoolSettings: builder.query<DashboardSchoolSettings, void>({
      query: () => "/dashboard/settings",
      providesTags: [{ type: "DashboardSettings", id: "CURRENT" }],
    }),
    updateSchoolSettings: builder.mutation<
      DashboardSchoolSettings,
      Partial<
        Pick<
          DashboardSchoolSettings,
          | "teachersSeeAllClassCourses"
          | "attendanceMode"
          | "teachersCanPublishAgenda"
          | "teachersCanPublishGrades"
          | "gradesVisibleToParentsAndStudents"
          | "name" | "logo" | "phone" | "address"
        >
      >
    >({
      query: (body) => ({
        url: "/dashboard/settings",
        method: "PATCH",
        body,
      }),
      invalidatesTags: [{ type: "DashboardSettings", id: "CURRENT" }],
    }),
    uploadSchoolLogo: builder.mutation<{ url: string }, FormData>({
      query: (body) => ({ url: "/dashboard/uploads?kind=image", method: "POST", body }),
    }),
  }),
});

export const {
  useGetSchoolSettingsQuery,
  useUpdateSchoolSettingsMutation,
  useUploadSchoolLogoMutation,
} = schoolSettingsApi;

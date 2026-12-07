import type { GradeCardPresentation } from "./gradeCardSettings";

export type DashboardParent = {
  id: number;
  personId: number | null;
  fullName: string;
  firstName?: string;
  lastName?: string;
  address: string | null;
  phoneNumber: string | null;
  birthday?: string | null;
  childrenCount: number;
  status?: boolean;
  paid?: boolean;
  accountId: number | null;
  hasAccountingAccount: boolean;
  accountCode: string | null;
  canCreateAccountingAccount: boolean;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardParentsResponse = {
  items: DashboardParent[];
  pagination: PaginationMeta;
};

export type ParentsSortBy =
  "id" | "name" | "address" | "phone" | "childrenCount";
export type ParentsSortOrder = "asc" | "desc";

export type StudentsSortBy =
  | "id"
  | "username"
  | "name"
  | "class"
  | "parent"
  | "birthday"
  | "address"
  | "phone";
export type StudentsSortOrder = "asc" | "desc";

export type DashboardParentChild = {
  id: number;
  personId: number | null;
  fullName: string;
  studentFirstName?: string | null;
  fatherFirstName?: string | null;
  familyName?: string | null;
  studentFullName?: string | null;
  firstName?: string;
  lastName?: string;
  username?: string;
  parentId: number | null;
  parentName: string | null;
  classId?: number | null;
  className: string | null;
  sectionName: string | null;
  yearTitle: string | null;
  birthday?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
};

export type DashboardChildrenQuery = {
  page: number;
  limit: number;
  parentId?: number;
  classId?: number;
  yearId?: number;
  search?: string;
  name?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  parentName?: string;
  id?: number;
  sortBy?: StudentsSortBy;
  sortOrder?: StudentsSortOrder;
};

export type DashboardChildrenResponse = {
  items: DashboardParentChild[];
  pagination: PaginationMeta;
};

export type PersonStatusFilter = "all" | "active" | "closed";
export type PersonPaidFilter = "all" | "paid" | "unpaid";
export type AccountingAccountFilter = "all" | "hasAccount" | "noAccount";
export type ChildrenCountFilter =
  "all" | "0" | "1" | "2" | "3" | "4" | "5" | "6+";

export type DashboardParentsQuery = {
  page: number;
  limit: number;
  search?: string;
  name?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  id?: number;
  status?: "active" | "closed";
  paid?: "paid" | "unpaid";
  accountStatus?: "hasAccount" | "noAccount";
  childrenCount?: number;
  childrenCountMin?: number;
  sortBy?: ParentsSortBy;
  sortOrder?: ParentsSortOrder;
};

export type DashboardParentAccount = {
  accountId: number;
  accountCode: string;
  hasAccountingAccount: true;
};

export type LookupItem = {
  id: number;
  name: string;
  isDefault?: boolean;
};

export type RegionItem = LookupItem & {
  governorateId: number;
};

export type DashboardParentOption = {
  id: number;
  fullName: string;
  firstName?: string;
  middleName?: string;
  lastName: string;
  accountId: number | null;
  hasAccountingAccount: boolean;
  accountCode: string | null;
};

export type DashboardParentDetail = {
  id: number;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: number | null;
  nationalityId: number | null;
  governorateId: number | null;
  registerId: number | null;
  regionId: number | null;
  currentJobId: number | null;
  identityNumber: string | null;
  email: string | null;
  phoneNumber: string | null;
  urgentNumber: string | null;
  landline: string | null;
  address: string | null;
  village: string | null;
  placeOfBirth: string | null;
  description: string | null;
  birthday: string | null;
  status: boolean;
  paid: boolean;
  accountId: number | null;
  accountCode: string | null;
  hasAccountingAccount: boolean;
};

export type SaveParentBody = {
  firstName: string;
  middleName?: string;
  lastName: string;
  gender?: number;
  nationalityId?: number;
  governorateId?: number;
  registerId?: number | null;
  regionId?: number;
  currentJobId?: number;
  identityNumber?: string;
  email?: string;
  phoneNumber: string;
  urgentNumber?: string;
  landline?: string;
  address?: string;
  village?: string;
  placeOfBirth?: string;
  description?: string;
  birthday?: string;
  status?: boolean;
  paid?: boolean;
};

export type TeachersSortBy = "id" | "name" | "phone" | "address" | "birthday";
export type TeachersSortOrder = "asc" | "desc";

export type DashboardTeacher = {
  id: number;
  personId: number | null;
  fullName: string;
  firstName?: string;
  lastName?: string;
  phoneNumber: string | null;
  address: string | null;
  birthday?: string | null;
  status?: boolean;
  accountId?: number | null;
  accountCode?: string | null;
  hasAccountingAccount?: boolean;
  canCreateAccountingAccount?: boolean;
};

export type DashboardTeachersQuery = {
  page: number;
  limit: number;
  search?: string;
  name?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  id?: number;
  status?: "active" | "closed";
  sortBy?: TeachersSortBy;
  sortOrder?: TeachersSortOrder;
};

export type DashboardTeachersResponse = {
  items: DashboardTeacher[];
  pagination: PaginationMeta;
};

export type DashboardTeacherDetail = {
  id: number;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: number | null;
  nationalityId: number | null;
  governorateId: number | null;
  registerId: number | null;
  regionId: number | null;
  identityNumber: string | null;
  email: string | null;
  phoneNumber: string | null;
  urgentNumber: string | null;
  landline: string | null;
  address: string | null;
  village: string | null;
  placeOfBirth: string | null;
  birthday: string | null;
  status: boolean;
  createdAt: string;
};

export type SaveTeacherBody = {
  firstName: string;
  middleName?: string;
  lastName: string;
  gender?: number;
  nationalityId?: number;
  governorateId?: number;
  registerId?: number | null;
  regionId?: number;
  identityNumber?: string;
  email?: string;
  phoneNumber: string;
  urgentNumber?: string;
  landline?: string;
  address?: string;
  village?: string;
  placeOfBirth?: string;
  birthday?: string;
};

export type DirectorsSortBy =
  | "id"
  | "name"
  | "phone"
  | "email"
  | "address"
  | "birthday";
export type DirectorsSortOrder = "asc" | "desc";

export type DashboardDirector = {
  id: number;
  personId: number;
  fullName: string;
  firstName?: string;
  lastName?: string;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  birthday?: string | null;
  status?: boolean;
  schoolId?: number;
  schoolName?: string;
  isActiveInSchool?: boolean;
};

export type DashboardDirectorsQuery = {
  page: number;
  limit: number;
  search?: string;
  name?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  id?: number;
  status?: "active" | "closed";
  sortBy?: DirectorsSortBy;
  sortOrder?: DirectorsSortOrder;
};

export type DashboardDirectorsResponse = {
  items: DashboardDirector[];
  pagination: PaginationMeta;
};

export type DashboardDirectorDetail = DashboardTeacherDetail & {
  personId: number;
  directorId: number;
  schoolId: number;
  schoolName: string;
  isActiveInSchool: boolean;
};

export type SaveDirectorBody = SaveTeacherBody;

export type DashboardStudentDetail = {
  id: number;
  parentId: number;
  parentName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: number | null;
  nationalityId: number | null;
  bloodTypeId: number | null;
  governorateId: number | null;
  registerId: number | null;
  regionId: number | null;
  identityNumber: string | null;
  email: string | null;
  phoneNumber: string | null;
  urgentNumber: string | null;
  landline: string | null;
  address: string | null;
  village: string | null;
  placeOfBirth: string | null;
  birthday: string | null;
  motherName: string | null;
  motherFamily: string | null;
  motherPhone: string | null;
};

export type SaveStudentBody = {
  parentId: number;
  firstName: string;
  gender?: number;
  nationalityId?: number;
  bloodTypeId?: number;
  governorateId?: number;
  registerId?: number | null;
  regionId?: number;
  identityNumber?: string;
  email?: string;
  phoneNumber?: string;
  landline?: string;
  address?: string;
  village?: string;
  placeOfBirth?: string;
  birthday?: string;
  motherName?: string;
  motherFamily?: string;
  motherPhone?: string;
};

export type ClassesSortOrder = "asc" | "desc";

export type DashboardClassesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  stageId?: number;
  sortOrder?: ClassesSortOrder;
};

export type DashboardClass = {
  id: number;
  className: string;
  classLevel: number;
  position: number;
  stageId: number;
  stageTitle: string;
};

export type DashboardClassesResponse = {
  items: DashboardClass[];
  pagination: PaginationMeta;
};

export type DashboardStage = {
  id: number;
  title: string;
  position: number;
};

export type SectionsSortBy = "id" | "class" | "section" | "year" | "students";
export type SectionsSortOrder = "asc" | "desc";

export type DashboardSection = {
  id: number;
  classId: number;
  className: string;
  sectionTitleId: number;
  sectionTitle: string;
  yearId: number;
  yearTitle: string;
  isCurrentYear: boolean;
  status: number;
  studentCount: number;
};

export type DashboardSectionsQuery = {
  page: number;
  limit: number;
  search?: string;
  classId?: number;
  yearId?: number;
  sortBy?: SectionsSortBy;
  sortOrder?: SectionsSortOrder;
};

export type DashboardSectionsResponse = {
  items: DashboardSection[];
  pagination: PaginationMeta;
};

export type DashboardYear = {
  id: number;
  title: string;
  isCurrent: boolean;
};

export type DashboardSectionTitle = {
  id: number;
  title: string;
  status: number;
  sectionCount: number;
};

export type SaveSectionTitleBody = {
  title: string;
  status?: number;
};

export type SaveSectionBody = {
  classId: number;
  sectionTitleId: number;
  yearId?: number;
  status?: number;
};

export type DashboardCourse = {
  id: number;
  title: string;
  description: string | null;
  status: boolean;
  classCourseCount: number;
};

export type SaveCourseBody = {
  title: string;
  description?: string;
  status?: boolean;
};

export type ClassCoursesSortBy = "id" | "class" | "course" | "year" | "hours" | "position";
export type ClassCoursesSortOrder = "asc" | "desc";

export type DashboardClassCourse = {
  id: number;
  classId: number;
  className: string;
  courseId: number;
  courseTitle: string;
  yearId: number;
  yearTitle: string;
  isCurrentYear: boolean;
  coefficient: number;
  numberOfHours: number | null;
  status: boolean;
  position: number;
  parentClassCourseId: number | null;
  parentCourseTitle: string | null;
  childCoefficientTotal: number;
  remainingCoefficient: number;
};

export type DashboardClassCoursesQuery = {
  page: number;
  limit: number;
  search?: string;
  classId?: number;
  courseId?: number;
  yearId?: number;
  status?: "active" | "inactive";
  sortBy?: ClassCoursesSortBy;
  sortOrder?: ClassCoursesSortOrder;
};

export type DashboardClassCoursesResponse = {
  items: DashboardClassCourse[];
  pagination: PaginationMeta;
};

export type SaveClassCourseBody = {
  classId: number;
  courseId: number;
  yearId?: number;
  coefficient?: number;
  numberOfHours?: number | null;
  status?: boolean;
  position?: number;
  parentClassCourseId?: number | null;
};

export type TeachesSortBy =
  "id" | "teacher" | "class" | "section" | "course" | "year";
export type TeachesSortOrder = "asc" | "desc";

export type TeacherSupervisorsSortBy = "id" | "teacher" | "class" | "year";
export type TeacherSupervisorsSortOrder = "asc" | "desc";

export type DashboardTeacherSupervisorClass = {
  id: number;
  classId: number;
  className: string;
};

export type DashboardTeacherSupervisor = {
  id: number;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  yearId: number;
  yearTitle: string;
  isCurrentYear: boolean;
};

export type DashboardTeacherSupervisorGroup = {
  teacherId: number;
  teacherName: string;
  yearId: number;
  yearTitle: string;
  isCurrentYear: boolean;
  classes: DashboardTeacherSupervisorClass[];
};

export type DashboardTeacherSupervisorsQuery = {
  page: number;
  limit: number;
  search?: string;
  classId?: number;
  teacherId?: number;
  yearId?: number;
  sortBy?: TeacherSupervisorsSortBy;
  sortOrder?: TeacherSupervisorsSortOrder;
};

export type DashboardTeacherSupervisorsResponse = {
  items: DashboardTeacherSupervisorGroup[];
  pagination: PaginationMeta;
};

export type SaveTeacherSupervisorBody = {
  teacherId: number;
  classId?: number;
  classIds?: number[];
  yearId?: number;
};

export type DashboardTeach = {
  id: number;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  sectionId: number;
  sectionTitle: string;
  courseId: number;
  courseTitle: string;
  yearId: number;
  yearTitle: string;
  isCurrentYear: boolean;
};

export type DashboardTeachesQuery = {
  page: number;
  limit: number;
  search?: string;
  classId?: number;
  sectionId?: number;
  courseId?: number;
  teacherId?: number;
  yearId?: number;
  sortBy?: TeachesSortBy;
  sortOrder?: TeachesSortOrder;
};

export type DashboardTeachesResponse = {
  items: DashboardTeach[];
  pagination: PaginationMeta;
};

export type SaveTeachBody = {
  teacherId: number;
  classId?: number;
  sectionId?: number;
  courseId?: number;
  courseIds?: number[];
  yearId?: number;
};

export type DashboardAnnouncement = {
  id: number;
  title: string | null;
  content: string;
  scope: string;
  audienceTargets: AnnouncementAudienceTarget[];
  audienceLabel: string;
  publishedAt: string;
  createdAt: string;
  personId: number;
  createdByName: string;
};

export type DashboardAnnouncementsResponse = {
  items: DashboardAnnouncement[];
  pagination: PaginationMeta;
};

export type DashboardAnnouncementsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  yearId?: number;
  classId?: number;
  sectionId?: number;
};

export type AnnouncementAudienceTarget = "parent" | "student" | "teacher";

export type SaveAnnouncementBody = {
  title?: string;
  content: string;
  audienceTargets: AnnouncementAudienceTarget[];
  sectionId?: number;
};

export type DashboardActivity = {
  id: number;
  title: string;
  content: string;
  date: string;
  image: string;
  scope: string;
  yearId: number | null;
  yearTitle: string | null;
  createdAt: string;
  personId: number;
  createdByName: string;
};

export type DashboardActivitiesResponse = {
  items: DashboardActivity[];
  pagination: PaginationMeta;
};

export type DashboardActivitiesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  yearId?: number;
};

export type SaveActivityBody = {
  title: string;
  content: string;
  date?: string;
  image?: string;
  yearId?: number;
};

export type DashboardTeacherTask = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
  completedCount: number;
  teacherCount: number;
};

export type DashboardTeacherTasksResponse = {
  items: DashboardTeacherTask[];
  pagination: PaginationMeta;
};

export type DashboardTeacherTasksQuery = {
  page?: number;
  limit?: number;
  search?: string;
};

export type SaveTeacherTaskBody = {
  title: string;
  description: string;
};

export type DashboardAlbumImage = {
  id: number;
  imageLink: string;
  caption: string | null;
  position: number;
};

export type DashboardAlbum = {
  id: number;
  title: string;
  description: string;
  date: string;
  yearId: number;
  yearTitle: string;
  photoCount: number;
  coverImage: string | null;
  images: DashboardAlbumImage[];
  createdAt: string;
};

export type DashboardAlbumsResponse = {
  items: DashboardAlbum[];
  pagination: PaginationMeta;
};

export type DashboardAlbumsQuery = {
  page?: number;
  limit?: number;
  search?: string;
  yearId?: number;
};

export type SaveAlbumBody = {
  title: string;
  description: string;
  date?: string;
  yearId: number;
  imageLinks?: string[];
};

export type DashboardNoticeType = {
  id: number;
  title: string;
  usageCount?: number;
};

export type SaveNoticeTypeBody = {
  title: string;
};

export type DashboardNotice = {
  id: number;
  description: string;
  date: string;
  scope: string;
  noticeTypeId: number | null;
  noticeTypeTitle: string | null;
  sectionIds: number[];
  studentIds: number[];
  studentCount: number;
  status: boolean;
  createdAt: string;
  personId: number;
  createdByName: string;
};

export type DashboardNoticesResponse = {
  items: DashboardNotice[];
  pagination: PaginationMeta;
};

export type DashboardNoticesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  noticeTypeId?: number;
};

export type SaveNoticeBody = {
  description: string;
  date?: string;
  noticeTypeId?: number;
  sectionId?: number;
  studentIds?: number[];
};

export type DashboardWeeklySchedule = {
  id: number;
  sectionId: number;
  classId: number;
  yearId: number;
  className: string;
  sectionTitle: string;
  yearTitle: string;
  createdAt: string;
  createdByName: string | null;
};

export type WeeklySchedulesSortBy =
  "id" | "year" | "class" | "section" | "person" | "date";

export type WeeklySchedulesSortOrder = "asc" | "desc";

export type DashboardWeeklySchedulesQuery = {
  page: number;
  limit: number;
  search?: string;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  sortBy: WeeklySchedulesSortBy;
  sortOrder: WeeklySchedulesSortOrder;
};

export type DashboardWeeklySchedulesResponse = {
  items: DashboardWeeklySchedule[];
  pagination: PaginationMeta;
};

export type DashboardWeeklyScheduleGridQuery = {
  sectionId: number;
  yearId?: number;
  classId?: number;
};

export type DashboardWeeklySchedulesGridsQuery = {
  yearId?: number;
  classId?: number;
  sectionId?: number;
};

export type DashboardWeeklySchedulesGridsResponse = {
  items: DashboardWeeklyScheduleGridResponse[];
};

export type DashboardWeeklyScheduleGridDay = {
  id: number;
  dayName: string;
  position: number;
};

export type DashboardWeeklyScheduleGridSession = {
  id: number;
  sessionName: string;
  position: number;
};

export type DashboardWeeklyScheduleGridCell = {
  dayId: number;
  sessionId: number;
  detailId: number | null;
  courseId: number | null;
  courseTitle: string | null;
  personId: number | null;
  createdByName: string | null;
};

export type DashboardWeeklyScheduleGridResponse = {
  scheduleId: number | null;
  sectionId: number;
  classId: number;
  yearId: number;
  yearTitle: string;
  className: string;
  sectionTitle: string;
  days: DashboardWeeklyScheduleGridDay[];
  sessions: DashboardWeeklyScheduleGridSession[];
  cells: DashboardWeeklyScheduleGridCell[];
};

export type SaveWeeklyScheduleEntry = {
  dayId: number;
  sessionId: number;
  courseId: number;
};

export type SaveWeeklyScheduleBody = {
  sectionId: number;
  yearId?: number;
  classId?: number;
  entries: SaveWeeklyScheduleEntry[];
};

export type DashboardExamSchedule = {
  id: number;
  title: string;
  classId: number;
  className: string;
  yearId: number;
  yearTitle: string;
  gradeTypeId: number;
  gradeTypeTitle: string;
  examDate: string | null;
  examDateEnd: string | null;
  examDatesCount: number;
  createdAt: string;
  createdByName: string | null;
};

export type ExamSchedulesSortBy =
  "id" | "title" | "class" | "gradeType" | "year" | "date";

export type ExamSchedulesSortOrder = "asc" | "desc";

export type DashboardExamSchedulesQuery = {
  page: number;
  limit: number;
  search?: string;
  yearId?: number;
  classId?: number;
  sortBy: ExamSchedulesSortBy;
  sortOrder: ExamSchedulesSortOrder;
};

export type DashboardExamSchedulesResponse = {
  items: DashboardExamSchedule[];
  pagination: PaginationMeta;
};

export type DashboardExamScheduleExam = {
  id: number;
  courseId: number;
  courseTitle: string;
  position: number;
  startTime: string;
  duration: number;
  note: string | null;
};

export type DashboardExamScheduleDate = {
  id: number;
  date: string;
  exams: DashboardExamScheduleExam[];
};

export type DashboardExamScheduleDetail = {
  id: number;
  title: string;
  classId: number;
  className: string;
  yearId: number;
  yearTitle: string;
  gradeTypeId: number;
  gradeTypeTitle: string;
  note: string | null;
  dates: DashboardExamScheduleDate[];
};

export type DashboardGradeType = {
  id: number;
  title: string;
};

export type DashboardGradeTypesResponse = {
  items: DashboardGradeType[];
};

export type SaveExamScheduleExamBody = {
  courseId: number;
  position?: number;
  startTime: string;
  duration: number;
  note?: string;
};

export type SaveExamScheduleDateBody = {
  date: string;
  exams?: SaveExamScheduleExamBody[];
};

export type SaveExamScheduleBody = {
  title: string;
  classId: number;
  yearId?: number;
  gradeTypeId: number;
  note?: string;
  dates?: SaveExamScheduleDateBody[];
};

export type DashboardRegistration = {
  id: number;
  studentId: number;
  studentName: string;
  studentFirstName?: string | null;
  fatherFirstName?: string | null;
  familyName?: string | null;
  studentFullName?: string | null;
  classId: number;
  className: string;
  classLevel: number;
  sectionId: number;
  sectionTitle: string;
  yearId: number;
  yearTitle: string;
  createdAt: string;
};

export type RegistrationProgressAction = "up" | "down" | "stay";

export type ProgressRegistrationBody = {
  action: RegistrationProgressAction;
};

export type BulkProgressRegistrationBody = {
  action: RegistrationProgressAction;
  registrationIds: number[];
};

export type BulkProgressRegistrationResult = {
  registrationId: number;
  studentName: string;
  ok: boolean;
  message: string;
  created?: DashboardRegistration;
};

export type BulkProgressRegistrationsResponse = {
  items: BulkProgressRegistrationResult[];
  successCount: number;
  failCount: number;
};

export type RegistrationsSortBy =
  "id" | "student" | "class" | "section" | "year" | "date";

export type RegistrationsSortOrder = "asc" | "desc";

export type DashboardRegistrationsQuery = {
  page: number;
  limit: number;
  search?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  classId?: number;
  sectionId?: number;
  yearId?: number;
  studentId?: number;
  sortBy?: RegistrationsSortBy;
  sortOrder?: RegistrationsSortOrder;
};

export type DashboardRegistrationsResponse = {
  items: DashboardRegistration[];
  pagination: PaginationMeta;
};

export type SaveRegistrationBody = {
  studentId: number;
  classId: number;
  sectionId: number;
};

export type DashboardGradeTypeListItem = {
  id: number;
  schoolId: number | null;
  title: string;
  isAbstract: boolean;
  position: number;
  isMain: boolean;
  type: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DashboardGradeTypesListResponse = {
  items: DashboardGradeTypeListItem[];
};

export type SaveGradeTypeBody = {
  title: string;
  isAbstract?: boolean;
  position?: number;
  isMain?: boolean;
  type: string;
  status?: boolean;
};

export type DashboardGradeCardQuery = {
  registrationId: number;
  yearId?: number;
  classId?: number;
  sectionId?: number;
};

export type DashboardGradeCardCell = {
  score: number | null;
  maxGrade: number | null;
  comment: string | null;
  display?: string | null;
  /** Parent value calculated from component grades (never a direct grade). */
  calculated?: boolean;
};

export type DashboardGradeCardResponse = {
  gradesAvailable?: boolean;
  conflictWarnings?: string[];
  student: {
    registrationId: number;
    studentId: number;
    studentName: string;
    classId: number;
    className: string;
    sectionId: number;
    sectionTitle: string;
    yearId: number;
    yearTitle: string;
  };
  gradeForm: {
    id: number;
    title: string;
    direction: string;
    tableFormat: string;
    gradeFormatId: number;
    average: number;
    minimum: number;
    /** Validated hex colour or null; fallback card colour. */
    gradeBackground?: string | null;
  } | null;
  courses: Array<{
    classCourseId: number;
    courseId: number;
    courseTitle: string;
    parentClassCourseId: number | null;
    componentsIncomplete?: boolean;
    componentAllocationIncomplete?: boolean;
    coefficient: number;
    marksSum: number | null;
    scaledAverage: number | null;
    passed: boolean | null;
    displayAverage?: string | null;
    yearlyAverage: number | null;
  }>;
  gradeTypes: Array<{
    detailId: number;
    gradeTypeId: number;
    gradeTypeTitle: string;
    position: number;
    percentage: number | null;
    marksSum?: number | null;
    scaledAverage?: number | null;
    passed?: boolean | null;
    displayAverage?: string | null;
    /** Backend-calculated appreciation (custom Grade Form levels or letter average). */
    appreciation?: string | null;
    /** Dense section rank (1, 1, 2, 3); present only when the settings show ranking. */
    rank?: number | null;
    rankedCount?: number;
  }>;
  cells: Record<string, DashboardGradeCardCell>;
  coefficientsTotal?: number;
  /** Presentation settings of the card's academic year (display only). */
  cardSettings?: GradeCardPresentation;
  /** Present only when the settings show absence days; null = no reliable source. */
  absenceDays?: number | null;
};

export function gradeCardCellKey(
  courseId: number,
  gradeTypeId: number,
): string {
  return `${courseId}-${gradeTypeId}`;
}

export type DashboardGradeByCourse = {
  id: number;
  yearId: number;
  yearTitle: string;
  courseId: number;
  courseTitle: string;
  sectionId: number;
  sectionTitle: string;
  className: string;
  gradeTypeId: number;
  gradeTypeTitle: string;
  maxGrade: number;
  publishDate: string | null;
  createdAt: string;
  studentCount: number;
};

export type GradesByCourseSortBy =
  "id" | "year" | "course" | "section" | "date" | "maxGrade" | "gradeType";

export type GradesByCourseSortOrder = "asc" | "desc";

export type DashboardGradesByCourseQuery = {
  page: number;
  limit: number;
  search?: string;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  courseId?: number;
  gradeTypeId?: number;
  sortBy?: GradesByCourseSortBy;
  sortOrder?: GradesByCourseSortOrder;
};

export type DashboardGradesByCourseResponse = {
  items: DashboardGradeByCourse[];
  pagination: PaginationMeta;
};

export type DashboardGradeByCourseStudent = {
  registrationId: number;
  studentId: number;
  studentName: string;
  grade: number | null;
  comment: string | null;
  /** Parent sheets only; null otherwise. Saved 0 counts as graded. */
  missingComponentCount?: number | null;
  hasHierarchyConflict?: boolean;
};

export type DashboardGradeHierarchyContext = {
  classCourseId: number | null;
  parentClassCourseId: number | null;
  isParent: boolean;
  componentCount: number;
  studentsWithMissingComponents: number;
  conflictWarnings: string[];
};

export type DashboardGradeByCourseCandidates = {
  gradeSheetId: number | null;
  maxGrade: number;
  publishDate: string | null;
  students: DashboardGradeByCourseStudent[];
  hierarchy?: DashboardGradeHierarchyContext;
};

export type DashboardGradeByCourseDetail = {
  id: number;
  yearId: number;
  yearTitle: string;
  classId: number;
  className: string;
  courseId: number;
  courseTitle: string;
  sectionId: number;
  sectionTitle: string;
  gradeTypeId: number;
  gradeTypeTitle: string;
  maxGrade: number;
  publishDate: string | null;
  createdAt: string;
  students: DashboardGradeByCourseStudent[];
};

export type SaveGradeByCourseEntry = {
  registrationId: number;
  grade?: number;
  comment?: string;
};

export type SaveGradeByCourseBody = {
  sectionId: number;
  courseId: number;
  gradeTypeId: number;
  maxGrade: number;
  publishDate?: string;
  entries: SaveGradeByCourseEntry[];
};

export type GradeFormsSortBy =
  "id" | "title" | "year" | "direction" | "tableFormat" | "status" | "date";

export type GradeFormsSortOrder = "asc" | "desc";

export const GRADE_FORM_TABLE_FORMAT = {
  courseOnTop: "course_on_top",
  gradeOnTop: "grade_on_top",
} as const;

export type GradeFormTableFormat =
  (typeof GRADE_FORM_TABLE_FORMAT)[keyof typeof GRADE_FORM_TABLE_FORMAT];

export function resolveGradeFormTableFormat(
  value: string | null | undefined,
): GradeFormTableFormat {
  return value === GRADE_FORM_TABLE_FORMAT.courseOnTop
    ? GRADE_FORM_TABLE_FORMAT.courseOnTop
    : GRADE_FORM_TABLE_FORMAT.gradeOnTop;
}

export const GRADE_FORM_FORMAT = {
  numeric: 1,
  letter: 2,
} as const;

export type GradeFormFormatId =
  (typeof GRADE_FORM_FORMAT)[keyof typeof GRADE_FORM_FORMAT];

/** Convert a 0–100 percent into A+ … F. */
export function percentToLetterGrade(percent: number): string {
  if (percent >= 95) return "A+";
  if (percent >= 90) return "A";
  if (percent >= 85) return "A-";
  if (percent >= 80) return "B+";
  if (percent >= 75) return "B";
  if (percent >= 70) return "B-";
  if (percent >= 65) return "C+";
  if (percent >= 60) return "C";
  if (percent >= 55) return "C-";
  if (percent >= 50) return "D";
  return "F";
}

export function formatGradeValue(
  score: number | null | undefined,
  max: number | null | undefined,
  gradeFormatId: number | null | undefined,
): string {
  if (score == null || Number.isNaN(Number(score))) {
    return "";
  }
  const numeric = Number(score);
  if (gradeFormatId !== GRADE_FORM_FORMAT.letter) {
    return numeric.toFixed(2);
  }
  const maxValue =
    max != null && Number.isFinite(Number(max)) && Number(max) > 0
      ? Number(max)
      : null;
  if (maxValue == null) {
    return "";
  }
  return percentToLetterGrade((numeric / maxValue) * 100);
}

export type DashboardGradeForm = {
  id: number;
  title: string;
  yearId: number;
  yearTitle: string;
  gradeBackground: string | null;
  average: number;
  minimum: number;
  direction: string;
  tableFormat: string;
  gradeFormatId: number;
  status: boolean;
  classNames: string[];
  detailCount: number;
  /** List badge state; null/undefined when the form has no configuration. */
  appreciation?: AppreciationSummary | null;
  createdAt: string;
  updatedAt: string;
};

export type AppreciationSummary = {
  enabled: boolean;
  levelCount: number;
  valid: boolean;
};

export type DashboardGradeFormDetail = DashboardGradeForm & {
  classIds: number[];
};

export type AppreciationLevel = {
  min: number;
  label: string;
};

export type GradeFormAppreciation = {
  version?: number;
  enabled: boolean;
  levels: AppreciationLevel[];
};

export type GradeFormAppreciationResponse = GradeFormAppreciation & {
  gradeFormId: number;
  averageScale: number;
  valid: boolean;
  hasConfig: boolean;
  validationError: string | null;
};

export type SaveGradeFormAppreciationBody = {
  enabled: boolean;
  levels: AppreciationLevel[];
};

export type GradeFormAppreciationSource = {
  id: number;
  title: string;
  yearId: number;
  yearTitle: string;
  averageScale: number;
  hasConfig: boolean;
  enabled: boolean;
  levelCount: number;
};

export type GradeFormAppreciationSourcesResponse = {
  items: GradeFormAppreciationSource[];
};

export type CopyGradeFormAppreciationResponse = GradeFormAppreciationResponse & {
  applied: boolean;
  scaleChanged: boolean;
  source: GradeFormAppreciationSource;
};

export type CopyGradeFormAppreciationBody = {
  sourceGradeFormId: number;
  /** False (default) returns the values for review; true writes them immediately. */
  commit?: boolean;
};

export type DashboardGradeFormsQuery = {
  page: number;
  limit: number;
  search?: string;
  yearId?: number;
  sortBy?: GradeFormsSortBy;
  sortOrder?: GradeFormsSortOrder;
};

export type DashboardGradeFormsResponse = {
  items: DashboardGradeForm[];
  pagination: PaginationMeta;
};

export type CreateGradeFormBody = {
  title: string;
  yearId: number;
  gradeBackground?: string;
  average?: number;
  minimum?: number;
  direction?: string;
  tableFormat?: string;
  gradeFormatId: number;
  status?: boolean;
  classIds?: number[];
};

export type UpdateGradeFormBody = Partial<CreateGradeFormBody>;

export type DashboardGradeFormClassOption = {
  id: number;
  className: string;
};

export type DashboardGradeFormCourseItem = {
  courseId: number;
  courseTitle: string;
  classNames: string[];
};

export type DashboardGradeFormClassesCourses = {
  gradeFormId: number;
  title: string;
  yearId: number;
  yearTitle: string;
  classIds: number[];
  classes: DashboardGradeFormClassOption[];
  courses: DashboardGradeFormCourseItem[];
};

export type UpdateGradeFormClassesBody = {
  classIds: number[];
};

export type DashboardGradeFormExpressionItem = {
  id: number;
  sourceGradeTypeId: number;
  sourceGradeTypeTitle: string;
  percentage: number;
};

export type DashboardGradeFormDetailRow = {
  id: number;
  gradeFormId: number;
  gradeTypeId: number;
  gradeTypeTitle: string;
  position: number;
  percentage: number | null;
  expressions: DashboardGradeFormExpressionItem[];
  status: boolean;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DashboardGradeFormDetailsList = {
  gradeFormId: number;
  title: string;
  items: DashboardGradeFormDetailRow[];
};

export type DashboardGradeFormByClass = {
  gradeForm: DashboardGradeFormDetail | null;
  details: DashboardGradeFormDetailRow[];
};

export type SaveGradeFormDetailBody = {
  gradeTypeId: number;
  position?: number;
  percentage?: number;
  status?: boolean;
  isVisible?: boolean;
};

export type DashboardGradeFormExpressionTypeOption = {
  id: number;
  title: string;
  /** Already in the saved expression. */
  used: boolean;
  position?: number;
  /** Abstract type or one with its own expression. */
  isCalculated?: boolean;
  /** Already depends on the edited type: choosing it would loop. */
  circular?: boolean;
  /** Assigned to this grade form; catalogue types outside it are allowed. */
  inForm?: boolean;
  /** A visible column of this grade form. */
  visibleColumn?: boolean;
  /** Calculated type with no formula on this form: not selectable. */
  calculatedOutsideForm?: boolean;
};

export type DashboardGradeFormExpressionTypes = {
  /** School catalogue except the edited type; this form's rows first. */
  items: DashboardGradeFormExpressionTypeOption[];
  total?: number;
};

export type DashboardGradeFormExpressions = {
  items: DashboardGradeFormExpressionItem[];
};

export type SaveGradeFormExpressionBody = {
  sourceGradeTypeId: number;
  percentage: number;
};

export type SaveGradeFormExpressionsBody = {
  items: SaveGradeFormExpressionBody[];
};

export type AttendanceStudentStatus = "present" | "absent" | "late" | "excused";

export type AttendancesSortBy =
  "id" | "date" | "class" | "section" | "year" | "status";

export type AttendancesSortOrder = "asc" | "desc";

export type DashboardAttendancesQuery = {
  page: number;
  limit: number;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  status?: boolean;
  date?: string;
  search?: string;
  sortBy?: AttendancesSortBy;
  sortOrder?: AttendancesSortOrder;
};

export type DashboardAttendanceListItem = {
  id: number;
  date: string;
  sectionId: number | null;
  sectionTitle: string | null;
  classId: number | null;
  className: string | null;
  courseId: number | null;
  courseTitle: string | null;
  yearId: number | null;
  yearTitle: string | null;
  status: boolean;
  studentCount: number;
  absentCount: number;
};

export type DashboardAttendancesResponse = {
  items: DashboardAttendanceListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardAttendanceStudentRow = {
  studentId: number;
  registrationId: number;
  studentName: string;
  status: AttendanceStudentStatus;
  attendanceReasonId: number | null;
  attendanceReasonTitle: string | null;
  description: string | null;
};

export type DashboardAttendanceSheet = {
  attendanceId: number | null;
  date: string;
  sectionId: number;
  sectionTitle: string;
  classId: number;
  className: string;
  courseId: number | null;
  courseTitle: string | null;
  yearId: number;
  yearTitle: string;
  students: DashboardAttendanceStudentRow[];
};

export type DashboardAttendanceDetail = DashboardAttendanceSheet & {
  status: boolean;
};

export type SaveAttendanceDetailBody = {
  studentId: number;
  status: AttendanceStudentStatus;
  attendanceReasonId?: number | null;
  description?: string | null;
};

export type SaveAttendanceBody = {
  sectionId: number;
  date: string;
  details: SaveAttendanceDetailBody[];
};

export type DashboardAttendanceReason = {
  id: number;
  title: string;
  status: boolean;
  usageCount: number;
};

export type SaveAttendanceReasonBody = {
  title: string;
  status?: boolean;
};

export type AgendasSortBy =
  "id" | "agendaDate" | "course" | "status" | "publishedDate";

export type AgendasSortOrder = "asc" | "desc";

export type DashboardAgendasQuery = {
  page: number;
  limit: number;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  courseId?: number;
  agendaDate?: string;
  status?: number;
  search?: string;
  sortBy?: AgendasSortBy;
  sortOrder?: AgendasSortOrder;
};

export type DashboardAgendaSection = {
  sectionId: number;
  sectionTitle: string;
  classId: number;
  className: string;
  yearId: number;
  yearTitle: string;
};

export type DashboardAgenda = {
  id: number;
  title: string;
  description: string;
  agendaDate: string;
  time: string;
  courseId: number;
  courseTitle: string;
  imageLink: string;
  fileLink: string;
  publishedDate: string;
  status: number;
  sections: DashboardAgendaSection[];
  sectionsLabel: string;
};

export type DashboardAgendasResponse = {
  items: DashboardAgenda[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type SaveAgendaBody = {
  title: string;
  description: string;
  agendaDate: string;
  time: string;
  courseId: number;
  sectionIds: number[];
  imageLink?: string;
  fileLink?: string;
  status?: number;
};

export type DashboardUploadKind = "image" | "file";

export type DashboardUploadResponse = {
  url: string;
  path: string;
  category: string;
};

export type AgendaSectionsSortBy = "id" | "agendaDate" | "section";
export type AgendaSectionsSortOrder = "asc" | "desc";

export type DashboardAgendaSectionsQuery = {
  page: number;
  limit: number;
  yearId?: number;
  classId?: number;
  sectionId?: number;
  agendaId?: number;
  search?: string;
  sortBy?: AgendaSectionsSortBy;
  sortOrder?: AgendaSectionsSortOrder;
};

export type DashboardAgendaSectionRow = {
  id: number;
  agendaId: number;
  agendaDescription: string;
  agendaDate: string;
  courseTitle: string;
  sectionId: number;
  sectionTitle: string;
  classId: number;
  className: string;
  yearId: number;
  yearTitle: string;
};

export type DashboardAgendaSectionsResponse = {
  items: DashboardAgendaSectionRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type SaveAgendaSectionBody = {
  agendaId: number;
  sectionId: number;
};

export type DashboardSession = {
  id: number;
  sessionName: string;
  position: number;
  status: boolean;
  usageCount: number;
};

export type SaveSessionBody = {
  sessionName: string;
  position?: number;
  status?: boolean;
};

export type DashboardAccountType =
  "PERSON" | "CASH" | "SALES" | "PURCHASES" | "GENERAL";

export type DashboardAccountRelatedPerson = {
  parentId: number | null;
  fullName: string;
};

export type DashboardAccount = {
  id: number;
  code: string;
  name: string;
  type: DashboardAccountType;
  protected: boolean;
  /** Hierarchy parent id (accounts.id). NULL = root account. */
  parentId: number | null;
  /** GROUP accounts organize the chart and cannot receive postings. */
  isGroup: boolean;
  /** Whether this account has direct children in the chart. */
  hasChildren: boolean;
  relatedPerson: DashboardAccountRelatedPerson | null;
};

export type DashboardAccountNextCode = {
  parentId: number;
  parentCode: string;
  parentName: string;
  /** Suggested next child code; NULL when the parent cannot have children. */
  expectedCode: string | null;
  autoAllocatable: boolean;
  /** Exact required digit length for a direct child; NULL when not allowed. */
  requiredLength: number | null;
};

export type DashboardAccountsQuery = {
  page: number;
  limit: number;
  search?: string;
  type?: DashboardAccountType | "ALL";
};

export type DashboardAccountsResponse = {
  items: DashboardAccount[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type SaveAccountBody = {
  name: string;
  type: "GENERAL" | "PERSON";
  /** Hierarchy parent id from the selected tree node. Omit for roots. */
  parentId?: number;
  /** Explicit structural code (group levels). Never set for 4111 leaves. */
  code?: string;
  isGroup?: boolean;
};

export type UpdateAccountBody = {
  name?: string;
  isGroup?: boolean;
};

export type DashboardCurrency = {
  id: number;
  title: string;
  shortCode: string;
  symbol: string;
  rate: string;
};

export type DashboardAccountingDocumentQuery = {
  page: number;
  limit: number;
  search?: string;
  currencyId?: number;
  dateFrom?: string;
  dateTo?: string;
  accountId?: number;
};

export type DashboardPostingLookupQuery = {
  family: "4" | "5";
  search?: string;
  limit?: number;
};

export type DashboardPostingLookup = {
  id: number;
  code: string;
  name: string;
  personName: string | null;
  parentId: number | null;
};

export type ReceiptAllocationInput = {
  accountId: number;
  amount: number;
  description?: string;
};

export type SaveReceiptBody = {
  accountId: number;
  currencyId: number;
  allocations: ReceiptAllocationInput[];
  date?: string;
  description?: string;
  notes?: string;
  comments?: string;
  idempotencyKey?: string;
  installmentId?: number;
};

export type SavePaymentBody = {
  accountId: number;
  currencyId: number;
  allocations: ReceiptAllocationInput[];
  date?: string;
  description?: string;
  notes?: string;
  comments?: string;
  idempotencyKey?: string;
};

export type DashboardReceiptAllocation = {
  accountId: number;
  accountCode: string;
  accountName: string;
  amount: string;
  description: string | null;
};

export type DashboardReceiptCurrency = {
  id: number;
  title: string;
  shortCode: string;
  symbol: string;
  rate: string;
};

export type DashboardReceipt = {
  id: number;
  nb: number;
  parentId: number | null;
  parentName: string;
  accountId: number;
  accountCode: string;
  amount: string;
  total: string;
  allocations: DashboardReceiptAllocation[];
  currency: DashboardReceiptCurrency | null;
  currencyId: number | null;
  currencyRate: string | null;
  description: string | null;
  notes: string | null;
  comments: string | null;
  dateCreated: string;
};

export type DashboardInstallment = {
  id: number;
  accountId: number;
  account: { id: number; code: string; name: string };
  amount: string;
  yearId: number;
  year: { id: number; title: string };
  date: string | null;
  paid: boolean;
  receiptId: number | null;
  dateCreated: string;
};
export type DashboardInstallmentsResponse = { items: DashboardInstallment[]; page: number; limit: number; total: number; totalPages: number };
export type InstallmentRowInput = { amount: number; date?: string };

export type DashboardReceiptsResponse = {
  items: DashboardReceipt[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardPayment = {
  id: number;
  nb: number;
  accountId: number;
  accountCode: string;
  accountName: string;
  amount: string;
  total: string;
  allocations: DashboardReceiptAllocation[];
  currency: DashboardReceiptCurrency | null;
  currencyId: number | null;
  currencyRate: string | null;
  description: string | null;
  notes: string | null;
  comments: string | null;
  dateCreated: string;
};

export type DashboardItemType = { id: number; name: string };
export type DashboardItem = {
  id: number;
  name: string;
  price: string;
  itemTypeId: number;
  itemType: DashboardItemType;
  createdAt: string;
};
export type DashboardItemsResponse = {
  items: DashboardItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
export type SaveDashboardItemBody = {
  name: string;
  itemTypeId: number;
  price: number;
};

export type DashboardRegistrationPackageItem = {
  id: number;
  itemId: number;
  price: string;
  mandatory: boolean;
  currencyId: number | null;
  item: DashboardItem;
  currency: DashboardCurrency | null;
};
export type DashboardRegistrationPackageClass = {
  id: number;
  classId: number;
  class: {
    id: number;
    className: string;
    classLevel: number;
    stageId: number;
    stage: { id: number; title: string };
  };
};
export type DashboardRegistrationPackage = {
  id: number;
  name: string;
  yearId: number;
  dateCreated: string;
  year: DashboardYear;
  items?: DashboardRegistrationPackageItem[];
  classes?: DashboardRegistrationPackageClass[];
  _count: { items: number; classes: number };
};
export type DashboardRegistrationPackagesResponse = {
  items: DashboardRegistrationPackage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
export type SaveDashboardRegistrationPackageBody = {
  name: string;
  yearId: number;
  items: Array<{
    itemId: number;
    price: number;
    mandatory: boolean;
    currencyId: number;
  }>;
  classIds: number[];
};

export type DashboardPackageClassOption = {
  id: number;
  className: string;
  classLevel: number;
  position: number;
  stageId: number;
  stage: { title: string; position: number };
};

export type DashboardPaymentsResponse = {
  items: DashboardPayment[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardInvoiceDetailInput = {
  itemId: number;
  unitPrice?: number;
  quantity?: number;
  description?: string;
  forRegistrationId?: number;
};

export type SaveInvoiceBody = {
  parentId: number;
  currencyId: number;
  details: DashboardInvoiceDetailInput[];
  date?: string;
  description?: string;
  notes?: string;
  comments?: string;
  idempotencyKey?: string;
};

export type DashboardInvoiceDetail = {
  id: number;
  itemId: number;
  itemName: string;
  unitPrice: string;
  quantity: string;
  lineTotal: string;
  description: string | null;
  forRegistrationId: number | null;
  forRegistrationLabel: string | null;
};

export type DashboardInvoice = {
  id: number;
  nb: number;
  parentId: number;
  parentName: string;
  accountId: number;
  accountCode: string;
  total: string;
  details: DashboardInvoiceDetail[];
  currency: DashboardReceiptCurrency | null;
  currencyId: number | null;
  currencyRate: string | null;
  description: string | null;
  dateCreated: string;
};

export type DashboardInvoicesResponse = {
  items: DashboardInvoice[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardInvoicesQuery = DashboardAccountingDocumentQuery & {
  parentId?: number;
};

export type DashboardRecordRowInput = {
  accountId: number;
  debit?: number;
  credit?: number;
  description?: string;
};

export type SaveRecordBody = {
  currencyId: number;
  rows: DashboardRecordRowInput[];
  date?: string;
  description?: string;
  notes?: string;
  comments?: string;
  idempotencyKey?: string;
};

export type DashboardRecordRow = {
  accountId: number;
  accountCode: string;
  accountName: string;
  debit: string;
  credit: string;
  description: string | null;
};

export type DashboardRecord = {
  id: number;
  nb: number;
  totalDebit: string;
  totalCredit: string;
  rows: DashboardRecordRow[];
  currency: DashboardReceiptCurrency | null;
  currencyId: number | null;
  currencyRate: string | null;
  description: string | null;
  notes: string | null;
  comments: string | null;
  dateCreated: string;
};

export type DashboardRecordsResponse = {
  items: DashboardRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardStatementQuery = {
  accountId: number;
  dateFrom?: string;
  dateTo?: string;
  documentType?: string;
  search?: string;
  page: number;
  limit: number;
};

export type DashboardStatementRow = {
  date: string;
  documentType: string;
  documentNb: number | null;
  documentId: number | null;
  documentKind: string | null;
  description: string | null;
  debit: string;
  credit: string;
  balance: string;
  currencyShortCode: string;
  currencySymbol: string;
};

export type DashboardStatementSummary = {
  currencyId: number;
  shortCode: string;
  symbol: string;
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
};

export type DashboardStatement = {
  accountId: number;
  accountCode: string;
  accountName: string;
  accountType: string;
  summaries: DashboardStatementSummary[];
  rows: DashboardStatementRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardPackagePreviewItem = {
  itemId: number;
  itemName: string;
  itemType: string;
  price: string;
  basePrice: string;
  mandatory: boolean;
  currencyId: number | null;
  currency: DashboardCurrency | null;
};

export type DashboardPackagePreviewParent = {
  parentId: number;
  parentName: string;
  accountId: number | null;
  accountCode: string | null;
  hasAccountingAccount: boolean;
};

export type DashboardPackagePreview = {
  package: {
    id: number;
    name: string;
    items: DashboardPackagePreviewItem[];
  } | null;
  parent: DashboardPackagePreviewParent | null;
  className: string;
  yearTitle: string;
};

export type DashboardParentRegistration = {
  id: number;
  studentId: number;
  studentName: string;
  className: string;
  sectionTitle: string;
  yearTitle: string;
  label: string;
};

export type SaveRegistrationInvoiceItemBody = {
  itemId: number;
  unitPrice?: number;
  quantity?: number;
  description?: string;
};

export type SaveRegistrationWithInvoiceBody = {
  studentId: number;
  classId: number;
  sectionId: number;
  currencyId?: number;
  items: SaveRegistrationInvoiceItemBody[];
  date?: string;
  description?: string;
  idempotencyKey?: string;
};

export type DashboardRegistrationWithInvoice = {
  registrationId: number;
  invoice: DashboardInvoice;
};

export type ClassGradeReportResult = "passed" | "failed" | "incomplete";

export type ClassGradeReportAssessment = {
  gradeTypeId: number;
  title: string;
  isCalculated: boolean;
};

export type ClassGradeReportPeriod = ClassGradeReportAssessment & {
  assessments: ClassGradeReportAssessment[];
};

export type ClassGradeReportCourse = {
  classCourseId: number;
  courseId: number;
  courseTitle: string;
  coefficient: number;
  parentClassCourseId: number | null;
  isParent: boolean;
  componentAllocationIncomplete: boolean;
};

export type ClassGradeReportCell = {
  score: number | null;
  maxGrade: number | null;
  display: string | null;
  calculated: boolean;
  incomplete: boolean;
};

export type ClassGradeReportStudent = {
  registrationId: number;
  studentId: number;
  studentName: string;
  /** Keyed by Course.id. */
  cells: Record<string, ClassGradeReportCell>;
  marksSum: number | null;
  scaledAverage: number | null;
  displayAverage: string | null;
  result: ClassGradeReportResult;
  appreciation: string | null;
  rank: number | null;
  hasHierarchyConflict: boolean;
};

export type ClassGradeReportResponse = {
  school: { id: number; name: string; logo: string | null };
  year: { id: number; title: string };
  class: { id: number; name: string };
  section: { id: number; title: string };
  gradeForm: {
    id: number;
    title: string;
    direction: string;
    gradeFormatId: number;
    average: number;
    minimum: number;
    gradeBackground?: string | null;
  } | null;
  /** Grade card settings of the section's academic year (display only). */
  cardSettings?: GradeCardPresentation;
  periods: ClassGradeReportPeriod[];
  selected: {
    gradeTypeId: number;
    title: string;
    periodGradeTypeId: number;
    periodTitle: string;
  } | null;
  courses: ClassGradeReportCourse[];
  coefficientsTotal: number;
  students: ClassGradeReportStudent[];
  summary: {
    totalStudents: number;
    passed: number;
    failed: number;
    incomplete: number;
    passRate: number | null;
  };
};

export type ClassGradeReportQuery = {
  classId: number;
  sectionId: number;
  yearId?: number;
  gradeTypeId?: number;
};

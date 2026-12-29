// CodeSoch — Shared Domain Types (Multi-Tenant RBAC + Proctoring)

export type Role = "SUPER_ADMIN" | "COLLEGE_ADMIN" | "FACULTY" | "STUDENT";

export type TenantModule = "ACADEMIC" | "TPC" | "CORPORATE_OA";

export type CollegeStatus = "ACTIVE" | "SUSPENDED" | "TRIAL";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type Language = "JAVASCRIPT" | "PYTHON" | "CPP" | "JAVA";

export type ExamStatus = "DRAFT" | "SCHEDULED" | "LIVE" | "ENDED";

export type AttemptStatus =
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "AUTO_SUBMITTED"
  | "FLAGGED";

export type ViolationType =
  | "TAB_SWITCH"
  | "WINDOW_BLUR"
  | "FULLSCREEN_EXIT"
  | "COPY_PASTE_ATTEMPT"
  | "DEVTOOLS_OPENED"
  | "EXTENSION_DETECTED"
  | "MULTI_MONITOR_DETECTED"
  | "SCREEN_SHARE_ATTEMPT"
  | "SHORTCUT_BLOCKED"
  | "CONTEXT_MENU_BLOCKED"
  | "HEARTBEAT_TIMEOUT"
  | "CAMERA_BLOCKED"
  | "MIC_BLOCKED"
  | "NO_FACE_DETECTED"
  | "MULTIPLE_PERSONS_DETECTED"
  | "PHONE_DETECTED"
  | "LOOKING_AWAY_DETECTED"
  | "VOICE_ACTIVITY_DETECTED"
  | "MULTIPLE_VOICES_DETECTED"
  | "PARTIAL_SCREEN_SHARE"
  | "SCREEN_SHARE_STOPPED"
  | "SYNTHETIC_INPUT_DETECTED"
  | "AUTO_TYPER_DETECTED"
  | "IP_CHANGED"
  | "MULTIPLE_DEVICE_LOGIN";

export type HumanReviewStatus = "NONE" | "PENDING" | "CLEARED" | "DISQUALIFIED";

export type ViolationSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface College {
  id: string;
  name: string;
  slug: string;
  domain: string;
  city: string;
  status: CollegeStatus;
  plan: "STARTER" | "GROWTH" | "ENTERPRISE";
  enabledModules: TenantModule[];
  maxStudents: number;
  activeStudents: number;
  ssoEnabled: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  collegeId: string | null; // null only for SUPER_ADMIN
  // Common profile fields
  phone?: string;
  gender?: string;
  dob?: string;
  address?: string;
  // Student academic profile fields
  rollNumber?: string;
  fatherName?: string;
  course?: string; // e.g., B.Tech, BCA, MCA
  department?: string; // Branch / Dept
  batch?: string; // e.g., 2022-2026
  semester?: number;
  cgpa?: string;
  // Faculty / Staff profile fields
  employeeId?: string;
  designation?: string;
  qualification?: string;
  specialization?: string;
  joiningDate?: string;
  isActive: boolean;
  lastLoginAt?: string;
  activeSessionId?: string;
  lastLoginIp?: string;
  referencePhotoUrl?: string;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash"> & {
  collegeName?: string;
};

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  collegeId: string | null;
  collegeName: string;
  enabledModules: TenantModule[];
  activePortal?: TenantModule;
  sid?: string;
  exp: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
  durationMin: number;
  contentMd: string;
  starterCode: string;
}

export interface Course {
  id: string;
  collegeId: string | null;
  assignedCollegeIds?: string[]; // empty/undefined = global to all colleges
  title: string;
  slug: string;
  description: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  durationHrs: number;
  lessons: Lesson[];
  problemIds?: string[];
}

export interface TestCase {
  id: string;
  input: string;
  expected: string;
  isHidden: boolean;
}

export interface Problem {
  id: string;
  collegeId: string | null;
  title: string;
  slug: string;
  difficulty: Difficulty;
  category: string;
  description: string;
  constraints: string;
  starterJs: string;
  starterPy: string;
  starterCpp: string;
  starterJava: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  testCases: TestCase[];
}

export interface ExamConfig {
  id: string;
  collegeId: string;
  creatorId: string;
  creatorName: string;
  title: string;
  courseCode: string;
  description: string;
  durationMin: number;
  maxStrikes: number;
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
  detectExtensions: boolean;
  detectScreenShare: boolean;
  requireSingleMonitor: boolean;
  requireCamera?: boolean;
  requireMicrophone?: boolean;
  requireSecureBrowser?: boolean;
  requireMobileCam?: boolean;
  status: ExamStatus;
  problemIds: string[];
  startsAt: string;
  endsAt: string;
  createdAt: string;
}

export interface ProctorViolation {
  id: string;
  attemptId: string;
  examId: string;
  userId: string;
  studentName: string;
  rollNumber?: string;
  type: ViolationType;
  severity: ViolationSeverity;
  message: string;
  evidenceImage?: string; // base64 JPEG proof snapshot for camera/gaze/person flags
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  collegeId: string;
  userId: string;
  studentName: string;
  rollNumber?: string;
  status: AttemptStatus;
  strikes: number;
  riskScore: number;
  score: number;
  maxScore: number;
  startedAt: string;
  submittedAt?: string;
  lastHeartbeat: string;
  answers: Record<string, { code: string; language: Language }>;
  needsHumanReview?: boolean;
  reviewStatus?: HumanReviewStatus;
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  cameraFlagCount?: number;
  voiceFlagCount?: number;
  // Feature 1: Live Selfie / ID Verification
  idVerified?: boolean;
  idPhotoSnapshot?: string;
  idVerifiedAt?: string;
  // Feature 2: Code Replay Snapshots
  codeReplay?: Array<{ ts: string; problemId: string; code: string; len: number }>;
  // Feature 3: Single-Device Session Lock + IP Anomaly
  startIp?: string;
  lastIp?: string;
  sessionId?: string;
  // Feature 4: Mobile Secondary Camera (QR side/desk view)
  mobileCamToken?: string;
  mobileSnapshots?: Array<{ ts: string; image: string }>;
}

export interface Submission {
  id: string;
  userId: string;
  problemId: string;
  attemptId?: string;
  language: Language;
  code: string;
  status: "ACCEPTED" | "WRONG_ANSWER" | "RUNTIME_ERROR" | "QUEUED";
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  output: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  collegeId: string | null;
  userId: string | null;
  userName: string;
  action: string;
  entity: string;
  entityId?: string;
  details: string;
  createdAt: string;
}

export type PrepCategory =
  | "CODING"
  | "APTITUDE"
  | "ENGLISH_VERBAL"
  | "OS"
  | "NETWORKS"
  | "SYSTEM_DESIGN";

export interface PracticeQuestion {
  id: string;
  category: Exclude<PrepCategory, "CODING">;
  topic: string;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PracticeTestAttempt {
  id: string;
  userId: string;
  collegeId: string | null;
  category: Exclude<PrepCategory, "CODING">;
  score: number;
  totalQuestions: number;
  accuracyPct: number;
  timeTakenSec: number;
  weakTopics: string[];
  createdAt: string;
}

export interface InterviewTurn {
  question: string;
  answer: string;
  score: number; // 0-100
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface InterviewSession {
  id: string;
  userId: string;
  collegeId: string | null;
  track: string; // e.g. "SDE-1 Full Stack", "Backend Engineer", "Core CS"
  companyStyle: string; // e.g. "Product (FAANG-style)", "Service (TCS/Infosys)"
  status: "IN_PROGRESS" | "COMPLETED";
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  summary: string;
  turns: InterviewTurn[];
  createdAt: string;
  completedAt?: string;
}

export type InquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "DEMO_SCHEDULED"
  | "DEPLOYED"
  | "CLOSED";

export type InquiryActionType = "DEPLOY" | "CONTACT";

export interface ServiceInquiry {
  id: string;
  product: string;
  actionType: InquiryActionType;
  name: string;
  email: string;
  phone: string;
  organization: string;
  batchSize?: string;
  message: string;
  status: InquiryStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ShortlistStatus = "PENDING" | "SHORTLISTED" | "REJECTED";

export interface OaInvite {
  id: string;
  token: string; // cryptographically unique link token
  examId: string;
  collegeId: string; // company tenant id
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  status: "INVITED" | "IN_PROGRESS" | "COMPLETED";
  shortlistStatus: ShortlistStatus;
  score: number;
  maxScore: number;
  strikes: number;
  riskScore: number;
  solvedProblemIds: string[];
  startedAt?: string;
  submittedAt?: string;
  createdAt: string;
}

export interface CppCourseSettings {
  sequentialLock: boolean;
  adminUnlockedUnits: number[]; // force-unlocked by admin
  adminLockedUnits: number[]; // force-locked by admin
}

export interface DatabaseState {
  colleges: College[];
  users: User[];
  courses: Course[];
  completedLessons: Record<string, string[]>; // userId -> lessonIds
  problems: Problem[];
  exams: ExamConfig[];
  attempts: ExamAttempt[];
  violations: ProctorViolation[];
  submissions: Submission[];
  auditLogs: AuditLog[];
  practiceAttempts: PracticeTestAttempt[];
  interviewSessions: InterviewSession[];
  inquiries: ServiceInquiry[];
  customQuestions: PracticeQuestion[];
  oaInvites: OaInvite[];
  cppCompletedUnits?: Record<string, number[]>; // userId -> unit numbers completed
  cppSettings?: CppCourseSettings;
}

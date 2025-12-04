export type SessionRole = "admin" | "student" | "teacher";

export interface StudentProfile {
  password: string;
  enrolledCourseTitles: string[];
}

export const ADMIN_CREDENTIALS = {
  username: "angelc",
  password: "56692003",
} as const;

export const STUDENT_PROFILES: Record<string, StudentProfile> = {
  student1: {
    password: "1234",
    enrolledCourseTitles: [
      "Mathematics 101",
      "English 101",
      "Chemistry 101",
      "Computer Science 101",
    ],
  },
};

export const SESSION_COOKIE_NAME = "app_session";

export interface SessionPayload {
  role: SessionRole;
  username: string;
  issuedAt: number;
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function createSessionPayload(
  role: SessionRole,
  username: string
): SessionPayload {
  return {
    role,
    username: normalizeUsername(username),
    issuedAt: Date.now(),
  };
}

export function serializeSession(payload: SessionPayload): string {
  return JSON.stringify(payload);
}

export function parseSession(value?: string | null): SessionPayload | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<SessionPayload>;
    if (
      parsed &&
      (parsed.role === "admin" || parsed.role === "student" || parsed.role === "teacher") &&
      typeof parsed.username === "string"
    ) {
      return {
        role: parsed.role,
        username: parsed.username,
        issuedAt: typeof parsed.issuedAt === "number" ? parsed.issuedAt : Date.now(),
      };
    }
  } catch (err) {
    console.error("Failed to parse session cookie", err);
  }
  return null;
}


import crypto from "crypto";
import { cookies } from "next/headers";
import type { Role, SessionPayload, TenantModule } from "./types";

const SESSION_COOKIE_NAME = "codesoch_session";

declare global {
  // eslint-disable-next-line no-var
  var __codesochSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 24) {
    return process.env.SESSION_SECRET;
  }
  if (!globalThis.__codesochSessionSecret) {
    // Generate a cryptographically strong ephemeral key per process (no hardcoded secret!)
    globalThis.__codesochSessionSecret = crypto.randomBytes(32).toString("hex");
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[CodeSoch Security] SESSION_SECRET env var not set (or < 24 chars). Using ephemeral random secret; set SESSION_SECRET for persistent multi-instance sessions."
      );
    }
  }
  return globalThis.__codesochSessionSecret;
}

const SESSION_SECRET = getSessionSecret();

const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

// Password hashing using Node built-in scrypt (zero external native deps)
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// HMAC-signed session token
export function signSession(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    // Only mark Secure when HTTPS is explicitly enabled (avoids breaking local HTTP next start)
    secure: process.env.FORCE_SECURE_COOKIE === "true",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

// RBAC & Multi-Tenant Guards
export function hasRole(session: SessionPayload, allowed: Role[]): boolean {
  return allowed.includes(session.role);
}

export function assertTenantAccess(
  session: SessionPayload,
  targetCollegeId: string | null
): boolean {
  if (session.role === "SUPER_ADMIN") return true;
  if (!session.collegeId || !targetCollegeId) return false;
  return session.collegeId === targetCollegeId;
}

export function hasModule(
  session: SessionPayload,
  mod: TenantModule
): boolean {
  if (session.role === "SUPER_ADMIN") return true;
  const mods = session.enabledModules ?? ["ACADEMIC", "TPC"];
  return mods.includes(mod);
}

export function getHomePathForRole(
  role: Role,
  enabledModules: TenantModule[] = ["ACADEMIC", "TPC"]
): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "COLLEGE_ADMIN":
      return "/admin";
    case "FACULTY":
      if (enabledModules.includes("CORPORATE_OA") && !enabledModules.includes("ACADEMIC") && !enabledModules.includes("TPC")) {
        return "/oa";
      }
      if (enabledModules.includes("TPC") && !enabledModules.includes("ACADEMIC")) {
        return "/tpc";
      }
      return "/faculty";
    case "STUDENT":
    default:
      return "/student";
  }
}

export { SESSION_COOKIE_NAME };

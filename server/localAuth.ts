import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../drizzle/schema";
import { ENV } from "./_core/env";

const scrypt = promisify(scryptCallback);
const PASSWORD_PREFIX = "scrypt-v1";
const SESSION_TYPE = "trama-local";
const SESSION_DURATION = "14d";

function sessionSecret() {
  if (ENV.cookieSecret.length < 32) {
    throw new Error("JWT_SECRET precisa ter pelo menos 32 caracteres para autenticação local.");
  }
  return new TextEncoder().encode(ENV.cookieSecret);
}

export function validatePassword(password: string) {
  if (password.length < 12) throw new Error("A senha precisa ter ao menos 12 caracteres.");
  if (password.length > 256) throw new Error("A senha informada é longa demais.");
}

export async function hashPassword(password: string) {
  validatePassword(password);
  const salt = randomBytes(16).toString("base64url");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${PASSWORD_PREFIX}$${salt}$${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, storedHash: string | null) {
  if (!storedHash) return false;
  const [prefix, salt, encodedHash] = storedHash.split("$");
  if (prefix !== PASSWORD_PREFIX || !salt || !encodedHash) return false;
  const expected = Buffer.from(encodedHash, "base64url");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function createLocalSessionToken(user: User) {
  return new SignJWT({ kind: SESSION_TYPE, userId: user.id, passwordChangedAt: user.passwordChangedAt?.getTime() ?? null })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(SESSION_DURATION)
    .sign(sessionSecret());
}

export async function verifyLocalSessionToken(token: string | undefined | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (payload.kind !== SESSION_TYPE || typeof payload.userId !== "number") return null;
    return { userId: payload.userId, passwordChangedAt: typeof payload.passwordChangedAt === "number" ? payload.passwordChangedAt : null };
  } catch {
    return null;
  }
}

import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from '@prisma/client';
import type { NextRequest } from 'next/server';

export const AUTH_COOKIE_NAME = 'od_auth_token';

export interface TokenPayload {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
  propertyIds: string[];
  avatarUrl?: string | null;
}

/**
 * The secret behind every sign-in and calendar link. It has no default on purpose: a key written
 * in the code would let anyone who can read the repository sign in as an admin.
 */
export function signingSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 random characters. See .env.example.');
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a JWT token with the given user payload
 */
export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(signingSecret());
}

/**
 * Verifies a JWT token and returns the typed payload or null
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  const secret = signingSecret();
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

/**
 * The sign-in token sent with a request: a Bearer header, otherwise the cookie
 */
export function readToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) return authHeader.substring(7);
  return request.cookies.get(AUTH_COOKIE_NAME)?.value ?? null;
}

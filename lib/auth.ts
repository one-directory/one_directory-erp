import bcrypt from 'bcryptjs';
import type { UserRole } from '@prisma/client';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readToken, verifyToken, type TokenPayload } from '@/lib/session';

export { AUTH_COOKIE_NAME, signToken, type TokenPayload } from '@/lib/session';

/**
 * Hashes a plaintext password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Compares plaintext password with stored bcrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * The signed-in member of staff, or null. The account is read from the database every time, so
 * deactivating someone or changing their role takes effect at once, not when their cookie expires.
 */
export async function getSessionUser(request: NextRequest): Promise<TokenPayload | null> {
  const token = readToken(request);
  const claims = token ? await verifyToken(token) : null;
  if (!claims) return null;

  return prisma.user.findUnique({
    where: { id: claims.id, isActive: true },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      department: true,
      propertyIds: true,
      avatarUrl: true,
    },
  });
}

/**
 * Helper to enforce authentication & role check in API routes
 */
export async function requireAuth(
  request: NextRequest,
  allowedRoles?: UserRole[]
): Promise<{ user: TokenPayload } | { error: string; status: number }> {
  const user = await getSessionUser(request);

  if (!user) {
    return { error: 'Authentication required. Please sign in.', status: 401 };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      error: `Forbidden: role '${user.role}' does not have permission to perform this action.`,
      status: 403,
    };
  }

  return { user };
}

/**
 * First line of every API route: the response to send back when the caller isn't signed in (or
 * doesn't have one of the given roles), or null when they may continue
 */
export async function denyUnlessSignedIn(
  request: NextRequest,
  allowedRoles?: UserRole[]
): Promise<NextResponse | null> {
  const result = await requireAuth(request, allowedRoles);
  if ('user' in result) return null;
  return NextResponse.json({ success: false, error: result.error }, { status: result.status });
}

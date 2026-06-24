/**
 * Simple password hashing for MVP demo.
 *
 * IMPORTANT: This is NOT production-ready. For production, use:
 * - bcrypt or argon2 on the backend
 * - Proper salt management
 * - Multiple rounds
 *
 * This implementation uses Web Crypto API with a simple salt.
 */

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.randomUUID();
  const data = encoder.encode(password + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${salt}:${hashHex}`;
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  const [salt, hashHex] = hashedPassword.split(':');
  const encoder = new TextEncoder();
  const data = encoder.encode(password + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const computedHashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return computedHashHex === hashHex;
}

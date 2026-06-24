import { generateId } from '../../utils';
import { db } from '../../db';
import type { User } from '../../types/domain';
import * as passwordUtil from './password';

interface Session {
  userId: string;
  username: string;
  email: string;
}

const SESSION_KEY = 'daily-boards-session';

export async function register(
  username: string,
  email: string,
  passwordText: string
): Promise<void> {
  const existingUser = await db.users.where('email').equals(email).first();

  if (existingUser) {
    throw new Error('Email already registered');
  }

  const existingUsername = await db.users.where('username').equals(username).first();

  if (existingUsername) {
    throw new Error('Username already taken');
  }

  const passwordHash = await passwordUtil.hashPassword(passwordText);

  const user: User = {
    id: generateId(),
    username,
    email,
    passwordHash,
    createdAt: Date.now(),
  };

  await db.users.add(user);
}

export async function login(email: string, passwordText: string): Promise<Session> {
  const user = await db.users.where('email').equals(email).first();

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await passwordUtil.verifyPassword(passwordText, user.passwordHash);

  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  const session: Session = {
    userId: user.id,
    username: user.username,
    email: user.email,
  };

  setSession(session);
  return session;
}

export async function logout(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
}

export async function getSession(): Promise<Session | null> {
  const session = localStorage.getItem(SESSION_KEY);
  if (!session) return null;
  try {
    return JSON.parse(session);
  } catch {
    return null;
  }
}

export function setSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

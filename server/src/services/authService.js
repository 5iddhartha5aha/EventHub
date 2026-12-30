import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/userRepository.js';
import { verifyGoogleToken } from '../utils/googleVerifier.js';
import { AppError } from '../utils/AppError.js';
import { isNonEmptyString, isValidEmail } from '../utils/validators.js';

const MIN_PASSWORD_LENGTH = 8;

const toPublicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function validateRegistration({ name, email, password }) {
  const errors = {};
  if (!isNonEmptyString(name)) errors.name = 'Name is required';
  if (!isValidEmail(email)) errors.email = 'A valid email is required';
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Object.keys(errors).length) throw new AppError('Validation failed', 400, errors);
}

/**
 * Google is only the authority for Gmail and Google Workspace addresses, so only
 * those may take over an existing account with the same email.
 */
const isGoogleAuthoritative = ({ email, hd }) => email.toLowerCase().endsWith('@gmail.com') || Boolean(hd);

async function findOrCreateGoogleUser(profile) {
  const known = await userRepository.findByGoogleId(profile.sub);
  if (known) return known;

  const email = profile.email.toLowerCase();
  const existing = await userRepository.findByEmail(email);
  if (!existing) {
    return userRepository.create({ name: profile.name?.trim() || email.split('@')[0], email, googleId: profile.sub });
  }
  if (existing.googleId) throw new AppError('This email is linked to a different Google account', 401);
  if (!isGoogleAuthoritative(profile)) {
    throw new AppError('This email already has an account. Log in with your password', 409);
  }
  // Registration does not verify email, so whoever set the old password may not
  // own this address. Removing it stops them getting back in.
  return userRepository.linkGoogle(existing, profile.sub);
}

export const authService = {
  /** Signs in (or signs up) with a Google ID token and issues our own JWT. */
  async loginWithGoogle({ credential } = {}) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) throw new AppError('Google sign-in is not configured', 503);
    if (!isNonEmptyString(credential)) throw new AppError('Google credential is required', 400);

    const profile = await verifyGoogleToken(credential, clientId);
    if (!profile?.email || !profile.email_verified) {
      throw new AppError('Your Google email is not verified', 401);
    }
    const user = await findOrCreateGoogleUser(profile);
    return { token: signToken(user), user: toPublicUser(user) };
  },

  /** Registers a normal user. The role is never taken from client input. */
  async register(input = {}) {
    validateRegistration(input);
    const email = input.email.trim().toLowerCase();

    if (await userRepository.findByEmail(email)) {
      throw new AppError('Email is already registered', 409);
    }

    const rounds = Number(process.env.BCRYPT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(input.password, rounds);
    const user = await userRepository.create({ name: input.name.trim(), email, passwordHash });
    return { token: signToken(user), user: toPublicUser(user) };
  },

  /** Verifies credentials; uses one generic message so accounts can't be enumerated. */
  async login({ email, password } = {}) {
    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      throw new AppError('Email and password are required', 400);
    }
    const user = await userRepository.findByEmail(email);
    const ok = user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) throw new AppError('Invalid email or password', 401);
    return { token: signToken(user), user: toPublicUser(user) };
  },
};

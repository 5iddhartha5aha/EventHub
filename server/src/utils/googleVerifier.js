import { OAuth2Client } from 'google-auth-library';
import { AppError } from './AppError.js';

const client = new OAuth2Client();

/**
 * Checks a Google ID token (signature, expiry, issuer and that it was issued
 * for our app) and returns its claims.
 */
export async function verifyGoogleToken(credential, clientId) {
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    return ticket.getPayload();
  } catch {
    throw new AppError('Google sign-in failed', 401);
  }
}

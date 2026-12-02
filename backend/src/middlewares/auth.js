import { auth, db } from '../config/firebase.js';

export async function requireSession(request, response, next) {
  try {
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return response.status(401).json({ message: 'Sign in first.' });
    request.user = await auth.verifyIdToken(token, true);
    next();
  } catch { response.status(401).json({ message: 'Invalid session.' }); }
}

export async function requireProfile(request, response, next) {
  try {
    if (!request.user.email_verified) {
      return response.status(403).json({ message: 'Verify your email first.' });
    }
    const document = await db.collection('users').doc(request.user.uid).get();
    if (!document.exists) return response.status(403).json({ message: 'Complete your profile.' });
    request.profile = document.data();
    if (!request.profile.active) return response.status(403).json({ message: 'Account disabled.' });
    next();
  } catch (error) { next(error); }
}

export function allowRoles(...roles) {
  return (request, response, next) => roles.includes(request.profile?.role)
    ? next()
    : response.status(403).json({ message: 'Insufficient permissions.' });
}

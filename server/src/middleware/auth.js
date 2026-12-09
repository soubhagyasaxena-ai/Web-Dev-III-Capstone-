// Authentication: who is making this request?
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { unauthorized } from '../utils/errors.js';

export const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET); // checks signature and expiry
  } catch {
    throw unauthorized();
  }
  req.user = await User.findById(payload.sub).lean();
  if (!req.user) throw unauthorized();
  next();
}

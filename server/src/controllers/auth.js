import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { signToken } from '../middleware/auth.js';
import { conflict, invalid, unauthorized } from '../utils/errors.js';
import { pick, rules } from '../utils/validate.js';
import { userView } from '../utils/views.js';

const SALT_ROUNDS = 12; // higher is slower to brute-force
const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

export async function register(req, res) {
  const { name, email, password } = pick(req.body, { name: rules.text(60), email: rules.email, password: rules.password });
  if (await User.exists({ email })) throw conflict('That email is already registered.', { email: 'That email is already registered.' });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, SALT_ROUNDS) });
  res.status(201).json({ data: { token: signToken(user._id), user: userView(user) } });
}

export async function login(req, res) {
  const { email, password } = pick(req.body, { email: rules.email, password: rules.text(72) });
  const user = await User.findOne({ email }).lean();
  // The same message for both cases, so nobody can test which emails exist.
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) throw unauthorized('Wrong email or password.');
  res.json({ data: { token: signToken(user._id), user: userView(user) } });
}

export const me = (req, res) => res.json({ data: userView(req.user) });

// JWTs are stateless: the browser simply discards the token.
export const logout = (req, res) => res.json({ data: null });

export async function forgotPassword(req, res) {
  const { email } = pick(req.body, { email: rules.email });
  const user = await User.findOne({ email }).lean();
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne({ _id: user._id }, { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + 30 * 60000) });
    // No email service is configured. In development the link is printed in the server terminal.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Password reset link: ${(process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0]}/reset-password?token=${token}`);
    }
  }
  res.json({ data: null });
}

export async function resetPassword(req, res) {
  const { token, password } = pick(req.body, { token: rules.text(200), password: rules.password });
  const user = await User.findOne({ resetTokenHash: sha256(token) }).lean();
  if (!user || user.resetTokenExpires < new Date()) throw invalid('This reset link is invalid or has expired.');
  await User.updateOne({ _id: user._id }, {
    passwordHash: await bcrypt.hash(password, SALT_ROUNDS), resetTokenHash: null, resetTokenExpires: null,
  });
  res.json({ data: null });
}

export async function updateProfile(req, res) {
  const changes = pick(req.body, { name: rules.text(60), email: rules.email, avatarUrl: rules.url }, { partial: true });
  if (req.body.preferences !== undefined) {
    changes['preferences.emailNotifications'] = rules.bool(req.body.preferences?.emailNotifications, 'emailNotifications');
  }
  if (changes.email && changes.email !== req.user.email && (await User.exists({ email: changes.email }))) {
    throw conflict('That email is already in use.', { email: 'That email is already in use.' });
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { new: true, runValidators: true }).lean();
  res.json({ data: userView(user) });
}

export async function changePassword(req, res) {
  const { newPassword } = pick(req.body, { newPassword: rules.password });
  const current = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  // 400 rather than 401: the user is logged in, they only typed the old password wrongly.
  if (!(await bcrypt.compare(current, req.user.passwordHash))) {
    throw invalid('Current password is incorrect.', { currentPassword: 'Current password is incorrect.' });
  }
  await User.updateOne({ _id: req.user._id }, { passwordHash: await bcrypt.hash(newPassword, SALT_ROUNDS) });
  res.json({ data: null });
}

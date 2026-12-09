// Each rule checks the type as well as the value, so objects like {"$ne": null} are rejected.
import mongoose from 'mongoose';
import { invalid } from './errors.js';

const fail = (field, message) => { throw invalid(message, { [field]: message }); };

export const rules = {
  text: (max, { optional = false } = {}) => (v, field) => {
    if (typeof v !== 'string') fail(field, `${field} must be text.`);
    const value = v.trim();
    if (!optional && !value) fail(field, `${field} is required.`);
    if (value.length > max) fail(field, `${field} must be ${max} characters or fewer.`);
    return value;
  },
  email: (v, field) => {
    if (typeof v !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) fail(field, 'Enter a valid email address.');
    return v.trim().toLowerCase();
  },
  password: (v, field) => {
    if (typeof v !== 'string' || !/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(v)) fail(field, 'Use 8–72 characters with a letter and a number.');
    return v;
  },
  oneOf: (list) => (v, field) => (list.includes(v) ? v : fail(field, `${field} must be one of: ${list.join(', ')}.`)),
  bool: (v, field) => (typeof v === 'boolean' ? v : fail(field, `${field} must be true or false.`)),
  date: (v, field) => {
    const ok = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
    return ok ? v : fail(field, `${field} must be a real date.`);
  },
  optionalDate: (v, field) => (v === null || v === '' ? null : rules.date(v, field)),
  url: (v, field) => {
    if (v === '') return '';
    return typeof v === 'string' && v.length <= 500 && /^https?:\/\/\S+$/i.test(v) ? v : fail(field, 'Enter a link starting with http:// or https://');
  },
  ids: (v, field) => {
    if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !mongoose.isValidObjectId(x))) fail(field, `${field} must be a list of ids.`);
    return [...new Set(v)];
  },
  labels: (v, field) => {
    if (!Array.isArray(v) || v.length > 10 || v.some((x) => typeof x !== 'string' || x.length > 30)) fail(field, 'Use up to 10 short labels.');
    return [...new Set(v.map((x) => x.trim().toLowerCase()).filter(Boolean))];
  },
};

// Returns only the listed fields, so a client can never set things like ownerId or role by accident.
// partial = true is for updates: only the fields that were sent are checked.
export function pick(body, schema, { partial = false } = {}) {
  const out = {};
  for (const [field, rule] of Object.entries(schema)) {
    if (body[field] === undefined) {
      if (partial) continue;
      fail(field, `${field} is required.`);
    }
    out[field] = rule(body[field], field);
  }
  return out;
}

export const paging = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
};
export const meta = (total, { page, limit }) => ({ page, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const today = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86400000).toLocaleDateString('en-CA', { timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata' });

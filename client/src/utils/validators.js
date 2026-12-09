// Client-side checks improve the experience only. The backend must repeat every rule.
export const required = (label) => (v) => (String(v ?? '').trim() ? '' : `${label} is required.`);
export const email = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v ?? '') ? '' : 'Enter a valid email address.');
export const password = (v) => (/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(v ?? '') ? '' : 'Use 8–72 characters with at least one letter and one number.');
export const maxLength = (n) => (v) => (String(v ?? '').length <= n ? '' : `Keep this under ${n} characters.`);
export const httpUrl = (v) => (!v || /^https?:\/\/\S+\.\S+/i.test(v) ? '' : 'Enter a full link starting with http:// or https://');
export const matches = (key, message) => (v, all) => (v === all[key] ? '' : message);
export const notBefore = (key, message) => (v, all) => (!v || !all[key] || v >= all[key] ? '' : message);

export function validate(values, schema) {
  const errors = {};
  for (const [field, rules] of Object.entries(schema)) {
    const message = rules.map((rule) => rule(values[field], values)).find(Boolean);
    if (message) errors[field] = message;
  }
  return errors;
}

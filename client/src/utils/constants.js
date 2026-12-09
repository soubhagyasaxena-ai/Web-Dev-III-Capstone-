export const TASK_STATUSES = [
  { value: 'todo', label: 'To Do', color: '#8a93a8' },
  { value: 'in_progress', label: 'In Progress', color: '#3d52d5' },
  { value: 'review', label: 'Review', color: '#c27b0a' },
  { value: 'done', label: 'Done', color: '#15845c' },
];
export const PRIORITIES = [
  { value: 'low', label: 'Low', tone: 'slate' },
  { value: 'medium', label: 'Medium', tone: 'blue' },
  { value: 'high', label: 'High', tone: 'amber' },
  { value: 'urgent', label: 'Urgent', tone: 'red' },
];
export const PROJECT_STATUSES = [
  { value: 'planning', label: 'Planning', tone: 'slate' },
  { value: 'active', label: 'Active', tone: 'blue' },
  { value: 'on_hold', label: 'On hold', tone: 'amber' },
  { value: 'completed', label: 'Completed', tone: 'green' },
];
export const ROLES = [
  { value: 'owner', label: 'Owner / Admin' },
  { value: 'manager', label: 'Project Manager' },
  { value: 'member', label: 'Team Member' },
];
export const PROJECT_COLORS = ['#3d52d5', '#0f766e', '#b4540a', '#9d3c72', '#475569'];
export const findOption = (list, value) => list.find((o) => o.value === value) ?? { label: value, value };

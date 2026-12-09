// TEMPORARY SAMPLE DATA for UI previews only (VITE_USE_MOCK=true). All people are fictional.
const day = (offset) => {
  const d = new Date(Date.now() + offset * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ago = (hours) => new Date(Date.now() - hours * 3600000).toISOString();

export function createFixtures() {
  const users = [
    { id: 'u1', name: 'Asha Rao', email: 'owner@example.com', avatarUrl: '' },
    { id: 'u2', name: 'Dev Mehta', email: 'manager@example.com', avatarUrl: '' },
    { id: 'u3', name: 'Nila Thomas', email: 'member@example.com', avatarUrl: '' },
    { id: 'u4', name: 'Imran Shaikh', email: 'imran@example.com', avatarUrl: '' },
  ];
  const members = users.map((user, i) => ({ id: `m${i + 1}`, user, role: ['owner', 'manager', 'member', 'member'][i], joinedAt: ago(900 - i * 40) }));
  const workspace = { id: 'w1', name: 'Northwind Studio', description: 'Sample workspace for the UI preview.', inviteCode: 'SAMPLE-7K2Q' };

  const project = (id, name, color, status, memberIds, start, end, description) =>
    ({ id, name, color, status, memberIds, ownerId: 'u2', startDate: day(start), endDate: day(end), description, archived: false });
  const projects = [
    project('p1', 'Campus Events App', '#3d52d5', 'active', ['u1', 'u2', 'u3', 'u4'], -30, 24, 'Mobile-first app for discovering and registering for college events.'),
    project('p2', 'Website Redesign', '#0f766e', 'active', ['u2', 'u3'], -14, 40, 'Refresh the studio website with a faster, accessible design.'),
    project('p3', 'Onboarding Handbook', '#b4540a', 'planning', ['u2', 'u4'], 5, 60, 'A single source of truth for new joiners.'),
  ];

  const task = (id, projectId, title, status, priority, assigneeIds, due, labels = []) =>
    ({ id, projectId, title, status, priority, assigneeIds, dueDate: day(due), labels, description: `${title}. Sample description for the preview.`, attachments: [], createdAt: ago(200) });
  const tasks = [
    task('t1', 'p1', 'Design event detail screen', 'in_progress', 'high', ['u3'], 2, ['design']),
    task('t2', 'p1', 'Set up registration flow', 'todo', 'urgent', ['u3', 'u4'], -2, ['frontend']),
    task('t3', 'p1', 'Write onboarding copy', 'review', 'medium', ['u2'], 1, ['content']),
    task('t4', 'p1', 'Define event categories', 'done', 'low', ['u4'], -8, ['research']),
    task('t5', 'p1', 'Usability test with 5 students', 'todo', 'medium', ['u3'], 9, ['research']),
    task('t6', 'p2', 'Audit current pages', 'done', 'medium', ['u3'], -6, ['research']),
    task('t7', 'p2', 'Homepage wireframes', 'in_progress', 'high', ['u2', 'u3'], 4, ['design']),
    task('t8', 'p2', 'Accessibility checklist', 'todo', 'low', ['u3'], 15, ['quality']),
    task('t9', 'p3', 'Collect team FAQs', 'todo', 'low', ['u4'], 20, ['content']),
  ];
  tasks[0].attachments = [{ id: 'a1', name: 'Reference moodboard', url: 'https://example.com/moodboard' }];

  const milestones = [
    { id: 'ms1', projectId: 'p1', title: 'Design sign-off', dueDate: day(6), completed: false },
    { id: 'ms2', projectId: 'p1', title: 'Beta release', dueDate: day(21), completed: false },
    { id: 'ms3', projectId: 'p2', title: 'Content freeze', dueDate: day(12), completed: false },
  ];
  const comments = [
    { id: 'c1', taskId: 't1', author: users[1], body: 'Please include the venue map in the first fold.', createdAt: ago(20) },
    { id: 'c2', taskId: 't1', author: users[2], body: 'Added. Sharing a revised version today.', createdAt: ago(3) },
  ];
  const activity = [
    { id: 'x1', actor: users[2], action: 'commented on “Design event detail screen”', projectId: 'p1', taskId: 't1', createdAt: ago(3) },
    { id: 'x2', actor: users[1], action: 'moved “Write onboarding copy” to Review', projectId: 'p1', taskId: 't3', createdAt: ago(7) },
    { id: 'x3', actor: users[3], action: 'completed “Define event categories”', projectId: 'p1', taskId: 't4', createdAt: ago(30) },
    { id: 'x4', actor: users[0], action: 'created project “Onboarding Handbook”', projectId: 'p3', createdAt: ago(52) },
  ];
  const note = (id, type, message, taskId, hours, read) => ({ id, type, message, taskId, read, createdAt: ago(hours) });
  const notifications = [
    note('n1', 'comment', 'Dev Mehta commented on “Design event detail screen”', 't1', 2, false),
    note('n2', 'assignment', 'You were assigned “Set up registration flow”', 't2', 9, false),
    note('n3', 'deadline', '“Write onboarding copy” is due tomorrow', 't3', 14, false),
    note('n4', 'status', '“Audit current pages” moved to Done', 't6', 40, true),
  ];
  return { users, members, workspace, projects, tasks, milestones, comments, activity, notifications };
}

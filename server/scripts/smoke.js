// End-to-end check against your running server. Start the server, then run: npm run smoke
// It creates temporary accounts and a workspace, then deletes the workspace.
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let passed = 0, failed = 0;

async function call(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, meta: json.meta, error: json.error };
}
const check = (name, ok, info = '') => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${info}`}`); };
const expect = (name, res, status) => check(name, res.status === status, `(got ${res.status} ${res.error?.message ?? ''})`);

const stamp = Date.now();
const account = async (who) => {
  const body = { name: who, email: `${who}.${stamp}@smoke.test`, password: 'Smoke1234' };
  const res = await call('POST', '/auth/register', null, body);
  expect(`register ${who}`, res, 201);
  return { ...body, token: res.data?.token, id: res.data?.user.id };
};

const owner = await account('owner'), manager = await account('manager'), member = await account('member'), outsider = await account('outsider');
const o = owner.token, m = manager.token, u = member.token, x = outsider.token;

expect('duplicate email rejected', await call('POST', '/auth/register', null, owner), 409);
expect('wrong password rejected', await call('POST', '/auth/login', null, { email: owner.email, password: 'nope12345' }), 401);
expect('query injection rejected', await call('POST', '/auth/login', null, { email: { $ne: null }, password: 'x' }), 400);
expect('no token rejected', await call('GET', '/workspaces'), 401);
expect('bad token rejected', await call('GET', '/auth/me', 'abc.def.ghi'), 401);
const login = await call('POST', '/auth/login', null, { email: owner.email, password: owner.password });
check('login returns token and no password hash', Boolean(login.data?.token) && !JSON.stringify(login.data).includes('passwordHash'));

const ws = (await call('POST', '/workspaces', o, { name: 'Smoke Team', description: '' })).data;
check('workspace created with invite code', Boolean(ws?.inviteCode) && ws.role === 'owner');
const W = `/workspaces/${ws.id}`;
for (const t of [m, u]) expect('join by code', await call('POST', '/workspaces/join', t, { inviteCode: ws.inviteCode }), 201);
const members = (await call('GET', `${W}/members`, o)).data;
const memberRow = (id) => members.find((r) => r.user.id === id);
expect('owner promotes manager', await call('PATCH', `${W}/members/${memberRow(manager.id).id}`, o, { role: 'manager' }), 200);
expect('manager cannot change roles', await call('PATCH', `${W}/members/${memberRow(member.id).id}`, m, { role: 'manager' }), 403);
expect('outsider cannot see workspace', await call('GET', `${W}/members`, x), 404);

const dates = { startDate: '2030-01-01', endDate: '2030-03-01' };
expect('member cannot create project', await call('POST', `${W}/projects`, u, { name: 'No', ...dates }), 403);
expect('end before start rejected', await call('POST', `${W}/projects`, m, { name: 'Bad', startDate: '2030-02-01', endDate: '2030-01-01' }), 400);
const made = await call('POST', `${W}/projects`, m, { name: 'Smoke Project', description: 'x', status: 'active', color: '#0f766e', memberIds: [member.id], ...dates });
expect('manager creates project', made, 201);
const project = made.data;
expect('edit project', await call('PATCH', `/projects/${project.id}`, m, { description: 'Edited' }), 200);

expect('assignee outside project rejected', await call('POST', `/projects/${project.id}/tasks`, m, { title: 'x', assigneeIds: [outsider.id] }), 400);
const created = await call('POST', `/projects/${project.id}/tasks`, m, { title: 'Mine', assigneeIds: [member.id, manager.id], priority: 'high', dueDate: '2030-01-10', labels: ['qa'] });
expect('create task with two assignees', created, 201);
check('both assignees saved', created.data?.assignees.length === 2);
const task = created.data;
const other = (await call('POST', `/projects/${project.id}/tasks`, m, { title: 'Not mine', assigneeIds: [] })).data;

expect('member moves own task', await call('PATCH', `/tasks/${task.id}/status`, u, { status: 'review' }), 200);
check('status persisted', (await call('GET', `/tasks/${task.id}`, u)).data?.status === 'review');
expect('member cannot move others', await call('PATCH', `/tasks/${other.id}/status`, u, { status: 'done' }), 403);
expect('member cannot edit task', await call('PATCH', `/tasks/${task.id}`, u, { title: 'hack' }), 403);
expect('member cannot delete task', await call('DELETE', `/tasks/${task.id}`, u), 403);
expect('outsider cannot read task', await call('GET', `/tasks/${task.id}`, x), 404);
expect('unknown status rejected', await call('PATCH', `/tasks/${task.id}/status`, m, { status: 'nope' }), 400);
expect('malformed id gives 404', await call('GET', '/tasks/123', m), 404);

const comment = await call('POST', `/tasks/${task.id}/comments`, m, { body: 'Hello' });
expect('add comment', comment, 201);
check('comment has author and time', comment.data?.author.name === 'manager' && Boolean(comment.data?.createdAt));
expect('member cannot delete another comment', await call('DELETE', `/comments/${comment.data.id}`, u), 403);
const linked = await call('POST', `/tasks/${task.id}/attachments`, u, { name: 'Spec', url: 'https://example.com/spec' });
expect('attach link', linked, 201);
expect('unsafe link rejected', await call('POST', `/tasks/${task.id}/attachments`, u, { name: 'Bad', url: 'javascript:alert(1)' }), 400);
expect('remove link', await call('DELETE', `/tasks/${task.id}/attachments/${linked.data.attachments[0].id}`, u), 200);

const milestone = await call('POST', `/projects/${project.id}/milestones`, m, { title: 'Beta', dueDate: '2030-02-01' });
expect('create milestone', milestone, 201);
expect('complete milestone', await call('PATCH', `/milestones/${milestone.data.id}`, m, { completed: true }), 200);
expect('member cannot delete milestone', await call('DELETE', `/milestones/${milestone.data.id}`, u), 403);

const dash = (await call('GET', `${W}/dashboard`, o)).data;
check('dashboard counts', dash?.totals.projects === 1 && dash.totals.pending === 2 && dash.statusCounts.review === 1);
const filtered = await call('GET', `${W}/tasks?priority=high&assigneeId=me&limit=1`, u);
check('task filters and pagination', filtered.data?.length === 1 && filtered.meta.total === 1);
check('activity recorded', (await call('GET', `${W}/activity?taskId=${task.id}`, m)).data?.length >= 3);
const notes = await call('GET', '/notifications', u);
check('member notified of assignment and comment', ['assignment', 'comment'].every((t) => notes.data?.some((n) => n.type === t)));
expect('cannot change another user\'s notification', await call('PATCH', `/notifications/${notes.data[0].id}`, m, { read: true }), 404);
await call('POST', '/notifications/read-all', u);
check('mark all read', (await call('GET', '/notifications', u)).meta?.unread === 0);

expect('wrong current password is 400', await call('PATCH', '/users/me/password', u, { currentPassword: 'bad', newPassword: 'Newpass123' }), 400);
expect('change password', await call('PATCH', '/users/me/password', u, { currentPassword: 'Smoke1234', newPassword: 'Newpass123' }), 200);
expect('old password no longer works', await call('POST', '/auth/login', null, { email: member.email, password: 'Smoke1234' }), 401);

expect('archive project', await call('PATCH', `/projects/${project.id}`, m, { archived: true }), 200);
check('archived project leaves current list', (await call('GET', `${W}/projects`, m)).data?.length === 0);
expect('delete task', await call('DELETE', `/tasks/${task.id}`, m), 200);
expect('remove member', await call('DELETE', `${W}/members/${memberRow(member.id).id}`, o), 200);
expect('removed member loses access', await call('GET', `/projects/${project.id}`, u), 404);
expect('manager cannot delete workspace', await call('DELETE', W, m), 403);
expect('owner deletes workspace', await call('DELETE', W, o), 200);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

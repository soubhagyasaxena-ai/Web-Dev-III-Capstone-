import { LuCopy, LuRefreshCw, LuUserMinus } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { findOption, ROLES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { Async, Avatar, Badge, Card, PageHeader } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';

export function Team() {
  const { user } = useAuth();
  const { workspace, can, reload } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const state = useApi(() => workspaceService.members(workspace.id), [workspace.id]);
  const manage = can('members:manage');
  const link = `${window.location.origin}/join?code=${encodeURIComponent(workspace.inviteCode ?? '')}`;

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast.info('Copied to clipboard.'); }
    catch { toast.error('Could not copy. Select the text and copy it manually.'); }
  };
  const run = async (action, message) => {
    try { await action(); toast.success(message); } catch (e) { toast.error(e.message); }
    state.reload();
  };
  const regenerate = async () => {
    if (!(await confirm({ title: 'Create a new invite code?', message: 'The old code and link will stop working.', action: 'Replace code' }))) return;
    run(async () => { await workspaceService.regenerateInvite(workspace.id); await reload(); }, 'New invite code created.');
  };
  const remove = async (m) => {
    if (!(await confirm({ title: 'Remove member?', message: `${m.user.name} will lose access to this workspace.`, action: 'Remove' }))) return;
    run(() => workspaceService.removeMember(workspace.id, m.id), 'Member removed.');
  };

  return (
    <>
      <PageHeader title="Team" subtitle={`People in ${workspace.name}.`} />
      {manage && workspace.inviteCode && (
        <Card title="Invite people" className="mb-4">
          <div className="grid gap-3 md:grid-cols-2">
            {[['Invite code', workspace.inviteCode], ['Invite link', link]].map(([label, value]) => (
              <div key={label}>
                <p className="mb-1 text-xs text-slate-500">{label}</p>
                <div className="flex gap-2">
                  <input readOnly value={value} aria-label={label} onFocus={(e) => e.target.select()} className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs" />
                  <Button size="sm" variant="secondary" className="!h-9" onClick={() => copy(value)}><LuCopy />Copy</Button>
                </div>
              </div>
            ))}
          </div>
          <Button size="sm" variant="ghost" className="mt-3" onClick={regenerate}><LuRefreshCw />Replace invite code</Button>
        </Card>
      )}
      <Card>
        <Async state={state}>
          {(members) => (
            <ul className="divide-y divide-slate-100">
              {members.map((m) => {
                const locked = m.role === 'owner' || m.user.id === user.id;
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar user={m.user} size="size-10" />
                    <div className="min-w-40 flex-1">
                      <p className="text-sm font-semibold">{m.user.name}{m.user.id === user.id && <span className="font-normal text-slate-400"> (you)</span>}</p>
                      <p className="truncate text-xs text-slate-500">{m.user.email} · joined {formatDate(m.joinedAt)}</p>
                    </div>
                    {manage && !locked ? <>
                      <select aria-label={`Role of ${m.user.name}`} value={m.role} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
                        onChange={(e) => run(() => workspaceService.updateMember(workspace.id, m.id, e.target.value), 'Role updated.')}>
                        {ROLES.filter((r) => r.value !== 'owner').map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                      <Button size="sm" variant="ghost" aria-label={`Remove ${m.user.name}`} onClick={() => remove(m)}><LuUserMinus /></Button>
                    </> : <Badge tone={m.role === 'owner' ? 'blue' : 'slate'}>{findOption(ROLES, m.role).label}</Badge>}
                  </li>
                );
              })}
            </ul>
          )}
        </Async>
      </Card>
    </>
  );
}

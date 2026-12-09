import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { Async, Card, PageHeader, Pagination } from '../components/ui/index.jsx';
import { ActivityFeed } from '../components/ActivityFeed.jsx';

export function Activity() {
  const { workspace } = useWorkspace();
  const [page, setPage] = useState(1);
  const state = useApi(() => workspaceService.activity(workspace.id, { page, limit: 15 }), [workspace.id, page]);
  return (
    <>
      <PageHeader title="Activity" subtitle="Who changed what, and when." />
      <Card className="max-w-3xl"><Async state={state}>{(d) => <><ActivityFeed items={d.items} /><Pagination meta={d.meta} onPage={setPage} /></>}</Async></Card>
    </>
  );
}

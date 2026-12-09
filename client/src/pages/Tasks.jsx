import { LuPlus } from 'react-icons/lu';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { PageHeader } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';
import { TaskExplorer } from '../components/tasks/TaskExplorer.jsx';

export function Tasks() {
  const { workspace, can } = useWorkspace();
  const mine = workspace.role === 'member';
  return (
    <>
      <PageHeader title={mine ? 'My tasks' : 'Tasks'} subtitle={mine ? 'Work assigned to you across projects.' : 'All tasks across your projects.'}>
        {can('task:create') && <Button to="/app/tasks/new"><LuPlus />New task</Button>}
      </PageHeader>
      <TaskExplorer mine={mine} defaultView="list" />
    </>
  );
}

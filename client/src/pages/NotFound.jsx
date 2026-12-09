import { Button } from '../components/ui/Button.jsx';

const Message = ({ code, title, text }) => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 p-6 text-center">
    <p className="text-5xl font-bold text-brand-300">{code}</p>
    <h1 className="text-xl font-semibold">{title}</h1>
    <p className="max-w-sm text-sm text-slate-500">{text}</p>
    <Button to="/app">Go to dashboard</Button>
  </div>
);
export const NotFound = () => <Message code="404" title="Page not found" text="The page you are looking for does not exist or has moved." />;
export const Forbidden = () => <Message code="403" title="You don't have access" text="Your role in this workspace does not allow this page. Ask the workspace owner if you need it." />;

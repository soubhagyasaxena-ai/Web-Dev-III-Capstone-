export const Logo = ({ light }) => (
  <span className={`inline-flex items-center gap-2 text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink-900'}`}>
    <img src="/favicon.svg" alt="" className="size-7" />NEXORA
  </span>
);

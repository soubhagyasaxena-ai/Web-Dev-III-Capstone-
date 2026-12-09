import { USE_MOCK } from '../services/api.js';

export const PreviewBanner = () => USE_MOCK && (
  <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
    UI preview with sample data. Nothing is saved to a database, and changes disappear on reload.
  </div>
);

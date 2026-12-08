/**
 * Toast — toast notifications for the manager view.
 */
import { useApp } from '../state/AppContext.jsx';

export default function Toast() {
  const { toasts } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-navy text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg animate-slide-up"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

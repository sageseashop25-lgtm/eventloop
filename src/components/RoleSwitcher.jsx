/**
 * RoleSwitcher — segmented control in the header.
 * Manager | Crew | Driver — remembered in shared state.
 */
import { useApp } from '../state/AppContext.jsx';

const ROLES = [
  { id: 'manager', label: 'Manager' },
  { id: 'crew', label: 'Crew' },
  { id: 'driver', label: 'Driver' },
];

export default function RoleSwitcher() {
  const { role, setRole } = useApp();
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
      {ROLES.map((r) => (
        <button
          key={r.id}
          onClick={() => setRole(r.id)}
          className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
            role === r.id
              ? 'bg-white text-navy shadow-sm'
              : 'text-slate-500 hover:text-navy'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

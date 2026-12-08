/**
 * BottomTabBar — mobile navigation for Crew role.
 * Two tabs: Scan (CrewScan) and Camera (CameraCheck).
 */
import { useNavigate, useLocation } from 'react-router-dom';

const TABS = [
  { path: '/crew', label: 'Scan', icon: '⌷' },
  { path: '/camera', label: 'Camera', icon: '◉' },
];

export default function BottomTabBar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto bg-white border-t border-slate-200 flex">
      {TABS.map((tab) => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
              active ? 'text-teal' : 'text-slate-400'
            }`}
          >
            <span className="text-xl">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

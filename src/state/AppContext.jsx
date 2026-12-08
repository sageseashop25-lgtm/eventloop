/**
 * AppContext.jsx — shared state for all pages.
 * Holds: active scenario, role, driver task, camera events, toasts.
 * No login. Role is remembered in state (persisted to localStorage).
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import scenariosData from '../data/scenarios.json';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Active scenario (0 = Saved Wedding, 1 = Unsafe Transfer, 2 = Missing Items)
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const scenario = scenariosData.scenarios[scenarioIndex];

  // Role: 'manager' | 'crew' | 'driver' — persisted in localStorage
  const [role, setRole] = useState(() => {
    return localStorage.getItem('eventloop-role') || 'manager';
  });
  useEffect(() => {
    localStorage.setItem('eventloop-role', role);
  }, [role]);

  // Camera events (added by CameraCheck page, visible on dashboard)
  const [cameraEvents, setCameraEvents] = useState(scenario.cameraEvents || []);

  // Driver task state (set when manager approves transfer)
  const [driverTask, setDriverTask] = useState(null); // { fromName, toName, deadline, reason, status }
  const [taskBadge, setTaskBadge] = useState(false); // notification badge on Driver tab

  // Toasts (shown on manager view)
  const [toasts, setToasts] = useState([]);
  const pushToast = useCallback((message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Reset demo — clear all state for current scenario
  const resetDemo = useCallback(() => {
    setCameraEvents(scenariosData.scenarios[scenarioIndex].cameraEvents || []);
    setDriverTask(null);
    setTaskBadge(false);
    setToasts([]);
  }, [scenarioIndex]);

  // Switch scenario — load its data and reset state
  const switchScenario = useCallback((index) => {
    setScenarioIndex(index);
    const sc = scenariosData.scenarios[index];
    setCameraEvents(sc.cameraEvents || []);
    setDriverTask(null);
    setTaskBadge(false);
    setToasts([]);
  }, []);

  // Approve transfer — creates a driver task
  const approveTransfer = useCallback((taskData) => {
    setDriverTask({ ...taskData, status: 'pending' });
    setTaskBadge(true); // badge appears on Driver tab
    pushToast('Transfer approved — task dispatched to Driver.');
  }, [pushToast]);

  // Driver accepts task
  const acceptTask = useCallback(() => {
    setDriverTask((prev) => (prev ? { ...prev, status: 'accepted' } : prev));
    setTaskBadge(false);
    pushToast('Driver accepted the task.');
  }, [pushToast]);

  // Driver completes task
  const completeTask = useCallback(() => {
    setDriverTask((prev) => (prev ? { ...prev, status: 'completed' } : prev));
    pushToast('Wedding protected — delivery confirmed.');
  }, [pushToast]);

  // Driver reports issue
  const reportIssue = useCallback((issue) => {
    setDriverTask((prev) => (prev ? { ...prev, status: 'issue', issue } : prev));
    pushToast(`Driver reported issue: ${issue}`);
  }, [pushToast]);

  // Add camera event (from CameraCheck page)
  const addCameraEvent = useCallback((event) => {
    setCameraEvents((prev) => [
      { id: `CAM-${Date.now()}`, timestamp: new Date().toISOString(), ...event },
      ...prev,
    ]);
  }, []);

  const value = {
    tagline: scenariosData.tagline,
    scenarios: scenariosData.scenarios,
    scenarioIndex,
    scenario,
    switchScenario,
    resetDemo,
    role,
    setRole,
    driverTask,
    approveTransfer,
    acceptTask,
    completeTask,
    reportIssue,
    taskBadge,
    cameraEvents,
    addCameraEvent,
    toasts,
    pushToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

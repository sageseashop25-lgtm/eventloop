/**
 * AppContext.jsx — shared state for all pages.
 *
 * Holds: active scenario, role, live batch statuses, transfers, detections,
 * the 5G network controller, camera confidence threshold, driver task, toasts.
 *
 * The live layer sits on top of the static seed in scenarios.json:
 *   - batchStatus overrides a batch's nominal status as the crew dispatches it
 *   - transfers records approved/accepted/completed moves
 *   - detections is the running camera log (seeded + new)
 *   - network is the 5G controller (latency, offline buffer)
 *
 * No login. Role is remembered in state (persisted to localStorage).
 */
import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import scenariosData from '../data/scenarios.json';
import { createNetworkController, makeBufferedEvent } from '../logic/network.js';

const AppContext = createContext(null);

/** Seed live batch status from a scenario's batches array. */
function seedBatchStatus(scenario) {
  const out = {};
  for (const b of scenario?.batches || []) out[b.id] = b.status || 'usable';
  return out;
}
/** Seed live batch location from a scenario's batches array. */
function seedBatchLocation(scenario) {
  const out = {};
  for (const b of scenario?.batches || []) out[b.id] = b.location;
  return out;
}
/** Seed detections from a scenario's cameraEvents. */
function seedDetections(scenario) {
  return (scenario?.cameraEvents || []).map((e) => ({ ...e }));
}

export function AppProvider({ children }) {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const scenario = scenariosData.scenarios[scenarioIndex];

  const [role, setRole] = useState(() => localStorage.getItem('eventloop-role') || 'manager');
  useEffect(() => {
    localStorage.setItem('eventloop-role', role);
  }, [role]);

  const [batchStatus, setBatchStatus] = useState(() => seedBatchStatus(scenario));
  const [batchLocation, setBatchLocation] = useState(() => seedBatchLocation(scenario));
  const [transfers, setTransfers] = useState([]);
  const [detections, setDetections] = useState(() => seedDetections(scenario));

  const [confidenceThreshold, setConfidenceThreshold] = useState(0.45);

  const [netState, setNetState] = useState(null);
  const flushLogRef = useRef([]);
  const networkRef = useRef(
    createNetworkController({
      onReconnect: () => {},
      onBufferFlush: (flushed, bytes) => {
        flushLogRef.current.push({ at: Date.now(), count: flushed.length, bytes });
      },
    })
  );

  useEffect(() => {
    const id = setInterval(() => setNetState(networkRef.current.tick()), 1000);
    setNetState(networkRef.current.snapshot());
    return () => clearInterval(id);
  }, []);

  const goOffline = useCallback((durationMs) => {
    networkRef.current.goOffline(durationMs);
    setNetState(networkRef.current.snapshot());
  }, []);
  const goOnline = useCallback(() => {
    networkRef.current.goOnline();
    setNetState(networkRef.current.snapshot());
  }, []);

  const [cameraEvents, setCameraEvents] = useState(scenario.cameraEvents || []);
  const [driverTask, setDriverTask] = useState(null);
  const [taskBadge, setTaskBadge] = useState(false);

  const [toasts, setToasts] = useState([]);
  const pushToast = useCallback((message, tone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const resetDemo = useCallback(() => {
    const sc = scenariosData.scenarios[scenarioIndex];
    setBatchStatus(seedBatchStatus(sc));
    setBatchLocation(seedBatchLocation(sc));
    setTransfers([]);
    setDetections(seedDetections(sc));
    setCameraEvents(sc.cameraEvents || []);
    setDriverTask(null);
    setTaskBadge(false);
    setToasts([]);
  }, [scenarioIndex]);

  const switchScenario = useCallback((index) => {
    setScenarioIndex(index);
    const sc = scenariosData.scenarios[index];
    setBatchStatus(seedBatchStatus(sc));
    setBatchLocation(seedBatchLocation(sc));
    setTransfers([]);
    setDetections(seedDetections(sc));
    setCameraEvents(sc.cameraEvents || []);
    setDriverTask(null);
    setTaskBadge(false);
    setToasts([]);
  }, []);

  const approveTransfer = useCallback(
    (taskData) => {
      const transferId = `TR-${Date.now().toString().slice(-6)}`;
      const transfer = {
        id: transferId,
        status: 'approved',
        createdAt: new Date().toISOString(),
        ...taskData,
      };
      setTransfers((prev) => [...prev, transfer]);
      if (taskData?.batchId) {
        setBatchStatus((prev) => ({ ...prev, [taskData.batchId]: 'in-transit' }));
        setBatchLocation((prev) => ({ ...prev, [taskData.batchId]: 'IN-TRANSIT' }));
      }
      setDriverTask({ ...transfer, status: 'pending' });
      setTaskBadge(true);
      pushToast('Transfer approved — batch is now IN TRANSIT, task dispatched to Driver.', 'success');
    },
    [pushToast]
  );

  const acceptTask = useCallback(() => {
    setDriverTask((prev) => (prev ? { ...prev, status: 'accepted' } : prev));
    setTaskBadge(false);
    pushToast('Driver accepted the task. En route to pickup.', 'info');
  }, [pushToast]);

  const completeTask = useCallback(() => {
    setDriverTask((prev) => (prev ? { ...prev, status: 'completed' } : prev));
    setTransfers((prev) =>
      prev.map((t) =>
        t.id === driverTask?.id
          ? { ...t, status: 'delivered', deliveredAt: new Date().toISOString() }
          : t
      )
    );
    if (driverTask?.batchId) {
      setBatchStatus((prev) => ({ ...prev, [driverTask.batchId]: 'delivered' }));
    }
    pushToast('Delivery confirmed — batch marked delivered. Wedding protected.', 'success');
  }, [driverTask, pushToast]);

  const reportIssue = useCallback(
    (issue) => {
      setDriverTask((prev) => (prev ? { ...prev, status: 'issue', issue } : prev));
      pushToast(`Driver reported issue: ${issue}`, 'warning');
    },
    [pushToast]
  );

  const addCameraEvent = useCallback((event) => {
    const full = { id: `CAM-${Date.now()}`, timestamp: new Date().toISOString(), ...event };
    networkRef.current.enqueue(makeBufferedEvent('camera', full));
    setDetections((prev) => [full, ...prev]);
    setCameraEvents((prev) => [full, ...prev]);
    return full;
  }, []);

  const markBatchInTransit = useCallback(
    (batchId) => {
      setBatchStatus((prev) => ({ ...prev, [batchId]: 'in-transit' }));
      setBatchLocation((prev) => ({ ...prev, [batchId]: 'IN-TRANSIT' }));
      pushToast(`Batch ${batchId} confirmed — status: WAREHOUSE → IN TRANSIT.`, 'success');
    },
    [pushToast]
  );

  const confirmUnidentified = useCallback(
    (batchId) => {
      setBatchStatus((prev) => ({ ...prev, [batchId]: 'usable' }));
      pushToast(`Crew confirmed batch ${batchId}. Count locked.`, 'success');
    },
    [pushToast]
  );

  // Derived: live locations with batch status + location overrides applied.
  const liveLocations = scenario.locations.map((loc) => ({
    ...loc,
    packages: (loc.packages || []).map((pkg) => {
      const liveStatus = batchStatus[pkg.batchId] || pkg.status;
      const liveLocation = batchLocation[pkg.batchId];
      // If the batch has moved in-transit, it no longer appears at its origin.
      const isVisibleHere = !liveLocation || liveLocation === loc.id;
      return { ...pkg, status: liveStatus, location: liveLocation || pkg.location, _visibleHere: isVisibleHere };
    }),
  }));

  const value = {
    tagline: scenariosData.tagline,
    scenarios: scenariosData.scenarios,
    scenarioIndex,
    scenario,
    liveScenario: { ...scenario, locations: liveLocations },
    switchScenario,
    resetDemo,
    role,
    setRole,
    batchStatus,
    batchLocation,
    liveLocations,
    transfers,
    detections,
    cameraEvents,
    addCameraEvent,
    markBatchInTransit,
    confirmUnidentified,
    confidenceThreshold,
    setConfidenceThreshold,
    network: netState,
    goOffline,
    goOnline,
    flushLog: flushLogRef,
    driverTask,
    approveTransfer,
    acceptTask,
    completeTask,
    reportIssue,
    taskBadge,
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

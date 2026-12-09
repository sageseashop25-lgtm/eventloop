/**
 * network.js — 5G network state, live latency, and offline event buffer.
 *
 * The EventLoop field devices run on a dedicated 5G slice ("EventLoop-Priority").
 * When the camera device loses signal, detection events are buffered locally
 * and flushed on reconnect — this module models that lifecycle in the browser.
 */

const SLICE = 'EventLoop-Priority';
const BASE_LATENCY = 18; // ms — typical 5G round-trip for a small payload
const JITTER = 6; // ms — realistic +/- swing so the readout feels alive

/** A fresh buffered event envelope. */
export function makeBufferedEvent(type, payload, at = Date.now()) {
  return { id: `buf-${at}-${Math.random().toString(36).slice(2, 7)}`, type, payload, at };
}

/**
 * Network controller. Call `tick()` on an interval to update latency and
 * to (re)connect when the offline window has elapsed.
 */
export function createNetworkController({ onReconnect, onBufferFlush } = {}) {
  const state = {
    online: true,
    slice: SLICE,
    latency: BASE_LATENCY,
    offlineSince: null,
    buffer: [],
    nextReconnectAt: null,
    bytesBuffered: 0,
  };

  function measureLatency() {
    const drift = (Math.random() - 0.5) * 2 * JITTER;
    const idleDip = Math.random() < 0.15 ? -4 : 0;
    return Math.max(8, Math.round(BASE_LATENCY + drift + idleDip));
  }

  function goOffline(durationMs = 8000) {
    state.online = false;
    state.offlineSince = Date.now();
    state.nextReconnectAt = Date.now() + durationMs;
    state.latency = null;
  }

  function goOnline() {
    if (state.online) return;
    reconnect();
  }

  function reconnect() {
    state.online = true;
    state.offlineSince = null;
    state.nextReconnectAt = null;
    state.latency = measureLatency();
    const flushed = state.buffer.slice();
    const bytes = state.bytesBuffered;
    state.buffer = [];
    state.bytesBuffered = 0;
    onReconnect?.();
    if (flushed.length > 0) onBufferFlush?.(flushed, bytes);
  }

  function enqueue(event) {
    if (state.online) return false;
    state.buffer.push(event);
    state.bytesBuffered += JSON.stringify(event.payload).length;
    return true;
  }

  function tick() {
    if (!state.online) {
      if (state.nextReconnectAt && Date.now() >= state.nextReconnectAt) {
        reconnect();
      }
    } else {
      state.latency = measureLatency();
    }
    return snapshot();
  }

  function snapshot() {
    return {
      online: state.online,
      slice: state.slice,
      latency: state.latency,
      offlineSince: state.offlineSince,
      nextReconnectAt: state.nextReconnectAt,
      bufferDepth: state.buffer.length,
      bytesBuffered: state.bytesBuffered,
    };
  }

  return { tick, goOffline, goOnline, enqueue, snapshot };
}

// Global store for Antigravity agent traces
// This module-level store is shared between the Request and Traces tabs
// without needing Redux or Context for this demo

let _traces: any[] = [];
let _listeners: (() => void)[] = [];

export function setTraces(traces: any[]) {
  _traces = [...traces];
  _listeners.forEach(fn => fn());
}

export function getTraces() {
  return _traces;
}

export function subscribeToTraces(fn: () => void) {
  _listeners.push(fn);
  return () => { _listeners = _listeners.filter(l => l !== fn); };
}

type Listener = () => void;
const root = globalThis as typeof globalThis & {
  spPulse?: Map<string, Set<Listener>>;
};
const listeners = (root.spPulse ??= new Map<string, Set<Listener>>());
export function watch(uid: string, fn: Listener) {
  const group = listeners.get(uid) ?? new Set<Listener>();
  group.add(fn);
  listeners.set(uid, group);
  return () => {
    group.delete(fn);
    if (!group.size) listeners.delete(uid);
  };
}
export function signal(uid: string) {
  listeners.get(uid)?.forEach((fn) => fn());
}

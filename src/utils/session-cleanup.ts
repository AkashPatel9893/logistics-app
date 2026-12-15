type CleanupHandler = () => void;

const cleanupHandlers = new Set<CleanupHandler>();

export function registerSessionCleanup(handler: CleanupHandler): () => void {
  cleanupHandlers.add(handler);
  return () => {
    cleanupHandlers.delete(handler);
  };
}

export function runSessionCleanups(): void {
  for (const handler of cleanupHandlers) {
    try {
      handler();
    } catch {}
  }
}

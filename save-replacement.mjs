export function prepareReplacement(storage, candidate) {
  const { revision, payload } = storage.readActive();
  const reviewedCandidate = structuredClone(candidate);

  return {
    current: structuredClone(payload),
    incoming: structuredClone(reviewedCandidate),
    confirm() {
      const latest = storage.readActive();
      if (latest.revision !== revision) return 'stale';

      storage.writeRecovery(latest);
      const replaced = storage.replaceIfRevision(revision, structuredClone(reviewedCandidate));
      return replaced ? 'replaced' : 'stale';
    },
  };
}

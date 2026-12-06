import assert from 'node:assert/strict';
import test from 'node:test';

import { prepareReplacement } from './save-replacement.mjs';

function memoryPersistence(initial, { rejectRecovery = false, afterRecovery } = {}) {
  let active = { revision: 1, payload: structuredClone(initial) };
  let recovery = null;
  let replacementAttempts = 0;

  function updateProgress(payload) {
    active = { revision: active.revision + 1, payload: structuredClone(payload) };
  }

  return {
    readActive: () => structuredClone(active),
    readRecovery: () => structuredClone(recovery),
    replacementAttempts: () => replacementAttempts,
    updateProgress,
    writeRecovery(snapshot) {
      if (rejectRecovery) throw new Error('Recovery write failed');
      recovery = structuredClone(snapshot);
      afterRecovery?.(updateProgress);
    },
    replaceIfRevision(revision, payload) {
      replacementAttempts += 1;
      if (active.revision !== revision) return false;
      updateProgress(payload);
      return true;
    },
  };
}

test('confirmation replaces progress and keeps the pre-replacement snapshot', () => {
  const persistence = memoryPersistence({ completed: 3, bookmarks: ['one'] });
  const backup = { completed: 8 };
  const preview = prepareReplacement(persistence, backup);

  assert.deepEqual(preview.current, { completed: 3, bookmarks: ['one'] });
  assert.deepEqual(preview.incoming, { completed: 8 });
  backup.completed = 99;

  assert.equal(preview.confirm(), 'replaced');
  assert.deepEqual(persistence.readRecovery(), {
    revision: 1, payload: { completed: 3, bookmarks: ['one'] },
  });
  assert.deepEqual(persistence.readActive(), { revision: 2, payload: { completed: 8 } });
});

test('progress made after preview stays active and no recovery is written', () => {
  const persistence = memoryPersistence({ completed: 3 });
  const preview = prepareReplacement(persistence, { completed: 8 });
  persistence.updateProgress({ completed: 4 });

  assert.equal(preview.confirm(), 'stale');
  assert.deepEqual(persistence.readActive(), { revision: 2, payload: { completed: 4 } });
  assert.equal(persistence.readRecovery(), null);
  assert.equal(persistence.replacementAttempts(), 0);
});

test('recovery write failure prevents any attempt to replace active progress', () => {
  const persistence = memoryPersistence({ completed: 3 }, { rejectRecovery: true });
  const preview = prepareReplacement(persistence, { completed: 8 });

  assert.throws(() => preview.confirm(), /Recovery write failed/);
  assert.deepEqual(persistence.readActive(), { revision: 1, payload: { completed: 3 } });
  assert.equal(persistence.readRecovery(), null);
  assert.equal(persistence.replacementAttempts(), 0);
});

test('the conditional write protects progress changed during the recovery step', () => {
  const persistence = memoryPersistence({ completed: 3 }, {
    afterRecovery: (updateProgress) => updateProgress({ completed: 4 }),
  });
  const preview = prepareReplacement(persistence, { completed: 8 });

  assert.equal(preview.confirm(), 'stale');
  assert.deepEqual(persistence.readActive(), { revision: 2, payload: { completed: 4 } });
  assert.deepEqual(persistence.readRecovery(), { revision: 1, payload: { completed: 3 } });
});

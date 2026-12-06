# Test a local save replacement before it overwrites progress

This independent Node.js example splits replacement into preview and confirmation. The preview captures the active revision and a copy of the proposed record. On confirmation, a changed revision requires a fresh preview. The confirmation saves a recovery snapshot before attempting to replace active progress.

The storage adapter must increment revisions whenever progress changes. Its conditional write must check the expected revision and replace the active record as one operation. This keeps a newer revision intact if an edit lands during the recovery step. If writing the recovery snapshot throws an error, confirmation stops before attempting to write active progress.

## Run the fixture

Use Node.js 18 or newer. From this directory, run:

```sh
node --test save-replacement.test.mjs
```

The four tests use synthetic records with an injected in-memory adapter. They cover successful replacement, a stale preview, a failed recovery write, and an edit during the recovery step.

## Source context

The PokéSurvivor.cc save guide documents reviewing both progress summaries, keeping a recovery copy and refreshing the preview after progress changes. It describes the independent edition at PokéSurvivor.cc, which credits JPTER78 for the upstream project. The example uses independently written code for the general replacement pattern. [Save Help](https://pokesurvivor.cc/save-help/) · [Source and license credits](https://pokesurvivor.cc/credits/)

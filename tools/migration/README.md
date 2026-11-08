# JADE migration toolkit

This directory contains non-secret helpers for the AppID/environment migration.
The source environment must be exported by an account that has developer access
to `wx0844ba8848cfeec9`. The current Developer Tools session does not have that
access.

## 1. Freeze and export

1. Stop all old-environment business writes.
2. Export every collection listed as `businessCollections` in `inventory.json`.
3. Export the file list for every object referenced by `paperEvidence.fileIds`
   and `export_jobs.*.fileRef.fileId`.
4. Run `create-file-manifest.ps1` and retain the JSON manifest.

## 2. Prepare `users`

The active account bridge is rebuilt. Preserve the old identifiers without
reusing them:

```powershell
node tools/migration/prepare-users-import.js `
  --input C:\migration-input\users.json `
  --output C:\migration-ready\users.jsonl
```

The output moves `_openid` to `legacy_openid`, moves `accountId` to
`legacy_account_id`, and removes transient migration fields.

## 3. Import and compare

Import the prepared source collections into the target environment, preserving
document `_id`. For every imported collection:

```powershell
node tools/migration/compare-collections.js `
  --collection users `
  --source C:\migration-ready\users.jsonl `
  --target C:\migration-target\users.jsonl
```

The comparison checks the full `_id` set and a canonical digest of every
document. Cloud storage IDs are intentionally normalized and must be covered by
`migration_storage_map`.

Do not copy `authCollectionsExcluded`. Rebuild derived collections through the
normal statistics refresh path.

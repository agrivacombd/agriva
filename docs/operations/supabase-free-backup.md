# AGRIVA Supabase Free-tier backup and recovery

## Purpose and scope

The Production Supabase project is on the Free plan, so this repository provides an encrypted, scheduled logical export. It is NOT Supabase-managed backup/PITR and is not a complete project clone.

The GitHub Actions workflow runs weekly (Monday 02:00 Bangladesh time) and can also be started manually. It exports:
- Custom database roles (roles.sql)
- Non-Supabase-managed database schema (schema.sql)
- Application table data from the `public` schema only (data.sql)

Supabase CLI intentionally excludes managed schemas such as auth and storage. The export therefore does NOT back up Auth users/settings, Storage object bytes, Edge Functions, project configuration, API keys, secrets, Realtime settings, or all provider-level settings. Storage object metadata/bytes must be handled as a separate workstream. Do not describe this as a full disaster-recovery backup.

## Required GitHub Actions secrets

In the agrivacombd/agriva repository, open Settings → Secrets and variables → Actions and add:

1. SUPABASE_DB_URL: Production database connection URI from Supabase Dashboard → Connect. Prefer the Session Pooler URI if the runner/network cannot reach the direct IPv6 endpoint. Keep the password embedded only in this GitHub secret.
2. BACKUP_ENCRYPTION_PASSPHRASE: A unique, high-entropy passphrase (at least 32 random bytes). Store a separate copy in an approved password manager. Never commit it or paste it into chat.

The workflow encrypts the archive with OpenSSL AES-256-CBC, PBKDF2 (600,000 iterations), and a random salt before uploading it as a GitHub Actions artifact. The artifact is retained for 30 days. The AGRIVA GitHub repository is public, so assume anyone may be able to download the workflow artifact. Only ciphertext is uploaded; never upload a plaintext dump. GitHub artifact retention is temporary storage, not a durable off-site archive; periodically download the encrypted artifact to a separate secure location if longer retention is required.

## Run and verify

1. Add both secrets.
2. Open Actions → Supabase Free-tier logical backup → Run workflow.
3. Confirm the run is green and an artifact named agriva-supabase-backup-<run id> exists.
4. Download the artifact and verify its checksum:
   sha256sum -c agriva-supabase-backup.tar.gz.enc.sha256
5. Keep the encrypted file and passphrase in separate secure locations.

A green workflow proves the logical export and encryption steps completed; it does not prove that a restore is possible. A restore drill is required before treating this as recovery-ready.

## Restore drill (do not run against Production)

1. Create or select a separate disposable Supabase project.
2. Download the encrypted artifact and verify its checksum.
3. Decrypt it with the exact passphrase:
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in agriva-supabase-backup.tar.gz.enc -out agriva-supabase-backup.tar.gz -pass env:BACKUP_ENCRYPTION_PASSPHRASE
4. Extract the archive. Install a compatible PostgreSQL client/Supabase CLI.
5. Review the SQL files before executing. Restore roles first, then schema, then data, following Supabase's current backup/restore guide and target-project privilege guidance. Do not blindly replay role statements or overwrite a live project.
6. Reapply project-level configuration, Auth settings/users, Storage buckets/objects, Edge Functions, secrets, and integrations separately where required.
7. Run schema, row-count, RLS, function, authentication, Storage, and application smoke tests against the disposable project.

Because Supabase-managed schemas are excluded, this logical export alone cannot restore the full AGRIVA service. Keep migration history in GitHub and use a new Supabase project for disaster recovery rather than attempting an untested in-place rollback.

## Production migration gate

Do not apply PR #420's Production migration until:
- The encrypted export workflow has completed successfully;
- The artifact has been downloaded and checksum-verified;
- A restore drill into a separate project has succeeded, or an explicitly documented and accepted recovery limitation is approved;
- A migration-specific rollback plan is reviewed.

Never print connection strings, passwords, passphrases, decrypted dumps, or SQL data in workflow logs.

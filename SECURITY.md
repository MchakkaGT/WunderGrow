# Security notes

This is an educational project. Configure an isolated Firebase test project
with synthetic users before running it. No deployed Firebase Rules or IAM policy
is included, so source review alone cannot establish backend access controls.

## Credentials

- Firebase web configuration is public client configuration and is supplied
  through `.env.local`; Expo embeds `EXPO_PUBLIC_*` values in the app.
- Never place service-account JSON, private keys, or Admin SDK credentials in
  client environment variables or tracked source.
- The module seeder uses Application Default Credentials from the local runtime.
  Its target database must be supplied explicitly.
- A clean source snapshot cannot revoke credentials committed to another
  repository or erase copies held by other people. The original project's owner
  must revoke its previously committed service-account key separately.

## Known account-security limitations

The inherited student provisioning flow generates passwords from usernames,
persists passwords in teacher/group records, and lets teachers reveal them.
Those behaviors are retained in this source snapshot and must be replaced before
using real student accounts. Use an independent enrollment/reset flow, stop
storing passwords outside Firebase Authentication, remove existing plaintext
copies in any affected deployment, and reset affected credentials.

Client-side role checks are not an authorization boundary. Deployed database
rules must protect role assignment, teacher ownership, and child records.

## Attribution

The original project notice in README.md is retained. Publication does not grant
a new open-source license or change existing ownership and attribution.

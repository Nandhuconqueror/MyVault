# Phase 12 — Production Monitoring & Staged Rollout Runbook

## 1. Staged Rollout Plan
1. **Internal Testing:** Internal QA & security team on staging environment; verify OIDC sign-in, Keychain/Keystore unlock, `.mvault` upload/preview, and generic push notifications.
2. **Staged Production Rollout:**
   - **Stage 1 (5%):** Monitor 24–48 hours for crash-free sessions (> 99.5%), API 5xx rate (< 0.1%), and reminder delivery latency.
   - **Stage 2 (25%):** Verify push delivery idempotency and multi-device recovery flows.
   - **Stage 3 (100%):** General availability.

## 2. Health, Metrics & Alerts
- **API Health:** `GET /api/v1/health` monitored every 60s.
- **Latency & Errors:** Alert on p95 API latency > 500ms or 5xx spike > 1%.
- **Reminder Worker:** Alert if `NextFireAtUtc` processing lag exceeds 5 minutes or `ReminderDeliveries` `Failed` count spikes.
- **Security Alerts:** Alert on unusual auth failure spikes or unexpected `403 Forbidden` cross-account access attempts.
- **Backup & Restore Drills:** Quarterly encrypted SQL Server + blob storage restore verification in staging.

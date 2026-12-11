# Threat Model (v0.1)

## Assets

- Database credentials and future AI provider keys
- Property data integrity and KPI correctness
- Availability of API/dashboard demo

## Threats and controls

| Threat | Control |
|---|---|
| Secret committed to Git | `.gitignore`, placeholders only, CI secret scanning, rotation procedure |
| SQL injection | JPA/repositories with parameterized queries; no string-built SQL with user input |
| Invalid/malicious input | DTO validation, pipeline validation, DB check constraints |
| Excessive actuator exposure | Only `health` and `info` exposed |
| AI prompt/data leakage | Local fallback by default; external provider only with documented data policy |
| Data poisoning / bad source rows | Validation, dedupe, quality report, ingestion-run tracking |
| Container privilege escalation | Non-root runtime users where feasible |

## Planned controls

- Authentication/authorization for write endpoints
- Rate limiting and audit logging
- Least-privilege database roles (migration owner vs app vs read-only analytics)
- Dependency vulnerability scanning in CI

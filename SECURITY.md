# Security Policy

## Supported version

This is a portfolio project under active development. Security fixes are applied to the `main` branch.

## Reporting

Please do not open a public issue containing secrets, personal data or exploit details. Contact the repository owner privately through GitHub.

## Security practices in this project

- Secrets are supplied through environment variables and never committed.
- `.env` is git-ignored; `.env.example` contains placeholders only.
- API inputs are validated; database access uses parameterized queries/repositories.
- Spring Actuator exposure is limited to `health` and `info`.
- Containers run as non-root where feasible.
- CI includes secret scanning; dependency updates should be reviewed before merging.
- Exposed credentials must be rotated; removing them from Git history alone is not remediation.

## Known limitations

- User authentication/authorization for write endpoints is planned, not yet implemented.
- The bundled dataset is synthetic; no personal data should be added to it.

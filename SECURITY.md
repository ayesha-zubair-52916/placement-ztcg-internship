
# Security Policy

## 1. Supported Versions

Security updates are provided for the latest version of this repository on the main branch.

Older versions may not receive security fixes.

## 2. Scope

This repository is a security lab project containing:
- Repository security configurations.
- Secret-scanning workflows.
- Synthetic authentication and API security logs.
- Educational security testing examples.

Only the repository and intentionally created local lab components are in scope.

## 3. Out of Scope

The following activities are strictly out of scope:
- Testing systems without explicit authorization.
- Attacking real websites, APIs, or infrastructure.
- Denial-of-service attacks.
- Social engineering or phishing real users.
- Accessing or exposing real personal information.
- Testing third-party services without permission.

## 4. Reporting a Vulnerability

If you discover a security vulnerability:

1. Do not publicly disclose it.
2. Do not exploit it or access other users' information.
3. Report it privately through GitHub Security Advisories, if enabled, or contact the repository maintainer privately through GitHub.
4. Include a description, reproduction steps, potential impact, and supporting evidence.
5. Never include real credentials, tokens, or personal information in the report.

## 5. Response Timeline (SLA)

The following are target response times:

| Activity | Target |
|---|---|
| Acknowledge report | Within 3 business days |
| Initial assessment | Within 7 business days |
| Status update | Within 10 business days |
| Remediation target | Within 30 days, depending on severity |

Complex vulnerabilities may require additional time. Reporters will be informed of significant delays.

## 6. Coordinated Disclosure

Please allow the maintainer reasonable time to investigate and resolve reported vulnerabilities before public disclosure.

The reporter and maintainer should coordinate disclosure timing and any public security advisory.

## 7. Security Best Practices

- Never commit `.env` files or real credentials.
- Use Gitleaks to scan repository content.
- Keep dependencies and GitHub Actions updated.
- Require pull request reviews before merging.
- Protect the main branch.
- Use synthetic data for security demonstrations.

## 8. Disclaimer

This repository is intended for educational and authorized security research purposes only.

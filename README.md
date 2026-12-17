
# DevSecOps Internship - Security Automation

## Overview

This project demonstrates basic DevSecOps security practices, including secret detection, secure repository configuration, security reporting, and synthetic SIEM log generation.

## Project Structure

- `.gitignore` - Prevents sensitive and unnecessary files from being committed.
- `.gitleaks.toml` - Configures Gitleaks secret detection.
- `.githooks/pre-commit` - Scans staged changes before commits.
- `.github/workflows/security-scan.yml` - Runs automated secret scanning through GitHub Actions.
- `SECURITY.md` - Defines the security vulnerability reporting policy.
- `scripts/generate_logs.py` - Generates deterministic synthetic security events.
- `logs/` - Contains generated JSONL security events.

## Requirements

- Git
- Python 3
- Gitleaks

## Generate Synthetic Logs

Run:

```bash
python scripts/generate_logs.py
```

Generate a specific number of events:

```bash
python scripts/generate_logs.py --count 200 --seed 42
```

The output is saved to:

`logs/synthetic_security.jsonl`

The generator produces synthetic authentication successes, authentication failures, normal API access events, and potential IDOR attempts.

## Secret Scanning

Scan the repository:

```bash
gitleaks dir . --config .gitleaks.toml
```

Scan staged Git changes:

```bash
gitleaks git --pre-commit --staged --redact --config .gitleaks.toml
```

The configured Git pre-commit hook blocks commits when secrets are detected.

## Automated Security Scanning

GitHub Actions runs Gitleaks on pushes to `main`, pull requests targeting `main`, and manual workflow dispatches.

## Security Policy

See [SECURITY.md](SECURITY.md) for vulnerability reporting instructions and the security policy.

## Branch Protection Recommendations

Protect the `main` branch by enabling:
- Pull requests before merging.
- Required successful secret-scanning status checks.
- Required conversation resolution.
- Restrictions on force pushes and branch deletion.

## Disclaimer

This project is for educational purposes. All generated security events and IP addresses are synthetic and do not represent real users or systems.

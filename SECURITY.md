# Security policy

## Reporting a vulnerability

Please report security issues privately through GitHub's **Report a vulnerability**
feature for this repository. Include the affected component, impact, and a concise
reproduction description. Do not open a public issue for an unpatched vulnerability.

## Deployment requirements

- Keep server credentials in a secret manager or server-side environment variables.
- Never expose `JWT_SECRET`, Firebase Admin credentials, `OPENROUTER_API_KEY`, or
  `RAZORPAY_KEY_SECRET` in a `VITE_*` variable or browser bundle.
- Configure exact frontend origins in `CLIENT_ORIGINS`; do not use wildcard origins.
- Use HTTPS in production. Demo authentication is rejected whenever
  `NODE_ENV=production`.
- Use a transaction-capable MongoDB deployment for payment processing.

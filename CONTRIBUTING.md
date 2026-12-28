# Contributing

## Development setup

1. Follow the setup and environment instructions in the repository
   [README](./README.md).
2. Install dependencies with `npm ci` in both `client/` and `server/`.
3. Keep secrets out of source control; use the checked-in `.env.example` files as
   templates.

## Before opening a pull request

Run the checks for each changed application:

```sh
cd client
npm run lint
npm run build

cd ../server
npm run lint
npm test
```

Add focused tests for behavior changes, document configuration changes, and avoid
including generated `dist/`, `node_modules/`, local environment files, or credentials.

# Contributing

## Before you start

- Open an issue for substantial changes before writing a large patch.
- Keep pull requests focused. One problem or feature per PR is preferred.
- If behavior changes, update tests and user-facing docs in the same PR.

## Local setup

```bash
npm install
npm run dev
```

Required versions:

- Node.js `22+`
- npm `11+`

## Verification

Run these before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

## Project guidelines

- Preserve the plain-English scoring explanations in the product UI and README when changing the rubric.
- Keep rule changes explainable. A new rule should answer three questions clearly: what it checks, why it matters for AI, and how a user should fix it.
- Prefer small, composable modules in `lib/audit/` over large monolithic evaluators.
- For changes that affect scoring, add or update tests in `tests/`.
- For changes that affect public API shapes, document them in [README.md](/Users/al03140583/Developer/agent-ready/README.md).

## Pull request checklist

- The change is scoped and explained clearly.
- Tests were added or updated when behavior changed.
- The build passes locally.
- README or UI copy was updated if users need to understand a new behavior.

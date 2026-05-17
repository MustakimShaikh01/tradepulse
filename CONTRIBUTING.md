# Contributing to TradePulse AI

Thank you for your interest in contributing. This guide covers everything you need to get productive quickly.

---

## Setup

```bash
git clone https://github.com/your-org/tradepulse-ai.git
cd tradepulse-ai
cp .env.example .env       # fill in required values

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pre-commit install

# Frontend
cd ../frontend
corepack enable && pnpm install
```

---

## Branching Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready, protected |
| `develop` | Integration branch for features |
| `feature/<name>` | New features |
| `fix/<name>` | Bug fixes |
| `chore/<name>` | Tooling, docs, refactors |

**Always branch from `develop`. PRs merge into `develop`.**

```bash
git checkout develop
git pull origin develop
git checkout -b feature/add-ema-alert
```

---

## Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short description>

feat(alerts): add ema-crossover condition
fix(auth): handle expired token edge case
test(portfolio): add aggregate pnl edge cases
docs(api): update alert endpoint examples
chore(deps): upgrade fastapi to 0.111
```

Types: `feat` | `fix` | `test` | `docs` | `refactor` | `chore` | `perf`

---

## Code Standards

### Backend (Python)

- Formatter: **ruff** (`ruff format .`)
- Linter: **ruff** (`ruff check .`)
- Type checker: **mypy** (`mypy app/`)
- All business logic must live in `services/` — not in route handlers
- Every new service function must have a unit test

### Frontend (TypeScript)

- Linter: **eslint** (`pnpm lint`)
- Type checking: `pnpm typecheck`
- Components use named exports only (no default exports)
- No inline styles — use Tailwind classes

---

## Running Tests

```bash
# Backend
pytest backend/tests/ -v --cov=app

# Frontend
cd frontend && pnpm test
```

CI will block merges if tests fail or coverage drops below 80%.

---

## Pull Request Checklist

Before opening a PR:

- [ ] Tests written and passing
- [ ] `ruff format` and `ruff check` pass
- [ ] `pnpm typecheck` passes
- [ ] No secrets committed (check with `git diff`)
- [ ] PR description explains *why*, not just *what*
- [ ] Linked to an issue (if applicable)

---

## Questions?

Open a GitHub Discussion or ping in the project Slack channel.

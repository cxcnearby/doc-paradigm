# Agent standing orders

Read this file at the start of every development session. Keep only short commands here, and open the linked home for details.

Find a new lesson's home before adding a short rule here that links to it.

## Read first

- Before changing core modules, composition, or a main flow, read [docs/architecture.md](docs/architecture.md).
- When writing code, follow [docs/coding-rules.md](docs/coding-rules.md). Before writing, read the general clauses and the domains this change touches.
- After writing, re-check the clauses you touched. Fix a violation or say why it does not apply. Do not migrate untouched old code unless the task requires it.
- Before changing a public surface, module boundary, lifecycle, concurrency, subprocesses, teardown, persisted data, or UI, read the matching section of [docs/review-rules.md](docs/review-rules.md).
- When writing documentation, follow [docs/AGENTS.md](docs/AGENTS.md).
- After entering a subtree, read that tree's local `AGENTS.md`. A local file adds only that tree's obligations.
- For a repeated extension, follow the steps named in [docs/cookbook/](docs/cookbook/) and run the numbered verification.
- When you need a class of facts, open the home named in [docs/AGENTS.md](docs/AGENTS.md).

## Where to change

- Attach new behavior to an extension point recorded in [docs/architecture.md](docs/architecture.md).
- If you must change a main flow or composition, update the architecture map in the same change.

## What a change must carry

- Update the affected module `README.md`, and the comments or equivalent contracts of public symbols.
- Update tests per [docs/testing.md](docs/testing.md). When user-visible or otherwise snapshot-locked output changes, update the snapshot in the same change.
- When a type or semantic already written on a reference page changes, update the owning page under [docs/subsystems/](docs/subsystems/).
- For a lasting decision, add or update a record per [.agents/notes/README.md](.agents/notes/README.md). Put ordinary rationale in the change description.
- For a user-perceivable breaking change, write upgrade notes in the same change per [docs/development.md](docs/development.md).
- Write documentation as current state only. Keep each fact in one home.

## Checks and submission

- Before push, run evidence that matches the change surface per [docs/development.md](docs/development.md). Report only commands you actually ran.
- Keep hooks narrow. The full matrix belongs to CI.
- Split independent changes. In the change description, state the motive, what changed, and the checks actually run.

## Prohibitions

- Do not restate rules, hand-copy a directory, or repeat rationale in a document that does not own them.
- Do not hand-edit a generated region. When it is stale, change the owning source or generator, then regenerate.
- Do not put incident narrative, decision rationale, architecture explanation, or a testing manual in this file.
- Do not run the full suite by default, and do not repeat checks that already passed in order to commit or push.

## Changing these instructions

- Edit `AGENTS.md`. `CLAUDE.md` is a symlink to this file.
- If this file is over budget, move content to its home first, then compress what remains.

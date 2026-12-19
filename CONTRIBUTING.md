# Contributing

Everything in this repository is written in English: code, comments, documentation, commits, issues and pull requests.

These GitHub conventions apply to everyone, including AI assistants.

## Workflow

1. Open an issue with one of the templates (optional for trivial fixes).
2. Create a branch from `main` named as described in [Branch names](#branch-names).
3. Commit following the convention below.
4. Run the checks.
5. Open a pull request against `main` and fill in the template.

## Branch names

Branches are named `<category>/<short-description>`, lowercase with hyphens:

| Category         | Use for                                   | Commit types                        |
| ---------------- | ----------------------------------------- | ----------------------------------- |
| `development/`   | New features and improvements             | `feat`, `perf`                      |
| `fixing/`        | Bug fixes                                 | `fix`                               |
| `refactoring/`   | Restructuring without behavior changes    | `refactor`, `style`                 |
| `documentation/` | Documentation only                        | `docs`                              |
| `maintenance/`   | Dependencies, tooling and configuration   | `build`, `ci`, `chore`, `test`      |
| `release/`       | Preparing a version, such as `release/1.0.0` | `chore`, `docs`, `fix`           |

For example: `fixing/wall-slide-gravity`. A branch with mixed commits takes the category of its main purpose.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org):

```
<type>(<optional scope>): <description>

<optional body>

<optional footer>
```

| Type       | Use for                                    |
| ---------- | ------------------------------------------ |
| `feat`     | A new feature                              |
| `fix`      | A bug fix                                  |
| `docs`     | Documentation only                         |
| `style`    | Formatting, no change in behavior          |
| `refactor` | Code change that neither fixes nor adds    |
| `perf`     | Performance improvement                    |
| `test`     | Adding or changing tests                   |
| `build`    | Build system or dependencies               |
| `ci`       | Continuous integration                     |
| `chore`    | Other maintenance                          |
| `revert`   | Reverting an earlier commit                |

- Write the description in the imperative mood, lowercase, without a trailing period, and keep the first line within 72 characters.
- Keep each commit to one logical change.
- Mark breaking changes with `!` after the type or scope, or with a `BREAKING CHANGE:` footer.
- Reference issues in the footer, for example `Closes #12`.

Examples:

```
feat(player): add double jump
fix(collision): stop the player from sticking to ceilings
docs: describe the controls in the README
```

## Pull requests

- The title uses the same format as a commit message.
- Keep one topic per pull request.
- Describe what changed, why, and how you verified it.
- Link related issues with `Closes #<number>`.
- Do not include AI session links (such as `claude.ai/code/...`) in commits or pull request descriptions, or "Generated with Claude Code" footers in pull request descriptions.
- Add user-visible changes to the `Unreleased` section of [CHANGELOG.md](CHANGELOG.md).

## Checks

There are no automated tests. Before opening a pull request, run:

```sh
yarn typecheck
yarn format:check
yarn lint
yarn build
yarn love
```

ESLint currently reports errors in the existing code; do not add new ones.

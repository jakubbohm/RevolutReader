# RevolutReader — Workflow

**Status:** decided in F0-1 (2026-11-04), from a review of the DoseUp workflow; where this project deliberately differs, see [docs/software-factory/divergences.md](../software-factory/divergences.md).

## 1. Where knowledge lives

| What | Where |
|---|---|
| Why: goals, scope, use cases, open questions | `pm/kickoff.md` |
| Work items and their status | GitHub issues (§ 9); `pm/roadmap.md` and `pm/progress.md` are the frozen record of the initial development |
| Decisions with lasting effect | `docs/adr/` |
| How: conventions | `docs/conventions/` |
| Exactly what the system does | `openspec/specs/` (after a change is archived) |
| Keeping it running and bringing it back: expiring approvals and how to restore them, the hand-made Azure and GitHub setup, the reinstatement guide (roadmap D1) | `docs/operations/` |
| Evidence from experiments and verifications | `spikes/<topic>/` |
| Lessons for the future software factory, this project's divergences from it, and the handover package | `docs/software-factory/` (§ 10) |

- **Each fact has one home;** everything else links to it, never copies it.
- **CLAUDE.md stays thin:** working rules and pointers, no bulk content.
- **Cite documents by their full descriptive name:** `ADR-0001-bank-data-access`, `docs/conventions/configuration.md § Binding` — no opaque ids. Roadmap step ids (C5, M1), use cases (UC1–UC3) and open questions (Q1–Q10) are fine; `pm/` defines them.

## 2. Decisions

- **A decision with lasting, cross-cutting effect is an ADR** in `docs/adr/` (template in [docs/adr/README.md](../adr/README.md)): architecture, external services and their terms, data handling, anything later steps must respect. The research findings a decision rests on go into the ADR's Context, with sources and the date they were verified.
- **The open questions' trail** (Q1–Q10: status, a one-line outcome, the link to the ADR section, the date, the impact on roadmap steps) is in `pm/progress.md`, frozen with all ten decided (§ 9). A later open question lives in its issue until an ADR holds the decision. The details live only in the ADR.
- A decision local to one change lives in that change's `design.md`; a convention lives in `docs/conventions/`.
- **Reversing a decision:** a new ADR that supersedes the old one (the old one is marked *Superseded by …*, never deleted), plus a software-factory lesson (§ 10).
- The user makes every decision; Claude proposes (CLAUDE.md § Working rules).

## 3. Git

- **Trunk-based:** short-lived branches, typically one per OpenSpec change. Branch name `<type>/<change-id-or-topic>`, where `<type>` is the Conventional Commit type of the eventual PR title.
- **PRs always, even solo,** so every CI check runs. **Squash merge only;** the PR title is a Conventional Commit, linted in CI. A branch is never continued after its PR merges (with squash, git cannot see that it was merged).
- No automated releases or changelog.
- **The repository is public:** [github.com/jakubbohm/RevolutReader](https://github.com/jakubbohm/RevolutReader), created in M2 (2026-11-05), so non-public values never go into it ([configuration.md § Where each value lives](configuration.md#where-each-value-lives)). Settings: squash merge only (merge commits and rebase merging off), head branches deleted on merge, and the squash commit takes the PR title plus the branch's commit messages (UI: "Pull request title and commit details"; API: `squash_merge_commit_title=PR_TITLE`, `squash_merge_commit_message=COMMIT_MESSAGES`; verified 2026-11-05). The "Default" option is not enough: for a one-commit PR it takes the commit's title instead of the linted PR title. Until M2, commits went directly to `main`.
- **Claude commits or pushes only when the user asks,** with three standing exceptions. During `/tdd-apply`, the runner commits on the change branch at every handoff below, and the main session commits what it edits itself (the user, 2026-11-04; who does what: [testing.md § Test-first workflow](testing.md#test-first-workflow)). During the direct apply of a tooling-only change (§ 6), Claude commits on the change branch at the end of each task group (the user, 2026-11-05). During `/triage-review` ([testing.md § Code review after the apply](testing.md#code-review-after-the-apply)), the runner commits on the PR's branch at every handoff of its fix round, and the main session what it edits itself (the user, 2026-11-08). None of them pushes, commits on `main` or opens a PR. In both skills every commit is made through the bookkeeping script, which writes the scope and the tag. The same script sets the unfinished work of a waiting task aside as a commit on a ref of the working tree alone (`refs/worktree/tdd/shelved/…`), which is never on the branch and never pushed, and never uses the stash stack that all working trees share ([testing.md § Test-first workflow](testing.md#test-first-workflow), a question for you; 2026-11-24).
- **Commits inside a change are tagged with the workflow step:** `<type>(cNNN): [<step>] <summary>`, e.g. `test(c005): [red] Balance mapping`. The type says what the commit contains, the scope is the change number (a Direct PR with no change uses its roadmap step in lower case, e.g. `c13`, or, for work that lives only in a GitHub issue (§ 9), `i` and the issue number, e.g. `i67`: without `#`, so that its commits do not each add a reference to the issue), the tag says the step. Squash merge collapses them on `main`; M2 sets the squash commit message to include the branch's commit list, so the trail survives there too.

  | Step | Commit | Type | Committed by |
  |---|---|---|---|
  | `[plan]` | change artifacts created or changed (propose, new, continue, ff; a spec or design fix after a dispute, or after the owner's answer to a question or to a chapter review's finding during `/tdd-apply`; a spec or design change the owner wants fixed now in a review triage, tagged `[plan] <id>:` with the finding's number like a `[review]` commit, after the archive in the main spec, § 6) | `docs` | Claude, when the user approves the artifacts; in `/tdd-apply` and `/triage-review` the main session, on the owner's answer |
  | `[setup]` | once per stack, before its first `/tdd-apply`, so the loop starts from a green build: C1 the solution, projects and build rules; C3 the frontend project and its tools | `build` | Claude, after the user approves the artifacts; in `/tdd-apply` the runner, when the change's `tasks.md` names a bootstrap that is not on the branch yet |
  | `[accept]` | the change's acceptance tests, failing | `test` | runner, after the user's review |
  | `[red]` | one group's failing tests by the test-writer (also its fixes after a dispute) | `test` | runner |
  | `[green]` | the implementer made that group pass | `feat` / `fix` | runner |
  | `[wire]` | plumbing: endpoints, DI, drivers, adapter edge-case tests | `feat` | runner |
  | `[close]` | all acceptance tests of the change pass; close-out docs | `feat` / `test` | runner |
  | `[chapter]` | a chapter's end in `/tdd-apply`: the state file (`.tdd-state.md`) brought up to date for the next chapter and for resuming; the same after a chapter review's fix round, and at the apply's end | `docs` | runner; the main session at the apply's end |
  | `[chapter-review]` | one handoff of a finding's fix after a chapter's review in `/tdd-apply` ([testing.md § Test-first workflow](testing.md#test-first-workflow)): the same handoffs and types as `[review]` below, made during the apply by the chapter's own runner and agents; a docs finding under `openspec/`, and the record of the chapter's review (`.chapter-reviews.md`), by the main session (`docs`). A fix's summary starts with the finding's id, the chapter and a number (`A-2:`). The review of the acceptance tests leaves no such commit: what the owner wants fixed there is changed before the `[accept]` commit | `test` / `fix` / `docs` / `refactor` | runner; the main session for what it edits itself |
  | `[review]` | one handoff of a code-review finding's fix after the PR's review (`/triage-review`): the finding's guard test by the test-writer, failing (`test`); the implementer's fix (`fix`); a test-only finding by the test-writer (`test`); a docs or cleanup finding by the implementer, in test code by the test-writer, or a docs finding under `openspec/` by the main session (`docs` / `refactor`); a deferred finding's heads-up in its step's design by the main session (`docs`); the guard test of a fix the implementer disputed, taken out by the runner when the owner declines or defers the finding (`test`; made by the bookkeeping script's `unguard` command, which leaves the state file as it is); the repair of a close check that failed on format, lint or types, by the agent whose code it is, one commit per finding whose fix caused the failure (`refactor`, in test code `test`), and a repair the owner orders after another failed close check (`fix` when the failed check is a test, else `refactor`, in test code `test`), each with the summary `<number>: close check <name> repaired`; the triage summary: a change's state file and any close-out docs the round changed (`docs`; a Direct PR's state file is not committed). The summary starts with the finding's number, which is unique within the PR across review rounds, or with the numbers of findings fixed together (`3, 7:`) | `test` / `fix` / `docs` / `refactor` | runner; the main session for what it edits itself |
  | `[apply]` | one task group of a tooling-only change, applied directly (§ 6) | by content: `ci`, `docs`, `chore` | Claude, at the end of each group |
  | `[archive]` | delta specs merged, change moved to the archive | `docs` | Claude, when the user approves the archive |

  A commit at every handoff between the test-writer and the implementer is what lets the runner check that a green step changed no tests ([testing.md § Test-first workflow](testing.md#test-first-workflow)).
- **In-repo memory (`.claude/memory/`) is versioned:** memory edits are part of the task's commit and branch, never left uncommitted.

## 4. CI/CD

- **Every CI check blocks the merge or is deleted** — no advisory checks.
- **PR CI builds and tests only:** it publishes nothing and holds no deployment credentials.
- **Artifacts are built once from the merge commit on `main`** (the container image, tagged with the commit SHA) and that exact artifact is deployed.
- **One environment, production;** every merge to `main` deploys.
- **CI runs on pull requests only** (the user, 2026-11-05): when a PR is opened or reopened, and on every new push to it. Nothing runs for a branch without a PR, and nothing runs on `main` after the merge.
- **The checks every PR must pass.** The ruleset on `main` requires them, with the branch up to date and no bypass ([docs/operations/main-ruleset.md](../operations/main-ruleset.md)):

  | Check | Workflow | What it does | Added by |
  |---|---|---|---|
  | `build-and-test` | [ci.yml](../../.github/workflows/ci.yml) | Builds the solution and runs all three test projects, the traceability check included. Analyzer and layout errors fail the build, so formatting needs no check of its own. | C2 |
  | `pr-title` | [pr-title.yml](../../.github/workflows/pr-title.yml) | The PR title is a Conventional Commit (§ 3). | C2 |
  | `frontend` | [ci.yml](../../.github/workflows/ci.yml) | In `src/RevolutReader.Web`: a clean install from the lock file, then Prettier's check, lint, the type check, the tests and the production build. Before them, because the job has Node: the tests of the skills' scripts and hooks ([testing.md § Where tests live](testing.md#where-tests-live)). | C3; the scripts' tests since 2026-11-22, the tdd-apply scripts' and the hooks' since 2026-11-24 |
  | `image-and-infra` | [ci.yml](../../.github/workflows/ci.yml) | What the deploy will use: the Bicep in `infra/` built and linted, with any warning failing the check; the image built from the deploy's Dockerfile, not pushed, and started once with made-up Enable Banking values. `/health` must answer `Healthy` and `/` must return the app's page; otherwise the container's log is printed. | C4 |

  Test-related checks follow [testing.md](testing.md). A change that adds a check also adds it to the ruleset file and re-applies the ruleset, or the check would only be advisory.
- **The deploy** ([deploy.yml](../../.github/workflows/deploy.yml), C4): every merge to `main` builds the image once from the merge commit, pushes it to ghcr.io tagged with the commit SHA, and applies `infra/` as the deployment stack (§ 5). It also runs by hand, on `main` only. Deploys run one at a time, in the order of the merges. Two checks turn it red:
  - **before Azure is touched,** the image just pushed must be pullable without a login, or the deploy stops until the owner makes the package public. The first push (2026-11-06) created the package public, so the check passed at once; it is there for a package that is private, e.g. one created again at a reinstatement;
  - **after the stack,** the latest revision must be ready and run that image, `/health` and `/` must answer at the app's address, and the revision must be Running (Azure also reports RunningAtMaxScale). A stack can succeed while the app cannot start.

  The run's summary shows the image, the revision, the address and the time to the first answer.
- **When the deploy is red,** GitHub emails the owner. The failed step says what happened: the image check names the package settings to change; a failed Azure login shows the subject to fix ([azure-prerequisites.md § Checks](../operations/azure-prerequisites.md#checks)); a failed stack shows Azure's error. If the check after the deploy fails, the new version did not start. The fix is a revert PR, whose merge deploys the previous code; nothing rolls back on its own. The commands, the first deployment and the checks: [docs/operations/deployment.md](../operations/deployment.md).
- **No path or branch filters on a required workflow:** a required check that never runs stays "pending" and blocks the merge. To skip work, use a job-level `if:` (a job skipped that way reports success).
- **No security scanning** (CodeQL, dependency review), on purpose ([divergences.md R-35](../software-factory/divergences.md)).

## 5. Infrastructure

- **Manual only for what cannot be automated:** access to the Azure subscription; the Entra application registration; the identity GitHub Actions deploys with (OIDC federated credential and role assignment — CD cannot create its own trust); **shared resources and access to them** (e.g., the Cosmos DB free-tier account, which exists once per subscription and is therefore shared across the owner's projects); putting hand-provisioned secret values into Key Vault ([configuration.md § Hand-provisioned secrets](configuration.md#hand-provisioned-secrets)). Claude guides each manual step; non-secret identifiers are recorded in the repository.
- **Everything else is hand-authored Bicep in `infra/`,** deployed by CD as an **Azure Deployment Stack** with `--action-on-unmanage deleteResources`: a resource removed from the Bicep files is deleted from Azure on the next deployment. No portal or ad-hoc CLI changes to anything the stack manages.
- **Shared resources are referenced in Bicep as `existing`**, never managed by this project's stack, so the stack can never delete them. If a project ever needs its own child resource inside a shared one, verify how the stack treats such child resources before relying on it (undocumented as of 2026-11-05). F0-2 chose no shared resources for this app ([ADR-0005-data-storage](../adr/0005-data-storage.md)).
- Environment-specific values live in `.bicepparam`. GitHub Actions signs in to Azure via OIDC (no stored credential); the app uses a managed identity with the narrowest built-in roles, assigned in Bicep.
- **The Aspire AppHost models local orchestration only.** A change touching its resource graph includes an explicit "update Bicep" task.
- **Decommissioning** (M8): delete the stack (removes every project-owned resource), then the manual parts — purging the deleted Key Vault, the resource group (the deploy identity lives in it), the Entra registration.

### Bicep layout (C4, 2026-11-06)

Decided in c005 design.md D1, D10 and D13. The deployed resources, the preview before a PR and the commands: [docs/operations/deployment.md](../operations/deployment.md).

- **One deployment stack,** `revolutreader` on `rg-revolutreader`, applied on every merge to `main`. One deployment creates everything in order, so a change that adds a shared resource and the feature part that uses it lands in one run.
- **Three Bicep files in `infra/`:**
  - [`main.bicep`](../../infra/main.bicep): the stack's entry point. It calls the other two and passes names and IDs between them; its outputs are `appName`, `appUrl` and `keyVaultName`.
  - [`platform.bicep`](../../infra/platform.bicep): the shared infrastructure. The log workspace and Application Insights on it (C12), Key Vault, the app's identity and its roles, the Container Apps environment; the storage account (C6) with its table (C7b). A feature PR changes it only when it adds something shared.
  - [`features.bicep`](../../infra/features.bicep): the container app at the top, then one section per feature (the bank C5, sign-in C6, the account detail C7, push C8a). A section holds the feature's resources and the settings and secrets it adds to the app, so they sit next to what they point to.
- **[`main.bicepparam`](../../infra/main.bicepparam)** holds the production values: the region, and the image tag from the environment variable `IMAGE_TAG`, which the deploy sets. Nothing personal or secret, since the repository is public.
- **[`bicepconfig.json`](../../infra/bicepconfig.json)** makes every linter rule that is on by default an error. Bicep's own compiler warnings exit with success, so the PR check fails on any warning line itself (§ 4).
- **Accepted risk:** a PR that removes Key Vault or (from C6) the storage account deletes it on merge. The owner's review is the guard; a deleted vault stays recoverable for 90 days. From C7b this includes the table `transactions`, whose days older than the bank's 90 exist nowhere else once the M1 history file is imported and deleted; a rollback keeps it ([deployment.md § Rolling back](../operations/deployment.md#rolling-back)). The software factory's default is two stacks, the shared one behind an approval ([lessons.md R-46](../software-factory/lessons.md); this project's single stack: [divergences.md R-46](../software-factory/divergences.md)).

### Resources (decided in F0-2, 2026-11-05)

Region: **Germany West Central**. Why each one: ADR-0002 to ADR-0006 in [docs/adr/](../adr/README.md); the log workspace and Application Insights: [ADR-0009-application-telemetry](../adr/0009-application-telemetry.md). The hand-made part, with identifiers and commands: [docs/operations/azure-prerequisites.md](../operations/azure-prerequisites.md).

| Resource | Who creates it | When |
|---|---|---|
| Resource providers the deploy identity cannot register (Key Vault; Logic Apps too, registered in M3 and unused since ADR-0008) | by hand | M3 |
| Resource group (the stack's scope) | by hand | M3 |
| Deploy identity: user-assigned managed identity in the resource group, federated credential for GitHub Actions, Contributor + role assignments limited to a list of roles (five since C12: [azure-prerequisites.md](../operations/azure-prerequisites.md), item 5), on the resource group | by hand | M3; widened in C12 |
| GitHub environment `production` (deploys from `main` only) with the values the workflow needs before Bicep runs | by hand | M3 |
| Entra app registration (personal Microsoft accounts only, web redirect URIs; [entra-id.md](../operations/entra-id.md)) + 12-month client secret | by hand | M4; the secret in C6 |
| Hand-provisioned Key Vault values: Enable Banking key and session, the client secret, the account allowlist, the VAPID keys and the message key | by hand, guided | C4, C6, C8a |
| Public container package `ghcr.io/jakubbohm/revolutreader`. The first push (2026-11-06) created it public, linked to the repository. If a package is ever private (e.g. created again at a reinstatement), the deploy stops at its image check until the owner makes it public ([deployment.md § The first deployment](../operations/deployment.md#the-first-deployment)) | CD pushes; made public by hand only if it is private | C4 |
| The owner's Key Vault Secrets Officer role on the resource group, so the owner can write secret values. By hand because the Bicep would need the owner's account ID in the public repository ([azure-prerequisites.md](../operations/azure-prerequisites.md), item 7; [lessons.md R-50](../software-factory/lessons.md)) | by hand, once | C4 |
| Log Analytics workspace (30 days; daily cap 0.16 GB since C12, matched to the free 5 GB a month, was 0.1 GB), the environment's log destination (`platform.bicep`) | Bicep | C4 |
| Application Insights, workspace-based on that workspace, local authentication off, with Monitoring Metrics Publisher for the app's identity, so the app writes its logs and traces with its own identity (`platform.bicep`); the connection string and the identity's client ID as two settings on the container app (`features.bicep`) | Bicep | C12 |
| Key Vault (Azure roles), and the app's user-assigned identity with Key Vault Secrets User on it (`platform.bicep`) | Bicep | C4 |
| Container Apps environment, workload profiles with Consumption only (`platform.bicep`) | Bicep | C4 |
| Container app `tarjeta-papa` (min 0, max 1 replica, 0.25 vCPU / 0.5 GiB, external HTTPS ingress, probes on `/health`), with the app's identity and, from C5, Key Vault-backed secrets (`features.bicep`) | Bicep | C4 |
| Storage account `strevolutreader` (shared-key access off, no public blob access): the private container `dataprotection` for the login cookie's keys, with the app identity's Storage Blob Data Contributor on the container (C6, `platform.bicep`); the table `transactions` for the settled transactions, with the app identity's Storage Table Data Contributor on the account, not the one table (C7b, `platform.bicep`; why: [ADR-0005 § Consequences](../adr/0005-data-storage.md#consequences)); the account's table endpoint reaches the app as `ConnectionStrings__tables` (`features.bicep`) | Bicep | C6; the table C7b |
| The RSA key `dataprotection` in Key Vault (wrap and unwrap), encrypting the login cookie's keys, with the app identity's Key Vault Crypto User on the key alone. Created once; a redeploy reads it and writes nothing (`platform.bicep`, c007 design.md D7) | Bicep | C6 |
| The deploy identity's sixth grantable role, Key Vault Crypto User, added to its condition by hand before C6's merge ([azure-prerequisites.md § Widening the condition](../operations/azure-prerequisites.md#widening-the-condition-c6-the-sixth-role)) | by hand, once | C6 |
| The owner's temporary Storage Table Data Contributor on the storage account, for the one-time history import, removed right after ([deployment.md § The history import](../operations/deployment.md#the-history-import-c7b)) | by hand, guided | C7b, after the merge |

No Logic App: the Revolut notification on the owner's iPhone triggers the account check through an iOS Shortcuts automation, set up by hand in C9 ([ADR-0008-phone-triggered-check](../adr/0008-phone-triggered-check.md), 2026-11-06). No container registry, no Cosmos DB, nothing shared with other projects. **Application Insights in v1** since C12, reversing C4's "not yet" (c005 design.md D6): the deployed app sends its logs and traces there, and its console output still goes to the workspace ([ADR-0009-application-telemetry](../adr/0009-application-telemetry.md)).

## 6. OpenSpec

- Behavior changes go through OpenSpec; trivial non-behavioral fixes may be direct.
- **Change ids: `cNNN-verb-topic`** (e.g., `c001-add-backend-foundation`). NNN is the next number across `openspec/changes/` and the archive, never reset; the leading letter satisfies the OpenSpec CLI's letter-first name rule. Change names in the roadmap are proposals; the number is assigned when the change is created.
- **Each change starts on its own branch** off the freshest `main`, created before any artifact is drafted (proposal rule in `openspec/config.yaml`).
- **Proposals cite** the use case (UC1–UC3, kickoff ch. 5), the issue (and, for one of the initial plan's remaining steps, its id, e.g. C10) and every open question they apply or decide (Q1–Q10), and **include a Non-goals section.**
- **Apply is test-first through `/tdd-apply <change>`,** not `/opsx:apply` ([testing.md § Test-first workflow](testing.md#test-first-workflow)); `openspec/config.yaml` shapes `tasks.md` into the task groups it expects.
- **A change's path, from the idea to `main`** (the user, 2026-11-08; the order C6 ran): (1) `/opsx:propose` and the owner's reading routine ([testing.md § Your reading routine](testing.md#your-reading-routine-about-5-minutes-per-change-after-propose-before-apply)); (2) `/tdd-apply`, through its last chapter's review and fixes; (3) the push and a draft PR, on the owner's go, opened by Claude; (4) `/code-review xhigh --comment` on the PR, run by the owner in a new session, not the apply's; (5) `/triage-review <PR>` in that session ([testing.md § Code review after the apply](testing.md#code-review-after-the-apply)); (6) `/opsx:archive`, committed on the branch, after the last review round: (4) and (5) may run again on the fix range, and only the owner says when no more rounds come; (7) the PR marked ready, CI green, squash merge, `/cleanup-branch`. The review comes before the archive on purpose, and so does every later round: a finding that turns into a spec change is fixed in the change's delta specs while they still exist; after the archive the delta is merged into the main specs and the folder sits in the archive. A round that still comes after the archive fixes a spec change in the main spec under `openspec/specs/` and a design decision in the archived change's `design.md`, its home (§ 2); the archive folder stays where it is, its delta specs as they were merged, as the record (the owner, 2026-11-22, [lessons.md R-59](../software-factory/lessons.md)). A Direct PR ([roadmap § 1](../../pm/roadmap.md#1-how-to-use-this-roadmap)) takes the same path without (1) and (6): its unit tests first, then the draft PR, the review, the triage and ready.
- **The archive is part of the change's own PR** (the user, 2026-11-08): `/opsx:archive` runs on the change branch once its tasks are done, guided tasks included, and is committed `[archive]` before the PR is marked ready, so the main specs change in the same squash merge as the code. Never a follow-up after the merge, never a PR of its own.
- **A work item's PR is complete on its own** (the user: first in F0-1, 2026-11-04; clarified 2026-11-20, after C8a's status-only follow-up #72; the status moved from `pm/progress.md` to the issue on 2026-11-23, § 9). It is about the PR, not a commit. This holds for Direct PRs too.
  - **Before the PR is marked ready,** Claude asks the owner whether the work is done, since only the owner declares work complete (CLAUDE.md).
  - **The PR leaves every record final for the merge:** the archive and the docs, and on the owner's yes it closes its issue (`Closes #<n>` in its description).
  - **No PR follows only to close an issue or to record routine checks after the deploy** (the deploy ran, settings read back, a test message). Those are reported to the owner, and a check that fails gets its own fix PR.
  - **The one exception is real work that can only happen after the merge and the deploy,** such as a manual scenario on a real phone, whose date goes into `tests/manual-scenarios.md`. The PR then only refers to the issue (`Refs #<n>`), which stays open and names exactly that work, and the PR that records its results closes it. GitHub closes an issue whose number follows "close", "fix" or "resolve" (in any form) anywhere in a merged PR's description, even in a sentence about another PR, so such a description never puts one of those words before the issue's number (2026-11-26: a test PR closed its issue that way, and the issue was reopened).
- **Tooling-only changes** (the user, 2026-11-05; the first is C2, `c002-add-ci-pipeline` design.md D1) change how the repository accepts or ships code (CI, the ruleset on `main`, process files), not what the app does. A change that touches the app's behaviour is never tooling-only.
  - It sets `skip_specs: true` in its `.openspec.yaml` and has no specs and no scenarios.
  - Proposal, design and tasks are reviewed before anything is built, as for any change.
  - It is applied directly with `/opsx:apply`, task by task, each task checked as it states, with an `[apply]` commit at the end of each group (§ 3).
  - Its task groups are named after the work, and each group writes its own docs. Anything with an effect outside the repository (GitHub settings, Azure) is proven live, as C2's probe PR had to be refused a merge.
  - It is archived as usual.
- **Size guide for explore: about 12 new or changed scenarios** (one acceptance task each) is where a change becomes worth splitting (the user, 2026-11-08). It is a guide, not a limit. The apply sessions of C5 (13 scenarios, 115 tasks) and C6 (20, 122) each reached about half a million tokens of context; c009 (C7a, 31 and 185) and c010 (C7b, 40 and 238) came out larger still, although C7 had already been split for size.
  - **Explore** estimates how many scenarios the idea needs and says so; well above 12, it suggests a split: the parts, each a slice a user can see where possible, their order and which can run side by side. The user decides; each part gets an issue of its own (§ 9).
  - **Propose and the later steps never check it.** They write every scenario the change needs; a scenario is never merged, dropped or shortened to come closer to the guide. One behaviour per scenario, and a missing scenario costs more than a long list.
  - c009 and c010 were already being applied when the guide was set.
- **Tasks finish in one sitting** (~2 h at most), each ending with the build and all tests green, **except the change's own acceptance tests:** they are written first and stay red until the change's `[close]` group.
- **Explicit tasks:** "regenerate TS client" when the API contract changes ([README.md § API contract](README.md#api-contract)); "update Bicep + `.bicepparam`" when the AppHost resource graph or Azure topology changes; declaring every new setting in `appsettings.json` ([configuration.md](configuration.md)); a guided manual task for every hand-provisioned secret.
- Cross-cutting decisions made inside a change become ADRs.
- The last tasks of a change update `CLAUDE.md` if build, test or run commands changed.
- How TDD and BDD shape specs, design and tasks, and the owner's reading routine after propose: [testing.md](testing.md).

## 7. Spikes

- **Throwaway proofs of concept and verification scripts live in `spikes/<topic>/`:** a `README.md` (the question, what was done, the verdict — GO / NO-GO or findings — and the date), the scripts, and an `evidence/` folder with captured outputs.
- Spikes stay outside the solution, the package set and CI; deleting `spikes/` changes nothing else.
- **Never commit secrets or bank data:** no private keys, tokens, account identifiers, balances or transactions. Redact evidence before committing. Key files are gitignored.
- Scripts the user runs are PowerShell 7 (CLAUDE.md § Working rules).
- Adopting anything from a spike into `src/` is a separate decision, made in an OpenSpec change.
- **A spike that only the deployed app can run** (the owner, 2026-11-26; the first: [spikes/notification-balance/](../../spikes/notification-balance/README.md)): when the answer is closed-source platform behaviour that shows only in the app as it ships, on a real device, its test code goes into the app for the run, and the README and evidence live here as for any spike ([lessons.md R-106](../software-factory/lessons.md)).
  - The test code is a Direct PR, tested at the usual bar: the app is unchanged without the test's input, and the test's values are made up and travel under names of their own, never the real ones, and are never logged. Nothing real is recorded beyond a count, and only on the device. A test page is at an address nothing links to and sends no request.
  - It is merged and deployed for the run. A question the run raises gets a follow-up PR of its own, off the freshest `main`.
  - Right after the run, the PR that adds the spike's README reverts every test PR with a plain `git revert` of its squash commit, so the code is again exactly as before the test.

## 8. Design

Decided by the user on 2026-11-05, replacing F0-1's single mockup of the account screen ([lessons.md R-7](../software-factory/lessons.md)).

- **The app's look lives in two Claude Design artifacts in the owner's Claude account.** Claude Design now runs inside Claude as artifacts; the standalone claude.ai/design closes on 2026-12-14. The links open only for the owner, so they are safe in this public repository.

  | Artifact | What it holds | Link |
  |---|---|---|
  | Design system "Tarjeta Papá" | Colour, type, spacing, radius and motion tokens for light and dark, with a Tailwind v4 theme file; the components with their states and accessibility notes; the app icon; the Czech copy, number and date formats | [claude.ai/artifact/5pHJrprsxkXFyJD6ie6pXn](https://claude.ai/artifact/5pHJrprsxkXFyJD6ie6pXn) |
  | Screens "Tarjeta Papá – app screens" | Every screen and state, 30 artboards on one canvas, built from the design system's own components. Each artboard is its own file, `project/<name>.dc.html`, titled `<Flow> / <Screen> / <State>` in the index `project/canvas.json`; the invented sample data is `project/sample-data.js` | [claude.ai/artifact/BbFPxcBjrd8jUbcPZi3Yq7](https://claude.ai/artifact/BbFPxcBjrd8jUbcPZi3Yq7) |

- **The Screens design keeps its own copy of the design system,** pinned to the version it was made from, and the copy never updates by itself (the Design type's own documentation, checked 2026-11-05).
- **A plain "update" is not enough.** It replaces only the copied files in `project/ds/tarjeta/` (the components, their styles, `tokens.json`). What the canvas made itself stays as it was (checked in its files, 2026-11-05):
  - text typed straight into an artboard, e.g. the app name on the sign-in, install and Home Screen boards;
  - `project/tarjeta-tokens.css` and `tarjeta-tokens-dark.css`, the canvas's own CSS copy of the tokens, which every artboard takes its colours from. The design system ships no CSS file of its tokens, so a changed colour would not reach the screens ([divergences.md R-7](../software-factory/divergences.md)).

  So every design-system change ends with two prompts, and the list then goes to Claude Code. The design-system session knows what really changed, including the owner's steering; the Screens design knows its own canvas. Every prompt the owner fills in ends with the part to paste, so the cursor goes to the end with nothing to place mid-text, above all on a phone (the owner, 2026-11-23, c018 design.md D12).

  1. In the design system, at the end of the change:

     ```text
     List what you changed, so a screens design can apply it: every changed token, component, text and name, old → new. Only the list.
     ```

  2. In the Screens design, with that list (when the change spanned several sessions, ask each for its list and paste them all):

     ```text
     Update the design system to its latest version. Then bring everything this canvas made itself into line with its changes: tarjeta-tokens.css, tarjeta-tokens-dark.css, and any text, colour or layout written directly in an artboard. Change nothing else, then list what you changed. The design system's changes:
     <paste the list>
     ```

  3. In Claude Code, once the design is finished: the same list, e.g. "Apply the design system's changes. The list: <paste the list>". Claude Code reads the current artifacts and compares them with the code, so it also catches a difference the list missed. When the code has nothing of it yet, there is nothing to do now: the step that builds the screen reads the design. A change to a screen alone skips steps 1 and 2: the owner tells Claude Code which artboards changed.
- **One canvas, not one artifact per screen:** the screens share one design-system copy and one set of sample data, and one update refreshes them all. To change one screen, select its artboard and ask; the others stay as they are.
- **Where a change starts:**

  | The owner wants | First, in Claude | Then, in the repository |
  |---|---|---|
  | A different look: a colour, a size, a spacing, the icon | the design system, then the two update prompts above | a small direct PR that applies it (not behaviour, so no OpenSpec change) |
  | A new component | the design system, usually asked for together with the screen that needs it | the change that builds that screen |
  | A changed component that shows something new, e.g. day totals in the day header | the design system, including any of its guidelines the change overrides; then the two update prompts above, and a check that the change shows on the screens that use it | nothing extra if the screen is not built yet; otherwise an OpenSpec change for the feature, whose spec holds the rules a picture cannot show (what counts, currencies) |
  | A new or changed screen | the Screens design | the OpenSpec change for the feature, naming the artboards it implements |
  | A text, a behaviour or a bug fix with no visual change | — | as usual |

  Another Design artifact is made only for something that is not this app's UI.
- **The owner edits the artifacts in Claude; Claude Code only reads them,** by the links above with its Artifact tool, signed in as the owner. Only the files the app ships are copied into the repository (the next bullet). A step that builds UI from the design as it is reads the design system and its artboards before proposing or coding; nothing changes in Claude. The change's `design.md` names the design-system parts and the artboards it implements and, for each of the two artifacts, the version it was read at, which the first line of the artifact's file listing states (the versions: the owner, 2026-11-24; the rule for proposals is in `openspec/config.yaml`). In `/tdd-apply`, the implementer subagent cannot open artifacts, so an agent of its own, the `design-fetcher`, saves the files the change's design names into the session's scratchpad, and the runner hands their paths to the implementer. The fetcher records in the apply's state file what it saved, each artifact's version and its files, and beside it, in the state file's local file, the folders, which are true on this machine only ([testing.md § Test-first workflow](testing.md#test-first-workflow)). The main session never fetches the files: the Artifact tool prints what it reads, and that text would stay in the one context that has to last the whole change (2026-11-24, [lessons.md R-104](../software-factory/lessons.md)). The fetcher also compares each artifact's version with the one the change's design names. A newer version is told to the owner in a line and the apply goes on, because the latest saved design always counts. A part the design names that has no file stops the apply for the owner, who corrects the name and has it fetched again, or goes on without that part: building UI from a guess costs more than the wait (the owner, 2026-11-24). When the owner asks Claude Code for a visual change, Claude Code points to the design system first, so the code and later screen designs do not drift apart, and walks the owner through the steps above, writing the prompt for the change itself.
- **For the look, the design wins; for behaviour, the specs win.** A change translates the design into the repo's own Tailwind theme and components ([README.md § Frontend](README.md#frontend)). The design system's reference components are a model, never committed as they are. A genuinely new token or component is flagged in the change's design as a decision.
- **Three kinds of design files** (decided in C3, [c003 design.md D10](../../openspec/changes/archive/2026-11-06-c003-add-frontend-foundation/design.md), 2026-11-06):
  - **Copied and committed as they are:** the files the app ships, such as the app icon, images and logos. The icon is `src/RevolutReader.Web/public/app-icon.svg`, byte for byte the design system's asset. The PNG sizes the phone needs are made from it by `npm run icons` and committed as well; the build never runs that tool. The waking cloud, the waking-up screen's animated drawing, is `src/RevolutReader.Web/src/components/waking-cloud.svg`, byte for byte the design system's `assets/Waking cloud/waking-cloud.svg`, put into the page inline by the `WakingCloud` component; a unit test pins its SHA-256, so a later change to the drawing is a new copy and a new hash in the same commit, never an edit of the copy. Its generator, the drawing's source, stays in the design system and never comes into the repository (c020 design.md D2, D3, 2026-11-28).
  - **Translated, not copied:** the tokens (into the app's Tailwind theme), the components (rebuilt with Tailwind utilities), the number and date formats.
  - **Never copied:** the reference components' code, the screens, the sample data, the guidelines.
  - A changed asset arrives through the loop above like any other design change; Claude Code copies the new file and regenerates the PNGs.

## 9. Project management

- **Every work item is a GitHub issue** (the owner, 2026-11-23): a feature, a follow-up, a fix, an enhancement and the initial plan's remaining steps (C10, M9, D1, SF1, M8, T1) alike. The issue holds the goal, its decisions until a change's design takes them over, and the status; the OpenSpec change and its PR name the issue, and the PR that finishes the work closes it (§ 6). A split is new issues; a dropped item is a closed issue with the reason; both only with the owner's approval.
- **`pm/roadmap.md` and `pm/progress.md` are frozen** (the owner, 2026-11-23) as the record of the initial development: its order, statuses, the open questions' trail and the roadmap change log. Sessions no longer read them at the start. The issue of a remaining step links the step's roadmap entry, which keeps its detail as planned; what changes after that lives in the issue.
- **How it got here:** the initial development's work items lived in the two files, with a GitHub issue for every step from 2026-11-08 on; work after the initial development was issue-only from 2026-11-21 (lesson [R-97](../software-factory/lessons.md)). With the plan nearly done, the files only doubled the tracking of six steps, and reading them at every session start cost context for work that had no row there (lesson [R-6](../software-factory/lessons.md)).

## 10. Software factory

`docs/software-factory/` holds what this project gives the user's future software factory, and where it does less than the factory recommends:

- [`lessons.md`](../software-factory/lessons.md): only decisions where this project **diverges** from DoseUp, **reverses** one of its own decisions, or answers a question DoseUp never faced (**new**). The full version, the one that fits a real, long-lived project, is always the default.
- [`divergences.md`](../software-factory/divergences.md): where this project runs a cut-down version of that full version, what it gives up and when it would switch back. It stays with the project.
- [`creating-handover-package.md`](../software-factory/creating-handover-package.md): where the package goes (the standalone Software Factory), the inventory of reusable artifacts, how to build the handover package at the end of the project (M8), and how the factory takes it in.
- Add the lesson, and the divergence if there is one, in the same change or session that makes the decision. A step that creates or substantially changes a reusable artifact updates the inventory. Entry formats are in the files.

### The quality bar (2026-11-08)

**Since 2026-11-21, one bar for the app too.** The app is released and working (v2 handed over, M7), so speed of delivery no longer decides anything: every change to the app is held to the same bar as software-factory work ([CLAUDE.md § Working rules](../../CLAUDE.md#working-rules)). Recommend a systematic, mature solution: never the fastest, and never a workaround that only gets past the problem at hand. Simplicity versus maturity stays the user's call. Until then the app could take shortcuts for speed; the cut-downs it took keep their entries in [divergences.md](../software-factory/divergences.md) until a decision of their own switches them back ([lessons.md R-1](../software-factory/lessons.md)).

The software factory has never taken a shortcut: it always gets the best solution, the design and practice a very mature software architect would choose for a real, long-lived system. Speed is never a reason to give it less. Software-factory work is:

- everything in `docs/software-factory/`: the lessons, the inventory and the handover process;
- the handover package and what it delivers to the factory;
- every artifact in the [inventory](../software-factory/creating-handover-package.md#inventory), taken as a reusable artifact: its design, how general it is, and its documentation.

**During the project, notes are enough.** When the project decides something, nothing has to be specified in detail for the factory yet. It records what will later lead to the best solution:

- a lesson that names the full version, if need be as a quick entry with `TBD` ([lessons.md § Entry format](../software-factory/lessons.md#entry-format));
- for a project cut-down, in the app or in an inventory artifact: the user's decision, and a `divergences.md` entry that names the full version.

**At the handover, the notes become the best solution.** Roadmap step SF1 builds the full version of every kit that carries a cut-down and proves that it works. Building the package then brings every lesson to this bar (current, dated sources, every option weighed, the full version worked out) and hands over each kit's full version as its template, so a cut-down never reaches the factory as its default ([creating-handover-package.md § Building the package](../software-factory/creating-handover-package.md#building-the-package), steps 1 and 5). A full version that has not run yet is a reason to build and prove it then, never to hand over less. If that work costs too much, Claude says so and the user decides when it is done. Claude never quietly delivers less.

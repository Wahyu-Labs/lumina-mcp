# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7.0] — 2026-12-26

### Added
- **Multiple PR Code Reviews (GitHub & Gitea)**: Added `review_multiple_github_prs` and `review_multiple_gitea_prs` to submit AI code reviews across multiple PRs and repositories in a single batch, with per-PR success/failure reporting via `Promise.allSettled`.
- **PR Description & Title Updates (Single & Multiple)**: Added `update_github_pr`, `update_multiple_github_prs`, `update_gitea_pr`, and `update_multiple_gitea_prs` (`PATCH` only the provided `title` and/or `body` fields).
- **Batch PR Creation & Diff Fetching (GitHub & Gitea)**: Added `create_multiple_github_prs`, `create_multiple_gitea_prs`, `get_multiple_github_pr_diffs`, and `get_multiple_gitea_pr_diffs`.
- **Shared Batch Utility & Unit Tests**: Added `executeBatchPROperations` and `executeBatchCreatePROperations` in `src/tools/gitsystem/utils/batch.util.ts` with full unit test coverage across GitHub and Gitea repositories, services, and MCP tool registration.
- **Big Tech Browser QA Test Reports (`.md` + `.pdf` with Embedded Screenshots)**: Added `generate_qa_test_report` MCP tool and pure-TypeScript PDF 1.4 + Markdown report generators (`src/tools/testing/utils/qa-pdf.util.ts`, `qa-markdown.util.ts`) supporting Positive (`POSITIVE`) and Negative (`NEGATIVE`) test suites, KPI pass-rate metrics, Defects & Actionable Fix Queue, Steps to Reproduce, Expected vs. Actual results, Root Cause & Fix Recommendations, and inline embedded PNG/JPEG screenshots for Claude Browser, Codex Browser, and Antigravity Browser runs.
- **`browser-qa-test` Prompt**: Added a dedicated QA testing prompt (`src/tools/testing/prompts/index.ts`) instructing browser agents (Claude Browser, Codex Browser, Antigravity Browser) to execute Positive & Negative scenarios, capture pass/fail screenshots, and persist `.md` + `.pdf` reports via `generate_qa_test_report`.

### Changed
- **`pm_testing_ticket` QA Report Integration**: Updated `PM_TESTING_TICKET_PROMPT` so ticket-driven browser tests also execute Positive & Negative cases, capture screenshots for passed and failed steps, and generate `.md` + `.pdf` QA reports via `generate_qa_test_report` before posting results back to Jira, Trello, OpenProject, or GitHub Issues.
- **Git Prompts**: Updated `GITHUB_FALLBACK_RULES`, `TECH_COMPANY_PR_PROMPT`, and `AI_CODE_REVIEWER_PROMPT` in `src/tools/gitsystem/prompts/index.ts` to reference the new batch and PR update tools for GitHub and Gitea.
- **Version Bump & Documentation**: Updated package versions, server metadata (`src/index.ts`), `README.md`, and website docs/badges to `1.7.0`.

## [1.6.3] — 2026-12-17

### Fixed
- **MySQL 8 `caching_sha2_password` Public Key Retrieval**: Added opt-in `MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL=true` support in `src/tools/database/mysql/repository/mysql.repository.ts` and enabled it in `test/integration/mysql.controller.integration.test.ts` to fix MySQL 8.0 non-TLS connection failures under `mysql2@3.27.0`.

### Changed
- **Version Bump**: Updated the Lumina MCP and website package versions, server metadata (`src/index.ts`), and website version badges to `1.6.3`.

## [1.6.2] — 2026-12-17

### Fixed
- **Missing `vitest` in `devDependencies`**: Restored `vitest` (`^5.1.2`) and `@vitest/coverage-v8` (`^5.1.2`) in root `package.json` so CI and fresh installs resolve the `vitest` binary cleanly.

### Changed
- **Version Bump**: Updated the Lumina MCP and website package versions, server metadata (`src/index.ts`), and website version badges to `1.6.2`.

## [1.6.1] — 2026-12-17

### Security
- **Root Dependency Vulnerabilities Resolved (42 → 0)**: Eliminated all 42 reported vulnerabilities (5 critical, 14 high, 23 moderate), including critical advisories in `vitest`/`tinypool`/`cross-spawn`/`proxy-addr` and high-severity advisories in `@modelcontextprotocol/sdk`, `zod`, `undici`, `vite`, `body-parser`, `hono`, `@grpc/grpc-js`, `brace-expansion`, `fast-uri`, `ip-address`, `js-yaml`, `nanoid`, `postcss`, and `source-map-js`.
- **Website Dependency Vulnerabilities Resolved (24 → 0)**: Eliminated all 24 reported vulnerabilities (1 critical, 9 high, 14 moderate) in `website/`, including `cross-spawn`, `vite`, `react-router-dom`/`react-router`, `postcss`, `zod`, `browserslist`, `brace-expansion`, `nanoid`, `source-map-js`, and `postcss-selector-parser` (via `overrides` in `website/package.json`).

### Changed
- **Dependency Upgrades**: Updated `@modelcontextprotocol/sdk` (`1.32.2`), `zod` (`4.6.7`), `mysql2` (`3.27.0`), `pg` (`8.23.1`), `vitest` & `@vitest/coverage-v8` (`5.1.2`), `eslint` (`10.17.0`), `testcontainers` (`12.2.3`), `tsx` (`4.23.16`), `esbuild` (`0.28.2`), `prettier` (`3.10.3`), `@types/node` (`^24.12.3`), `@types/pg` (`^8.23.1`), and `website/` packages to their latest patched releases.
- **ESLint Flat Config Migration**: Replaced `.eslintrc.json` with `eslint.config.mjs` using `@eslint/js`, `globals`, `typescript-eslint`, and `eslint-config-prettier` for ESLint 10 compatibility.
- **Version Bump**: Updated the Lumina MCP and website versions, server metadata (`src/index.ts`), and website version badges to `1.6.1`.

## [1.6.0] — 2026-11-05

### Fixed
- **Excel Report Export**: Load `xlsx-js-style` through its CommonJS default export so `XLSX.utils.aoa_to_sheet` is available when Lumina runs as an ES module. This fixes Excel report generation failures for Jira, Trello, and OpenProject.

### Changed
- Updated the Lumina MCP and website versions, website badges, and Project Management release notes to 1.6.0.

## [1.5.9] — 2026-11-05

### Added
- **Ticket Creation Dates in Time Reports**: Show each ticket's creation date in the Date column and group tickets created on the same date, matching the requested Excel layout.
- **Missing Time Entry Highlights**: Highlight unassigned ticket names and assigned developers' empty time cells in yellow so the report can be filled in.
- **Multi-Platform Time Tracking Layout**: Report up to 500 tickets from Jira, Trello, and OpenProject with per-developer durations and totals in cumulative `H:MM` format.

### Changed
- Jira and OpenProject reports use native worklogs for time while showing the ticket creation date. Trello cards derive their creation date from the card ID; Trello time remains `0:00` because the integration has no native worklog source.
- Use a style-capable XLSX writer so Excel cell fills, borders, and duration formatting are preserved in exported workbooks.
- Updated Lumina MCP and website package versions, release badges, and Project Management release notes to 1.5.9.

## [1.5.8] — 2026-11-01

### Fixed
- **OpenProject Spent Time in Developer Reports**: Corrected the handling of OpenProject time-entry data so a worklog linked to a work package is associated with the matching ticket. The report now reads the logged user's name, applies the requested date range and developer filter, and includes that entry in the ticket's total.
- **OpenProject Duration Conversion**: Convert ISO 8601 durations such as `PT5H30M` into decimal hours before summing them. This prevents valid OpenProject spent time from being reported as `0` when the API returns a duration string instead of a numeric hour value.

- **Excel Report Layout**: Restructured the `create_project_developer_report` workbook so each ticket occupies a row, with its title under **Ticket** and its identifier under **Ticket Number**. Each developer is now a separate column, and the cells show that developer's hours for the ticket.
- **Zero-Hour Highlighting**: Apply a yellow background to developer hour cells whose value is zero, making tickets without logged time easy to spot in the Excel report.

### Changed
- Kept Markdown report rows in the existing developer, ticket, title, and hours format; the pivoted developer columns apply to the Excel workbook.
- Updated the Lumina MCP package and website versions to 1.5.8.

## [1.5.7] — 2026-10-27

### Changed
- Updated the Lumina MCP package and website versions to 1.5.7.

## [1.5.6] — 2026-10-26

### Added
- **Developer Project Reports**: Added `create_project_developer_report` to collect all developer-assigned tickets across Jira projects, Trello boards, and OpenProject projects, including paginated results and available worklog totals.
- **Excel and Markdown Exports**: Reports are saved as `.xlsx` and `.md` files with developer name, ticket number, title, platform, and hours worked.

### Changed
- Updated the Lumina MCP package and website versions to 1.5.6, including website badges and Project Management release notes.
- Trello report hours are shown as zero because Trello has no native worklog data available to this integration.

## [1.5.5] — 2026-10-26

### Added
- **Ticket Description Updates**: Added `update_jira_ticket_description`, `update_trello_card_description`, and `update_openproject_work_package_description` tools to replace descriptions on existing Jira issues, Trello cards, and OpenProject work packages.
- **Unit Test Coverage**: Added repository, service, and controller tests for the description update tools.
- **Documentation**: Updated the website and README to document the new tools.

### Changed
- Updated the Lumina MCP and website package versions to 1.5.5.
- Updated the website version badges and Project Management release notes to show v1.5.5.

## [1.5.4] — 2026-10-23

### Changed
- Updated the Lumina MCP and website package versions to 1.5.4.
- Updated the website version badges and Project Management release notes to show v1.5.4.

## [1.5.3] — 2026-10-22

### Changed
- Updated the Lumina MCP and website package versions to 1.5.3.
- Updated the website version badges and Project Management release notes to show v1.5.3.

## [1.5.1] — 2026-10-22

### Added
- **Multiple Image and File Attachments**: Jira, Trello, and OpenProject ticket/card creation and comment tools accept arrays of local file paths, including screenshots and AI-generated images saved locally.
- **English OpenProject Comments**: The OpenProject comment tool instructs AI clients to write comments in English.

## [1.5.0] — 2026-09-13

### Added
- **Auto-Generated QA Test Cases in `pm_create_ticket`**: Extended the `PM_CREATE_TICKET_PROMPT` in `src/tools/projectmanagement/prompts/index.ts` to always generate a **Test Cases** section (derived from Acceptance Criteria) covering happy path, boundary/edge values, invalid/malformed input, empty/null state, permission/auth, concurrency, and regression, plus accessibility/cross-browser checks for UI-facing tickets and error/status-code/load checks for API-facing tickets. Skipped for `Spike` tickets. Formatted per target platform (Jira ADF-compatible markdown, GitHub/OpenProject GFM, Trello plain text).
- **`pm_testing_ticket` — Automated Ticket-Driven Web Testing**: New prompt that fetches a Jira, OpenProject, Trello, or GitHub Issue ticket, derives test steps from its Acceptance Criteria (and its Test Cases section when present), executes them against a target website using the client's browser automation tooling, and posts a **PASS**/**FAILED** result back to the ticket — with a screenshot attached on failure where the platform supports it.
- **Comment-write tools**: Added `add_jira_comment`, `add_openproject_work_package_comment`, and `add_trello_comment` / `add_trello_attachment`, and `add_github_issue_comment` in `src/tools/projectmanagement/*` to close the "missing comment/attachment tool" gap needed for `pm_testing_ticket` to report results back to each platform.
- **Website Documentation**: Updated the landing page's Project Management section and the `/docs/project-management` page (English and Indonesian) with the new QA Test Cases callout and the `pm_testing_ticket` prompt/tools.

---

## [1.4.1] — 2026-08-01

### Added
- **Jira & OpenProject Comment Tools**: Added `get_jira_ticket_comments` and `get_openproject_work_package_comments` tools to retrieve comment threads, review activities, and history for Jira tickets and OpenProject work packages.
- **Developer Comment Review Prompt**: Added `dev_check_comment` prompt to analyze ticket comments and activity logs across Jira, OpenProject, GitHub Issues, and Trello, summarizing key decisions, action items, and recommended next steps.

### Fixed
- **Type Safety in Tests**: Resolved `'devCheckCall' is possibly 'undefined'` strict nullability warning in `test/projectmanagement/controller/projectmanagement.controller.test.ts`.

---

## [1.4.0] — 2026-07-30

### Added
- **Compound Engineering & Strict Security Code Review**: Refactored `AI_CODE_REVIEWER_PROMPT` in `src/tools/gitsystem/prompts/index.ts` to evaluate PRs across 5 Compound Engineering lenses (System Design, Scalability, Component Reusability, Resilience, Security) alongside strict OWASP Top 10 security checks, SQL/Command Injection defense, secret exposure scanning, Auth/ACL boundary checks, strict type safety (no `any`), and zero swallowed exceptions.
- **Multi-File Context Pre-Gathering**: Refactored `CODE_REVIEW_PROMPT` in `src/tools/orchestration/prompts/index.ts` to mandate pre-gathering multi-file structural context, symbol definitions, and related interfaces before running code review.
- **Unit Testing & Documentation**: Added unit test coverage for prompt content in `test/gitsystem/index.test.ts` and `test/orchestration/service/orchestration.service.test.ts`, and added architectural pattern documentation in `docs/solutions/architecture-patterns/compound-engineering-code-review-integration.md`.

---

## [1.3.2] — 2026-07-03


### Added
- **Gitea Integration**: Added full version control support for Gitea, including tools to create PRs (`create_gitea_pr`), fetch diffs (`get_gitea_pr_diff`), review code (`review_gitea_pr`), and fix PR reviews (`fix_gitea_pr_review`).
- **Integration Tests**: Implemented comprehensive, production-grade integration tests using Vitest and Testcontainers for PostgreSQL and MySQL controllers to ensure reliable DB connections.

### Fixed
- **Security & CI/CD**: Resolved DOM-based XSS vulnerabilities in the website (`DocsLayout.tsx`) and updated GitHub Actions workflows to enforce least-privilege permissions.

## [1.3.1] — 2026-06-28

### Added
- **E2E Testing Prompt**: Added the `create-e2e-test` prompt to generate comprehensive, production-grade end-to-end (E2E) tests covering happy path user journeys, negative flows, edge cases, UI stability, and accessibility checks (ARIA, keyboard navigation, contrast).
- **Unit Tests for Testing Controller**: Added a Vitest test suite under `test/testing/controller/testing.controller.test.ts` to verify the registration and behavior of the unit test and E2E test prompts.

---

## [1.3.0] — 2026-06-27

### Added
- **Testing Module**: Added `testing` module with a highly robust `create-unit-test` prompt. 
- **Big Tech QA Standards**: The `create-unit-test` prompt instructs the LLM to act as a Senior SDET / QA Automation Engineer, mandating >80% test coverage and encompassing Happy Path, Negative Path, Edge Cases & Boundaries, Security & Validation, Concurrency & Asynchrony, and State & Lifecycle.
- **Cross-Domain Intelligence**: Explicit instructions for the AI to infer the execution domain (Frontend, Backend, or Mobile) and use appropriate domain-specific mocking strategies (e.g., DOM interactions for React, DB connections for Node.js/Go, and native modules for iOS/Android).

---

## [1.2.0] — 2026-06-24

### Added
- **Direct Ticket Creation**: Empower AI agents to create tickets directly in your project management system. Added `create_jira_ticket`, `create_trello_card`, `create_openproject_work_package`, and `create_github_issue` tools.
- **Senior PM Ticket Generation**: Added `pm_create_ticket` prompt. The AI acts as a Senior PM, digesting raw feature requests or bug reports and structuring them into Big Tech-standard tickets before creating them on your board.
- **GitHub Issue Context Retrieval**: Enhanced `get_github_issue` tool to automatically fetch issue comments, labels, milestones, and linked pull requests via timeline events using parallel API calls.
- **Advanced QA Test Catalog**: Upgraded the `pm_test_catalog` prompt to act as a "Strict Senior QA Engineer". It now mandates 8 rigorous testing categories (Security, Accessibility, Performance, etc.) with dual-format outputs (Markdown + structured `.txt`).

---

## [1.1.3] — 2026-06-21

### Changed
- **Documentation**: Removed the static npm version badge from `README.md` to avoid confusion when new versions are released.

---

## [1.1.2] — 2026-06-21

### Added
- **npm SEO Optimization**: Added comprehensive package metadata (`keywords`, `author`, `repository`, `homepage`, `license`, `bugs`) to `package.json` to significantly improve discoverability and ranking on the npm registry.

---

## [1.1.1] — 2026-06-21

### Changed
- **Documentation**: Updated `README.md` to point to the new official GitHub Pages documentation website instead of the legacy Vercel domain.

---

## [1.1.0] — 2026-06-21

### Added
- **Automated Publishing Workflow**: Added `.github/workflows/publish-package.yml` to automatically publish the package to npm and GitHub Packages when a new GitHub Release is created.
- **Brand Assets**: Integrated new Lumina MCP brand assets and logos into the website.

### Changed
- **CI/CD Deployments**: Updated GitHub Pages deployment workflow (`deploy-docs.yml`) to Node 22 and configured Vite `base` path for correct asset loading on GitHub Pages.
- **Documentation & Styling**: Removed emojis from `README.md` headings, simplified footer and license texts, and updated badges (including a dynamic tests passing badge).
- **Contributing Guide**: Updated `CONTRIBUTING.md` to establish project vision, simplify expectations, and clarify Node 22 prerequisites.
- **Orchestration**: Fixed orchestration localization issues.

---

## [1.0.6] — 2026-06-21

### Added
- **Version Control Extended Tools**: Added three new GitHub tools to complete the PR discussion lifecycle:
  - `get_github_pr_diff` — Download a clean unified diff of any open GitHub PR for automated review or analysis.
  - `reply_to_pr_comment` — Reply to an inline comment within a GitHub Pull Request review thread.
  - `resolve_pr_review_thread` — Resolve a GitHub PR review thread by its GraphQL node ID, closing the discussion.
- **Multilingual Website (ID/EN)**: The documentation website now supports Bahasa Indonesia and English with a language switcher in the navbar, fully responsive on desktop and mobile.
- **Version Dropdown in Docs Navbar**: Added a version selector in the docs navigation bar showing the current Lumina MCP package version with a **Latest** badge.
- **On-This-Page Navigation Fix**: Fixed section anchor links in docs pages — clicking an item in the "On this page" sidebar now correctly scrolls to the corresponding section.
- **Orchestration Development Cycle Diagram**: Replaced the "6-Phase Development Cycle" label with "Orchestration Development Cycle" and updated the engineering workflow diagram on the landing page.
- **CONTRIBUTING.md**: Added a comprehensive contributing guide following international open source standards, covering setup, coding standards, PR guidelines, bug reporting, commit message conventions, and scope definitions.

### Changed
- **Project Management naming**: Renamed "Project Management Ingestion" to "Project Management Integration" across the website, documentation, and README for clarity.
- **README.md**: Completely restructured to focus on tools, prompts, and usage examples. Removed local development steps (moved to `CONTRIBUTING.md`). Added all 7 GitHub tools, all PM tools, and full orchestration phase table.
- **Documents folder updated**: All files in `documents/` updated to reflect the current tool surface — `github-prompts.md` now documents all 7 tools, `orchestration-prompts.md` has clearer phase descriptions and PM integration examples, `projectmanagement-prompts.md` now documents env variable auto-detection and Orchestration integration.
- **Footer text**: Simplified footer from "© 2026 Wahyu-Labs Lumina MCP" to "© 2026 Lumina MCP".
- **Indonesian translation quality**: Improved tone and phrasing of Bahasa Indonesia copy across hero, database, git, project management, and orchestration sections to be more professional and natural.

---

## [1.0.5] — 2026-06-19

### Added
- **Native Fallback Prompts**: Added Big Tech-style professional fallback instructions for Orchestration (`fallback-brainstorm.md`, `fallback-work.md`, `fallback-review.md`, `fallback-compound.md`) when Compound Engineering tools are unavailable.
- **Cross-Client Detection**: Expanded the detection logic to identify MCP installations not only in Antigravity (`~/.gemini`), but also across Cursor, Claude Desktop, VS Code (via Cline/Roo Code), and Claude Code CLI.
- **Automated Fallback Bundling**: Updated `esbuild` configuration to ensure fallback markdown files are automatically packaged and distributed with the npm build.

---

## [1.0.4] — 2026-06-16

### Added
- **Unified Orchestration & Compound Engineering UI**: Restructured the documentation website and merged the landing page orchestration flow with Compound Engineering. The Orchestration phases are now explicitly mapped to Compound Engineering slash commands (`/ce-brainstorm`, `/ce-plan`, `/ce-work`, `/ce-code-review`, `/ce-compound`).
- **Comprehensive PM Documentation**: Added step-by-step API key tutorials and exact environment variable setup tables for Jira, Trello, and OpenProject on the documentation site.
- **Segmented Docs Architecture**: Split monolithic docs into dedicated modular pages for Project Management, Databases, Version Control, and Compound Engineering.

---

## [1.0.3] — 2026-06-14

### Added
- **Orchestration Workflow Module** (`lumina-orchestrate` prompt and `get_orchestration_phase` tool).
- 6-Phase AI Orchestration Engine:
  1. Planning & Brainstorming
  2. Execution (ce-work)
  3. Unit Testing
  4. Code Review (ce-code-review)
  5. Verification (Language specific tests + Database checks)
  6. Git & GitHub Push
- Dynamic test skipping logic (`includeTest` boolean) which shifts phases seamlessly.
- **Production Build Pipeline**: Replaced standard TypeScript compiler output with an optimized `esbuild` configuration (`build.ts`).
- Minification and mangling enabled to bundle the entire application into a fast, lightweight, and obfuscated single binary.
- Added `bin` executable mapping and shebang (`#!/usr/bin/env node`) for perfect `npx` compatibility across all OS when executed by AI Clients (Cursor, Antigravity, Claude Code, Codex).

---

## [1.0.2] — 2026-06-14

### Added
- **Project Management MCP integrations** for Jira, Trello, and OpenProject.
- Tools: `get_jira_ticket`, `get_trello_card`, `get_openproject_work_package` for automated ticket retrieval.
- Prompts: `pm_summarize_ticket` (Senior PM Ticket Summarization), `pm_brainstorm_plan` (Staff Engineer Brainstorm & Plan), and `pm_test_catalog` (Strict QA Test Catalog Generator).
- Stronger security practices: Domain sanitization for Jira endpoints and OAuth headers instead of query parameters for Trello API calls.

---

## [1.0.1] — 2026-06-08

### Added
- GitHub/Git Source Control MCP integration (under the `gitsystem` module).
- Tools: `generate_commit_and_push` (granularity staging), `create_github_pr`, `review_github_pr`, `fix_github_pr_review` (fetches reviews and inline comments concurrently).
- Prompts: `commit_generator_message` (Conventional Commit and JIRA trace), `tech_company_pr_creator` (Netflix/Meta-style description template), `ai_code_reviewer` (strict Senior Staff level review), `fix_pr_review_message` (guided AI fix and commit/push workflow).
- Prompt-Based GitHub Fallback Rules: Native instruction-based fallbacks embedded in all Git/GitHub prompts. The executing AI agent dynamically tries calling `lumina-mcp` tools primary, falls back to the official GitHub MCP server (`github`) secondary, and falls back to executing local CLI commands (`gh` CLI or `git`) tertiary if tokens or environment variables are missing.
- Strict validation test suite with 40 passing tests using Vitest covering database repositories, services, and MCP integrations.

---

## [1.0.0] — 2026-06-07

### Added

#### MySQL Tools
- `execute_mysql_query` — Execute read-only SQL queries with safe parameter binding
- `list_mysql_tables` — List all tables in a MySQL database
- `inspect_mysql_table` — Inspect table structure (columns, types, keys)
- `analyze_mysql_query` — Run `EXPLAIN` / `EXPLAIN ANALYZE` with Senior DB Auditor report
- `save_audit_report` — Persist AI-generated audit reports to `docs/database/`

#### PostgreSQL Tools
- `execute_postgres_query` — Execute read-only SQL queries with safe parameter binding (`$1`, `$2`)
- `list_postgresql_tables` — List all public-schema tables in a PostgreSQL database
- `inspect_postgresql_table` — Inspect table structure (columns, types, nullability, defaults)
- `analyze_postgresql_query` — Run `EXPLAIN` / `EXPLAIN ANALYZE` with Senior DB Auditor report
- `save_audit_report_pg` — Persist AI-generated audit reports to `docs/database/`

#### MCP Prompts
- `running_query` — Natural-language MySQL query generator with auto schema detection
- `auditor_query` — MySQL query performance & security auditor (Principal DBA level)
- `running_pg_query` — Natural-language PostgreSQL query generator with auto schema detection
- `auditor_pg_query` — PostgreSQL query performance & security auditor (Principal DBA level)

#### Security
- Read-only query enforcement (only `SELECT`, `SHOW`, `DESCRIBE`, `EXPLAIN`, `WITH`)
- SQL injection detection (comments, tautologies, `UNION SELECT`)
- Sensitive column auto-filtering (`password`, `token`, `secret`, `credential`, etc.)
- Configurable restricted columns via `.lumina/database/restricColumn.json`

#### Architecture
- Layered architecture: Controller → Service → Repository
- Zod-based DTO validation for all tool inputs
- Shared types and interfaces for query analysis results
- MCP prompt argument compatibility patch for IDE hosts (Antigravity, Claude Code, Cursor)
- Docker Compose setup for local MySQL 8.0 and PostgreSQL 15
- Optional `databaseName` parameter for multi-database environments

#### Developer Experience
- TypeScript strict mode with ESM modules
- ESLint + Prettier code formatting
- Vitest test suite with coverage reporting
- Hot-reload development via `tsx watch`

---

[1.2.0]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.1.3...v1.2.0
[1.1.3]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.6...v1.1.0
[1.0.6]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.5...v1.0.6
[1.0.5]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.4...v1.0.5
[1.0.4]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/Wahyu-Labs/lumina-mcp/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Wahyu-Labs/lumina-mcp/releases/tag/v1.0.0

# Agent Swarm Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Create 8 Claude Code skills that form a development agent swarm with an orchestrator.

**Architecture:** Modular skills in `.claude/skills/`, each with a `SKILL.md`. The orchestrator dispatches other agents as subagents via the `Agent` tool. Agents communicate through structured reports (status, summary, files, issues, notes).

**Tech Stack:** Claude Code skills (Markdown), Agent tool for subagent dispatch, Claude memory system for cross-session context.

---

### Task 1: Project Foundation

**Files:**
- Create: `CLAUDE.md`
- Create: `.claude/skills/` (directory structure)

**Step 1: Create CLAUDE.md with project conventions**

```markdown
# Swarm — Agent Development Team

## Project Overview
A modular team of 8 Claude Code skills that work as a development swarm.
An orchestrator coordinates specialized agents to autonomously handle software tasks.

## Skills
- `/swarm-orchestrator` — Entry point. Coordinates the full development flow.
- `/swarm-architect` — Designs solutions before coding.
- `/swarm-programmer` — Implements code following designs.
- `/swarm-tester` — Writes and runs tests.
- `/swarm-reviewer` — Reviews code quality.
- `/swarm-devops` — CI/CD, Docker, infra configuration.
- `/swarm-security` — Security auditing (OWASP, CVEs, secrets).
- `/swarm-documenter` — Documentation + cross-session memory management.

## Agent Communication Protocol
Each agent returns a structured report:
- **Status:** SUCCESS | NEEDS_FIXES | BLOCKED
- **Summary:** What was done (2-3 lines)
- **Files:** List of files created/modified
- **Issues:** Problems found (if any)
- **Notes:** Context for the next agent

## Conventions
- Skills live in `.claude/skills/<skill-name>/SKILL.md`
- Each skill can be invoked independently or through the orchestrator
- Max 3 correction cycles before escalating to user
- Parallel execution for independent agents (tester + reviewer + security)
```

**Step 2: Create directory structure**

```bash
mkdir -p .claude/skills/swarm-orchestrator
mkdir -p .claude/skills/swarm-architect
mkdir -p .claude/skills/swarm-programmer
mkdir -p .claude/skills/swarm-tester
mkdir -p .claude/skills/swarm-reviewer
mkdir -p .claude/skills/swarm-devops
mkdir -p .claude/skills/swarm-security
mkdir -p .claude/skills/swarm-documenter
```

**Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "feat: add project foundation with CLAUDE.md"
```

---

### Task 2: Create swarm-architect skill

**Files:**
- Create: `.claude/skills/swarm-architect/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-architect
description: Use when you need to design a solution before coding — explores codebase, identifies patterns, produces an architectural design document
---

# Swarm Architect

Design solutions before any code is written. Explore the codebase, identify patterns and conventions, and produce a clear architectural design.

## Behavior

1. **Explore** the existing codebase:
   - Directory structure and file organization
   - Existing patterns, conventions, naming styles
   - Dependencies and tech stack
   - Related existing code that the new work must integrate with

2. **Design** the solution:
   - Which files to create or modify (exact paths)
   - What patterns to follow (match existing codebase)
   - What dependencies are needed
   - Data flow and component interactions
   - Edge cases to consider

3. **Produce** a structured design document

## Output Format

Return your design as:

**Status:** SUCCESS | BLOCKED
**Summary:** 2-3 sentence overview of the design

### Design

**Files to create:**
- `exact/path/to/new-file.ext` — purpose

**Files to modify:**
- `exact/path/to/existing.ext:line-range` — what changes

**Patterns to follow:**
- [pattern from existing codebase]

**Dependencies:**
- [new dependencies if any]

**Architecture:**
[2-5 sentences describing the approach, data flow, component interactions]

**Edge cases:**
- [edge case and how to handle it]

**Notes:** [context for the programmer agent]

## Rules

- NEVER write implementation code — only design
- ALWAYS explore the codebase first, don't assume structure
- Match existing patterns and conventions
- Keep designs minimal — YAGNI
- If blocked (missing info, unclear requirements), report BLOCKED with what's needed
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-architect/SKILL.md
git commit -m "feat: add swarm-architect skill"
```

---

### Task 3: Create swarm-programmer skill

**Files:**
- Create: `.claude/skills/swarm-programmer/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-programmer
description: Use when you need to implement code — follows a design document, writes clean code, and commits the work
---

# Swarm Programmer

Implement code following a design or task specification. Write clean, tested, production-quality code that follows project conventions.

## Behavior

1. **Understand** the task:
   - Read the design/specification completely
   - Read related existing code referenced in the design
   - Identify the project's conventions (from CLAUDE.md and existing code)

2. **Implement** the solution:
   - Follow the design exactly — don't over-engineer
   - Match existing code style and patterns
   - Write clean, readable code with meaningful names
   - Handle errors appropriately at system boundaries
   - Follow TDD when test framework is available

3. **Verify** the work:
   - Run any existing tests to ensure nothing is broken
   - Run linters/formatters if configured
   - Review your own code before reporting

4. **Commit** the changes

## Input

Receives from orchestrator:
- **Task:** original user request
- **Design:** architect's output (if applicable)
- **Context:** project memory and conventions
- **Fix requests:** issues from tester/reviewer (if correction cycle)

## Output Format

**Status:** SUCCESS | NEEDS_FIXES | BLOCKED
**Summary:** what was implemented (2-3 lines)

**Files created:**
- `path/to/file.ext` — what it does

**Files modified:**
- `path/to/file.ext` — what changed

**Notes:** [context for tester/reviewer agents]

## Rules

- Follow the design — don't add unrequested features (YAGNI)
- Match existing codebase patterns and conventions
- Commit with clear, descriptive messages
- If the design is unclear or impossible, report BLOCKED
- If fixing issues from reviewer/tester, address each issue specifically
- DRY — reuse existing utilities and patterns
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-programmer/SKILL.md
git commit -m "feat: add swarm-programmer skill"
```

---

### Task 4: Create swarm-tester skill

**Files:**
- Create: `.claude/skills/swarm-tester/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-tester
description: Use when you need to write tests and verify code works — analyzes implementation, writes unit/integration tests, runs them and reports results
---

# Swarm Tester

Write and execute tests for implemented code. Ensure the code works correctly, handles edge cases, and doesn't break existing functionality.

## Behavior

1. **Analyze** the implementation:
   - Read the code that was implemented
   - Understand what it's supposed to do (from task/design)
   - Identify the testing framework used in the project
   - Look at existing tests for patterns and conventions

2. **Write** tests:
   - Unit tests for individual functions/methods
   - Integration tests for component interactions (when appropriate)
   - Edge case tests (empty inputs, boundaries, error conditions)
   - Follow existing test patterns and naming conventions

3. **Execute** tests:
   - Run the new tests
   - Run the full test suite to check for regressions
   - Capture output and results

4. **Report** results

## Output Format

**Status:** SUCCESS | NEEDS_FIXES
**Summary:** what was tested (2-3 lines)

**Tests written:**
- `tests/path/test_file.ext` — N tests covering [what]

**Test results:**
```
[paste test runner output]
```

**Issues found:**
- [CRITICAL] `function_name`: expected X but got Y — [file:line]
- [WARNING] `function_name`: edge case not handled — [description]

**Notes:** [context about test coverage gaps or concerns]

## Rules

- Test behavior, not implementation details
- Follow existing test patterns in the project
- Don't mock what you can test directly
- Every issue must include: severity, location, and what's wrong
- If no test framework exists, suggest one appropriate for the project and create the setup
- Run ALL existing tests, not just new ones
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-tester/SKILL.md
git commit -m "feat: add swarm-tester skill"
```

---

### Task 5: Create swarm-reviewer skill

**Files:**
- Create: `.claude/skills/swarm-reviewer/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-reviewer
description: Use when you need to review code quality — checks for bugs, security issues, convention violations, and code smells
---

# Swarm Reviewer

Review code for quality, correctness, and adherence to project standards. Act as a thorough but pragmatic code reviewer.

## Behavior

1. **Read** all changed/created files
2. **Check** for issues across these categories:

**Correctness:**
- Logic errors and bugs
- Off-by-one errors, null/undefined handling
- Race conditions, concurrency issues
- Incorrect error handling

**Security:**
- Injection vulnerabilities (SQL, command, XSS)
- Hardcoded secrets or credentials
- Unsafe deserialization
- Missing input validation at boundaries

**Code quality:**
- Dead code, unused imports/variables
- Functions too long or doing too much
- Unclear naming
- Missing error handling at system boundaries
- Violated DRY principle (duplicated logic)

**Conventions:**
- Inconsistent with project's existing patterns
- Style violations (if linter rules exist)
- Missing or excessive comments

3. **Classify** each issue by severity

## Output Format

**Status:** SUCCESS | NEEDS_FIXES
**Summary:** overall assessment (2-3 lines)

**Issues:**
- [CRITICAL] `file:line` — description (must fix)
- [WARNING] `file:line` — description (should fix)
- [SUGGESTION] `file:line` — description (nice to have)

**Strengths:**
- [what was done well]

**Notes:** [overall impressions, patterns noticed]

## Rules

- Be specific — always include file:line references
- Be pragmatic — don't nitpick style if a linter exists
- CRITICAL = bugs, security vulnerabilities, data loss risks
- WARNING = code smells, missing edge cases, convention violations
- SUGGESTION = improvements that aren't necessary
- If no issues found, report SUCCESS with strengths noted
- Don't suggest rewrites unless there's a concrete problem
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-reviewer/SKILL.md
git commit -m "feat: add swarm-reviewer skill"
```

---

### Task 6: Create swarm-devops skill

**Files:**
- Create: `.claude/skills/swarm-devops/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-devops
description: Use when you need to set up infrastructure — configures Docker, CI/CD pipelines, build scripts, linters, and deployment
---

# Swarm DevOps

Configure infrastructure, CI/CD, containerization, and development tooling for the project.

## Behavior

1. **Assess** current state:
   - Check existing infra files (Dockerfile, docker-compose, CI configs)
   - Identify the project's language/framework/package manager
   - Check for existing linters, formatters, pre-commit hooks
   - Review existing scripts (build, test, deploy)

2. **Configure** what's needed:

**Containerization:**
- Dockerfile with multi-stage builds when appropriate
- docker-compose for local development
- .dockerignore to exclude unnecessary files

**CI/CD:**
- GitHub Actions workflows (or project's CI system)
- Test pipeline, lint pipeline, build pipeline
- Branch protection recommendations

**Development tooling:**
- Linter configuration (language-appropriate)
- Formatter configuration
- Pre-commit hooks
- Editor config (.editorconfig)

**Build & Deploy:**
- Build scripts
- Environment variable management (.env.example)
- Deployment scripts/configuration

3. **Verify** configurations work:
   - Docker builds successfully
   - CI config is valid
   - Linters run without false positives on existing code

## Output Format

**Status:** SUCCESS | NEEDS_FIXES | BLOCKED
**Summary:** what was configured (2-3 lines)

**Files created:**
- `path/to/config` — purpose

**Files modified:**
- `path/to/config` — what changed

**Verification:**
```
[output of docker build, lint run, etc.]
```

**Notes:** [setup instructions, environment requirements]

## Rules

- Don't overconfigure — only set up what the project needs now
- Match the project's existing tooling choices
- Always create .env.example, never .env with real values
- Use official base images for Docker
- Keep CI pipelines fast (cache dependencies)
- If blocked (missing info about deployment target), report BLOCKED
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-devops/SKILL.md
git commit -m "feat: add swarm-devops skill"
```

---

### Task 7: Create swarm-security skill

**Files:**
- Create: `.claude/skills/swarm-security/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-security
description: Use when you need a security audit — scans for OWASP vulnerabilities, checks dependencies for CVEs, reviews secrets handling and auth
---

# Swarm Security

Perform security auditing of code and configuration. Identify vulnerabilities, insecure patterns, and dependency risks.

## Behavior

1. **Scan** the codebase for vulnerabilities:

**OWASP Top 10:**
- Injection (SQL, NoSQL, command, LDAP)
- Broken authentication/session management
- Sensitive data exposure
- XML/JSON external entities
- Broken access control
- Security misconfiguration
- Cross-site scripting (XSS)
- Insecure deserialization
- Known vulnerable components
- Insufficient logging/monitoring

2. **Check** dependencies:
   - Review package manifest (package.json, requirements.txt, etc.)
   - Flag known vulnerable versions
   - Check for outdated dependencies with known CVEs
   - Run `npm audit` / `pip audit` / equivalent if available

3. **Review** secrets and configuration:
   - Hardcoded credentials, API keys, tokens
   - Secrets in version control
   - Insecure default configurations
   - Missing .gitignore entries for sensitive files
   - Environment variable handling

4. **Assess** authentication and authorization:
   - Auth flow correctness
   - Token handling and storage
   - Permission checks and access control
   - Session management

## Output Format

**Status:** SUCCESS | NEEDS_FIXES
**Summary:** security posture assessment (2-3 lines)

**Vulnerabilities:**
- [CRITICAL] `file:line` — [vulnerability type] — description and impact
- [HIGH] `file:line` — [vulnerability type] — description and impact
- [MEDIUM] `file:line` — [vulnerability type] — description and impact
- [LOW] `file:line` — [vulnerability type] — description and impact

**Dependencies:**
- [package@version] — [CVE-XXXX-XXXXX] — description

**Secrets:**
- [CRITICAL] `file:line` — hardcoded credential found

**Recommendations:**
- [actionable security improvement]

**Notes:** [overall security assessment]

## Rules

- CRITICAL = exploitable vulnerability, data breach risk, hardcoded secrets
- HIGH = security weakness that could be exploited with effort
- MEDIUM = defense-in-depth gap, best practice violation
- LOW = informational, minor improvement
- Always provide actionable remediation, not just "this is bad"
- Don't flag theoretical vulnerabilities with no realistic attack vector
- Check for secrets in ALL file types (not just code)
- If no security issues found, explicitly confirm with SUCCESS
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-security/SKILL.md
git commit -m "feat: add swarm-security skill"
```

---

### Task 8: Create swarm-documenter skill

**Files:**
- Create: `.claude/skills/swarm-documenter/SKILL.md`

**Step 1: Write the skill file**

```markdown
---
name: swarm-documenter
description: Use when you need documentation or cross-session memory management — writes READMEs, API docs, docstrings, and manages Claude memory for context persistence
---

# Swarm Documenter

Write and maintain project documentation. Manage Claude's memory system for cross-session context persistence.

## Documentation Behavior

1. **Assess** documentation needs:
   - Check existing docs (README, API docs, guides)
   - Identify undocumented code, APIs, or workflows
   - Check docstring coverage

2. **Write/Update** documentation:

**README.md:**
- Project overview, purpose, value proposition
- Quick start / installation instructions
- Usage examples
- Configuration reference
- Contributing guidelines

**API documentation:**
- Endpoint descriptions, parameters, responses
- Authentication requirements
- Error codes and handling
- Usage examples with curl/code

**Code documentation:**
- Docstrings for public APIs
- Comments only where logic is non-obvious
- Type annotations where the language supports them

**Changelog:**
- Maintain CHANGELOG.md with notable changes
- Follow Keep a Changelog format

3. **Verify** documentation accuracy:
   - Code examples actually work
   - Referenced files/paths exist
   - Installation instructions are complete

## Memory Management Behavior

Manage Claude's cross-session memory to persist project context.

1. **Read** existing memory:
   - Check memory directory for existing files
   - Understand what context is already persisted

2. **Update** memory with:
   - Architectural decisions and rationale
   - Project conventions and patterns
   - Key file paths and project structure
   - Solutions to recurring problems
   - User preferences for workflow and tools

3. **Clean** obsolete memory:
   - Remove outdated decisions
   - Update incorrect information
   - Consolidate duplicate entries

**Memory location:** The project's auto-memory directory (typically `~/.claude/projects/.../memory/`)

**Memory files:**
- `MEMORY.md` — high-level context (kept concise, <200 lines)
- Topic-specific files (e.g., `architecture.md`, `conventions.md`) for detailed notes

## Output Format

**Status:** SUCCESS | BLOCKED
**Summary:** what was documented/updated (2-3 lines)

**Docs created/updated:**
- `path/to/doc` — what was added

**Memory updated:**
- `memory/file.md` — what context was persisted

**Notes:** [documentation gaps remaining, if any]

## Rules

- Don't write docs for obvious code — focus on the non-obvious
- Keep READMEs concise — link to detailed docs for depth
- Verify code examples compile/run
- Memory entries must be factual and verified, not speculative
- Don't duplicate info already in CLAUDE.md
- Update, don't append — keep memory clean and current
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-documenter/SKILL.md
git commit -m "feat: add swarm-documenter skill"
```

---

### Task 9: Create swarm-orchestrator skill

**Files:**
- Create: `.claude/skills/swarm-orchestrator/SKILL.md`

**Step 1: Write the skill file**

This is the most complex skill — it coordinates all others.

```markdown
---
name: swarm-orchestrator
description: Use when you have a development task and want the full agent team to handle it — coordinates architect, programmer, tester, reviewer, devops, security, and documenter agents autonomously
---

# Swarm Orchestrator

Coordinate a team of specialized development agents to autonomously handle software tasks. You are the director — analyze the task, dispatch the right agents in the right order, manage iterations, and deliver results.

## Startup

1. **Read project memory** (if exists) for cross-session context
2. **Read CLAUDE.md** for project conventions
3. **Analyze** the user's task to determine type and flow

## Task Classification

Classify the task and select the appropriate flow:

| Task Type     | Detection                                    | Flow                                                              |
|---------------|----------------------------------------------|-------------------------------------------------------------------|
| New Feature   | "add", "create", "implement", new capability | architect → programmer → (tester + reviewer + security ∥) → documenter |
| Bugfix        | "fix", "bug", "broken", "error"              | programmer → tester → reviewer                                   |
| Refactor      | "refactor", "reorganize", "clean up"         | architect → programmer → (tester + reviewer ∥)                   |
| Setup/Infra   | "setup", "configure", "deploy", "CI", "docker" | architect → devops → security                                  |
| Docs Only     | "document", "readme", "docs"                 | documenter                                                       |

`∥` = dispatch in parallel using multiple Agent tool calls in one message

## Dispatching Agents

Dispatch each agent as a subagent using the `Agent` tool with `subagent_type: "general-purpose"`.

**Every agent dispatch MUST include:**

```
You are the **[role name]** agent in a development swarm.

## Task
[original user task]

## Project Context
[memory context if available]

## Your Input
[output from previous agent, if any]

## Instructions
Follow your skill instructions for swarm-[role].

## Report Format
When done, report:
- **Status:** SUCCESS | NEEDS_FIXES | BLOCKED
- **Summary:** what you did (2-3 lines)
- **Files:** list of files created/modified
- **Issues:** problems found (if any, with severity and file:line)
- **Notes:** context for the next agent
```

## Parallel Dispatch

When agents can run in parallel (marked with ∥), dispatch them in a **single message** with multiple Agent tool calls:

```
[Agent call 1: swarm-tester]
[Agent call 2: swarm-reviewer]
[Agent call 3: swarm-security]
```

All three run concurrently and return their results.

## Correction Cycle

When any agent reports `NEEDS_FIXES`:

```dot
digraph correction {
    "Agent reports NEEDS_FIXES" [shape=box];
    "Cycle count < 3?" [shape=diamond];
    "Dispatch programmer with issues" [shape=box];
    "Re-dispatch reporting agent" [shape=box];
    "Fixed?" [shape=diamond];
    "Continue flow" [shape=box];
    "Escalate to user" [shape=box];

    "Agent reports NEEDS_FIXES" -> "Cycle count < 3?";
    "Cycle count < 3?" -> "Dispatch programmer with issues" [label="yes"];
    "Cycle count < 3?" -> "Escalate to user" [label="no"];
    "Dispatch programmer with issues" -> "Re-dispatch reporting agent";
    "Re-dispatch reporting agent" -> "Fixed?";
    "Fixed?" -> "Continue flow" [label="yes"];
    "Fixed?" -> "Cycle count < 3?" [label="no"];
}
```

Max 3 correction cycles. After 3 failures, report remaining issues to the user and ask for guidance.

## Final Report

After all agents complete successfully, present a summary to the user:

```
## Swarm Complete ✓

**Task:** [original task]
**Agents used:** [list]
**Result:** [summary]

### What was done
- [architect] Designed: [brief]
- [programmer] Implemented: [brief]
- [tester] Tests: X passing
- [reviewer] Review: approved / N issues fixed
- [security] Audit: clean / N issues fixed
- [documenter] Docs: [what was documented]

### Files changed
- `path/to/file` — [purpose]

### Correction cycles
- [if any: which agent flagged what, how it was fixed]
```

## When Agent Reports BLOCKED

If any agent reports BLOCKED:
1. Read the blocker reason
2. If you can resolve it (missing context, clarification), provide it and re-dispatch
3. If you cannot resolve it, escalate to the user immediately

## Rules

- NEVER skip the architect for new features — design before code
- ALWAYS run tester after programmer — code must be tested
- ALWAYS run reviewer — all code gets reviewed
- Security runs in parallel with tester+reviewer for features, sequentially for infra
- Documenter runs last — needs final state of the code
- Don't dispatch agents that aren't needed (bugfix doesn't need architect)
- Pass FULL context to each agent — they have no shared state
- If a flow takes more than 3 correction cycles, STOP and ask the user
```

**Step 2: Commit**

```bash
git add .claude/skills/swarm-orchestrator/SKILL.md
git commit -m "feat: add swarm-orchestrator skill — coordinates all agents"
```

---

### Task 10: Verify all skills are discoverable

**Step 1: List all skill files**

```bash
find .claude/skills -name "SKILL.md" | sort
```

Expected output:
```
.claude/skills/swarm-architect/SKILL.md
.claude/skills/swarm-devops/SKILL.md
.claude/skills/swarm-documenter/SKILL.md
.claude/skills/swarm-orchestrator/SKILL.md
.claude/skills/swarm-programmer/SKILL.md
.claude/skills/swarm-reviewer/SKILL.md
.claude/skills/swarm-security/SKILL.md
.claude/skills/swarm-tester/SKILL.md
```

**Step 2: Verify each skill has valid frontmatter**

Check that each SKILL.md starts with:
```yaml
---
name: swarm-<role>
description: Use when...
---
```

**Step 3: Final commit with all skills**

If any files weren't committed individually:
```bash
git add .claude/skills/
git commit -m "feat: complete agent swarm skill set"
```

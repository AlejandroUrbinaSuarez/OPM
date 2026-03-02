# Agent Swarm - Design Document

> **Date:** 2026-03-02
> **Status:** Approved

## Goal

Create a modular team of 8 Claude Code skills that work together as a development swarm. An orchestrator coordinates specialized agents (architect, programmer, tester, reviewer, devops, security, documenter) to autonomously handle software development tasks.

## Architecture

```
                         ┌─────────────────────┐
                         │  swarm-orchestrator  │
                         │  (entry point)       │
                         └─────────┬───────────┘
                                   │
         ┌────────┬────────┬───────┼───────┬────────┬────────┐
         ▼        ▼        ▼       ▼       ▼        ▼        ▼
    architect  programmer  tester  reviewer  devops  security  documenter
                                                               (+ memory)
```

**Hub-and-spoke model:** All agents communicate through the orchestrator. No direct agent-to-agent communication.

## Agents

### 1. swarm-orchestrator
- Entry point: user invokes `/swarm-orchestrator` with a task
- Analyzes task type (feature, bugfix, refactor, infra, docs)
- Dispatches agents as subagents via `Agent` tool
- Manages correction cycles (max 3 iterations)
- Reports final result

### 2. swarm-architect
- Explores codebase (structure, patterns, conventions)
- Produces brief design: files to create/modify, patterns, dependencies
- Does NOT write code

### 3. swarm-programmer
- Receives architect's design as input
- Writes clean code following project conventions
- Commits work when done

### 4. swarm-tester
- Analyzes programmer's code
- Writes unit/integration tests
- Runs tests and reports pass/fail

### 5. swarm-reviewer
- Reviews code quality: bugs, conventions, dead code, simplification
- Produces issue list with severity (critical, warning, suggestion)

### 6. swarm-devops
- Configures Dockerfiles, CI/CD pipelines, build scripts
- Sets up linters, formatters, pre-commit hooks
- Manages deployment configuration

### 7. swarm-security
- Scans for OWASP Top 10 vulnerabilities
- Reviews dependencies for known CVEs
- Checks secrets handling, auth, input validation

### 8. swarm-documenter
- Generates/updates READMEs, API docs, guides, docstrings
- Manages Claude memory files for cross-session context
- Updates memory with architectural decisions, conventions, patterns
- Cleans obsolete memory entries

## Task Flows

| Task Type    | Agent Flow                                                        |
|-------------|-------------------------------------------------------------------|
| New Feature | architect → programmer → (tester + reviewer + security ∥) → documenter |
| Bugfix      | programmer → tester → reviewer                                    |
| Refactor    | architect → programmer → (tester + reviewer ∥)                    |
| Setup/Infra | architect → devops → security                                     |
| Docs Only   | documenter                                                        |

`∥` = parallel execution

## Communication Protocol

**Each agent receives:**
- Original user task
- Project context (from memory if exists)
- Previous agent's output (if applicable)

**Each agent returns:**
- Status: `SUCCESS` | `NEEDS_FIXES` | `BLOCKED`
- Summary: what was done (2-3 lines)
- Files: list of files created/modified
- Issues: problems found (if any)
- Notes: context for the next agent

## Correction Cycle

When tester/reviewer/security reports `NEEDS_FIXES`:
1. Orchestrator passes issues to programmer
2. Programmer fixes
3. Reporting agent re-verifies
4. Max 3 cycles; unresolved issues escalate to user

## Memory Management

- **Session start:** orchestrator reads existing memory, includes context in dispatches
- **After significant tasks:** orchestrator dispatches documenter to update memory + docs
- **Memory location:** `~/.claude/projects/.../memory/`

## File Structure

```
swarm/
├── .claude/
│   └── skills/
│       ├── swarm-orchestrator/SKILL.md
│       ├── swarm-architect/SKILL.md
│       ├── swarm-programmer/SKILL.md
│       ├── swarm-tester/SKILL.md
│       ├── swarm-reviewer/SKILL.md
│       ├── swarm-devops/SKILL.md
│       ├── swarm-security/SKILL.md
│       └── swarm-documenter/SKILL.md
├── docs/plans/
└── CLAUDE.md
```

## Key Decisions

- **Skills over standalone app:** Leverages Claude Code's existing Agent tool and skill system
- **Modular over monolithic:** Each agent is independently invocable
- **Autonomous over gated:** No human checkpoints during flow (user only interacts at start/end)
- **Parallel where possible:** Tester + reviewer + security run concurrently
- **Max 3 correction cycles:** Prevents infinite loops, escalates to user

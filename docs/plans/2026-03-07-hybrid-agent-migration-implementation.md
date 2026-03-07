# Hybrid Agent Migration — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Migrate the swarm orchestrator from dispatching all agents as Skills (same context) to a hybrid model where 6 agents run as subagents via Agent tool (separate contexts) while orchestrator + documenter stay in the main context.

**Architecture:** The orchestrator becomes a "Context Compiler" — building tailored prompts for each subagent based on what they specifically need. The documenter stays as a Skill in the main context to access full conversation history.

**Tech Stack:** Claude Code Skills (SKILL.md markdown files), Agent tool with `subagent_type: "general-purpose"`

**Design doc:** `docs/plans/2026-03-07-hybrid-agent-migration-design.md`

---

### Task 1: Rewrite the orchestrator — Context Compiler dispatch logic

**Files:**
- Modify: `.claude/skills/swarm-orchestrator/SKILL.md` (full rewrite, lines 1-142)

**Step 1: Replace the orchestrator SKILL.md with the new hybrid version**

Write the complete new content to `.claude/skills/swarm-orchestrator/SKILL.md`:

```markdown
---
name: swarm-orchestrator
description: Use when you have a development task and want the full agent team to handle it — coordinates architect, programmer, tester, reviewer, devops, security, and documenter agents autonomously
---

# Swarm Orchestrator

Coordinate a team of specialized development agents to autonomously handle software tasks. You are the director — analyze the task, compile context for each agent, dispatch them, manage iterations, and deliver results.

## Execution Model

You operate in the **main context window** alongside the documenter. All other agents (architect, programmer, tester, reviewer, security, devops) run as **subagents in separate contexts** via the `Agent` tool. They only return their structured report — their intermediate work (file reads, exploration, analysis) does NOT consume the user's context.

```
Main Context (user's window)
├── Orchestrator (you) — compiles context, dispatches agents, receives reports
│   ├── Architect (Agent tool) → returns report
│   ├── Programmer (Agent tool) → returns report
│   ├── Tester (Agent tool, parallel) → returns report
│   ├── Reviewer (Agent tool, parallel) → returns report
│   ├── Security (Agent tool, parallel) → returns report
│   ├── DevOps (Agent tool) → returns report
│   └── Documenter (Skill, here in main context) — sees full history
```

## Startup

1. **Read project memory** (if exists) for cross-session context
2. **Read CLAUDE.md** for project conventions
3. **Analyze** the user's task to determine type and flow
4. **Gather project context** — identify tech stack, structure, patterns, conventions, dependencies, test framework. You will use this to compile context for each agent.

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

## Context Compiler

You are a **Context Compiler**. You do NOT copy-paste raw outputs between agents. You analyze what each agent specifically needs and build a **tailored prompt** with only the relevant context.

### Context Matrix — What Each Agent Receives

| Target Agent | Project Context to Include | From Prior Agents |
|---|---|---|
| Architect | Tech stack, directory structure, existing patterns, conventions | Only the original task |
| Programmer | Code conventions, dependencies, project structure | Architect's full design report |
| Tester | Test framework, existing test scripts/patterns | Files created/modified by programmer + summary of what each change does |
| Reviewer | Project conventions, established patterns, style | Files from programmer + change summary |
| Security | Dependencies, auth/secrets config, deployment info | Files + change type (new endpoint, new dependency, etc.) |
| DevOps | Current infra, existing scripts, deployment target | Architect's design (infra section) |

### Prompt Template for Subagents

Every subagent dispatch via `Agent` tool uses this structure:

```
You are the **[role name]** agent in a development swarm.

## Tarea Original
[The user's original request — always included verbatim]

## Contexto del Proyecto
[Compiled from project memory, CLAUDE.md, and your analysis — filtered to ONLY what this specific agent needs per the Context Matrix above]

## Input de Agentes Previos
[Processed output from prior agents — filtered by relevance per the Context Matrix. Include ONLY what this agent needs. If this is the first agent in the flow, write "Eres el primer agente en el flujo. No hay input previo."]

## Instrucciones
Read your full behavior specification at: .claude/skills/swarm-[role]/SKILL.md

When done, return your report in this EXACT format:
- **Status:** SUCCESS | NEEDS_FIXES | BLOCKED
- **Summary:** what you did (2-3 lines)
- **Files:** list of files created/modified
- **Issues:** problems found (if any, with severity and file:line)
- **Notes:** context for downstream agents
```

**Agent tool parameters:**
- `subagent_type: "general-purpose"`
- `description:` a short 3-5 word summary (e.g., "Design JWT auth system")
- `prompt:` the compiled prompt above

## Dispatching Agents — Per-Agent Guidelines

### Architect
**Description format:** "Design [feature description]"
**Project context:** Include tech stack, directory structure (run `ls` or `Glob` if needed), existing architectural patterns, naming conventions, dependencies from package manifest.
**Prior agent input:** None — architect is always first. Include only the original task.

### Programmer
**Description format:** "Implement [feature description]"
**Project context:** Include code conventions, import style, existing utilities/helpers, dependency versions.
**Prior agent input:** Include the architect's FULL report (Status, Summary, Files, Issues, Notes). The design is the programmer's blueprint — do not summarize or filter it.

### Tester
**Description format:** "Test [feature description]"
**Project context:** Include test framework name, test directory structure, existing test patterns (e.g., how mocks are set up), test run command.
**Prior agent input:** Include ONLY: list of files the programmer created/modified, and for each file a 1-line summary of what it does. Do NOT include the full design or implementation details.

### Reviewer
**Description format:** "Review [feature description]"
**Project context:** Include project conventions, linter config, style patterns, naming conventions.
**Prior agent input:** Include ONLY: list of files the programmer created/modified, and for each file a 1-line summary of what it does. Do NOT include the full design.

### Security
**Description format:** "Security audit [feature description]"
**Project context:** Include dependency manifest, auth/secrets configuration, deployment environment info.
**Prior agent input:** Include ONLY: list of files changed, and the TYPE of change (new API endpoint, new dependency added, new auth flow, config change, etc.). Do NOT include full implementation details.

### DevOps
**Description format:** "Configure infra for [feature description]"
**Project context:** Include current infra files (Dockerfile, CI configs, deploy scripts), hosting/deployment target.
**Prior agent input:** Include the architect's design — specifically the infrastructure section. Omit code-level design details.

## Parallel Dispatch

When agents can run in parallel (marked with ∥), dispatch them in a **single message** with multiple Agent tool calls. Each gets its own compiled context per the matrix above.

```
Message with 3 tool calls:
  Agent(tester)   — compiled with tester context
  Agent(reviewer) — compiled with reviewer context
  Agent(security) — compiled with security context
```

All three run concurrently and return their results.

## Documenter Dispatch (Main Context)

The documenter is the ONLY agent dispatched as a **Skill** (not Agent tool). It runs in the main context because it needs:
- Full conversation history to write accurate documentation
- Access to all agent reports to update memory comprehensively

**Invoke with:** `Skill` tool, skill name `swarm-documenter`

Before invoking, compile a **consolidated summary** and present it as text in the conversation:

```
## Consolidated Swarm Report for Documentation

**Task:** [original user request]
**Agents executed:** [list with order]

### Agent Results
- **Architect:** [status] — [summary from architect report]
- **Programmer:** [status] — [summary + files list]
- **Tester:** [status] — [test count, pass/fail]
- **Reviewer:** [status] — [issues found/resolved]
- **Security:** [status] — [vulnerabilities found/resolved]

### All Files Changed
- `path/to/file` — [purpose]

### Correction Cycles
- [if any: which agent flagged what, how it was fixed]
```

Then invoke the documenter skill. It will see this summary plus the full conversation history.

## Correction Cycle

When any agent reports `NEEDS_FIXES`:

1. Check `correction_count` (starts at 0, max 3)
2. If under limit, dispatch **programmer** with correction context
3. Then re-dispatch the **reporting agent** to verify

### Correction Context for Programmer

```
You are the **programmer** agent in a development swarm.

## Tarea Original
[original user task]

## Corrección Requerida (Ciclo {N}/3)

The following issues were found by the {reporting_agent} and must be fixed:

### Issues
{paste each issue with severity, file:line, and description}

### Why These Are Problems
{brief context on impact — e.g., "This could cause null pointer exceptions in production"}

### Original Design Reference
{architect's design summary — so programmer doesn't deviate from the architecture while fixing}

## Instrucciones
Read your full behavior specification at: .claude/skills/swarm-programmer/SKILL.md
Address EACH issue specifically. Do not do a general rewrite — make targeted fixes.

When done, return your report in this EXACT format:
- **Status:** SUCCESS | NEEDS_FIXES | BLOCKED
- **Summary:** what you fixed (2-3 lines)
- **Files:** list of files modified
- **Issues:** any remaining problems
- **Notes:** what was changed and why
```

### Re-verification Context for Reporting Agent

```
You are the **{role}** agent in a development swarm.

## Tarea Original
[original user task]

## Re-verificación

You previously reported these issues:
{paste original issues}

The programmer has made fixes to these files:
{list files modified in the fix}

Changes made:
{programmer's summary of what was fixed}

## Instrucciones
Read your full behavior specification at: .claude/skills/swarm-{role}/SKILL.md
Verify that:
1. Each original issue has been properly addressed
2. The fixes did not introduce new problems or regressions
3. The overall quality meets your standards

When done, return your report in this EXACT format:
- **Status:** SUCCESS | NEEDS_FIXES | BLOCKED
- **Summary:** verification result (2-3 lines)
- **Files:** N/A (audit only)
- **Issues:** any remaining or new problems
- **Notes:** verification details
```

Track `correction_count`. After 3 cycles, STOP and escalate to the user with remaining issues.

## When Agent Reports BLOCKED

If any agent reports BLOCKED:
1. Read the blocker reason
2. If you can resolve it (provide missing context, clarify requirements), compile new context and re-dispatch
3. If you cannot resolve it, escalate to the user immediately with the blocker details

## Final Report

After all agents complete successfully, present a summary to the user:

```
## Swarm Complete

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

## Rules

- NEVER skip the architect for new features — design before code
- ALWAYS run tester after programmer — code must be tested
- ALWAYS run reviewer — all code gets reviewed
- Security runs in parallel with tester+reviewer for features, sequentially for infra
- Documenter runs LAST and as a SKILL (not Agent) — needs full context
- Don't dispatch agents that aren't needed (bugfix doesn't need architect)
- Compile TAILORED context for each agent — they have no shared state
- Apply the Context Matrix — each agent gets only what it needs
- If a flow takes more than 3 correction cycles, STOP and ask the user
- Parallel agents (∥) MUST be dispatched in a single message with multiple Agent tool calls
```

**Step 2: Verify the file was written correctly**

Read `.claude/skills/swarm-orchestrator/SKILL.md` and verify:
- Frontmatter is intact
- All sections present: Execution Model, Startup, Task Classification, Context Compiler, Context Matrix, Prompt Template, Per-Agent Guidelines, Parallel Dispatch, Documenter Dispatch, Correction Cycle, BLOCKED handling, Final Report, Rules
- No markdown formatting errors

**Step 3: Commit**

```bash
git add .claude/skills/swarm-orchestrator/SKILL.md
git commit -m "feat: rewrite orchestrator with Context Compiler and Agent tool dispatch

Migrates from all-Skills model to hybrid model where 6 agents run as
subagents in separate contexts via Agent tool. Orchestrator compiles
tailored context for each agent based on Context Matrix."
```

---

### Task 2: Adjust the documenter — consolidated report awareness

**Files:**
- Modify: `.claude/skills/swarm-documenter/SKILL.md` (lines 1-93, minor additions)

**Step 1: Add orchestrator integration section to documenter SKILL.md**

After the "Memory Management Behavior" section (after line 65, before "## Output Format"), add:

```markdown
## When Invoked by Orchestrator

When the orchestrator invokes you as part of a swarm flow, you will receive a **Consolidated Swarm Report** in the conversation context containing:
- What each agent did (status + summary)
- All files created/modified across all agents
- Issues found and how they were resolved
- Correction cycles that occurred

Use this consolidated report to:
1. **Document what was built** — update README, API docs, or other relevant documentation based on the actual changes
2. **Update memory** — persist architectural decisions, new patterns, key file paths, and conventions discovered during this flow
3. **Record the task outcome** — add to CHANGELOG.md if the change is user-facing

When invoked standalone (directly by user via `/swarm-documenter`), operate normally without expecting the consolidated report.
```

**Step 2: Verify the edit**

Read `.claude/skills/swarm-documenter/SKILL.md` and verify:
- New section is properly placed between Memory Management and Output Format
- No duplicate content
- Standalone invocation still works (no breaking changes)

**Step 3: Commit**

```bash
git add .claude/skills/swarm-documenter/SKILL.md
git commit -m "feat: add orchestrator integration to documenter skill

Documenter now understands Consolidated Swarm Report passed by
orchestrator during swarm flows for accurate documentation."
```

---

### Task 3: Update project memory with migration info

**Files:**
- Modify: `~/.claude/projects/C--Users-aurbi-OneDrive-Escritorio-swarm/memory/MEMORY.md`

**Step 1: Update the Architecture section in MEMORY.md**

Replace the Architecture section with:

```markdown
## Architecture
- Hub-and-spoke: all agents communicate through orchestrator
- **Hybrid execution model:**
  - Orchestrator + Documenter: run as Skills in main context
  - Architect, Programmer, Tester, Reviewer, Security, DevOps: run as subagents via Agent tool (separate contexts)
- Orchestrator acts as **Context Compiler** — builds tailored prompts per agent
- Communication protocol: Status (SUCCESS|NEEDS_FIXES|BLOCKED), Summary, Files, Issues, Notes
- Max 3 correction cycles before escalating to user
- Parallel execution for independent agents (tester + reviewer + security)
```

**Step 2: Add the design doc to Key Files**

Add to Key Files section:
```markdown
- `docs/plans/2026-03-07-hybrid-agent-migration-design.md` — Hybrid migration design
```

**Step 3: Commit**

```bash
git add ~/.claude/projects/C--Users-aurbi-OneDrive-Escritorio-swarm/memory/MEMORY.md
git commit -m "docs: update memory with hybrid execution model"
```

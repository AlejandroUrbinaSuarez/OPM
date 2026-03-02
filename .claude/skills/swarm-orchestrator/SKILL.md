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
Read the skill at .claude/skills/swarm-[role]/SKILL.md for your full behavior specification.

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

Track a `correction_count` starting at 0, incrementing each time you re-dispatch the programmer for fixes. Max 3 correction cycles. After 3 failures, report remaining issues to the user and ask for guidance.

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

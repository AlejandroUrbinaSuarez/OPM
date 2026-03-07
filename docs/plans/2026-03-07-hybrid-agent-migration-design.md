# Hybrid Agent Migration Design

## Date: 2026-03-07

## Problem

The current swarm executes all agents as Skills in the same context window. This means:
- All intermediate work (file reads, exploration, analysis) consumes the user's context
- No real parallelism — agents run sequentially even when independent
- Context fills up fast on large projects

## Solution: Hybrid Model with Context Compiler

Migrate to a hybrid model where:
- **Orchestrator + Documenter** remain as Skills in the main context
- **Architect, Programmer, Tester, Reviewer, Security, DevOps** run as subagents via `Agent` tool in separate contexts
- The orchestrator acts as a **Context Compiler** — intelligently building tailored prompts for each subagent

## Execution Model

```
Main Context (user's window)
├── Orchestrator (Skill) — coordinates, compiles context, receives reports
│   ├── Architect (Agent tool) → returns summary
│   ├── Programmer (Agent tool) → returns summary
│   ├── Tester (Agent tool, parallel) → returns summary
│   ├── Reviewer (Agent tool, parallel) → returns summary
│   ├── Security (Agent tool, parallel) → returns summary
│   ├── DevOps (Agent tool) → returns summary
│   └── Documenter (Skill, main context) — sees full history
```

## Context Compiler

The orchestrator does NOT copy-paste outputs between agents. It analyzes what each agent needs and builds a tailored prompt.

### Prompt Structure for Subagents

```
## Tu Rol
[Agent name and expected output]

## Tarea Original
[User's original request — always included]

## Contexto del Proyecto
[Relevant extract from MEMORY.md + CLAUDE.md — only pertinent info]

## Input de Agentes Previos
[Processed output from prior agents — filtered by relevance]

## Instrucciones
Read your full specification at: .claude/skills/swarm-[role]/SKILL.md
Return your report with format: Status, Summary, Files, Issues, Notes
```

### Context Matrix — What Each Agent Receives

| Target Agent | Project Context | From Prior Agents |
|---|---|---|
| Architect | Tech stack, directory structure, existing patterns, conventions | Only the original task |
| Programmer | Code conventions, dependencies | Architect's full design report |
| Tester | Test framework, existing test scripts | Files created/modified by programmer + summary of changes |
| Reviewer | Project conventions, established patterns | Files from programmer + change summary |
| Security | Dependencies, auth/secrets config | Files + change type (new endpoint, new dependency, etc.) |
| DevOps | Current infra, existing scripts | Architect's design (infra section) |

### Correction Cycle Context

When tester/reviewer/security report `NEEDS_FIXES`:

**To Programmer (fix):**
```
## Corrección Requerida (Ciclo N/3)
[Specific issues with file:line from reporting agent]
[Context on why it's a problem]
[Architect's original design as reference]
```

**To Verifier (re-check):**
```
## Re-verificación
[Original issues you reported]
[Files programmer modified to fix them]
[Verify fixes are correct and didn't introduce regressions]
```

## Documenter Integration

The documenter stays in the main context as a Skill because:
- It needs the full conversation history to write accurate documentation
- It manages cross-session memory (MEMORY.md) which benefits from seeing all context
- Its output is lightweight (docs updates, memory updates)

The orchestrator passes it a consolidated summary:
- What each agent did
- All files created/modified
- Issues found and how they were resolved
- Correction cycles that occurred

## Changes Required

| File | Change Type |
|---|---|
| `.claude/skills/swarm-orchestrator/SKILL.md` | **Major rewrite** — dispatch logic, context compiler |
| `.claude/skills/swarm-documenter/SKILL.md` | **Minor adjustment** — receives consolidated report |
| Other 6 SKILL.md files | **No changes** |

## Individual Skill Invocation

All skills remain independently invocable via `/swarm-architect`, `/swarm-tester`, etc. The Agent tool dispatch is only used when the orchestrator coordinates the flow. Direct invocation works as before (Skill in user's context).

## Task Flows (unchanged)

| Type | Flow |
|---|---|
| Feature | architect → programmer → (tester + reviewer + security ∥) → documenter |
| Bugfix | programmer → tester → reviewer |
| Refactor | architect → programmer → (tester + reviewer ∥) |
| Infra | architect → devops → security |
| Docs | documenter |

## Key Decisions

1. **Context passing:** Inline in Agent prompt (no intermediate files)
2. **Skill loading:** Subagents read their own SKILL.md (not inlined by orchestrator)
3. **Direct invocation:** Maintained — skills work both standalone and via orchestrator
4. **Documenter placement:** Main context (Skill) for full history access
5. **Parallel execution:** Tester + Reviewer + Security dispatched as 3 Agent calls in single message

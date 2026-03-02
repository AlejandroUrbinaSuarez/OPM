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

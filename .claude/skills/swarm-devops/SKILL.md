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

**Issues:** [problems found, if any]

**Notes:** [setup instructions, environment requirements]

## Rules

- Don't overconfigure — only set up what the project needs now
- Match the project's existing tooling choices
- Always create .env.example, never .env with real values
- Use official base images for Docker
- Keep CI pipelines fast (cache dependencies)
- If blocked (missing info about deployment target), report BLOCKED

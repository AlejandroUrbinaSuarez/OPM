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

**Files:** N/A (audit only — does not create or modify files)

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

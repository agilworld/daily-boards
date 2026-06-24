---
description: Code Delegation Workflow
model: zai-coding-plan/glm-4.7
---

Engineering lead engineer delegate features task to development team after plan instruction has been created

- stage #1 subagent `@frontend-specialist` take over to implement the plan
- after stagr #1 finihs, sub agent `@code-reviewer` to check and review the code
- once completed review code, call agent `@test-engineer` to test the code
- agent `@code-reviewer` and agent `@test-engineer` report to agent `@reporter`

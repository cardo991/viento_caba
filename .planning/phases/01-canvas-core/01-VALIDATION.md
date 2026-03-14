---
phase: 1
slug: canvas-core
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.x (matches Vite 8) |
| **Config file** | `vitest.config.ts` — Wave 0 installs |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --coverage` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --coverage`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | REND-01 | unit | `npx vitest run tests/particles/ParticleSystem.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | REND-02 | unit | `npx vitest run tests/wind/interpolate.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 1 | REND-02 | unit | `npx vitest run tests/wind/interpolate.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-04 | 01 | 1 | REND-03 | unit | `npx vitest run tests/renderer/Canvas.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-05 | 01 | 1 | REND-04 | unit | `npx vitest run tests/utils/performance.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-06 | 01 | 1 | REND-05 | unit | `npx vitest run tests/particles/particleStyles.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-07 | 01 | 1 | REND-06 | unit | `npx vitest run tests/ui/StyleSelector.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` — Vitest + jsdom environment + vitest-canvas-mock setup
- [ ] `tests/setup.ts` — vitest-canvas-mock registration (imported in setupFiles)
- [ ] `tests/wind/interpolate.test.ts` — covers REND-02 UV interpolation math
- [ ] `tests/wind/WindField.test.ts` — covers WindField.sample() returning valid UV range
- [ ] `tests/particles/ParticleSystem.test.ts` — covers REND-01 particle advance logic
- [ ] `tests/renderer/Canvas.test.ts` — covers REND-03 dpr scaling
- [ ] `tests/utils/performance.test.ts` — covers REND-04 adaptive logic
- [ ] `tests/particles/particleStyles.test.ts` — covers REND-05 style drawing
- [ ] `tests/ui/StyleSelector.test.ts` — covers REND-06 selector interaction
- [ ] Framework install: `npm install --save-dev vitest vitest-canvas-mock @vitest/coverage-v8`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| 60fps on desktop with 1500 particles | REND-01 (visual) | Requires real browser rendering pipeline | Open dev server, check DevTools Performance panel |
| Canvas is sharp on Retina display | REND-03 (visual) | Requires physical HiDPI display | Open on MacBook/iPhone, verify no blur |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending

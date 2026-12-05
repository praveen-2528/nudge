# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3. Local-first storage via localStorage (no backend). PWA-ready. Node modules junctioned to D: drive due to C: space constraints.

## Users

Indian competitive exam aspirants preparing for SSC CGL, Banking (IBPS/SBI PO/Clerk), GATE, and university semester exams. Primarily 18-28 year olds. They study from phones and laptops, often in study halls, libraries, hostels, or commuting. They already know what to study but cannot start. The enemy is not laziness — it is activation energy: the cognitive friction of deciding where to begin.

## Product Purpose

A warm-up engine that eliminates the cold-start problem in studying. The user opens the app, taps one button, and within 60 seconds is solving 3-5 quick recall problems drawn from their exam syllabus. The warm-up retrieves old knowledge (waking the brain), builds momentum through easy wins, and diagnoses weak spots — directly recommending what to study next. The product replaces the worst 10 minutes of a study session (the paralysis) with the best 2 minutes (active recall and direction).

## Positioning

Not a question bank, not a mock test platform. This is a study activation tool — the 2-minute bridge between sitting down and studying. No other Indian exam prep tool addresses activation energy as its core problem. The mechanism is backed by retrieval practice and spaced repetition science, packaged as a zero-friction daily ritual.

## Operating Context

- Student opens the app on phone (most common) or laptop
- Taps "Start" with zero configuration needed
- Solves 3-5 questions in under 3 minutes
- Gets a direct recommendation: "You struggled with X. Study that next."
- Optionally enters a 25-minute focus block timer
- The warm-up is the gateway to 1-4 hours of deep study
- Mobile-first usage: thumb-reachable, works offline, loads instantly

## Capabilities and Constraints

- Pre-loaded question banks for SSC CGL, Banking, GATE, and Semester subjects with speed tricks and explanations
- Self-rating system (got it / unsure / missed) — not auto-grading
- Energy/mood selector adjusts difficulty and set length
- Exam category quick-filter
- Streak system with low bar (2-minute warm-up counts)
- Local storage only in MVP — no login, no cloud sync
- Must load and present first question within 2 seconds of tap
- No AI generation in MVP — manually curated question bank

## Evidence on Hand

Starter pack questions exist for: SSC CGL (Quant, Reasoning, Polity), Banking (Approximation, Syllogism, RBI awareness), GATE (Linear Algebra, Algorithms, Digital Logic), Semester (OS Deadlocks, CN Protocols). No real user data, testimonials, or case studies yet.

## Product Principles

1. **Zero friction above all.** Every screen, every tap must justify its existence. If it adds a decision, it fails.
2. **The first problem is a gift, not a test.** Slot 1 exists to get the hand moving. It must feel trivially easy.
3. **Diagnosis over scoring.** The output is not a number — it is a direction: "Study this next."
4. **Respect the student's time and state.** A tired student gets fewer, easier questions. A sharp student gets challenged. Neither is judged.
5. **Daily ritual, not daily grind.** The streak bar is 2 minutes. Consistency beats intensity.

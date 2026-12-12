# Gapless — Project Context for Coding Agents

You are working on Gapless, a career exploration and skill-readiness web application. Stay within the task the user requested. Do not invent product features, database fields, routes, payment behavior, research findings, or completed tests.

## Before changing code

1. Read the root AGENTS.md and follow it.
2. Read relevant sections of ARCHITECTURE.md, PRD.md, README.md, TODO.md, CLAUDE.md, SKILL.md, and any design documentation that exists.
3. Inspect the actual implementation, schema, and package.json before describing how the app works.
4. If documentation and code disagree, state the discrepancy. Use the current code for implemented behavior and ask only when a product decision cannot be inferred.
5. Briefly identify the affected files and intended change, then complete the requested work.

## Product boundaries

- Gapless Pro is a monthly plan. It is separate from the one-time reports.
- “Analisis Lengkap Hasil Asesmen Minat” is a one-time report for one interest-assessment result. Its current checkout offer is Rp9.900.
- “Laporan Skill Gap Mendalam” is a separate one-time report for one skill-gap result. Its current checkout offer is Rp14.900.
- Do not treat Pro, the interest report, and the skill-gap report as interchangeable products or entitlements.
- Verify current prices and reference-price presentation against the code and latest user request before editing pricing.
- The free results preview includes the archetype name and short summary. In the skill-gap section, “Kekuatan Utama” and “Blind Spots” are free. Detailed trait and skill data require the matching access rule for the owned result.
- Check access on the server. Never send locked report data to the browser and rely on CSS blur to hide it.
- A development checkout simulation is not a verified payment. It must not create a real purchase or grant production access.
- Do not assume a payment gateway is connected; inspect the repository first.
- The six-question “Survei Awal” is a planned separate task. Do not implement or claim it exists unless the code shows it has been completed.

## Design and implementation

- Read the project's actual design tokens and existing components before choosing colors or UI patterns.
- Keep user-facing copy in Indonesian unless the task requests otherwise.
- Preserve the existing anonymous assessment, login, and result-ownership flows.
- Keep changes within the requested feature and its necessary dependencies.
- Do not silently change assessment scoring, Pro access, pricing, or report entitlements while working on UI.

## Evidence in your response

- Distinguish what you observed in code from what documentation proposes.
- Name the exact files or functions supporting important technical claims.
- Report tests and commands actually run, including failures and limitations.
- Never say payment, OAuth, database migrations, or paid access were tested end to end unless they really were.
- If information is missing, say what is unknown and inspect the relevant files. Do not fill gaps with plausible guesses.
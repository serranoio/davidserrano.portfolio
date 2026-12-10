<!--
  The résumé on /engineering renders this file, and resume.pdf is printed from it.

  The layout reads these Markdown shapes, so keep them:
    # Name                      → the name at the top
    the paragraph after it      → the contact line (separate items with ·)
    > a blockquote              → the summary
    ## Section                  → a section (Experience, Projects, Skills, Education…)
    ### Role · Place            → an entry; the next line, in *italics alone*, is its dates (set to the right)
    - bullets                   → what you did; **bold** for emphasis
    - **Label:** a, b, c        → a skills row

  While `bun run dev` runs, saving this file reprints docs/public/resume.pdf (needs Chrome); commit it with the edit.
  Without the dev server: `bun run resume:pdf --url <a served site>`.
  This comment is not shown on the page.
-->

# David Serrano

Software Engineer · San Francisco Bay Area · [hello@example.com](mailto:hello@example.com) · [davidserrano.dev](https://davidserrano.dev) · [github.com/serranoio](https://github.com/serranoio)

## Projects

### The House of Arcana · Automated Trading Platform on Kalshi

*March 2026 – Present*

- **Live account (nightly):** Automated nightly net return, realized PnL, and max drawdown tracking ready (0 live hypotheses); hot forecast **5.24 s**, hot backtest **107.4 s** over 5.4M order-book updates.
- The product is 100% ran by agents using the `agent-ingest-operator` skill to monitor ingestion and the `agent-live-operator` skill to monitor strategies that are deployed live. `hypothesis-research` skill is invoked so that agents can formulate hypothesis and backtest them. I don't do anything!
- A research platform where every trading idea enters as a falsifiable claim and leaves as evidence: a scored forecast and a backtested trade with real fees and fills, tuned on a training period and judged on a validation period it never saw.
- [davidserrano.dev/house-of-arcana](https://davidserrano.dev/house-of-arcana)
- Bun Turbo monorepo, Lit Element frontend, knip, oxlint linting rules, agent guardrails, Clickhouse, Postgres, SQLite

## Experience

### Software Engineer - Cisco-Splunk

*2024 – Present*

* Planned out and built UI functional test infrastructure without any manager's approval: Cypress with openapi spec validation. This was crucial to delivering features while also not introducing regressions.
* Developed Auto UI Updates, a mechanism that allows microfrontends on Splunk to receive versioned UI Updates. Uses LaunchDarkly under the hood.
* Speed up development of Auto UI Updates from 45 minutes to 2 minutes, gaining 9x speed in development by decoupling e2e tests from our CI by placing them in a test harness that runs locally and has behavior parity with CI.

## Tech Stack

With AI, I can promise you that I can build using whatever tech stack that is as low as C and as high as python in any environment. However, it'll take me a little longer to familiarize myself than my preferred tech stack: Bun Turbo Monorepo + Typescript, Lit element for UI. Also, agent speed depends on correctness. Something like React would be a slopfest. My pre AI tech stack:

- **Languages:** TypeScript, Python, Go, Rust
- **Frontend:** React, Lit Element
- **Backend & data:** SQLite, Docker, Clickhouse

AI Stack
- T3Code, Macbook Pro & Mac studio
- Claude Code as of now, but Antigravity soon
- [/strategy-kernel](https://github.com/serranoio/strategy-kernel) skill: I use this to launch literally everything. It is based off the book [Good Strategy Bad Strategy](https://www.amazon.com/dp/0307886239?lv=shuf&channelId=520&plpRedirect=mhFallback)


## Skills

* I am a fountain of creativity - read my coding poetry: *The Ballad of Programata*. Coding isn’t merely mechanical; it has a life of its own, and I bring that life to every project I touch.
* Zero-to-one - Even before AI, I would start projects from ground 0 just for fun. I wrote about this skill here: [Assembling The Slopcannon: How To Build From 0-1 in the age of AI](/blog/how-to-build-fast-in-the-age-of-ai)
* Neuroplastic brain - I dance, meditate and workout, all of which keep my brain fresh. The present moment in fact exists in impermanence.

## Education

### B.S. Computer Science · University Of Illinois At Chicago
*2016 – 2020*

# Qualification Task Write-up

## Part 1: Proof of Concept

### What these metrics tell us about the ecosystem

- **`ajv` weekly downloads** are a rough proxy for how much production traffic and developer activity exists around the most widely used JavaScript validator.
- **`@hyperjump/json-schema` weekly downloads** provide a smaller but more standards-focused comparison point, which helps show whether newer or more specification-aligned tools are gaining traction.
- **GitHub repositories tagged `json-schema`** give a broad ecosystem-size signal. It is noisy, but useful as a top-level measure of visibility and adoption.

Taken together, these metrics are not a complete health score, but they do provide a useful early dashboard: usage of major tooling plus a rough indicator of ecosystem breadth.

### How I would automate this weekly

I would run `node ./projects/qualification-observability/src/collectMetrics.mjs` in GitHub Actions on a weekly schedule, store the JSON snapshot as an artifact, and optionally commit snapshots into a dedicated `data/` branch if long-lived history in git was desired. From there, a lightweight dashboard job could rebuild the SVG or publish a static page from the latest snapshots.

### One challenge I faced and how I handled it

One challenge was balancing usefulness with setup cost. I wanted a submission that could be reviewed and rerun easily, so I avoided adding heavy dependencies and used Node's built-in `fetch` plus plain SVG generation. That kept the proof of concept small, reproducible, and easy to automate.

## Part 2: Evaluation of `projects/initial-data/`

### What it does well

- It aims at a genuinely useful longitudinal question: how the `json-schema` GitHub topic grows over time.
- It already captures multiple repository-level timestamps, not just a single count.
- The README explains the idea clearly and acknowledges the API/rate-limit constraints.

### Limitations

- The pipeline is fragile and mixes data collection with several manual post-processing steps.
- The output format is CSV-first, which makes downstream automation and dashboards harder than necessary.
- Error handling is inconsistent: some failures are swallowed, while others abort useful partial progress.
- The script assumes local filesystem state such as a `data/` directory that is not created automatically.
- The Jest setup currently does not handle the dependency graph cleanly in a modern ESM environment.

### Did I try running it? What happened?

Yes.

- `npm install` succeeded.
- `npm test -- --runInBand` failed before running any tests because Jest hit an ESM parsing problem via `msw` / `until-async`.
- `node start.js --topic json-schema --num-repos 1` failed immediately with `ENOENT` because the code writes to `./data/...` without creating the `data/` directory first.

### Anything else worth noting

The project has a solid exploratory spirit and some reusable API ideas, but it feels more like a research spike than a stable observability pipeline at this point.

### Recommendation

I would **start fresh**, but keep the good ideas. The existing proof of concept is valuable for understanding which repository-level signals might matter, but the implementation is brittle enough that I would not want to treat it as the production foundation. I would keep the overall direction, preserve the useful metric ideas, and redesign the pipeline around structured JSON snapshots, reproducible automation, and clearer boundaries between collection, storage, and visualization.

## AI Assistance Note

I used AI assistance to speed up repository exploration, implementation drafting, and editing the write-up. I reviewed the code and explanations manually and can explain the implementation choices, tradeoffs, and evaluation directly.

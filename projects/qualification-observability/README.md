# Qualification Observability Proof of Concept

This folder contains my qualification-task submission for **GSoC 2026: Ecosystem Observability**.

## What it collects

The proof of concept fetches three current ecosystem metrics:

- `ajv` weekly npm downloads
- `@hyperjump/json-schema` weekly npm downloads
- GitHub repository count for the `json-schema` topic

Each run writes:

- a timestamped JSON snapshot
- a `latest.json` snapshot for easy downstream consumption
- a simple SVG chart for quick visual inspection

## Run it

No dependencies are required beyond modern Node.js with built-in `fetch`.

```bash
cd projects/qualification-observability
node ./src/collectMetrics.mjs
```

If you have a GitHub token, you can optionally provide it to increase GitHub API limits:

```bash
GITHUB_TOKEN=your_token_here node ./src/collectMetrics.mjs
```

Generated artifacts are written to `projects/qualification-observability/output/`.

## Deliverables in this folder

- `src/collectMetrics.mjs`: data collection and chart generation script
- `output/latest.json`: structured JSON output
- `output/latest-chart.svg`: simple visualization
- `evaluation.md`: required write-up for Parts 1 and 2, plus AI-assistance note

## Weekly automation

A sample GitHub Actions workflow is included at `.github/workflows/qualification-observability.yml`.
It runs weekly on Monday and can also be triggered manually. Right now it uploads the generated artifacts
instead of committing them, which keeps the proof of concept simple and low-risk.

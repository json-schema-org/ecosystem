import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outputDirectory = path.join(projectRoot, 'output');
const githubToken = process.env.GITHUB_TOKEN;

const metricDefinitions = [
  {
    id: 'npm-ajv-weekly-downloads',
    label: 'ajv weekly downloads',
    type: 'npm-downloads',
    sourceLabel: 'npm downloads API',
    sourceUrl: 'https://api.npmjs.org/downloads/point/last-week/ajv',
    collect: async () => {
      const payload = await fetchJson('https://api.npmjs.org/downloads/point/last-week/ajv');
      return {
        value: payload.downloads,
        unit: 'downloads/week',
        details: {
          package: payload.package,
          start: payload.start,
          end: payload.end
        }
      };
    }
  },
  {
    id: 'npm-hyperjump-weekly-downloads',
    label: '@hyperjump/json-schema weekly downloads',
    type: 'npm-downloads',
    sourceLabel: 'npm downloads API',
    sourceUrl: 'https://api.npmjs.org/downloads/point/last-week/%40hyperjump%2Fjson-schema',
    collect: async () => {
      const payload = await fetchJson('https://api.npmjs.org/downloads/point/last-week/%40hyperjump%2Fjson-schema');
      return {
        value: payload.downloads,
        unit: 'downloads/week',
        details: {
          package: payload.package,
          start: payload.start,
          end: payload.end
        }
      };
    }
  },
  {
    id: 'github-json-schema-topic-repositories',
    label: 'GitHub repositories tagged json-schema',
    type: 'github-topic-count',
    sourceLabel: 'GitHub search API',
    sourceUrl: 'https://api.github.com/search/repositories?q=topic:json-schema&per_page=1',
    collect: async () => {
      const payload = await fetchJson('https://api.github.com/search/repositories?q=topic:json-schema&per_page=1', {
        headers: githubHeaders()
      });
      return {
        value: payload.total_count,
        unit: 'repositories',
        details: {
          incomplete_results: payload.incomplete_results
        }
      };
    }
  }
];

async function main() {
  const generatedAt = new Date();
  const metrics = [];

  for (const definition of metricDefinitions) {
    try {
      const result = await definition.collect();
      metrics.push({
        id: definition.id,
        label: definition.label,
        type: definition.type,
        status: 'ok',
        collectedAt: generatedAt.toISOString(),
        value: result.value,
        unit: result.unit,
        source: {
          label: definition.sourceLabel,
          url: definition.sourceUrl
        },
        details: result.details
      });
    } catch (error) {
      metrics.push({
        id: definition.id,
        label: definition.label,
        type: definition.type,
        status: 'error',
        collectedAt: generatedAt.toISOString(),
        error: error instanceof Error ? error.message : String(error),
        source: {
          label: definition.sourceLabel,
          url: definition.sourceUrl
        }
      });
    }
  }

  const snapshot = {
    metadata: {
      generatedAt: generatedAt.toISOString(),
      generator: 'projects/qualification-observability/src/collectMetrics.mjs',
      note: 'Each run creates a timestamped snapshot plus a latest snapshot to make weekly automation easy.'
    },
    metrics
  };

  await mkdir(outputDirectory, { recursive: true });

  const snapshotFileName = `metrics-${generatedAt.toISOString().replace(/[:.]/g, '-')}.json`;
  await writeJson(path.join(outputDirectory, 'latest.json'), snapshot);
  await writeJson(path.join(outputDirectory, snapshotFileName), snapshot);
  await writeFile(path.join(outputDirectory, 'latest-chart.svg'), renderSvg(snapshot), 'utf8');

  console.log(`Wrote ${metrics.length} metrics to ${outputDirectory}`);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'json-schema-ecosystem-observability-poc',
      accept: 'application/json',
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    throw new Error(`Request to ${url} failed with ${response.status} ${response.statusText}`);
  }

  return response.json();
}

function githubHeaders() {
  if (!githubToken) {
    return {};
  }

  return {
    authorization: `Bearer ${githubToken}`,
    'x-github-api-version': '2022-11-28'
  };
}

async function writeJson(targetPath, value) {
  await writeFile(targetPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function renderSvg(snapshot) {
  const width = 900;
  const height = 340;
  const left = 280;
  const top = 70;
  const rowHeight = 72;
  const barHeight = 28;
  const okMetrics = snapshot.metrics.filter((metric) => metric.status === 'ok');

  if (okMetrics.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="100%" height="100%" fill="#f7f4ea" />
  <text x="32" y="60" font-size="28" font-family="Georgia, serif" fill="#17324d">JSON Schema Ecosystem Observability</text>
  <text x="32" y="110" font-size="18" font-family="Verdana, sans-serif" fill="#5c6873">No successful metrics were collected.</text>
</svg>`;
  }

  const maxValue = Math.max(...okMetrics.map((metric) => metric.value), 1);
  const rows = okMetrics.map((metric, index) => {
    const y = top + index * rowHeight;
    const barWidth = Math.max(8, Math.round((metric.value / maxValue) * 540));
    return `
  <text x="32" y="${y + 19}" font-size="18" font-family="Verdana, sans-serif" fill="#17324d">${escapeXml(metric.label)}</text>
  <text x="32" y="${y + 42}" font-size="13" font-family="Verdana, sans-serif" fill="#5c6873">${escapeXml(metric.unit)}</text>
  <rect x="${left}" y="${y}" width="540" height="${barHeight}" rx="8" fill="#d8e3e8" />
  <rect x="${left}" y="${y}" width="${barWidth}" height="${barHeight}" rx="8" fill="${colorForIndex(index)}" />
  <text x="${left + 12}" y="${y + 19}" font-size="16" font-family="Verdana, sans-serif" fill="#ffffff">${formatNumber(metric.value)}</text>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="100%" height="100%" fill="#f7f4ea" />
  <text x="32" y="40" font-size="28" font-family="Georgia, serif" fill="#17324d">JSON Schema Ecosystem Observability</text>
  <text x="32" y="64" font-size="15" font-family="Verdana, sans-serif" fill="#5c6873">Snapshot generated ${escapeXml(snapshot.metadata.generatedAt)}</text>
${rows}
</svg>`;
}

function colorForIndex(index) {
  return ['#1d6f8c', '#bf6c2b', '#3d7d4f'][index % 3];
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(value);
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

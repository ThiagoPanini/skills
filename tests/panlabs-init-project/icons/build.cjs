#!/usr/bin/env node
// Writes assets/landing/icons.json, in the skill, from the logo files beside this script.
// Only the drawing itself (the path data) is kept, and only if it is made of path characters.
//   node build.cjs
// A new technology: put its one-colour SVG in raw/ (the ones here came from Simple Icons) and add its name to the list `TECH`.
'use strict';
const fs = require('fs');
const path = require('path');
const RAW = path.join(__dirname, 'raw');
const DEVIN = path.join(__dirname, 'devin', 'favicon.svg');
const OUT = path.resolve(__dirname, '../../../skills/panlabs-init-project/assets/landing/icons.json');

const draw = (file) => {
  const svg = fs.readFileSync(file, 'utf8');
  const vb = (svg.match(/viewBox="([\d.\s-]+)"/) || [])[1];
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  if (!vb || d.length !== 1 || !/^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE]+$/.test(d[0])) throw new Error(`unexpected drawing in ${file}`);
  return { vb, d: d[0] };
};
const si = (slug) => draw(path.join(RAW, `${slug}.svg`));

// The agents the page knows by sight. `ink` is the logo colour, `bg` the disc behind it.
const agents = {
  'claude-code': { name: 'Claude Code', ...si('claude'), ink: '#D97757', bg: '#F3F0E8' },
  'devin': { name: 'Devin', ...draw(DEVIN), ink: '#0B0C0E', bg: '#F7F8F8', pad: .1 },
  'github-copilot': { name: 'GitHub Copilot', ...si('githubcopilot'), ink: '#0B0C0E', bg: '#F7F8F8' },
  'cursor': { name: 'Cursor', ...si('cursor'), ink: '#0B0C0E', bg: '#F7F8F8' },
  'gemini-cli': { name: 'Gemini CLI', ...si('googlegemini'), ink: '#0B0C0E', bg: '#F7F8F8' },
  'codex': { name: 'Codex', ...si('openai'), ink: '#0B0C0E', bg: '#F7F8F8' },
  'windsurf': { name: 'Windsurf', ...si('windsurf'), ink: '#0B0C0E', bg: '#F7F8F8' },
};
// The technologies: one colour, drawn in the text colour. The key is the slug of Simple Icons. Grouped here for who keeps
// the list; the file and `list` come out in alphabetical order. A page carries only the ones its project names.
// Left out for their licence, which is not an open one: vuedotjs and tauri (non-commercial), webpack and keycloak (own terms).
// Left out because Simple Icons removed them, which a brand may have asked for: dbt, playwright, slack and twilio.
const TECH = [
  // AWS, and what the first project had
  'amazonapigateway amazoncloudwatch amazondynamodb amazonroute53 amazons3 amazonwebservices awslambda github githubactions nextdotjs python react terraform typescript',
  // databases and data
  'apacheairflow apachekafka apachespark celery clickhouse databricks duckdb elasticsearch jupyter mariadb mongodb mysql numpy opensearch pandas polars postgresql rabbitmq redis snowflake sqlite',
  // Python and backend
  'django fastapi flask gradio poetry pydantic pytest ruff sqlalchemy streamlit uv',
  // JavaScript and front end
  'angular astro bun css cypress deno drizzle electron esbuild eslint expo express fastify flutter graphql html5 javascript jest mui nestjs nodedotjs npm nuxt nx pnpm prettier prisma reactquery redux remix shadcnui storybook svelte tailwindcss trpc turborepo vite vitest yarn zod',
  // other languages and frameworks
  'dotnet go kotlin laravel openjdk php ruby rubyonrails rust spring springboot swift',
  // infrastructure and delivery
  'ansible argo bitbucket caddy circleci docker gitlab gnubash helm jenkins kubernetes linux nginx opentofu packer pulumi serverless traefikproxy ubuntu vault',
  // hosting and platforms
  'cloudflare cloudflarepages cloudflareworkers coolify digitalocean firebase flydotio googlecloud hetzner hostinger minio netlify railway render supabase vercel',
  // observability and quality
  'datadog dependabot grafana newrelic opentelemetry prometheus renovate sentry snyk sonarqubeserver',
  // services
  'apachesuperset auth0 betterauth clerk discord figma mailgun metabase n8n notion openapiinitiative postman resend stripe swagger telegram whatsapp zapier',
  // AI
  'anthropic claude huggingface langchain mlflow ollama openai pytorch scikitlearn tensorflow',
].join(' ').split(' ').sort();
if (new Set(TECH).size !== TECH.length) throw new Error('a technology is listed twice');
const tech = {};
for (const slug of TECH) tech[slug] = si(slug);

// The line icons (Lucide 1.96.0, ISC): one for each of the three groups. Only plain shapes with plain numbers are kept.
const UI = ['activity', 'laptop', 'mountain'];
const LUCIDE = path.join(__dirname, 'lucide');
const SHAPES = { path: ['d'], rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], line: ['x1', 'y1', 'x2', 'y2'], polyline: ['points'], polygon: ['points'], ellipse: ['cx', 'cy', 'rx', 'ry'] };
const line = (file) => {
  const svg = fs.readFileSync(file, 'utf8');
  const body = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1).replace('</svg>', '');
  const els = [];
  const rest = body.replace(/<([a-z]+)\s([^<>]*?)\/>/g, (_, tag, attrs) => {
    if (!SHAPES[tag]) throw new Error(`unexpected <${tag}> in ${file}`);
    const at = {};
    const left = attrs.replace(/([a-z0-9-]+)="([^"]*)"/g, (__, k, v) => {
      if (!SHAPES[tag].includes(k) || !/^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE]+$/.test(v)) throw new Error(`unexpected ${k}="${v}" in ${file}`);
      at[k] = v; return '';
    });
    if (left.trim()) throw new Error(`unexpected attribute text in ${file}`);
    els.push([tag, at]); return '';
  });
  if (rest.trim() || !els.length) throw new Error(`unexpected content in ${file}`);
  return els;
};
const ui = {};
for (const name of UI) ui[name] = line(path.join(LUCIDE, `${name}.svg`));

// One entry per line. The gate of the skills collection reads every line of a .json looking for paths, and a single line of
// hundreds of kilobytes takes it minutes. The content is the same JSON.
const lines = (obj) => `{\n${Object.entries(obj).map(([k, v]) => `${JSON.stringify(k)}:${v && typeof v === 'object' && !Array.isArray(v)
  ? `{\n${Object.entries(v).map(([k2, v2]) => `${JSON.stringify(k2)}:${JSON.stringify(v2)}`).join(',\n')}\n}` : JSON.stringify(v)}`).join(',\n')}\n}\n`;
fs.writeFileSync(OUT, lines({ agents, tech, ui }));
console.log(`agentes: ${Object.keys(agents).length}, tecnologias: ${Object.keys(tech).length}, linha: ${Object.keys(ui).length}, ${fs.statSync(OUT).size} bytes`);

// The notice that goes with the logos, beside them in the skill. licences.json holds what the data of Simple Icons records
// for each drawing with a licence of its own, by the name of its file in raw/ («The logos», in the README of the tests).
const NOTICE = path.join(path.dirname(OUT), 'LOGOS-NOTICE.txt');
const { from, fetched, older, licences } = JSON.parse(fs.readFileSync(path.join(__dirname, 'licences.json'), 'utf8'));
const kit = { ...agents, ...tech };
const rows = Object.entries(licences).map(([slug, l]) => {
  const { d } = si(slug), url = l.url || l.source;
  const keys = Object.keys(kit).filter((k) => kit[k].d === d);
  if (!keys.length || !/^https?:\/\/\S+$/.test(url) || /[\r\n]/.test(l.name + l.licence)) throw new Error(`unexpected licence record of ${slug}`);
  return [keys.sort().join(', '), l.name, l.licence, url];
}).sort((a, b) => a[0].localeCompare(b[0]));
const wide = [0, 1, 2].map((i) => Math.max(...rows.map((r) => r[i].length)));
fs.writeFileSync(NOTICE, `LOGOS IN THIS KIT

The logos of the technologies and of the coding agents are drawings from Simple Icons
(https://simpleicons.org). Only the path of each drawing is kept, and the pages paint it in one colour.
The logo of Devin is the exception: it comes from Devin's own site.

Licences were read from the data of ${from} on ${fetched}. The drawings from Simple Icons are
under CC0 1.0 unless listed below. These are no longer in that release and were kept from an older one:
${older.join(', ')}.

---

Logos with a licence of their own: key in the kit, brand, licence, and the address Simple Icons records.
The text of each licence is at https://spdx.org/licenses/<licence>.html.

${rows.map((r) => `${r.slice(0, 3).map((v, i) => v.padEnd(wide[i])).join('  ')}  ${r[3]}`).join('\n')}

---

Names and marks belong to their owners. They are used here only to identify the technologies of a project,
and imply no endorsement by those owners and no affiliation with them.
`);
console.log(`LOGOS-NOTICE.txt: ${rows.length} com licença própria`);

#!/usr/bin/env node
// Writes assets/aws/icons.json, in the skill, from the official AWS Architecture Icons package.
//   node build-aws.cjs <the unpacked package>          e.g. node build-aws.cjs ../out/aws/pkg
// The package is the «Icon package» of https://aws.amazon.com/architecture/icons/ (a zip, about 14 MB, released three times
// a year). Unpack it into an empty directory and give that directory here. Nothing of it is run: every file is read as text.
//
// What is kept of each icon is its drawing and nothing else: the colour of the square and the white shape over it, as the
// package draws them. A file with anything this script does not expect (a tag, an attribute, a colour) is left out and named
// at the end, so nothing unknown ever reaches a page.
'use strict';
const fs = require('fs');
const path = require('path');
const OUT = path.resolve(__dirname, '../../../skills/panlabs-init-project/assets/aws/icons.json');
const SIZE = '48';                                                              // the size the package draws for small tiles; its box is 64

// The services people call by a short name: the key the data uses and the name a block shows.
const SHORT = {
  'Amazon-Simple-Storage-Service': ['s3', 'S3'], 'Amazon-Simple-Storage-Service-Glacier': ['s3-glacier', 'S3 Glacier'],
  'Amazon-Simple-Notification-Service': ['sns', 'SNS'], 'Amazon-Simple-Queue-Service': ['sqs', 'SQS'], 'Amazon-Simple-Email-Service': ['ses', 'SES'],
  'Amazon-Route-53': ['route53', 'Route 53'], 'Amazon-API-Gateway': ['apigateway', 'API Gateway'], 'Elastic-Load-Balancing': ['elb', 'Elastic Load Balancing'],
  'AWS-Certificate-Manager': ['acm', 'Certificate Manager'], 'AWS-Private-Certificate-Authority': ['private-ca', 'Private CA'],
  'AWS-Identity-and-Access-Management': ['iam', 'IAM'], 'AWS-IAM-Identity-Center': ['identity-center', 'IAM Identity Center'],
  'AWS-Key-Management-Service': ['kms', 'KMS'], 'Amazon-Virtual-Private-Cloud': ['vpc', 'VPC'],
  'Amazon-Elastic-Container-Service': ['ecs', 'ECS'], 'Amazon-Elastic-Kubernetes-Service': ['eks', 'EKS'], 'Amazon-Elastic-Container-Registry': ['ecr', 'ECR'],
  'Amazon-Elastic-Block-Store': ['ebs', 'EBS'], 'Amazon-EFS': ['efs', 'EFS'], 'Amazon-EMR': ['emr', 'EMR'], 'Amazon-MQ': ['mq', 'Amazon MQ'],
  'Amazon-Managed-Streaming-for-Apache-Kafka': ['msk', 'MSK'], 'Amazon-Managed-Workflows-for-Apache-Airflow': ['mwaa', 'MWAA'],
  'Amazon-Managed-Service-for-Apache-Flink': ['managed-flink', 'Managed Flink'], 'Amazon-Managed-Service-for-Prometheus': ['managed-prometheus', 'Managed Prometheus'],
  'Amazon-OpenSearch-Service': ['opensearch', 'OpenSearch'], 'AWS-Database-Migration-Service': ['dms', 'DMS'],
  'Amazon-Data-Firehose': ['firehose', 'Data Firehose'], 'AWS-Cloud-Development-Kit': ['cdk', 'CDK'], 'AWS-Command-Line-Interface': ['cli', 'AWS CLI'],
  'AWS-Site-to-Site-VPN': ['site-to-site-vpn', 'Site-to-Site VPN'], 'AWS-Elemental-Appliances-&-Software': ['elemental-appliances', 'Elemental Appliances & Software'],
  'AWS-Marketplace_Dark': ['marketplace', 'AWS Marketplace'], 'Amazon-Augmented-AI-A2I': ['augmented-ai', 'Augmented AI'],
};
// A name that says too little without who makes it keeps the maker.
const KEEP = ['Q', 'Quick', 'Nova', 'Connect', 'Config', 'Backup', 'Batch', 'Support', 'Transform', 'Artifact', 'Chatbot', 'Signer', 'Shield', 'Organizations', 'IQ',
  'Detective', 'Inspector', 'Lex', 'Polly', 'Chime', 'Forecast', 'Personalize', 'Pinpoint', 'Translate', 'Transcribe', 'Comprehend', 'Proton', 'Panorama', 'Activate',
  'Sustainability', 'Interconnect', 'Neuron', 'Budgets'].reduce((all, n) => all.add(n), new Set());
KEEP.delete('Budgets');
// A part of a service that people draw as a block of its own: it shows the icon of its service under its own name.
const PARTS = { 'parameter-store': ['systems-manager', 'Parameter Store'], scheduler: ['eventbridge', 'EventBridge Scheduler'] };
// The frames of a drawing: the group icons of the package. «_Dark» is the one drawn for a dark page.
const GROUPS = { cloud: ['AWS-Cloud_32_Dark', 'AWS Cloud'], account: ['AWS-Account_32', 'Conta'], region: ['Region_32', 'Região'], vpc: ['Virtual-private-cloud-VPC_32', 'VPC'] };
// What `list` shows first: the services most drawings are made of.
const COMMON = ['route53', 'cloudfront', 'apigateway', 'elb', 'acm', 'waf', 'iam', 'cognito', 'kms', 'secrets-manager', 's3', 'lambda', 'ec2', 'ecs', 'fargate', 'eks', 'ecr',
  'dynamodb', 'rds', 'aurora', 'elasticache', 'eventbridge', 'scheduler', 'sns', 'sqs', 'ses', 'step-functions', 'cloudwatch', 'systems-manager', 'parameter-store', 'budgets',
  'kinesis', 'firehose', 'athena', 'glue', 'redshift', 'opensearch', 'bedrock', 'sagemaker', 'appsync', 'amplify', 'vpc', 'cloudformation', 'cloudtrail', 'codebuild', 'codepipeline', 'efs', 'msk'];

const D = /^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE+]+$/, MOVE = /^(?:\s*(?:translate|scale|rotate|matrix)\(\s*[0-9eE\s,.\-+]+\)\s*)+$/, HEX = /^#[0-9A-Fa-f]{6}$/;
const WHITE = ['#ffffff', '#fff', 'white'];
const ATTRS = { svg: ['width', 'height', 'viewBox', 'version', 'xmlns', 'xmlns:xlink', 'fill'], g: ['id', 'stroke', 'stroke-width', 'fill', 'fill-rule', 'transform', 'clip-path'], path: ['d', 'id', 'fill', 'fill-rule', 'clip-rule', 'transform'], rect: ['id', 'x', 'y', 'width', 'height', 'fill'] };

// One icon: the colour of its square, the colour of its shape and the shape, as a fragment of plain paths.
const draw = (file) => {
  let svg = fs.readFileSync(file, 'utf8').replace(/<\?xml[^>]*\?>/, '').replace(/<title>[^<]*<\/title>/g, '');
  const clips = [];
  svg = svg.replace(/<defs>\s*<clipPath id="([\w-]+)">\s*<rect width="(\d+)" height="(\d+)" fill="white"\s*\/>\s*<\/clipPath>\s*<\/defs>/g, (_, id, w, h) => { clips.push({ id, w, h }); return ''; });
  const box = Number((svg.match(/viewBox="0 0 (\d+) (\d+)"/) || [])[1]);
  if (!box) throw new Error('no box');
  const stack = [], paths = [];
  let bg = null, ink = null;
  const rest = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"]*")*)\s*(\/?)>/g, (_, close, tag, attrs, self) => {
    if (close) { stack.pop(); return ''; }
    if (!ATTRS[tag]) throw new Error(`tag <${tag}>`);
    const at = {};
    attrs.replace(/([a-zA-Z:-]+)="([^"]*)"/g, (__, k, v) => { if (!ATTRS[tag].includes(k)) throw new Error(`attribute ${k} on <${tag}>`); at[k] = v; return ''; });
    const up = stack[stack.length - 1] || { fill: null, rule: 'nonzero', move: '' };
    if (at['clip-path'] && !clips.some((c) => at['clip-path'] === `url(#${c.id})` && Number(c.w) === box && Number(c.h) === box)) throw new Error('a clip that is not the whole box');
    if (at.transform && !MOVE.test(at.transform)) throw new Error(`transform ${at.transform}`);
    const moves = at.transform && !/^translate\(\s*-?0(\.0+)?\s*,\s*-?0(\.0+)?\s*\)$/.test(at.transform.trim()) ? at.transform : '';      // a few files move a group by nothing
    const here = { fill: at.fill && at.fill !== 'none' ? at.fill : up.fill, rule: at['fill-rule'] || up.rule, move: [up.move, moves].filter(Boolean).join(' ') };
    if (tag === 'rect') {
      if (Number(at.width) !== box || Number(at.height) !== box || Number(at.x || 0) || Number(at.y || 0) || here.move) throw new Error('a rect that is not the square behind');
      bg = here.fill; ink = null; paths.length = 0;                              // a square over everything starts the drawing again: a few files draw the icon twice
    } else if (tag === 'path') {
      if (!D.test(at.d || '')) throw new Error('path data');
      if (!['evenodd', 'nonzero'].includes(here.rule)) throw new Error(`fill-rule ${here.rule}`);
      if (ink && ink !== here.fill) throw new Error('a shape of two colours');
      ink = here.fill;
      paths.push(`<path${here.rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${here.move ? ` transform="${here.move}"` : ''} d="${at.d.trim().replace(/\s+/g, ' ')}"/>`);
    }
    if (!self && tag !== 'rect' && tag !== 'path') stack.push(here);
    return '';
  });
  if (rest.replace(/<\/rect>|<\/path>/g, '').trim()) throw new Error(`text left over: ${rest.trim().slice(0, 40)}`);
  const tone = (c) => (WHITE.includes(String(c).toLowerCase()) ? '#FFFFFF' : HEX.test(c || '') ? c.toUpperCase() : null);
  if (!tone(bg) || !tone(ink) || !paths.length) throw new Error(`colours ${bg} and ${ink}`);
  return { box, bg: tone(bg), ink: tone(ink), g: paths.join('') };
};

const root = process.argv[2];
if (!root || !fs.existsSync(root)) { console.log('uso: node build-aws.cjs <a pasta do pacote, já aberto>'); process.exit(2); }
const dir = (start) => { const d = fs.readdirSync(root).find((n) => n.startsWith(start)); if (!d) throw new Error(`o pacote não tem ${start}`); return path.join(root, d); };
const service = dir('Architecture-Service-Icons_'), group = dir('Architecture-Group-Icons_');
const release = path.basename(service).split('_')[1];
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const services = {}, left = [];
for (const cat of fs.readdirSync(service).filter((n) => n.startsWith('Arch_')).sort()) {
  const from = path.join(service, cat, SIZE);
  if (!fs.existsSync(from)) continue;
  for (const file of fs.readdirSync(from).filter((n) => n.endsWith('.svg')).sort()) {
    const raw = file.replace(/^Arch_/, '').replace(new RegExp(`_${SIZE}\\.svg$`), '');
    if (raw.endsWith('_Light')) continue;                                        // drawn for a light page
    const bare = raw.replace(/^(AWS|Amazon)-/, '');
    const [key, name] = SHORT[raw] || [slug(bare), (KEEP.has(bare) ? `${raw.split('-')[0]} ` : '') + bare.replace(/-/g, ' ')];
    if (services[key]) continue;                                                 // the package files a few services under two categories
    const full = raw.replace(/_Dark$/, '').replace(/-/g, ' ');                   // the name as the package writes it: what the search of «list» also looks at
    try { services[key] = { name, ...(full === name ? {} : { full }), cat: cat.replace(/^Arch_/, '').replace(/-/g, ' '), ...draw(path.join(from, file)) }; } catch (e) { left.push(`${file}: ${e.message}`); }
  }
}
for (const [key, [of, name]] of Object.entries(PARTS)) { if (!services[of]) throw new Error(`${key} points at ${of}, which the package does not have`); services[key] = { ...services[of], name, full: `${name}, ${services[of].full || services[of].name}`, of }; }
const groups = {};
for (const [key, [file, name]] of Object.entries(GROUPS)) groups[key] = { name, ...draw(path.join(group, `${file}.svg`)) };
const missing = COMMON.filter((k) => !services[k]);
if (missing.length) throw new Error(`the common list names services the package does not have: ${missing.join(', ')}`);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
// One entry per line. The gate of the skills collection reads every line of a .json looking for paths, and a single line of
// hundreds of kilobytes takes it minutes. The content is the same JSON.
const lines = (obj) => `{\n${Object.entries(obj).map(([k, v]) => `${JSON.stringify(k)}:${v && typeof v === 'object' && !Array.isArray(v)
  ? `{\n${Object.entries(v).map(([k2, v2]) => `${JSON.stringify(k2)}:${JSON.stringify(v2)}`).join(',\n')}\n}` : JSON.stringify(v)}`).join(',\n')}\n}\n`;
fs.writeFileSync(OUT, lines({ source: 'https://aws.amazon.com/architecture/icons/', release, common: COMMON, groups, services }));
console.log(`serviços: ${Object.keys(services).length}, molduras: ${Object.keys(groups).length}, pacote de ${release}, ${fs.statSync(OUT).size} bytes`);
if (left.length) console.log(`ficaram fora (${left.length}):\n  ${left.join('\n  ')}`);

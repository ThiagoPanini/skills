// Reads and validates repos.yaml, version 2. Every error names the field and says how to fix it.
'use strict';
const { parse, YamlError } = require('./yaml.cjs');

const TOP = ['version', 'owner', 'umbrella', 'link', 'create', 'repos'];
const REPO = ['name', 'path', 'kind', 'stack', 'visibility', 'purpose', 'after', 'url', 'template', 'parts'];
const PART = ['path', 'kind', 'stack'];
const KINDS = ['app', 'infra'];
const VISIBILITY = ['public', 'private', 'internal'];
const LINKS = ['submodule', 'clone'];
const VIAS = ['direct', 'request', 'hand'];
const RESERVED = ['docs', '.git', '.worktrees', '.agents', '.claude', '.discovery', '.github'];
const OLD_FORMAT = 'version: 1 é o formato antigo. Troque por `version: 2`, acrescente `link` (submodule ou clone) e `create` (via: direct, request ou hand) quando houver repositórios em pastas, e descreva um projeto de um repositório só com uma única entrada em `repos` com `path: .`';

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const cleanPath = (p) => p.replace(/^(\.\/)+/, '').replace(/\/+$/, '') || '.';

function badPath(p) {
  if (p === '.') return null;
  if (/^([/\\~]|[A-Za-z]:)/.test(p) || p.includes('\\')) return 'precisa ser um caminho relativo, com /';
  const steps = p.split('/');
  if (steps.includes('..')) return 'não pode ter «..»';
  return steps.some((s) => s === '' || s === '.') ? 'tem um trecho vazio ou «.» no meio' : null;
}

function validate(doc) {
  if (doc.version === '1') return { errors: [OLD_FORMAT], config: null };
  const errors = [];
  const err = (field, why) => { errors.push(`${field}: ${why}`); };
  const known = (obj, keys, where) => Object.keys(obj).filter((k) => !keys.includes(k)).forEach((k) => err(where + k, `chave desconhecida; apague ou use uma destas: ${keys.join(', ')}`));
  const oneOf = (v, list, field) => { if (!list.includes(v)) err(field, `${v === undefined || v === null ? 'falta' : typeof v === 'string' ? `«${v}» não vale` : 'precisa ser uma palavra só'}; escolha um destes: ${list.join(', ')}`); };
  const need = (v, field, how) => { if (!isText(v)) err(field, how); return isText(v); };

  known(doc, TOP, '');
  if (doc.version !== '2') err('version', 'precisa ser 2; escreva `version: 2`');
  if (need(doc.owner, 'owner', 'falta a conta ou organização onde os repositórios moram') && /^(a-confirmar|todo)$|[<>]/i.test(doc.owner)) err('owner', `«${doc.owner}» ainda é um marcador; escreva a conta ou organização de verdade`);
  need(doc.umbrella, 'umbrella', 'falta o nome do repositório principal');

  const list = Array.isArray(doc.repos) ? doc.repos : [];
  if (!list.length) err('repos', 'precisa listar ao menos um repositório; um projeto de um repositório só tem uma entrada com `path: .`');
  const repos = [];

  list.forEach((raw, i) => {
    if (!isMap(raw)) return err(`repos[${i}]`, 'precisa ser um repositório, com name, path, visibility e purpose');
    const at = `repos[${i}]${isText(raw.name) ? ` (${raw.name})` : ''}.`;
    known(raw, REPO, at);
    const repo = { name: raw.name, path: null, kind: raw.kind, stack: raw.stack, visibility: raw.visibility, purpose: raw.purpose, after: [], url: raw.url, template: raw.template, parts: null };

    if (!isText(raw.name) || !/^[A-Za-z0-9._-]+$/.test(raw.name) || /^\.{1,2}$/.test(raw.name)) err(`${at}name`, 'falta ou tem caractere que não vale; use letras, números, ponto, hífen e sublinhado');
    else if (repos.some((o) => o.name === raw.name)) err(`${at}name`, 'repetido; cada repositório tem um nome só dele');

    if (!isText(raw.path)) err(`${at}path`, 'falta a pasta dentro do principal (`.` quando o principal guarda o código)');
    else {
      repo.path = cleanPath(raw.path);
      const bad = badPath(repo.path);
      if (bad) err(`${at}path`, `«${raw.path}» ${bad}`);
      else if (repo.path.includes('/')) err(`${at}path`, `«${repo.path}» tem mais de uma pasta; um repositório de código fica numa pasta só, direto no principal (sem /)`);
      else if (RESERVED.includes(repo.path)) err(`${at}path`, `«${repo.path}» é uma pasta do próprio principal; escolha outra (não valem ${RESERVED.join(', ')})`);
      else if (repos.some((o) => o.path === repo.path)) err(`${at}path`, repo.path === '.' ? 'só um repositório pode ter `path: .`' : `«${repo.path}» repetido; cada repositório tem a sua pasta`);
    }

    oneOf(raw.visibility, VISIBILITY, `${at}visibility`);
    need(raw.purpose, `${at}purpose`, 'falta uma frase sobre o que o repositório entrega');
    for (const key of ['url', 'template']) if (key in raw) need(raw[key], at + key, 'está vazio; escreva o valor ou apague a linha');

    if ('parts' in raw) {
      for (const key of ['kind', 'stack']) if (key in raw) err(at + key, 'não vale junto com `parts`; ponha em cada parte');
      const parts = Array.isArray(raw.parts) ? raw.parts : [];
      if (parts.length < 2) err(`${at}parts`, 'precisa ter ao menos 2 partes; com uma só, apague `parts` e use `kind` e `stack` no repositório');
      repo.kind = repo.stack = undefined;
      repo.parts = [];
      parts.forEach((part, j) => {
        const where = `${at}parts[${j}].`;
        if (!isMap(part)) return err(where.slice(0, -1), 'precisa ter path, kind e stack');
        known(part, PART, where);
        let folder = null;
        if (!isText(part.path)) err(`${where}path`, 'falta a pasta da parte');
        else {
          folder = cleanPath(part.path);
          const bad = badPath(folder);
          if (bad) err(`${where}path`, `«${part.path}» ${bad}`);
          else if (repo.parts.some((o) => o.path === folder)) err(`${where}path`, `«${folder}» repetido; cada parte tem a sua pasta`);
        }
        oneOf(part.kind, KINDS, `${where}kind`);
        need(part.stack, `${where}stack`, 'falta a stack da parte');
        repo.parts.push({ path: folder, kind: part.kind, stack: part.stack });
      });
    } else {
      oneOf(raw.kind, KINDS, `${at}kind`);
      need(raw.stack, `${at}stack`, 'falta a stack (ou descreva as pastas em `parts`)');
    }

    if ('after' in raw) {
      if (Array.isArray(raw.after) && raw.after.every(isText)) repo.after = [...new Set(raw.after)];
      else err(`${at}after`, 'precisa ser uma lista de nomes, como [a, b] ou []');
    }
    repos.push(repo);
  });

  const root = repos.find((r) => r.path === '.');
  if (root && isText(doc.umbrella) && root.name !== doc.umbrella) err(`repos (${root.name}).name`, `a entrada com \`path: .\` é o principal: o nome dela é o de \`umbrella\`, «${doc.umbrella}»`);
  repos.filter((r) => r.path && r.path !== '.' && r.name === doc.umbrella && !r.url).forEach((r) => err(`repos (${r.name}).name`, 'é o nome do principal; um repositório numa pasta precisa de outro nome (ou é o principal, com `path: .`)'));

  const byName = new Map(repos.map((r) => [r.name, r]));
  repos.forEach((r) => r.after.forEach((name) => {
    if (name === r.name) err(`repos (${r.name}).after`, 'um repositório não pode esperar por ele mesmo; tire o nome dele da lista');
    else if (!byName.has(name)) err(`repos (${r.name}).after`, `«${name}» não está em \`repos\`; corrija o nome`);
  }));
  const state = new Map();
  const walk = (r, trail) => {
    if (state.get(r.name) === 'done') return;
    if (state.get(r.name) === 'open') return err('after', `a ordem dá uma volta (${[...trail.slice(trail.indexOf(r.name)), r.name].join(' → ')}); tire um dos itens`);
    state.set(r.name, 'open');
    r.after.filter((n) => n !== r.name && byName.has(n)).forEach((n) => walk(byName.get(n), [...trail, r.name]));
    state.set(r.name, 'done');
  };
  repos.forEach((r) => walk(r, []));

  const infra = repos.find((r) => !r.parts && r.kind === 'infra');
  if (infra) repos.forEach((r) => (r.parts || []).filter((p) => p.kind === 'infra').forEach((p) => err(`repos (${r.name}).parts (${p.path})`, `a infraestrutura já mora no repositório «${infra.name}»; mova este Terraform para lá e tire a parte`)));

  const children = repos.filter((r) => r.path && r.path !== '.');
  if (children.length) {
    oneOf(doc.link, LINKS, 'link');
    if (!isMap(doc.create)) err('create', 'falta dizer como um repositório nasce aqui: `create:` com `via: direct`, `request` ou `hand`');
    else {
      known(doc.create, ['via', 'at'], 'create.');
      oneOf(doc.create.via, VIAS, 'create.via');
      if (doc.create.via !== 'request') { if ('at' in doc.create) err('create.at', 'só vale com `via: request`; apague'); }
      else if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(doc.create.at || '')) err('create.at', 'falta ou está errado; escreva `dono/nome` do repositório que recebe os pedidos');
    }
  } else if (repos.length && repos.every((r) => r.path)) {
    if ('link' in doc) err('link', 'não vale em projeto sem repositório em pasta; apague');
    if ('create' in doc) err('create', 'não vale em projeto sem repositório em pasta; apague');
  }

  const create = doc.create && children.length ? { via: doc.create.via, at: doc.create.at } : null;
  return { errors, config: { owner: doc.owner, umbrella: doc.umbrella, link: doc.link || null, create, repos } };
}

function read(source) {
  try {
    return validate(parse(source));
  } catch (e) {
    if (e instanceof YamlError) return { errors: [e.message], config: null };
    throw e;
  }
}

module.exports = { read };

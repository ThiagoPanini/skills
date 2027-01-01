// A strict parser for the small YAML of repos.yaml: block mappings and block sequences with 2 spaces of indentation,
// inline lists, plain or quoted scalars and # comments. Every scalar comes out as a string. Anything else is an error
// that names the line.
'use strict';

class YamlError extends Error {}

const KEY = /^([A-Za-z_][A-Za-z0-9_-]*):(?:\s+(.*))?$/;
const fail = (num, why) => { throw new YamlError(`linha ${num}: ${why}`); };
const onlyComment = (rest) => /^(\s+#.*)?\s*$/.test(rest);
const isItem = (line) => line.body === '-' || line.body.startsWith('- ');

function meaningful(source) {
  const out = [];
  source.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const num = i + 1;
    if (raw.includes('\t')) fail(num, 'há um tab; use só espaços');
    const body = raw.trim();
    if (!body || body.startsWith('#')) return;
    const indent = raw.length - raw.replace(/^ +/, '').length;
    if (indent % 2) fail(num, 'o recuo é de 2 em 2 espaços');
    out.push({ num, indent, body });
  });
  return out;
}

// The text between quotes and what is left of the line after the closing one.
function quoted(s, num) {
  const q = s[0];
  let out = '';
  for (let i = 1; i < s.length; i++) {
    const c = s[i];
    if (q === '"' && c === '\\') {
      const next = s[++i];
      if (next !== '"' && next !== '\\') fail(num, 'entre aspas duplas, só valem os escapes \\" e \\\\');
      out += next;
    } else if (c === q) {
      if (q === "'" && s[i + 1] === "'") { out += q; i++; } else return [out, s.slice(i + 1)];
    } else out += c;
  }
  return fail(num, 'falta fechar as aspas (texto em várias linhas não vale)');
}

function inlineList(s, num) {
  const items = [];
  let rest = s.slice(1).trimStart();
  while (!rest.startsWith(']')) {
    let item;
    if (rest[0] === '"' || rest[0] === "'") [item, rest] = quoted(rest, num);
    else {
      const end = rest.search(/[,\]]/);
      if (end < 0) fail(num, 'falta fechar a lista com ]');
      item = rest.slice(0, end).trim();
      rest = rest.slice(end);
      if (!item) fail(num, 'há um item vazio na lista');
      if (/^[&*!|>%@`]|[[{}]|:(\s|$)|\s#/.test(item)) fail(num, `«${item}» não vale dentro de uma lista; ponha entre aspas`);
    }
    items.push(item);
    rest = rest.trimStart();
    if (rest[0] === ',') {
      rest = rest.slice(1).trimStart();
      if (rest[0] === ']') fail(num, 'há um item vazio na lista');
    } else if (rest[0] !== ']') fail(num, 'falta fechar a lista com ]');
  }
  if (!onlyComment(rest.slice(1))) fail(num, 'há texto depois da lista');
  return items;
}

function value(s, num) {
  if (s[0] === '"' || s[0] === "'") {
    const [text, rest] = quoted(s, num);
    if (!onlyComment(rest)) fail(num, 'há texto depois das aspas');
    return text;
  }
  if (s[0] === '[') return inlineList(s, num);
  const plain = s.replace(/\s+#.*$/, '').trim();
  if (/^[&*!|>{%@`]|^[-?](\s|$)/.test(plain)) fail(num, `«${plain}» usa algo que este arquivo não aceita (âncora, texto em várias linhas ou mapa entre chaves); se for texto, ponha entre aspas`);
  return plain;
}

function parse(source) {
  const lines = meaningful(source);
  let at = 0;
  const block = (indent) => (isItem(lines[at]) ? sequence(indent) : mapping(indent));

  function mapping(indent) {
    const out = Object.create(null);
    while (at < lines.length && lines[at].indent === indent) {
      const { num, body } = lines[at];
      if (isItem(lines[at])) fail(num, 'item de lista fora do lugar; a lista fica 2 espaços para dentro da chave');
      const found = body.match(KEY);
      if (!found) fail(num, 'esperava «chave: valor»');
      const [, key, rest = ''] = found;
      if (key in out) fail(num, `a chave «${key}» está repetida`);
      at++;
      if (rest && !rest.startsWith('#')) out[key] = value(rest, num);
      else if (at < lines.length && lines[at].indent > indent) {
        if (lines[at].indent !== indent + 2) fail(lines[at].num, 'o recuo é de 2 em 2 espaços');
        out[key] = block(indent + 2);
      } else out[key] = null;
    }
    if (at < lines.length && lines[at].indent > indent) fail(lines[at].num, 'recuo inesperado (texto em várias linhas não vale)');
    return out;
  }

  function sequence(indent) {
    const out = [];
    while (at < lines.length && lines[at].indent === indent && isItem(lines[at])) {
      const { num, body } = lines[at];
      const rest = body.slice(2);
      if (!rest || /^[\s#]/.test(rest)) fail(num, 'depois do traço vem um espaço e o item, na mesma linha');
      if (KEY.test(rest)) {
        lines[at] = { num, indent: indent + 2, body: rest };
        out.push(mapping(indent + 2));
      } else {
        out.push(value(rest, num));
        at++;
      }
    }
    if (at < lines.length && lines[at].indent > indent) fail(lines[at].num, 'recuo inesperado');
    return out;
  }

  if (!lines.length) return Object.create(null);
  if (lines[0].indent) fail(lines[0].num, 'a primeira chave começa sem recuo');
  const doc = mapping(0);
  if (at < lines.length) fail(lines[at].num, 'não entendi esta linha');
  return doc;
}

module.exports = { parse, YamlError };

// Minimal YAML subset for vectora-kit.yml (no dependencies): nested maps by indentation, lists of scalars ("- x")
// or inline lists ("[a, b]"), strings, numbers, booleans, null and "#" comments. Anchors, multi-line strings,
// lists of maps and flow maps are not supported — keep the project config simple.
export function parseYaml(text) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((raw, n) => ({ n: n + 1, indent: raw.match(/^ */)[0].length, text: stripComment(raw).trim() }))
    .filter((l) => l.text);
  const root = {};
  const stack = [{ indent: -1, container: root }];
  for (let i = 0; i < lines.length; i++) {
    const { indent, text, n } = lines[i];
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1];
    if (text.startsWith('- ')) {
      if (!Array.isArray(parent.container)) throw new Error(`line ${n}: list item outside a list`);
      parent.container.push(scalar(text.slice(2).trim()));
      continue;
    }
    const m = text.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!m) throw new Error(`line ${n}: expected "key: value"`);
    if (Array.isArray(parent.container)) throw new Error(`line ${n}: map entry inside a list is not supported`);
    const [, key, value] = m;
    if (value !== '') {
      parent.container[key] = scalar(value);
      continue;
    }
    const next = lines[i + 1];
    const child = next && next.indent > indent && next.text.startsWith('- ') ? [] : {};
    parent.container[key] = child;
    stack.push({ indent, container: child });
  }
  return root;
}

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function scalar(v) {
  const s = v.trim();
  if (/^\[.*\]$/.test(s)) return s.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean).map(scalar);
  if (/^(['"]).*\1$/.test(s)) return s.slice(1, -1);
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

export function toYaml(obj, indent = 0) {
  const pad = ' '.repeat(indent);
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v)) {
      if (!v.length) out.push(`${pad}${k}: []`);
      else out.push(`${pad}${k}:`, ...v.map((x) => `${pad}  - ${x}`));
    } else if (v && typeof v === 'object') out.push(`${pad}${k}:`, toYaml(v, indent + 2));
    else out.push(`${pad}${k}: ${v}`);
  }
  return out.join('\n');
}

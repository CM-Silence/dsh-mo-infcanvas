// Generated from src/ by npm run build. React is supplied by DSH.
window.__ModuleLoader__.load({id: "dsh-mo-infcanvas", factory: (require) => {
const module = { exports: {} };
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react15 = __toESM(require("react"), 1);

// lib/operators.js
var OPERANDS = "abcdefghijklmnopqrstuvwxyz";
var arithmetic = (symbol, reduce, identity = 0) => ({
  group: "math",
  symbol,
  kind: "number",
  identity,
  calculate: (values) => values.reduce(reduce)
});
var compare = (symbol, test) => ({
  group: "numberCompare",
  symbol,
  kind: "boolean",
  calculate: (values) => values.every((v, i) => i === 0 || test(values[i - 1], v))
});
var gate = (symbol, calculate2, identity = false) => ({ group: "logic", symbol, kind: "boolean", calculate: calculate2, identity });
var every = (values) => values.every(Boolean);
var any = (values) => values.some(Boolean);
var odd = (values) => values.reduce((a, b) => a !== b);
var operators = {
  sum: arithmetic("+", (a, b) => a + b),
  subtract: arithmetic("−", (a, b) => a - b),
  multiply: arithmetic("×", (a, b) => a * b, 1),
  divide: arithmetic("÷", (a, b) => a / b, 1),
  modulo: arithmetic("%", (a, b) => a % b, 1),
  power: arithmetic("^", (a, b) => a ** b, 1),
  min: arithmetic("MIN", (a, b) => Math.min(a, b)),
  max: arithmetic("MAX", (a, b) => Math.max(a, b)),
  greater: compare(">", (a, b) => a > b),
  greaterEqual: compare("≥", (a, b) => a >= b),
  less: compare("<", (a, b) => a < b),
  lessEqual: compare("≤", (a, b) => a <= b),
  equal: compare("==", (a, b) => a === b),
  notEqual: compare("≠", (a, b) => a !== b),
  and: gate("&&", every, true),
  or: gate("||", any),
  not: { ...gate("NOT", ([value]) => !value), unary: true },
  xor: gate("XOR", odd),
  nand: gate("NAND", (values) => !every(values), true),
  nor: gate("NOR", (values) => !any(values)),
  xnor: gate("XNOR", (values) => !odd(values))
};
function calculate(role, values) {
  const op = operators[role];
  const inputs = values.map((value) => op.group === "logic" ? value === "true" : Number(value));
  if ((role === "divide" || role === "modulo") && inputs.slice(1).includes(0)) return { error: "zeroDivisor" };
  const result = op.calculate(inputs);
  if (op.kind === "boolean") return { text: String(result) };
  if (!Number.isFinite(result)) return { error: "badOption" };
  return { text: String(Number(result.toPrecision(15))) };
}

// lib/tools.js
var text = (key, label, initial = "", multiline = false) => ({ key, label, initial, multiline, kind: "text" });
var number = (key, label, initial, min, max, step = 1) => ({ key, label, initial: String(initial), min, max, step, kind: "number" });
var choice = (key, label, choices) => ({ key, label, choices, initial: choices[0] });
var body = text("text", "input", "", "area");
var index = number("row", "pickRow", 1, 1, 16e3);
var bool = (key, label, initial = false) => ({ key, label, initial: String(initial), kind: "boolean", choices: ["false", "true"] });
var numeric = (key, label, initial = 0) => number(key, label, initial, -1e12, 1e12, "any");
var enumField = (key, label) => ({ key, label, kind: "enum", initial: "" });
var select = (kind, make) => ({ kind, group: "conditions", conditional: true, inputs: [
  bool("condition", "condition"),
  make("a", "ifTrue"),
  make("b", "ifFalse")
] });
function variable(kind, make) {
  const base = { kind, group: "variables", variable: true };
  return {
    ...select(kind, make),
    ...base,
    direct: { ...base, inputs: [make("a", "value")] }
  };
}
var readers = new Map(["text", "number", "boolean", "enum"].map((kind) => [kind, { kind, reader: true, inputs: [] }]));
var layouts = /* @__PURE__ */ new Map();
function operation(role, count) {
  const op = operators[role];
  count = op.unary ? 1 : Math.max(2, Math.min(OPERANDS.length, count));
  const id = role + ":" + count;
  if (!layouts.has(id)) {
    const inputs = Array.from(OPERANDS.slice(0, count), (key, i) => {
      const f = op.group === "logic" ? bool(key, "input", i >= 2 && op.identity) : numeric(key, "input", i ? op.identity : 0);
      return { ...f, letter: key.toUpperCase() };
    });
    layouts.set(id, { group: op.group, kind: op.kind, symbol: op.symbol, variadic: !op.unary, inputs });
  }
  return layouts.get(id);
}
var tools = {
  ...Object.fromEntries(Object.keys(operators).map((role) => [role, operation(role, 2)])),
  varText: variable("text", text),
  varNumber: variable("number", numeric),
  varBoolean: variable("boolean", bool),
  varEnum: variable("enum", enumField),
  ifText: select("text", text),
  ifNumber: select("number", numeric),
  ifBoolean: select("boolean", bool),
  ifEnum: select("enum", enumField),
  toNumber: { kind: "number", auto: true, inputs: [text("text", "input")] },
  textBoolean: { kind: "boolean", auto: true, inputs: [text("text", "input")] },
  numberBoolean: { kind: "boolean", auto: true, inputs: [numeric("value", "value")] },
  booleanNumber: { kind: "number", auto: true, inputs: [bool("value", "value")] },
  numberText: { kind: "text", auto: true, inputs: [numeric("value", "value")] },
  booleanText: { kind: "text", auto: true, inputs: [bool("value", "value")] },
  list: { kind: "text", group: "dataTools", inputs: [{ ...body, label: "onePerLine" }, index] },
  table: { kind: "text", group: "dataTools", inputs: [{ ...body, label: "csvText" }, number("column", "pickColumn", 1, 1, 16e3), index] },
  pickJson: { kind: "text", group: "dataTools", inputs: [{ ...body, label: "jsonText" }, text("path", "jsonPath")] },
  replaceText: { kind: "text", group: "processors", inputs: [body, text("find", "findText"), text("sub", "replaceWith")] },
  branch: { kind: "text", group: "dataTools", inputs: [text("a", "inputA"), text("b", "inputB"), choice("take", "branchPick", ["a", "b"])] },
  document: { kind: "text", group: "processors", inputs: [{ ...body, label: "document", multiline: "long" }] },
  writeText: { kind: "text", group: "processors", run: "llm", inputs: [body, text("instruction", "instruction", "", "area")] },
  resize: { kind: "image", group: "localMedia", run: "local", media: "image", inputs: [
    number("width", "widthPx", 1024, 1, 4096),
    number("height", "heightPx", 1024, 1, 4096),
    choice("fit", "sizing", ["cover", "contain", "stretch"])
  ] },
  collage: { kind: "image", group: "localMedia", run: "local", media: "image", max: 9, min: 2, inputs: [
    number("columns", "columns", 2, 1, 9),
    number("tile", "tilePx", 512, 32, 2048),
    number("gap", "gapPx", 8, 0, 128),
    choice("fit", "sizing", ["cover", "contain"])
  ] },
  compare: { kind: "image", group: "localMedia", run: "local", media: "image", max: 2, min: 2, inputs: [choice("take", "forward", ["a", "b"])] },
  still: { kind: "image", group: "localMedia", run: "local", media: "video", inputs: [
    number("second", "second", 0, 0, 86400, "any")
  ] },
  palette: { kind: "text", group: "localMedia", run: "local", media: "image", inputs: [number("colors", "colorCount", 5, 1, 12)] },
  trimAudio: { kind: "audio", group: "localMedia", run: "local", media: "audio", inputs: [
    number("start", "startSec", 0, 0, 86400, "any"),
    number("end", "endSec", 0, 0, 86400, "any"),
    number("volume", "volume", 100, 0, 300, "any"),
    number("fade", "fadeSec", 0, 0, 60, "any")
  ] }
};
var roles = Object.keys(tools).filter((role) => !tools[role].auto);
var conversions = Object.keys(tools).filter((role) => tools[role].auto);
function conversionRole(from, to) {
  return conversions.find((role) => tools[role].kind === to && tools[role].inputs[0].kind === from);
}
function specFor(n) {
  if (n?.role === "readVariable") return readers.get(n.kind);
  if (!n || !Object.hasOwn(tools, n.role)) return;
  const spec = tools[n.role];
  if (spec.variable && n.conditional === false) return spec.direct;
  return spec.variadic && n.params ? operation(n.role, Object.keys(n.params).length) : spec;
}
function resizeOperands(node, count) {
  const spec = specFor(node);
  if (!spec?.variadic || !Number.isInteger(count) || count < 2 || count > OPERANDS.length) throw new RangeError("Invalid input count");
  return Object.fromEntries(operation(node.role, count).inputs.map((f) => [f.key, node.params[f.key] ?? f.initial]));
}
var parameters = (spec) => Object.fromEntries(spec.inputs.map((f) => [f.key, f.initial]));
var executes = (node) => node?.role === "generate" || !!specFor(node)?.run;
function activeInput(node, port, condition = node.params?.condition) {
  if (node.role === "branch") return port === node.params.take;
  if (specFor(node)?.conditional && (port === "a" || port === "b")) return port === (condition === "true" ? "a" : "b");
  return true;
}
var wired = (field) => !!field.kind;
var toolInput = (spec, kind, port) => spec.media && spec.media === kind && port === kind ? { local: true, allowUrl: false, max: spec.max || 1 } : spec.inputs.some((f) => wired(f) && f.kind === kind && f.key === port) ? { max: 1 } : null;
var firstPort = (spec, kind) => spec.media && spec.media === kind ? kind : spec.inputs.find((f) => wired(f) && f.kind === kind)?.key;
var multiple = (node) => node.role === "list" || node.role === "table";
var expansionLimit = 32;
function validValue(field, value) {
  if (typeof value !== "string" || value.length > 16e3) return false;
  if (field.choices) return field.choices.includes(value);
  if (field.min === void 0) return true;
  const n = Number(value);
  return !!value.trim() && Number.isFinite(n) && (field.step === "any" || Number.isInteger(n)) && n >= field.min && n <= field.max;
}
function rowsOf(value) {
  const input = value.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const first = input.split("\n", 1)[0].replace(/"(?:[^"]|"")*"/g, "");
  const sep = first.includes("	") ? "	" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const rows2 = [];
  let row = [], cell = "", quoted = false, closed = false;
  for (let i = 0; i <= input.length; i++) {
    const c = input[i] ?? "\n";
    if (quoted) {
      if (c !== '"') cell += c;
      else if (input[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === sep || c === "\n") {
      row.push(cell);
      cell = "";
      closed = false;
      if (c === "\n") {
        if (row.some((s) => s.trim())) rows2.push(row);
        row = [];
      }
    } else if (!closed && !cell && c === '"') quoted = true;
    else if (closed && c.trim()) return [];
    else if (!closed) cell += c;
  }
  return quoted ? [] : rows2;
}
function extract(input, path) {
  let value = JSON.parse(input.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ""));
  const keys = path.trim().replace(/\[(\d+)\]/g, ".$1").replace(/^\$\.?|^\./, "");
  for (const key of keys ? keys.split(".") : []) {
    if (value === null || typeof value !== "object" || !Object.hasOwn(value, key)) throw Error();
    value = value[key];
  }
  return typeof value === "string" ? value : JSON.stringify(value);
}
function transform(role, p) {
  switch (role) {
    case "numberText":
      return { text: String(Number(p.value)) };
    case "booleanText":
      return { text: p.value };
    case "varText":
    case "varNumber":
    case "varBoolean":
    case "varEnum":
      return { text: p.condition === "false" ? p.b : p.a };
    case "ifText":
    case "ifNumber":
    case "ifBoolean":
    case "ifEnum":
      return { text: p.condition === "true" ? p.a : p.b };
    case "numberBoolean":
      return { text: String(Number(p.value) !== 0) };
    case "booleanNumber":
      return { text: p.value === "true" ? "1" : "0" };
    case "textBoolean": {
      const value = p.text.trim().toLowerCase();
      if (["true", "1", "真"].includes(value)) return { text: "true" };
      if (["false", "0", "假"].includes(value)) return { text: "false" };
      return { error: "badOption" };
    }
    case "toNumber": {
      const n = Number(p.text);
      return p.text.trim() && Number.isFinite(n) ? { text: String(n) } : { error: "badOption" };
    }
    case "document":
      return { text: p.text };
    case "branch":
      return { text: p[p.take] };
    case "pickJson":
      try {
        return { text: extract(p.text, p.path) };
      } catch {
        return { error: "badJsonPath" };
      }
    case "replaceText": {
      if (!p.find) return { text: p.text };
      const parts = p.text.split(p.find);
      return p.text.length + (parts.length - 1) * (p.sub.length - p.find.length) > 16e3 ? { error: "tooLarge" } : { text: parts.join(p.sub) };
    }
    case "table":
    case "list": {
      let items, headers;
      if (role === "table") {
        const rows2 = rowsOf(p.text);
        headers = rows2.shift() || [];
        if (headers.length < Number(p.column) || !rows2.length) return { headers, error: "badTable" };
        items = rows2.map((row) => row[Number(p.column) - 1] ?? "");
      } else items = p.text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const selected = items[Number(p.row) - 1];
      return { items, headers, ...selected === void 0 ? { error: "rowMissing" } : { text: selected } };
    }
    default:
      return {};
  }
}
function evaluateTool(node, read) {
  const spec = specFor(node);
  const values = {};
  const invalid = [];
  if (spec.reader) return { text: read("variable", ""), values, invalid };
  for (const f of spec.inputs) {
    const v = read(f.key, node.params[f.key]);
    if (activeInput(node, f.key, values.condition) && !validValue(f, v)) invalid.push(f.key);
    values[f.key] = v;
  }
  const result = invalid.length ? { error: "badOption" } : spec.run ? { text: node.results[0]?.text || "" } : spec.symbol ? calculate(node.role, Object.values(values)) : transform(node.role, values);
  if (result.text?.length > 16e3) result.error = "tooLarge";
  if (result.error) result.text = "";
  return { text: "", ...result, values, invalid };
}

// lib/fields.js
var portOf = (edge) => edge.port || edge.kind;
var combining = (node) => node?.role === "join" || node?.role === "format";
var parameter = (port) => ["size", "aspect", "tier", "quality", "imageMode", "negative"].includes(port) || port.startsWith("option:");
var partKey = (index2) => "part:" + index2;
var MAX_PARTS = 32;
function fieldList(model, node) {
  const fields = [];
  if (!model?.unavailable && model) {
    if (model.aspects?.length) {
      fields.push({ port: "aspect", type: "string", choices: model.aspects });
      if (model.tiers?.length) fields.push({ port: "tier", type: "string", choices: model.tiers });
    } else if (model.sizes?.length || model.customSize) fields.push({
      port: "size",
      type: "size",
      choices: model.sizes,
      custom: model.customSize
    });
    if (model.quality?.length) fields.push({ port: "quality", type: "string", choices: model.quality });
    if (model.inputs.image?.modes) fields.push({ port: "imageMode", type: "string", choices: Object.keys(model.inputs.image.modes) });
    if (model.negative && !node.presetId) fields.push({ port: "negative", type: "string" });
    for (const [key, field] of Object.entries(model.options || {})) fields.push({
      ...field,
      type: String(field.type || "string").toLowerCase(),
      port: "option:" + key,
      key
    });
  }
  return fields.map((f) => ({ ...f, kind: fieldKind(f), multiline: isNegative(f) }));
}
function fieldKind(field) {
  if (["boolean", "bool"].includes(field.type)) return "boolean";
  if (field.type === "enum" || field.type === "size" || field.choices?.length && !field.custom) return "enum";
  if (["number", "int", "float", "integer", "double"].includes(field.type)) return "number";
  return "text";
}
function isNegative(field) {
  return fieldKind(field) === "text" && [field.port, field.key, field.label, field.labelZh].some((name) => typeof name === "string" && /^(?:negative(?:prompts?|text)?|negprompt|反向提示词|负面提示词|负向提示词|负面描述|反向描述|负提示词)$/i.test(
    name.replace(/^.*[.:/]/, "").replace(/[\s_-]/g, "")
  ));
}
function enumBinding(model, port) {
  const { kind, providerId, model: id } = model;
  return { kind, providerId, model: id, port };
}
function sameBinding(a, b) {
  return !!a && !!b && a.kind === b.kind && a.providerId === b.providerId && a.model === b.model && a.port === b.port;
}
function enumEntries(catalog) {
  return catalog.models.flatMap((model) => fieldList(model, {}).filter((f) => f.kind === "enum").map((field) => ({ model, field, binding: enumBinding(model, field.port) })));
}
function enumPatch(entry, initial) {
  const field = entry?.field;
  const value = String(field && parseField(field, initial ?? "") !== void 0 ? initial : field?.choices?.[0] ?? "");
  return { binding: entry?.binding || null, value };
}
function fieldValue(node, field) {
  return field.key !== void 0 ? node.options[field.key] ?? "" : node[field.port] ?? "";
}
function fieldPatch(node, field, value) {
  if (field.key === void 0) return { [field.port]: value };
  const options = { ...node.options };
  if (value === "") delete options[field.key];
  else options[field.key] = value;
  return { options };
}
function parseField(field, value) {
  const { type, choices } = field;
  const raw = String(value);
  const str = raw.trim();
  if (!str || raw.length > (field.maxLength ?? 16e3)) return void 0;
  if (type === "enum" && !choices?.length) return void 0;
  if (["boolean", "bool"].includes(type)) {
    if (["1", "true"].includes(str.toLowerCase())) return true;
    if (["0", "false"].includes(str.toLowerCase())) return false;
    return void 0;
  }
  if (choices?.length) {
    const match = choices.find((v) => String(v) === str);
    if (match !== void 0 || !field.custom) return match;
  }
  if (type === "size") return /^[1-9]\d{0,3}[x:][1-9]\d{0,3}$/.test(str) ? str : void 0;
  if (["number", "int", "float", "integer", "double"].includes(type)) {
    const n = Number(str);
    if (!Number.isFinite(n) || n < field.min || n > field.max || (type === "int" || type === "integer" || field.integer) && !Number.isInteger(n)) return void 0;
    return n;
  }
  if (["json", "array", "object"].includes(type)) {
    try {
      const parsed = JSON.parse(str);
      if (type === "array" && !Array.isArray(parsed)) return void 0;
      if (type === "object" && (!parsed || typeof parsed !== "object" || Array.isArray(parsed))) return void 0;
    } catch {
      return void 0;
    }
  }
  return raw;
}
function wireAt(index2, id, port) {
  return index2.incoming.get(id)?.find((edge) => portOf(edge) === port);
}
function textAt(index2, id, port, fallback) {
  const edge = wireAt(index2, id, port);
  return edge ? textOutput(index2, edge.from, edge.out) : fallback;
}
function toolValue(index2, node) {
  if (!index2.tools.has(node.id)) {
    const value = evaluateTool(node, (key, fallback) => textAt(index2, node.id, key, fallback));
    index2.tools.set(node.id, value);
  }
  return index2.tools.get(node.id);
}
function textOutput(index2, id, out) {
  if (index2.runtime) return textOutput(index2.runtime, out ? index2.plan.outputs.get(id + "/" + out) ?? id : id);
  const node = index2.nodes.get(id);
  if (!node) return "";
  if (specFor(node)) return toolValue(index2, node).text;
  if (node.kind !== "text") return "";
  if (!combining(node)) return node.prompt;
  if (index2.text.has(id)) return index2.text.get(id);
  const parts = node.parts.map((part, i) => textAt(index2, id, partKey(i), part));
  let result = "";
  if (node.role === "join") result = parts.filter(Boolean).join(node.separator).slice(0, 16001);
  else {
    let cursor = 0;
    for (const match of node.prompt.matchAll(/\{([1-9]\d?)\}/g)) {
      result += node.prompt.slice(cursor, match.index) + (parts[Number(match[1]) - 1] ?? match[0]);
      cursor = match.index + match[0].length;
      if (result.length > 16e3) break;
    }
    result = (result + node.prompt.slice(cursor)).slice(0, 16001);
  }
  index2.text.set(id, result);
  return result;
}
function resolvedFields(node, index2) {
  const result = { options: {}, size: "", aspect: "", tier: "", quality: "", negative: "", imageMode: "" };
  const errors = [];
  for (const field of index2.fields.get(node.id) || []) {
    const raw = textAt(index2, node.id, field.port, fieldValue(node, field));
    if (raw === "" && !wireAt(index2, node.id, field.port)) continue;
    const value = parseField(field, raw);
    if (value === void 0) {
      errors.push(field.port);
      continue;
    }
    if (field.key !== void 0) result.options[field.key] = value;
    else result[field.port] = value;
  }
  return errors.length ? { ...result, bad: errors[0], errors } : result;
}

// lib/variables.js
var variableRole = { text: "varText", number: "varNumber", boolean: "varBoolean", enum: "varEnum" };
var isVariable = (node) => !!specFor(node)?.variable;
var isReader = (node) => node?.role === "readVariable";
var reference = (edge) => edge.port === "variable";
function definition(index2, reader) {
  const link = index2.incoming.get(reader.id)?.find(reference);
  return link && index2.nodes.get(link.from);
}
function canRead(variable2, target) {
  return isVariable(variable2) && variable2.kind === target.kind && (target.kind !== "enum" || sameBinding(variable2.binding, target.binding));
}
var nameKey = (title) => title.trim().normalize("NFKC").toLowerCase();
function freeName(nodes, base) {
  const names = new Set(nodes.filter(isVariable).map((node) => nameKey(node.title)));
  const stem = base.trim().slice(0, 120);
  let candidate = stem;
  for (let i = 2; names.has(nameKey(candidate)); i++) {
    const suffix = " " + i;
    candidate = stem.slice(0, 120 - suffix.length) + suffix;
  }
  return candidate;
}
function nameCopies(existing, fragment) {
  const all = [...existing], titles = /* @__PURE__ */ new Map();
  const nodes = fragment.nodes.map((n) => {
    if (!isVariable(n)) return n;
    const copy = { ...n, title: freeName(all, n.title) };
    all.push(copy);
    titles.set(n.id, copy.title);
    return copy;
  });
  const readers2 = new Map(fragment.edges.filter(reference).map((e) => [e.to, titles.get(e.from)]));
  return { ...fragment, nodes: nodes.map((n) => readers2.get(n.id) ? { ...n, title: readers2.get(n.id) } : n) };
}

// lib/flows.js
var MAX_PORTS = 64;
var MAX_FLOWS = 64;
var MAX_EXPANDED = 2e3;
var scopeKey = Symbol("workspace");
var boundary = (n) => n?.role === "start" || n?.role === "return";
var isCall = (n) => n?.role === "call";
var flowNode = (n) => boundary(n) || isCall(n);
var startOf = (flow) => flow?.nodes.find((n) => n.role === "start");
var returnOf = (flow) => flow?.nodes.find((n) => n.role === "return");
var needsPlan = (board) => board.nodes.some((n) => flowNode(n) || n.globalId);
var flowMap = (board) => new Map((board.flows || []).map((flow) => [flow.id, flow]));
function ports(node, side, flows) {
  if (boundary(node)) return node.role === "start" === (side === "out") ? node.ports : [];
  if (!isCall(node)) return [];
  const flow = flows?.get(node.flowId);
  return (side === "in" ? startOf(flow) : returnOf(flow))?.ports || [];
}
var portFor = (node, side, key, flows) => ports(node, side, flows).find((p) => p.id === key);
function sourceNode(index2, id, out) {
  const node = index2.nodes.get(id);
  if (!flowNode(node)) return node;
  const port = portFor(node, "out", out, index2.flows);
  return port && { ...port, id };
}
var endpoint = (id, key) => id + "/" + key;
function incomingSource(index2, edge) {
  const id = edge.out && index2.plan?.outputs.get(endpoint(edge.from, edge.out));
  return id ? index2.runtime.nodes.get(id) : index2.nodes.get(edge.from);
}
function sheet(project, id) {
  const flow = id && project.flows?.find((f) => f.id === id);
  return flow ? { ...flow, flows: project.flows, [scopeKey]: project } : project;
}
function replaceSheet(project, id, board) {
  if (!id) return board;
  const { nodes, edges, frames, view } = board;
  return { ...project, flows: project.flows.map((f) => f.id === id ? { ...f, nodes, edges, frames, view } : f) };
}
function flowError(code) {
  throw Object.assign(new Error(code), { code, status: 400 });
}
function dependsOn(flows, source, target) {
  const seen = /* @__PURE__ */ new Set([source]);
  for (const id of seen) {
    if (id === target) return true;
    for (const n of flows.get(id)?.nodes || []) if (isCall(n)) seen.add(n.flowId);
  }
  return false;
}
function expandGraph(board, globalIndex) {
  const flows = flowMap(board);
  const nodes = [], edges = [], owners = /* @__PURE__ */ new Map(), outputs = /* @__PURE__ */ new Map(), instances = /* @__PURE__ */ new Map();
  const globalIds = /* @__PURE__ */ new Set(), globalReads = /* @__PURE__ */ new Map();
  const root = board[scopeKey];
  let size = 0;
  function limit(n = 1) {
    size += n;
    if (size > MAX_EXPANDED) flowError("flowLimit");
  }
  function constant(id, port, value, owner, issue) {
    limit();
    const { kind, binding } = port;
    const role = variableRole[kind];
    nodes.push({
      id,
      kind,
      binding,
      role: role || "source",
      title: port.name || "",
      prompt: "",
      ...role ? { conditional: false, params: { a: String(value ?? "") } } : { url: "", asset: "" },
      ...issue && { flowIssue: issue }
    });
    owners.set(id, owner);
    return id;
  }
  function globalSource(node) {
    if (!root) return node.globalId;
    const id = "@" + node.globalId;
    if (!globalIds.has(id)) {
      globalIds.add(id);
      const value = globalIndex?.tools.get(node.globalId)?.text;
      const problem = globalIndex?.issues.get(node.globalId) || (globalIndex?.pending.has(node.globalId) ? "pendingCondition" : void 0);
      constant(id, node, value, node.id, problem);
    }
    return id;
  }
  function instantiate(layer, prefix = "", owner, ancestors = [], parent, call, cache) {
    limit(layer.nodes.length);
    const local = new Map(layer.nodes.map((n) => [n.id, n]));
    const wires = new Map(layer.edges.map((e) => [endpoint(e.to, portOf(e)), e]));
    const children = /* @__PURE__ */ new Map(), resolved = /* @__PURE__ */ new Map(), busy = /* @__PURE__ */ new Set();
    function origin(edge) {
      return edge.out ? resolve(edge.from, edge.out) : prefix + edge.from;
    }
    function resolve(id, key) {
      const name = endpoint(id, key);
      if (resolved.has(name)) return resolved.get(name);
      if (busy.has(name) || busy.size > MAX_EXPANDED) flowError("cycle");
      busy.add(name);
      const node = local.get(id), port = portFor(node, "out", key, flows);
      if (!port) flowError("badGraph");
      let result;
      if (node.role === "start") {
        const input = parent?.wires.get(endpoint(call.id, key));
        result = input ? parent.origin(input) : constant(prefix + "$" + key, port, call?.params[key] ?? port.value, owner || id);
      } else {
        const child = children.get(id);
        const source = child.wires.get(endpoint(child.end.id, key));
        result = source ? child.origin(source) : constant(prefix + id + "/$" + key, port, "", owner || id, "missingOutput");
      }
      busy.delete(name);
      resolved.set(name, result);
      if (!prefix) outputs.set(name, result);
      return result;
    }
    const context = { origin, wires, end: returnOf(layer) };
    for (const node of layer.nodes) {
      const id = prefix + node.id;
      if (isCall(node)) {
        const next2 = flows.get(node.flowId);
        if (!next2 || !startOf(next2) || !returnOf(next2)) flowError("badGraph");
        if (ancestors.includes(node.flowId)) flowError("recursiveFlow");
        if (ancestors.length >= 16) flowError("flowLimit");
        const results = cache || new Map((node.cache || []).map((c) => [c.key, c]));
        const ctx = instantiate(next2, id + "/", owner || id, [...ancestors, node.flowId], context, node, results);
        children.set(node.id, ctx);
      } else if (!boundary(node)) {
        let copy = prefix ? { ...node, id } : node;
        if (prefix && executes(node)) {
          const key = id.slice(owner.length + 1);
          const item = cache.get(key);
          copy = { ...copy, results: item?.kind === node.kind ? item.results : [], dirty: item?.kind !== node.kind || item.dirty };
          instances.set(id, { owner, key });
        }
        if (node.globalId) {
          globalReads.set(id, node.globalId);
          const { globalId, ...reader } = copy;
          copy = reader;
        }
        nodes.push(copy);
        owners.set(id, owner || id);
        if (node.globalId && (root || board).nodes.some((n) => n.id === node.globalId && variableRole[n.kind] === n.role)) {
          edges.push({ id: "@" + id, from: globalSource(node), to: id, port: "variable", kind: node.kind });
        }
      }
    }
    context.link = () => {
      for (const child of children.values()) child.link();
      for (const edge of layer.edges) {
        if (flowNode(local.get(edge.to))) continue;
        const { out, ...rest } = edge;
        edges.push({ ...rest, id: prefix + edge.id, from: origin(edge), to: prefix + edge.to });
      }
      if (!prefix) for (const n of layer.nodes) {
        for (const p of ports(n, "out", flows)) resolve(n.id, p.id);
      }
    };
    return context;
  }
  instantiate(board).link();
  const next = new Map(nodes.map((n) => [n.id, []])), degree = new Map(nodes.map((n) => [n.id, 0]));
  for (const e of edges) {
    if (!next.has(e.from) || !next.has(e.to)) flowError("badGraph");
    next.get(e.from).push(e.to);
    degree.set(e.to, degree.get(e.to) + 1);
  }
  const ready = nodes.filter((n) => !degree.get(n.id)).map((n) => n.id);
  for (const id of ready) for (const to of next.get(id)) {
    degree.set(to, degree.get(to) - 1);
    if (!degree.get(to)) ready.push(to);
  }
  if (ready.length !== nodes.length) flowError("cycle");
  return { board: { nodes, edges }, owners, outputs, instances, flows, globalReads };
}

// lib/frames.js
var MAX_FRAMES = 160;
var FRAME_MIN = { width: 240, height: 110 };
var FRAME_MAX = 2e6;
var tints = ["#699bf7", "#50bfa4", "#ab88ef", "#ec9f4f", "#eb778f", "#93a2ba"];
function readFrames(raw, assert2, nodes) {
  if (raw === void 0) return [];
  assert2(Array.isArray(raw) && raw.length <= MAX_FRAMES);
  const ids = new Set(nodes.keys());
  return raw.map((frame) => {
    assert2(frame && typeof frame.id === "string" && /^[\w-]{1,100}$/.test(frame.id) && !ids.has(frame.id));
    const { id, x, y, width, height, title, note = "", color } = frame;
    assert2([x, y].every((v) => Number.isFinite(v) && Math.abs(v) < 1e8) && [width, height].every((v) => Number.isFinite(v) && v <= FRAME_MAX) && width >= FRAME_MIN.width && height >= FRAME_MIN.height && typeof title === "string" && title.length <= 120 && typeof note === "string" && note.length <= 2e3 && Number.isInteger(color) && color >= 0 && color < tints.length);
    ids.add(id);
    return { id, x, y, width, height, title, note, color };
  });
}

// lib/graph.js
var MEDIA = ["image", "audio", "video"];
var TYPES = ["text", ...MEDIA];
var SCALARS = ["text", "number", "boolean", "enum"];
var KINDS = [...SCALARS, ...MEDIA];
var INPUTS = { image: ["text", "image"], audio: ["text", "audio"], video: ["text", "image", "video"] };
var MAX_NODES = 500;
var MIN_ZOOM = 0.1;
var MAX_ZOOM = 3;
var MAX_PROMPT = 16e3;
var clamp = (n, min, max) => Math.max(min, Math.min(n, max));
var uid = () => globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
var makeCall = (flowId, point) => ({ id: uid(), kind: "flow", role: "call", flowId, ...point, prompt: "", title: "", params: {}, cache: [] });
var emptyBoard = () => ({ version: 1, nodes: [], edges: [], frames: [], view: { x: 0, y: 0, z: 1 } });
var generating = (node) => node?.role === "generate";
var sockets = (node) => generating(node) ? INPUTS[node.kind] : [];
var output = (node) => executes(node) ? node.results?.[0]?.asset || node.results?.[0]?.text : node.asset;
var findModel = (catalog, node) => catalog.models.find((item) => item.kind === node.kind && item.providerId === node.providerId && item.model === node.model);
var presetOf = (catalog, node) => catalog.presets[node.kind]?.find((p) => p.id === node.presetId);
var fixed = (preset) => !!preset && !preset.content.includes("{prompt}");
var modelPatch = (model) => ({
  providerId: model?.providerId || "",
  model: model?.model || "",
  options: {},
  size: "",
  aspect: "",
  tier: "",
  quality: "",
  imageMode: "",
  negative: ""
});
function preferredModel(catalog, kind, accepts2 = () => true) {
  const models = catalog.models.filter((m) => m.kind === kind && !m.unavailable && accepts2(m));
  const active = catalog.active?.[kind];
  return models.find((m) => m.providerId === active?.providerId && m.model === active.model) ?? models.find((m) => m.providerId === active?.providerId) ?? models[0];
}
function modelForLink(catalog, kind, source) {
  if (!source) return;
  if (source.kind === "enum") return catalog.models.find((m) => m.kind === kind && fieldList(m, {}).some((f) => f.kind === "enum" && sameBinding(source.binding, enumBinding(m, f.port))));
  if (!TYPES.includes(source.kind)) return;
  return preferredModel(catalog, kind, (m) => !sourceIssue(source, m.inputs[source.kind]));
}
var initialPreset = (kind, model) => kind === "image" ? "" : model?.presetId || "";
function createNode(kind, role, position, catalog) {
  const base = { id: uid(), kind, role, ...position, title: "", prompt: "" };
  const spec = specFor(base);
  if (spec) {
    const node = { ...base, kind: spec.kind, params: parameters(spec), ...spec.run && { results: [] } };
    if (spec.variable) {
      node.conditional = kind === "enum";
      node.params.condition = "true";
      node.title = role;
    }
    if (spec.kind === "enum") bindEnum(node, enumEntries(catalog)[0]);
    return node;
  }
  if (role === "source") return { ...base, asset: "", url: "" };
  if (combining(base)) return { ...base, parts: ["", ""], separator: "\n", prompt: role === "format" ? "{1} · {2}" : "" };
  const model = preferredModel(catalog, kind);
  return { ...base, ...modelPatch(model), presetId: initialPreset(kind, model), results: [] };
}
function bindEnum(node, entry, initial) {
  const { binding, value } = enumPatch(entry, initial);
  node.binding = binding;
  if (isVariable(node)) {
    node.params.a = value;
    const next = entry?.field.choices?.find((item) => String(item) !== value);
    node.params.b = String(next ?? value);
  } else for (const f of specFor(node).inputs) if (f.kind === "enum") node.params[f.key] = value;
  return node;
}
function portKind(node, port, index2) {
  if (flowNode(node)) return portFor(node, "in", port, index2?.flows)?.kind;
  const spec = specFor(node);
  if (spec) return spec.media === port ? port : spec.inputs.find((f) => f.key === port && wired(f))?.kind;
  if (combining(node)) return "text";
  if (sockets(node).includes(port)) return port;
  return index2.fields.get(node.id)?.find((f) => f.port === port)?.kind || wireAt(index2, node.id, port)?.kind;
}
function inputFor(node, kind, catalog, port = kind, index2) {
  if (flowNode(node)) {
    const field = portFor(node, "in", port, index2?.flows);
    return field?.kind === kind ? { max: 1, local: true, allowUrl: true, binding: field.binding } : null;
  }
  const spec = specFor(node);
  if (spec) {
    const input = toolInput(spec, kind, port);
    return input && kind === "enum" ? { ...input, binding: node.binding } : input;
  }
  if (combining(node)) return kind === "text" && node.parts.some((_, i) => partKey(i) === port) ? { max: 1 } : null;
  if (generating(node) && parameter(port)) {
    const fields = index2?.fields.get(node.id) || fieldList(findModel(catalog, node), node);
    const field = fields.find((f) => f.port === port);
    if (!field || field.kind !== kind) return null;
    return kind === "enum" ? { max: 1, binding: enumBinding(node, port) } : { max: 1 };
  }
  if (port !== kind || !sockets(node).includes(kind)) return null;
  if (kind === "text" && fixed(presetOf(catalog, node))) return null;
  return findModel(catalog, node)?.inputs[kind] ?? null;
}
function remoteKind(url) {
  if (/^asset:\/\/[\w.-]{1,256}$/.test(url)) return "asset";
  if (/^mm_file:\/\/[\w.-]{1,256}$/.test(url)) return "mm_file";
  if (/^runway:\/\/[\w/.-]{1,2048}$/.test(url)) return "runway";
  try {
    const parsed = new URL(url);
    if (!parsed.username && !parsed.password && /^https?:$/.test(parsed.protocol)) return parsed.protocol.slice(0, -1);
  } catch {
  }
  return "";
}
function sourceIssue(source, input) {
  if (!input) return "unsupported";
  if (source.kind === "enum") return sameBinding(source.binding, input.binding) ? "" : "wrongEnum";
  if (SCALARS.includes(source.kind)) return "";
  if (source.url) {
    if (input.allowUrl === false && input.local) return "localOnly";
    const scheme = remoteKind(source.url.trim());
    if (scheme === "asset" && input.acceptsAssetId || scheme === "mm_file" && input.assetScheme === scheme || scheme === "runway" && input.acceptsRunwayUri) return "";
    if (!["http", "https"].includes(scheme) || input.allowUrl === false || input.httpsOnly && scheme !== "https") return "badUrl";
  } else if (executes(source) || output(source)) {
    if (!input.local) return "urlOnly";
    const ext = output(source)?.split(".").pop();
    if (ext && input.formats && !input.formats.includes(ext)) return "badReference";
  }
  return "";
}
function inspect(board, catalog) {
  if (!needsPlan(board)) {
    const index3 = inspectFlat(board, catalog);
    index3.flows = flowMap(board);
    return index3;
  }
  const globals = board[scopeKey] && board[scopeKey].nodes.some(isVariable) ? inspect(board[scopeKey], catalog) : null;
  const plan = expandGraph(board, globals);
  const runtime = inspectFlat(plan.board, catalog);
  const nodes = new Map(board.nodes.map((n) => [n.id, n]));
  const incoming = new Map(board.nodes.map((n) => [n.id, []]));
  const outgoing = new Map(board.nodes.map((n) => [n.id, []]));
  const { flows, outputs } = plan;
  const ancestors = (active) => {
    const ids = new Set(outputs.values());
    for (const id of ids) for (const edge of runtime.incoming.get(id) || [])
      if (!active || !runtime.inactive.has(edge.id)) ids.add(edge.from);
    return ids;
  };
  plan.exposed = ancestors(false);
  const live = ancestors(true);
  const index2 = { ...runtime, nodes, incoming, outgoing, flows, plan, runtime, issues: /* @__PURE__ */ new Map(), invalid: /* @__PURE__ */ new Map(), pending: new Set(runtime.pending) };
  for (const [id, code] of runtime.issues) {
    const owner = plan.owners.get(id);
    const parent = nodes.get(owner);
    if (owner && (!isCall(parent) || live.has(id) || !ports(parent, "out", flows).length)) index2.issues.set(owner, code);
  }
  for (const node of board.nodes) {
    for (const p of ports(node, "out", flows)) {
      const id = outputs.get(endpoint(node.id, p.id));
      if (runtime.pending.has(id)) index2.pending.add(node.id);
      if (runtime.issues.has(id)) index2.issues.set(node.id, runtime.issues.get(id));
    }
    if (node.role === "return" && node.ports.some((p) => !board.edges.some((e) => e.to === node.id && e.port === p.id)))
      index2.issues.set(node.id, "missingOutput");
  }
  for (const e of board.edges) {
    incoming.get(e.to).push(e);
    outgoing.get(e.from).push(e);
    const source = e.out && outputs.get(endpoint(e.from, e.out));
    const problem = runtime.invalid.get(e.id) || source && runtime.issues.get(source) || flowNode(nodes.get(e.to)) && sourceIssue(sourceNode(index2, e.from, e.out), inputFor(nodes.get(e.to), e.kind, catalog, e.port, index2));
    if (problem) index2.invalid.set(e.id, problem);
  }
  return index2;
}
function inspectFlat(board, catalog) {
  const nodes = new Map(board.nodes.map((n) => [n.id, n]));
  const incoming = new Map(board.nodes.map((n) => [n.id, []]));
  const outgoing = new Map(board.nodes.map((n) => [n.id, []]));
  const invalid = /* @__PURE__ */ new Map();
  const issues = /* @__PURE__ */ new Map();
  const index2 = {
    nodes,
    incoming,
    outgoing,
    invalid,
    issues,
    fields: /* @__PURE__ */ new Map(),
    text: /* @__PURE__ */ new Map(),
    fixed: /* @__PURE__ */ new Set(),
    enums: board.nodes.some((n) => n.kind === "enum") ? enumEntries(catalog) : [],
    tools: /* @__PURE__ */ new Map(),
    pending: /* @__PURE__ */ new Set(),
    inactive: /* @__PURE__ */ new Set()
  };
  for (const edge of board.edges) {
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  for (const edge of board.edges) {
    const node = nodes.get(edge.to);
    const value = specFor(node)?.conditional ? toolValue(index2, node).values.condition : void 0;
    if (!activeInput(node, portOf(edge), value)) index2.inactive.add(edge.id);
  }
  for (const n of board.nodes) {
    if (n.kind === "text" && executes(n) && (n.dirty || !output(n))) index2.pending.add(n.id);
  }
  for (const id of index2.pending) {
    for (const e of outgoing.get(id)) {
      if (!index2.inactive.has(e.id) && SCALARS.includes(nodes.get(e.to).kind)) index2.pending.add(e.to);
    }
  }
  const waiting = (id, port) => index2.pending.has(wireAt(index2, id, port)?.from);
  for (const node of board.nodes) {
    const spec = specFor(node);
    if (node.flowIssue) {
      issues.set(node.id, node.flowIssue);
      continue;
    }
    if (spec) {
      const data = toolValue(index2, node);
      const edges2 = incoming.get(node.id);
      let count = 0;
      let issue2 = "";
      if (spec.reader) {
        const variable2 = definition(index2, node);
        if (!variable2 || !canRead(variable2, node)) issues.set(node.id, "missingVariable");
        continue;
      }
      if (spec.auto && !edges2.length) issue2 = "emptySource";
      if (node.kind === "enum") {
        const field = index2.enums.find((entry) => sameBinding(entry.binding, node.binding))?.field;
        if (!field) issue2 = "missingEnum";
        else if (parseField(field, data.text) === void 0) issue2 = "badOption";
      }
      if (spec.conditional && waiting(node.id, "condition")) issue2 = "pendingCondition";
      for (const e of edges2) {
        const port = portOf(e);
        const rule = inputFor(node, e.kind, catalog, port, index2);
        const problem = sourceIssue(nodes.get(e.from), rule) || (MEDIA.includes(e.kind) && ++count > rule.max ? "badCount" : data.invalid.includes(port) && !waiting(node.id, port) ? "badOption" : "");
        if (problem) {
          invalid.set(e.id, problem);
          if (!index2.inactive.has(e.id)) issue2 ||= problem;
        }
      }
      if (spec.media && count < (spec.min || 1)) issue2 ||= spec.min === 2 ? "twoImages" : "localOnly";
      if (spec.run === "llm" && catalog.ai === false) issue2 ||= "noAI";
      if (data.error && (data.invalid.length ? data.invalid.some((p) => !waiting(node.id, p)) : !edges2.some((e) => index2.pending.has(e.from)))) issue2 ||= data.error;
      if (issue2) issues.set(node.id, issue2);
      continue;
    }
    if (combining(node)) {
      for (const e of incoming.get(node.id)) if (e.kind !== "text") {
        invalid.set(e.id, "wrongType");
        issues.set(node.id, "wrongType");
      }
      if (textOutput(index2, node.id).length > MAX_PROMPT) issues.set(node.id, "tooLarge");
      continue;
    }
    if (!generating(node)) continue;
    const model = findModel(catalog, node);
    if (fixed(presetOf(catalog, node))) index2.fixed.add(node.id);
    index2.fields.set(node.id, fieldList(model, node));
    const edges = incoming.get(node.id);
    const counts = {};
    let issue = "";
    if (!model || model.unavailable) issue = "modelMissing";
    else if (node.presetId && !presetOf(catalog, node)) issue = "presetMissing";
    for (const edge of edges) {
      const port = portOf(edge);
      const input = inputFor(node, edge.kind, catalog, port, index2);
      const count = counts[port] = (counts[port] || 0) + 1;
      const problem = sourceIssue(nodes.get(edge.from), input) || (count > input.max ? "badCount" : "");
      if (problem) {
        invalid.set(edge.id, problem);
        issue ||= problem;
      }
    }
    const fields = resolvedFields(node, index2);
    for (const port of fields.errors || []) {
      if (waiting(node.id, port)) continue;
      const wire = wireAt(index2, node.id, port);
      if (wire && !invalid.has(wire.id)) invalid.set(wire.id, "badOption");
      issue ||= "badOption";
    }
    const images = counts.image || 0;
    const imageInput = model?.inputs.image;
    const video = model?.inputs.video;
    let imageProblem = "";
    if (images && imageInput) {
      const { modes, exact } = imageInput;
      if (exact && images !== exact) issue ||= "badCount";
      if (modes) {
        const mode = fields.imageMode || (counts.video && modes.reference && video?.imageModes?.includes("reference") ? "reference" : images === 1 ? "first_frame" : modes.reference ? "reference" : "first_last_frames");
        if (!modes[mode] || counts.video && !video?.imageModes?.includes(mode)) imageProblem = "badMode";
        else if (images > modes[mode]) imageProblem = "badCount";
        else if (mode !== "reference" && images < modes[mode]) issue ||= "badCount";
      }
    }
    if (counts.video && video?.requiredImages && images !== video.requiredImages) {
      if (images < video.requiredImages) issue ||= "badCount";
      else imageProblem = "badCount";
    }
    if (imageProblem) {
      for (const edge of edges) {
        if (edge.kind === "image" || edge.kind === "video") invalid.set(edge.id, invalid.get(edge.id) || imageProblem);
      }
      issue ||= imageProblem;
    }
    if (!issue && !model?.canGenerate && !images && !counts.audio && !counts.video) issue = "referenceRequired";
    if (issue) issues.set(node.id, issue);
  }
  for (const node of board.nodes) if (isReader(node) || node.flowIssue) {
    const variable2 = definition(index2, node);
    const issue = issues.get(node.id) || issues.get(variable2?.id);
    if (!issue) continue;
    issues.set(node.id, issue);
    for (const edge of outgoing.get(node.id)) {
      invalid.set(edge.id, issue);
      if (!index2.inactive.has(edge.id)) issues.set(edge.to, issue);
    }
  }
  return index2;
}
function descendants(outgoing, ids, skip = () => false) {
  const seen = new Set(ids);
  for (const id of seen) for (const edge of outgoing.get(id) || []) if (!skip(edge)) seen.add(edge.to);
  return seen;
}
function conversionFor(index2, from, to, kind, out) {
  const source = sourceNode(index2, from, out), target = index2.nodes.get(to);
  if (!source || !target || specFor(target)?.auto) return;
  const role = conversionRole(source.kind, kind);
  if (!role) return;
  if (source.kind === "text" && !index2.pending.has(from)) {
    const probe = { role, params: { text: textOutput(index2, from, out) } };
    if (evaluateTool(probe, (_, value) => value).error) return;
  }
  return role;
}
function connectionIssue(index2, catalog, from, to, kind, port = kind, convert = false, out) {
  const source = sourceNode(index2, from, out);
  const target = index2.nodes.get(to);
  if (!source || !target || source.kind !== kind && !(convert && conversionFor(index2, from, to, kind, out))) return "wrongType";
  const wanted = portKind(target, port, index2);
  if (wanted && wanted !== kind) return "wrongType";
  const input = inputFor(target, kind, catalog, port, index2);
  const problem = sourceIssue(source, input);
  if (problem) return problem;
  const siblings = index2.incoming.get(to).filter((e) => portOf(e) === port);
  if (siblings.some((e) => e.from === from && e.out === out)) return "duplicateLink";
  if (siblings.length >= input.max) return "badCount";
  if (descendants(index2.outgoing, [to]).has(from)) return "cycle";
  return "";
}
function requestFor(node, index2) {
  if (index2.runtime) return requestFor(node, index2.runtime);
  if (node.role === "writeText") {
    const { text: text2, instruction } = toolValue(index2, node).values;
    return { kind: "text", prompt: text2, instruction };
  }
  const references = [];
  for (const edge of index2.incoming.get(node.id)) {
    const source = index2.nodes.get(edge.from);
    if (MEDIA.includes(edge.kind)) references.push({ kind: edge.kind, asset: output(source) || "", url: source.url?.trim() || "" });
  }
  const { kind, providerId, model, presetId } = node;
  const fields = resolvedFields(node, index2);
  return {
    kind,
    providerId,
    model,
    presetId,
    ...fields,
    imageMode: references.some((r) => r.kind === "image") ? fields.imageMode : "",
    prompt: index2.fixed.has(node.id) ? "" : textAt(index2, node.id, "text", node.prompt),
    references
  };
}
function planRun(board, catalog, targets) {
  const index2 = inspect(board, catalog);
  if (index2.plan) {
    const expanded = [];
    for (const id of targets) {
      const node = index2.nodes.get(id);
      if (isCall(node)) {
        const results = ports(node, "out", index2.flows);
        if (results.length) for (const port of results) expanded.push(index2.plan.outputs.get(endpoint(id, port.id)));
        else for (const [item, owner] of index2.plan.owners) if (owner === id && executes(index2.runtime.nodes.get(item))) expanded.push(item);
      } else if (node?.role === "return") {
        if (index2.issues.has(id)) throw Object.assign(new Error("missingOutput"), { code: "missingOutput", node: id });
        for (const edge of index2.incoming.get(id)) expanded.push(edge.out ? index2.plan.outputs.get(endpoint(edge.from, edge.out)) : edge.from);
      } else expanded.push(id);
    }
    return planRun(index2.plan.board, catalog, expanded);
  }
  const requested = new Set(targets);
  const seen = /* @__PURE__ */ new Set();
  const order = [];
  function visit(id) {
    if (seen.has(id)) return;
    seen.add(id);
    const node = index2.nodes.get(id);
    function fail(code) {
      throw Object.assign(new Error(code), { code, node: id });
    }
    if (!node) fail("badGraph");
    if (index2.issues.has(id)) fail(index2.issues.get(id));
    const spec = specFor(node);
    if (spec || combining(node)) {
      if (spec?.run && !requested.has(id) && output(node) && !node.dirty) return;
      if (!spec?.run && !index2.pending.has(id) && !textOutput(index2, id).trim()) fail("emptySource");
      if (node.role === "writeText" && !index2.incoming.get(id).length && !node.params.text.trim() && !node.params.instruction.trim()) fail("emptyPrompt");
      for (const edge of index2.incoming.get(id)) if (!index2.inactive.has(edge.id)) visit(edge.from);
      if (spec?.run) order.push(id);
      return;
    }
    if (!generating(node)) {
      if (node.kind === "text" ? !node.prompt.trim() : !node.asset && !node.url.trim()) fail("emptySource");
      return;
    }
    if (!requested.has(id) && output(node) && !node.dirty) return;
    const prompt = requestFor(node, index2).prompt;
    if (!prompt.trim() && !fixed(presetOf(catalog, node)) && !index2.pending.has(wireAt(index2, id, "text")?.from)) fail("emptyPrompt");
    if (prompt.length > MAX_PROMPT) fail("tooLarge");
    for (const edge of index2.incoming.get(id)) visit(edge.from);
    order.push(id);
  }
  for (const id of requested) visit(id);
  return order;
}
function assert(ok) {
  if (!ok) throw Object.assign(new Error("badGraph"), { code: "badGraph", status: 400 });
}
var bounded = (value, limit) => typeof value === "string" && value.length <= limit;
var identifier = (value) => bounded(value, 100) && /^[\w-]+$/.test(value);
var coordinate = (n) => Number.isFinite(n) && Math.abs(n) < 1e8;
function readBinding(b) {
  assert(b === null || b && MEDIA.includes(b.kind) && bounded(b.providerId, 512) && bounded(b.model, 512) && bounded(b.port, 530) && parameter(b.port));
  return b && enumBinding(b, b.port);
}
function readPorts(list) {
  assert(Array.isArray(list) && list.length <= MAX_PORTS);
  const ids = /* @__PURE__ */ new Set(), names = /* @__PURE__ */ new Set();
  return list.map((p) => {
    assert(p && identifier(p.id) && p.id.startsWith("p_") && !ids.has(p.id) && KINDS.includes(p.kind) && bounded(p.name, 80) && p.name.trim() && !names.has(nameKey(p.name)) && bounded(p.value, MAX_PROMPT));
    ids.add(p.id);
    names.add(nameKey(p.name));
    const { id, name, kind, value } = p;
    assert(kind !== "boolean" || value === "true" || value === "false");
    const binding = kind === "enum" && readBinding(p.binding);
    assert(kind !== "enum" || binding);
    return { id, name, kind, value, ...binding && { binding } };
  });
}
function readBoard(raw) {
  if (raw?.[scopeKey]) {
    const doc = readBoard(replaceSheet(raw[scopeKey], raw.id, raw));
    return sheet(doc, raw.id);
  }
  const list = raw?.flows ?? [];
  assert(Array.isArray(list) && list.length <= MAX_FLOWS);
  const flows = /* @__PURE__ */ new Map(), names = /* @__PURE__ */ new Set();
  for (const f of list) {
    assert(f && identifier(f.id) && !flows.has(f.id) && bounded(f.title, 120) && f.title.trim() && !names.has(nameKey(f.title)) && Array.isArray(f.nodes) && f.nodes.length <= MAX_NODES);
    const terminals = f.nodes.filter(boundary);
    assert(terminals.length === 2 && startOf(f) && returnOf(f));
    flows.set(f.id, { nodes: terminals.map((n) => ({ role: n.role, ports: readPorts(n.ports) })) });
    names.add(nameKey(f.title));
  }
  const project = readLayer(raw, flows, false);
  if (!list.length) return project;
  project.flows = list.map((f) => ({ ...readLayer(f, flows, true), id: f.id, title: f.title }));
  const all = flowMap(project);
  const globals = new Map(project.nodes.filter(isVariable).map((n) => [n.id, n]));
  for (const f of project.flows) {
    for (const n of f.nodes) {
      if (n.globalId && globals.has(n.globalId)) assert(canRead(globals.get(n.globalId), n));
      if (isCall(n) && dependsOn(all, n.flowId, f.id)) flowError("recursiveFlow");
    }
    expandGraph(sheet(project, f.id));
  }
  if (needsPlan(project)) expandGraph(project);
  return project;
}
function readLayer(raw, flows, local) {
  assert(raw?.version === 1 && Array.isArray(raw.nodes) && raw.nodes.length <= MAX_NODES && Array.isArray(raw.edges) && raw.edges.length <= 3e3);
  const { view } = raw;
  assert(view && coordinate(view.x) && coordinate(view.y) && Number.isFinite(view.z) && view.z >= MIN_ZOOM && view.z <= MAX_ZOOM);
  const map = /* @__PURE__ */ new Map();
  const names = /* @__PURE__ */ new Set();
  function resultsOf(node) {
    assert(Array.isArray(node.results) && node.results.length <= 12);
    return node.results.map((r) => {
      assert(r && Number.isSafeInteger(r.time) && bounded(r.model, 512));
      if (node.kind === "text") {
        assert(bounded(r.text, MAX_PROMPT));
        return { text: r.text, time: r.time, model: r.model };
      }
      assert(bounded(r.asset, 140));
      return { asset: r.asset, time: r.time, model: r.model };
    });
  }
  const nodes = raw.nodes.map((node) => {
    if (flowNode(node)) {
      const { id: id2, role: role2, kind: kind2, x: x2, y: y2, title: title2, flowId } = node;
      assert(identifier(id2) && !map.has(id2) && kind2 === "flow" && coordinate(x2) && coordinate(y2) && bounded(title2, 120));
      const base2 = { id: id2, kind: kind2, role: role2, x: x2, y: y2, title: title2, prompt: "" };
      map.set(id2, base2);
      if (boundary(node)) {
        assert(local);
        return Object.assign(base2, { ports: readPorts(node.ports) });
      }
      assert(flows.has(flowId) && node.params && typeof node.params === "object" && !Array.isArray(node.params));
      const params = {};
      for (const port of startOf(flows.get(flowId)).ports) {
        if (!Object.hasOwn(node.params, port.id)) continue;
        const v = node.params[port.id];
        assert(bounded(v, MAX_PROMPT) && (port.kind !== "boolean" || v === "true" || v === "false"));
        params[port.id] = v;
      }
      const saved = node.cache ?? [];
      assert(Array.isArray(saved) && saved.length <= 2e3);
      const cache = saved.map((entry) => {
        assert(entry && bounded(entry.key, 1800) && entry.key.split("/").every(identifier) && TYPES.includes(entry.kind));
        return { key: entry.key, kind: entry.kind, results: resultsOf(entry), dirty: !!entry.dirty };
      });
      return Object.assign(base2, { flowId, params, cache });
    }
    const spec = specFor(node);
    assert(node && typeof node.role === "string" && identifier(node.id) && !map.has(node.id) && KINDS.includes(node.kind) && (node.role === "source" && TYPES.includes(node.kind) || generating(node) && MEDIA.includes(node.kind) || combining(node) && node.kind === "text" || spec && spec.kind === node.kind) && coordinate(node.x) && coordinate(node.y) && bounded(node.title, 120) && bounded(node.prompt, MAX_PROMPT));
    const { id, kind, role, x, y, title, prompt } = node;
    const base = { id, kind, role, x, y, title, prompt };
    map.set(id, base);
    if (spec) {
      assert(node.params && typeof node.params === "object" && !Array.isArray(node.params));
      if (spec.symbol) {
        assert(Object.keys(node.params).length === spec.inputs.length && spec.inputs.every((f) => Object.hasOwn(node.params, f.key)));
      }
      if (spec.variable) {
        const key = nameKey(title);
        assert(key && !names.has(key) && typeof node.conditional === "boolean");
        names.add(key);
        base.conditional = node.conditional;
      }
      const full = spec.variable ? specFor({ role }) : spec;
      const params = parameters(full);
      for (const f of full.inputs) {
        const v = node.params[f.key] ?? params[f.key];
        assert(bounded(v, MAX_PROMPT) && (!f.choices || f.choices.includes(v)));
        params[f.key] = v;
      }
      if (kind === "enum") base.binding = readBinding(node.binding);
      if (spec.reader && node.globalId !== void 0) {
        assert(local && identifier(node.globalId));
        base.globalId = node.globalId;
      }
      return Object.assign(base, { params, ...spec.run && { dirty: !!node.dirty, results: resultsOf(node) } });
    }
    if (combining(node)) {
      assert(Array.isArray(node.parts) && node.parts.length >= 2 && node.parts.length <= MAX_PARTS && node.parts.every((v) => bounded(v, MAX_PROMPT)) && bounded(node.separator, 256));
      return Object.assign(base, { parts: node.parts, separator: node.separator });
    }
    if (!generating(node)) {
      assert(bounded(node.url, 8192) && bounded(node.asset, 140) && !(node.url && node.asset));
      return { ...base, url: node.url, asset: node.asset };
    }
    const { model, providerId, presetId, options, size, aspect = "", tier = "", quality, imageMode, negative = "", expanded, dirty } = node;
    assert(bounded(negative, MAX_PROMPT));
    assert([model, providerId, presetId, size, aspect, tier, quality, imageMode].every((v) => bounded(v, 512)) && options && typeof options === "object" && !Array.isArray(options) && Object.entries(options).every(([k, v]) => k.length <= 512 && !["__proto__", "prototype", "constructor"].includes(k) && (bounded(v, MAX_PROMPT) || Number.isFinite(v) || typeof v === "boolean")));
    return {
      ...base,
      model,
      providerId,
      presetId,
      options,
      size,
      aspect,
      tier,
      quality,
      imageMode,
      negative,
      expanded: !!expanded,
      dirty: !!dirty,
      results: resultsOf(node)
    };
  });
  const ids = /* @__PURE__ */ new Set();
  const pairs = /* @__PURE__ */ new Set();
  const outgoing = new Map(nodes.map((n) => [n.id, []]));
  const indegree = new Map(nodes.map((n) => [n.id, 0]));
  const edges = raw.edges.map((e) => {
    assert(e && identifier(e.id) && !ids.has(e.id) && map.has(e.from) && map.has(e.to) && KINDS.includes(e.kind) && bounded(portOf(e), 530));
    const source = map.get(e.from);
    const origin = flowNode(source) ? portFor(source, "out", e.out, flows) : !e.out && source;
    assert(origin && origin.kind === e.kind);
    const target = map.get(e.to), port = portOf(e);
    const tool = specFor(target);
    const scalar = SCALARS.includes(e.kind);
    const field = portFor(target, "in", port, flows);
    assert(flowNode(target) ? field && field.kind === e.kind && (e.kind !== "enum" || sameBinding(origin.binding, field.binding)) : isReader(target) ? !target.globalId && reference(e) && canRead(source, target) : tool ? toolInput(tool, e.kind, port) : combining(target) ? e.kind === "text" && target.parts.some((_, i) => port === partKey(i)) : generating(target) && (scalar ? port === "text" || parameter(port) : sockets(target).includes(e.kind) && port === e.kind));
    const single = scalar || flowNode(target);
    const pair = JSON.stringify([single ? null : e.from, single ? null : e.out, e.to, port]);
    assert(!pairs.has(pair));
    pairs.add(pair);
    ids.add(e.id);
    outgoing.get(e.from).push(e.to);
    indegree.set(e.to, indegree.get(e.to) + 1);
    return { id: e.id, from: e.from, to: e.to, kind: e.kind, port, ...e.out && { out: e.out } };
  });
  const ready = nodes.filter((n) => !indegree.get(n.id)).map((n) => n.id);
  for (const id of ready) for (const next of outgoing.get(id)) {
    indegree.set(next, indegree.get(next) - 1);
    if (!indegree.get(next)) ready.push(next);
  }
  assert(ready.length === nodes.length);
  const frames = readFrames(raw.frames, assert, map);
  return { version: 1, nodes, edges, frames, view: { x: view.x, y: view.y, z: view.z } };
}

// src/layout.js
var WIDTH = 298;
var COMPACT_WIDTH = 52;
var COMPACT_HEIGHT = 28;
function widthOf(node) {
  const spec = specFor(node);
  if (node.width !== void 0) return node.width;
  if (spec?.auto) return COMPACT_WIDTH;
  if (spec?.symbol) return spec.group === "logic" ? 196 : 224;
  if (flowNode(node)) return node.role === "call" ? 268 : 244;
  if (spec?.reader) return 214;
  if (spec?.conditional || spec?.variable) return 268;
  return WIDTH;
}
var PIN_Y = 64;
var ROW = 26;
var layouts2 = /* @__PURE__ */ new WeakMap();
function layoutOf(node, index2) {
  if (!index2) return measure(node);
  if (!layouts2.has(index2)) layouts2.set(index2, /* @__PURE__ */ new WeakMap());
  const cache = layouts2.get(index2);
  if (!cache.has(node)) cache.set(node, measure(node, index2));
  return cache.get(node);
}
function toolLayout(node, spec, index2) {
  const pins = /* @__PURE__ */ new Map();
  if (spec.symbol) {
    const top2 = 43, row = 34;
    spec.inputs.forEach((f, i) => pins.set(f.key, top2 + 14 + i * row));
    const out2 = top2 + 14 + (spec.inputs.length - 1) * row / 2;
    return { pins, top: top2, out: out2, fields: spec.inputs, height: top2 + row * spec.inputs.length + 4 + (index2?.issues.has(node.id) ? 34 : 0) };
  }
  const top = spec.conditional || spec.variable ? 47 : 81;
  if (spec.media) pins.set(spec.media, PIN_Y);
  let y = top + (node.kind === "enum" ? 40 : 0) + (spec.variable ? 40 : 0);
  const fields = spec.inputs.map((field) => {
    const height = field.multiline === "long" ? 210 : field.multiline ? 104 : 31;
    if (wired(field)) pins.set(field.key, y + height / 2 + (field.multiline ? 11 : 0));
    y += height + 9;
    return { ...field, height };
  });
  const previewY = y + 38;
  if (node.role === "compare") y += 189;
  else if (!spec.variable && node.kind === "text" && node.role !== "document") y += 85;
  else if (output(node) && spec.media) y += node.kind === "audio" ? 61 : 169;
  if (index2?.issues.has(node.id)) y += 37;
  const out = spec.variable ? y + 15.5 : spec.conditional ? node.kind === "text" ? previewY : y + 15.5 : PIN_Y;
  return { pins, top, out, fields, height: y + 44 };
}
function measure(node, index2) {
  const spec = specFor(node);
  if (spec?.auto) return { pins: /* @__PURE__ */ new Map([[spec.inputs[0].key, COMPACT_HEIGHT / 2]]), out: COMPACT_HEIGHT / 2, height: COMPACT_HEIGHT };
  if (flowNode(node)) {
    const inputs = ports(node, "in", index2?.flows), outputs = ports(node, "out", index2?.flows);
    const pins2 = /* @__PURE__ */ new Map(), outs = /* @__PURE__ */ new Map();
    let y = 47;
    for (const p of inputs) {
      pins2.set(p.id, y + 15);
      y += 36;
    }
    if (inputs.length && outputs.length) y += 6;
    for (const p of outputs) {
      outs.set(p.id, y + 15);
      y += 36;
    }
    if (!inputs.length && !outputs.length) y += 36;
    return { pins: pins2, outs, inputs, outputs, height: y + 7 + (index2?.issues.has(node.id) ? 36 : 0) };
  }
  if (spec?.reader) return { pins: /* @__PURE__ */ new Map(), out: 20, height: 40 };
  if (spec) return toolLayout(node, spec, index2);
  if (combining(node)) {
    return {
      pins: new Map(node.parts.map((_, i) => [partKey(i), 96 + i * 40])),
      height: 181 + node.parts.length * 40 + (node.role === "format" ? 24 : 0)
    };
  }
  if (!generating(node)) return { pins: /* @__PURE__ */ new Map(), height: node.kind === "text" ? 206 : node.asset ? node.kind === "audio" ? 182 : 290 : 258 };
  const refs = sockets(node).filter((k) => k !== "text");
  const pins = new Map(refs.map((k, i) => [k, PIN_Y + ROW * i]));
  const top = PIN_Y + (refs.length - 1) * ROW + 15;
  pins.set("text", top + 64);
  const fields = index2?.fields.get(node.id) || [];
  const wired2 = new Set((index2?.incoming.get(node.id) || []).map(portOf).filter(parameter));
  const prompts = fields.filter((f) => f.multiline);
  const options = fields.filter((f) => !f.multiline);
  const visible = options.filter((field) => node.expanded || wired2.has(field.port));
  for (const port of wired2) if (!fields.some((f) => f.port === port)) visible.push({ port, unsupported: true });
  prompts.forEach((field, i) => pins.set(field.port, top + 176 + i * 112));
  visible.forEach((field, i) => pins.set(field.port, top + 172 + prompts.length * 112 + i * 40));
  const height = top + 200 + prompts.length * 112 + visible.length * 40 + (output(node) ? node.kind === "audio" ? 61 : 169 : 0) + (index2?.issues.has(node.id) ? 34 : 0);
  return { pins, height, top, fields: options, prompts, visible };
}
var heightOf = (n, index2) => layoutOf(n, index2).height;
var world = (point, view) => ({ x: (point.x - view.x) / view.z, y: (point.y - view.y) / view.z });
var center = (rect) => ({ x: rect.width / 2, y: rect.height / 2 });
function stepZoom(z, direction) {
  if (!direction) return z;
  const ticks = Math.round(z * 100) / 10;
  const next = direction > 0 ? Math.floor(ticks) + 1 : Math.ceil(ticks) - 1;
  return clamp(next / 10, MIN_ZOOM, MAX_ZOOM);
}
function zoom(view, point, z) {
  z = clamp(z, MIN_ZOOM, MAX_ZOOM);
  if (view.z === z) return view;
  const before = world(point, view);
  return { x: point.x - before.x * z, y: point.y - before.y * z, z };
}
function gridStyle(view, enabled = true) {
  const { x, y, z } = view;
  if (!enabled || z <= 0.4) return { backgroundImage: "none" };
  const fade = (from, to) => {
    const t = clamp((z - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const opacity = fade(0.4, 0.95) * 0.72;
  const detail = fade(0.78, 1);
  const images = [], sizes = [], positions = [];
  function layer(step, weight) {
    const percent = Math.round(100 * opacity * weight);
    if (!percent) return;
    const pitch = step * z;
    images.push("radial-gradient(circle, color-mix(in srgb, var(--dot) " + percent + "%, transparent) .8px, transparent 1.12px)");
    sizes.push(pitch + "px " + pitch + "px");
    positions.push(x - pitch / 2 + "px " + (y - pitch / 2) + "px");
  }
  layer(64, 1 - detail);
  layer(32, detail);
  return { backgroundImage: images.join(",") || "none", backgroundSize: sizes.join(","), backgroundPosition: positions.join(",") };
}
function bounds(nodes, index2) {
  const x = Math.min(...nodes.map((n) => n.x)), y = Math.min(...nodes.map((n) => n.y));
  const right = Math.max(...nodes.map((n) => n.x + widthOf(n)));
  const bottom = Math.max(...nodes.map((n) => n.y + (n.height ?? heightOf(n, index2))));
  return { x, y, width: right - x, height: bottom - y };
}
function fit(nodes, rect, index2) {
  if (!nodes.length) return { x: 0, y: 0, z: 1 };
  const area = bounds(nodes, index2);
  const pad = Math.min(84, rect.width * 0.11);
  const limit = Math.min((rect.width - pad * 2) / area.width, (rect.height - 110) / area.height);
  const z = clamp(Math.floor(limit * 10) / 10, MIN_ZOOM, 1);
  return {
    x: Math.round(rect.width / 2 - (area.x + area.width / 2) * z),
    y: Math.round((rect.height - 18) / 2 - (area.y + area.height / 2) * z),
    z
  };
}
function arrange(board, index2) {
  const { nodes } = index2;
  const visible = (links) => new Map([...links].map(([id, edges]) => [id, edges.filter((e) => !reference(e))]));
  const incoming = visible(index2.incoming), outgoing = visible(index2.outgoing);
  const depth = /* @__PURE__ */ new Map(), placed = /* @__PURE__ */ new Map();
  function level(id) {
    if (!depth.has(id)) depth.set(id, Math.max(-1, ...incoming.get(id).map((e) => level(e.from))) + 1);
    return depth.get(id);
  }
  const space = (n) => heightOf(n, index2) + (!output(n) && (generating(n) || specFor(n)?.media && n.role !== "compare") && n.kind !== "text" ? n.kind === "audio" ? 61 : 169 : 0);
  let top = 0;
  for (const root of [...board.nodes].sort((a, b) => a.y - b.y)) {
    if (placed.has(root.id)) continue;
    const group = /* @__PURE__ */ new Set([root.id]), columns = [];
    for (const id of group) {
      for (const e of incoming.get(id)) group.add(e.from);
      for (const e of outgoing.get(id)) group.add(e.to);
      (columns[level(id)] ??= []).push(nodes.get(id));
    }
    const gap = 56;
    const widths = columns.map((col) => Math.max(...col.map(widthOf)));
    const offsets = [0];
    for (let i = 1; i < columns.length; i++) {
      const gutter = widths[i] === COMPACT_WIDTH || widths[i - 1] === COMPACT_WIDTH ? 54 : 108;
      offsets.push(offsets[i - 1] + widths[i - 1] + gutter);
    }
    const heights = columns.map((col) => col.reduce((h, n) => h + gap + space(n), -gap));
    const height = Math.max(...heights);
    const chain = columns.every((col) => col.length === 1);
    for (let x = columns.length - 1; x >= 0; x--) {
      const col = columns[x];
      const desired = /* @__PURE__ */ new Map();
      for (const node of col) {
        const edges = outgoing.get(node.id);
        if (!edges.length) continue;
        const points = edges.map((e) => {
          const target = placed.get(e.to);
          const pin = socketPoint(target, "in", portOf(e), index2);
          return pin.y + incoming.get(e.to).indexOf(e) / (incoming.get(e.to).length + 1);
        });
        desired.set(node.id, points.reduce((sum, y2) => sum + y2, 0) / points.length);
      }
      col.sort((a, b) => (desired.get(a.id) ?? Infinity) - (desired.get(b.id) ?? Infinity) || a.y - b.y);
      let y = chain && widths[x] !== COMPACT_WIDTH ? top : top + (height - heights[x]) / 2;
      for (const node of col) {
        const left = offsets[x] + (widths[x] - widthOf(node)) / 2;
        if (chain && specFor(node)?.auto && desired.has(node.id)) y = desired.get(node.id) - COMPACT_HEIGHT / 2;
        placed.set(node.id, { ...node, x: left, y: Math.round(y) });
        y += space(node) + gap;
      }
    }
    top += height + gap;
  }
  return { ...board, nodes: board.nodes.map((n) => placed.get(n.id)) };
}
function socketPoint(node, side, port, index2) {
  const layout = layoutOf(node, index2);
  const y = (side === "out" ? layout.outs?.get(port) ?? layout.out : layout.pins.get(port)) ?? PIN_Y;
  return { x: node.x + (side === "out" ? widthOf(node) : 0), y: node.y + y };
}
function curve(a, b) {
  const reach = clamp(Math.abs(a.x - b.x) * 0.46 + Math.abs(a.y - b.y) * 0.14, 52, 320);
  const dx = b.x > a.x ? Math.min(reach, (b.x - a.x) / 2) : reach;
  return "M" + a.x + "," + a.y + " C" + (a.x + dx) + "," + a.y + " " + (b.x - dx) + "," + b.y + " " + b.x + "," + b.y;
}
function wireRoute(a, b, nodes, index2) {
  let x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const direct = () => ({ x, y, path: curve(a, b) });
  const width = b.x - a.x;
  if (width < WIDTH + 88) return direct();
  let left = b.x, right = a.x, blocked = false;
  const intervals = [];
  for (const n of nodes) {
    if (n.x < a.x + 44 || n.x + widthOf(n) > b.x - 44) continue;
    const top = n.y - 18, bottom = n.y + heightOf(n, index2) + 18;
    left = Math.min(left, n.x);
    right = Math.max(right, n.x + widthOf(n));
    intervals.push([top, bottom]);
    if (Math.max(a.y, b.y) > top && Math.min(a.y, b.y) < bottom) blocked = true;
  }
  if (!blocked) return direct();
  intervals.sort((a2, b2) => a2[0] - b2[0]);
  let lo = y, hi = y;
  for (const [min, max] of intervals) if (min < hi && max > hi) hi = max;
  for (let i = intervals.length - 1; i >= 0; i--) {
    const [min, max] = intervals[i];
    if (max > lo && min < lo) lo = min;
  }
  y = y - lo <= hi - y ? lo : hi;
  const p = Math.min(a.x + 60, left - 12), q = Math.max(b.x - 60, right + 12);
  x = (p + q) / 2;
  const u = (a.x + p) / 2, v = (b.x + q) / 2;
  const path = "M" + a.x + "," + a.y + " C" + u + "," + a.y + " " + u + "," + y + " " + p + "," + y + " H" + q + " C" + v + "," + y + " " + v + "," + b.y + " " + b.x + "," + b.y;
  return { x, y, path };
}
function conversionSpot(index2, source, target, port, out) {
  const a = socketPoint(source, "out", out || source.kind, index2), b = socketPoint(target, "in", port, index2);
  const center2 = { x: (a.x + b.x - COMPACT_WIDTH) / 2, y: (a.y + b.y - COMPACT_HEIGHT) / 2 };
  const obstacles = [...index2.nodes.values()].map((n) => ({
    left: n.x - COMPACT_WIDTH - 12,
    right: n.x + widthOf(n) + 12,
    top: n.y - COMPACT_HEIGHT - 8,
    bottom: n.y + heightOf(n, index2) + 8
  }));
  const options = [center2, { x: a.x + 24, y: a.y - COMPACT_HEIGHT / 2 }, { x: b.x - COMPACT_WIDTH - 24, y: b.y - COMPACT_HEIGHT / 2 }];
  for (const r of obstacles) if (r.left < center2.x && center2.x < r.right) {
    options.push({ x: center2.x, y: r.top }, { x: center2.x, y: r.bottom });
  }
  options.sort((p, q) => Math.hypot(p.x - center2.x, p.y - center2.y) - Math.hypot(q.x - center2.x, q.y - center2.y));
  return options.find(({ x, y }) => !obstacles.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) || center2;
}
function vacantSpot(index2, node, point) {
  const w = widthOf(node), h = heightOf(node, index2);
  const obstacles = [...index2.nodes.values()].map((n) => ({
    left: n.x - w - 32,
    right: n.x + widthOf(n) + 32,
    top: n.y - h - 20,
    bottom: n.y + heightOf(n, index2) + 20
  }));
  const candidates = [point];
  for (const { left, right, top, bottom } of obstacles) {
    if (point.x > left && point.x < right) candidates.push({ x: point.x, y: top }, { x: point.x, y: bottom });
    if (point.y > top && point.y < bottom) candidates.push({ y: point.y, x: left }, { y: point.y, x: right });
  }
  const distance = (p) => Math.abs(p.x - point.x) + Math.abs(p.y - point.y);
  const best = candidates.sort((a, b) => distance(a) - distance(b)).find(({ x, y }) => !obstacles.some((box) => x > box.left && x < box.right && y > box.top && y < box.bottom));
  return { x: Math.round(best.x), y: Math.round(best.y) };
}
function freeSpot(nodes, point) {
  let { x, y } = point;
  for (let i = 0; i < 24 && nodes.some((n) => Math.abs(n.x - x) < 84 && Math.abs(n.y - y) < 84); i++) {
    x += 44;
    y += 38;
  }
  return { x: Math.round(x), y: Math.round(y) };
}
function intersect(node, box, index2) {
  return node.x <= box.x + box.width && node.x + widthOf(node) >= box.x && node.y <= box.y + box.height && node.y + heightOf(node, index2) >= box.y;
}

// src/invalidate.js
function disconnect(board, remove, ids = []) {
  const deleted = new Set(ids);
  const lost = (e) => remove(e) || deleted.has(e.from) || deleted.has(e.to);
  const autos = new Map(board.nodes.filter((n) => specFor(n)?.auto).map((n) => [n.id, { inputs: [], outputs: [] }]));
  for (const edge of board.edges) {
    autos.get(edge.from)?.outputs.push(edge);
    autos.get(edge.to)?.inputs.push(edge);
  }
  let changed;
  do {
    changed = false;
    for (const [id, { inputs, outputs }] of autos) {
      if (!deleted.has(id) && (inputs.some(lost) || outputs.length && outputs.every(lost))) {
        deleted.add(id);
        changed = true;
      }
    }
  } while (changed);
  const dropped = board.edges.filter(lost);
  return { board: { ...board, nodes: board.nodes.filter((n) => !deleted.has(n.id)), edges: board.edges.filter((e) => !lost(e)) }, dropped };
}
function affected(board, ids) {
  const links = new Map(board.nodes.map((n) => [n.id, []]));
  const nodes = new Map(board.nodes.map((n) => [n.id, n]));
  const index2 = { nodes, incoming: new Map(board.nodes.map((n) => [n.id, []])), tools: /* @__PURE__ */ new Map(), text: /* @__PURE__ */ new Map() };
  for (const e of board.edges) {
    links.get(e.from).push(e);
    index2.incoming.get(e.to).push(e);
  }
  return descendants(links, ids, (e) => {
    const target = nodes.get(e.to);
    return !activeInput(target, portOf(e), specFor(target)?.conditional ? toolValue(index2, target).values.condition : void 0);
  });
}
function dirtyFrom(board, ids, globals) {
  let plan;
  if (needsPlan(board)) {
    try {
      plan = expandGraph(board);
    } catch {
      return board;
    }
    const initial = new Set(ids);
    ids = [...ids, ...Array.from(plan.owners).filter(([, owner]) => initial.has(owner)).map(([id]) => id)];
    const changedGlobals = globals || !board[scopeKey] && initial;
    if (changedGlobals) {
      for (const [reader, variable2] of plan.globalReads)
        if (changedGlobals.has(variable2)) ids.push(reader);
    }
    if (!ids.length) return board;
    for (const e of board.edges) if (initial.has(e.from) && e.out) ids.push(e.to);
  }
  const changed = affected(plan?.board || board, ids);
  const nodes = board.nodes.map((n) => {
    if (isCall(n) && n.cache.length) {
      const cache = n.cache.filter((item) => plan.instances.has(n.id + "/" + item.key)).map((item) => changed.has(n.id + "/" + item.key) ? { ...item, dirty: true } : item);
      return { ...n, cache };
    }
    return changed.has(n.id) && output(n) && executes(n) ? { ...n, dirty: true } : n;
  });
  const updated = { ...board, nodes };
  if (board[scopeKey] || !board.flows?.some((f) => f.nodes.some((n) => n.globalId && changed.has(n.globalId)))) return updated;
  return { ...updated, flows: board.flows.map((flow) => {
    const preview = dirtyFrom(sheet(updated, flow.id), [], changed);
    return preview.nodes === flow.nodes ? flow : { ...flow, nodes: preview.nodes };
  }) };
}
var content = ({ x, y, title, expanded, results, dirty, cache, ...n }) => JSON.stringify(n);
function storeSheet(project, id, next, previous) {
  if (!id) {
    if (!next.flows?.length || previous.nodes === next.nodes) return next;
    const kept = new Set(next.nodes.map((n) => n.id));
    const removed = previous.nodes.filter((n) => isVariable(n) && !kept.has(n.id)).map((n) => n.id);
    return removed.length ? dirtyFrom(next, removed) : next;
  }
  const updated = replaceSheet(project, id, next);
  if (previous.edges === next.edges && previous.nodes.length === next.nodes.length && next.nodes.every((n, i) => n === previous.nodes[i] || content(n) === content(previous.nodes[i]))) return updated;
  return invalidateCalls(updated, id);
}
function invalidateCalls(project, id) {
  const changed = /* @__PURE__ */ new Set([id]);
  for (const current of changed) {
    for (const flow of project.flows) if (flow.nodes.some((n) => n.flowId === current)) changed.add(flow.id);
  }
  const mark = (layer) => {
    const ids = layer.nodes.filter((n) => changed.has(n.flowId)).map((n) => n.id);
    return ids.length ? dirtyFrom(layer, ids) : layer;
  };
  const updated = mark(project);
  return { ...updated, flows: updated.flows.map((f) => ({ ...f, nodes: mark(sheet(updated, f.id)).nodes })) };
}
function recordResult(board, plan, id, results) {
  const item = plan?.instances.get(id);
  const nodes = board.nodes.map((n) => {
    if (n.id === id) return { ...n, results, dirty: false };
    if (n.id !== item?.owner) return n;
    const kind = plan.board.nodes.find((task) => task.id === id).kind;
    const entry = { key: item.key, kind, results, dirty: false };
    return { ...n, cache: [entry, ...n.cache.filter((c) => c.key !== item.key)] };
  });
  return { ...board, nodes };
}

// src/flow-editor.js
function freshName(values, base) {
  const stem = base.trim().slice(0, 70);
  const names = new Set(values.map((v) => nameKey(v.name ?? v.title)));
  let name = stem;
  for (let i = 2; names.has(nameKey(name)); i++) name = stem + " " + i;
  return name;
}
function makePort(kind, name, entry) {
  const port = { id: "p_" + uid(), name, kind, value: kind === "boolean" ? "false" : kind === "number" ? "0" : "" };
  return kind === "enum" ? { ...port, ...enumPatch(entry) } : port;
}
var terminal = (role, x, y) => ({ id: uid(), kind: "flow", role, x, y, prompt: "", title: "", ports: [] });
function createFlow(editor, title, rect, t, fold = false) {
  const project = editor.project, board = editor.board, index2 = editor.graph;
  if (project.flows?.length >= MAX_FLOWS) flowError("flowLimit");
  const start = terminal("start", 0, 0), end = terminal("return", 514, 0);
  const flow = { ...emptyBoard(), id: uid(), title: freshName(project.flows || [], title), nodes: [start, end] };
  let next = project, call;
  if (!fold) {
    start.ports.push(makePort("text", t("input")));
    end.ports.push(makePort("text", t("output")));
  } else {
    const ids = editor.selectionIds();
    for (const n of board.nodes) if (boundary(n)) ids.delete(n.id);
    const group = board.nodes.filter((n) => ids.has(n.id));
    if (!group.length) flowError("selectNodes");
    const box = bounds(group, index2);
    start.x = box.x - 362;
    start.y = box.y;
    end.x = box.x + box.width + 118;
    end.y = box.y;
    call = makeCall(flow.id, { x: box.x, y: box.y });
    const inside = [], outside = [], outer = board.nodes.filter((n) => !ids.has(n.id));
    const moved = new Map(group.map((n) => [n.id, n]));
    const inputs = /* @__PURE__ */ new Map(), outputs = /* @__PURE__ */ new Map();
    const entry = (origin) => index2.enums.find((e) => sameBinding(e.binding, origin.binding));
    const expose = (anchor, map, from, out) => {
      const key = endpoint(from, out || "");
      if (map.has(key)) return map.get(key);
      const origin = sourceNode(index2, from, out);
      if (!origin || !KINDS.includes(origin.kind) || origin.kind === "enum" && !origin.binding) flowError("missingEnum");
      if (anchor.ports.length >= MAX_PORTS) flowError("flowLimit");
      const name = freshName(anchor.ports, origin.name || origin.title || t(origin.kind));
      const port = makePort(origin.kind, name, entry(origin));
      if (origin.kind === "enum") port.binding = origin.binding;
      if (anchor === start && SCALARS.includes(origin.kind) && !index2.pending.has(from) && !index2.issues.has(from)) {
        const value = textOutput(index2, from, out);
        if (value?.length <= MAX_PROMPT && (value || origin.kind === "text")) port.value = value;
      }
      anchor.ports.push(port);
      map.set(key, port);
      if (anchor === start) outside.push({ id: uid(), from, ...out && { out }, to: call.id, kind: origin.kind, port: port.id });
      else inside.push({ id: uid(), from, ...out && { out }, to: end.id, kind: origin.kind, port: port.id });
      return port;
    };
    const bridges = /* @__PURE__ */ new Map();
    for (const n of group) {
      if (executes(n) && n.results?.length) call.cache.push({ key: n.id, kind: n.kind, dirty: !!n.dirty, results: n.results });
      if (isCall(n)) for (const c of n.cache) call.cache.push({ ...c, key: n.id + "/" + c.key });
      if (!isVariable(n)) continue;
      const external = index2.outgoing.get(n.id).some((e) => reference(e) && !ids.has(e.to)) || !editor.scope && project.flows?.some((f) => f.nodes.some((r) => r.globalId === n.id));
      if (external) {
        const port = expose(end, outputs, n.id);
        const bridge = { ...n, x: call.x + 358, y: call.y + bridges.size * 200, conditional: false };
        bridges.set(n.id, bridge);
        outer.push(bridge);
        outside.push({ id: uid(), from: call.id, out: port.id, to: bridge.id, port: "a", kind: n.kind });
      }
    }
    for (const e of board.edges) {
      const from = ids.has(e.from), to = ids.has(e.to);
      if (from && to) {
        inside.push(e);
        continue;
      }
      if (!from && !to || from && bridges.has(e.from)) {
        outside.push(e);
        continue;
      }
      if (from) {
        const port = expose(end, outputs, e.from, e.out);
        outside.push({ ...e, from: call.id, out: port.id });
      } else if (reference(e) && !editor.scope) {
        moved.set(e.to, { ...moved.get(e.to), globalId: e.from });
      } else {
        const port = expose(start, inputs, e.from, e.out);
        if (reference(e)) {
          const original = editor.getNode(e.from);
          const alias = {
            ...original,
            id: uid(),
            conditional: false,
            x: start.x + 292,
            y: start.y + inside.length * 32,
            title: freshName([...moved.values()].filter(isVariable), original.title)
          };
          moved.set(alias.id, alias);
          inside.push({ id: uid(), from: start.id, out: port.id, to: alias.id, kind: e.kind, port: "a" }, { ...e, from: alias.id });
        } else inside.push({ ...e, from: start.id, out: port.id });
      }
    }
    if (!end.ports.length) for (const n of group) {
      if (index2.outgoing.get(n.id).length) continue;
      if (isCall(n)) for (const p of ports(n, "out", index2.flows)) expose(end, outputs, n.id, p.id);
      else expose(end, outputs, n.id);
    }
    flow.nodes = [start, ...moved.values(), end];
    flow.edges = inside;
    flow.frames = board.frames.filter((f) => ids.has(f.id));
    const replacement = { ...board, nodes: [...outer, call], edges: outside, frames: board.frames.filter((f) => !ids.has(f.id)) };
    next = replaceSheet(project, editor.scope, replacement);
  }
  next = { ...next, flows: [...next.flows || [], flow] };
  let valid;
  try {
    valid = readBoard(next);
  } catch (error) {
    if (fold && error.code === "badGraph") flowError("splitSelection");
    throw error;
  }
  const view = fit(flow.nodes, rect, { ...index2, flows: flowMap(valid) });
  valid.flows.at(-1).view = view;
  if (fold && editor.scope) valid = invalidateCalls(valid, editor.scope);
  return { project: valid, flow: valid.flows.at(-1), call };
}
function changeInterface(project, id, title, inputs, outputs) {
  const original = project.flows.find((f) => f.id === id);
  const stale = (anchor, list) => new Set(anchor.ports.filter((p) => !list.some((v) => p.id === v.id && p.kind === v.kind && (p.kind !== "enum" || sameBinding(p.binding, v.binding)))).map((p) => p.id));
  const removedIn = stale(startOf(original), inputs), removedOut = stale(returnOf(original), outputs);
  let removed = 0;
  const affected2 = /* @__PURE__ */ new Map();
  const update = (layer, definition2 = false) => {
    const calls = new Set(layer.nodes.filter((n) => n.flowId === id).map((n) => n.id));
    const { board, dropped } = disconnect(layer, (e) => calls.has(e.from) && removedOut.has(e.out) || calls.has(e.to) && removedIn.has(e.port) || definition2 && (e.from === startOf(layer).id && removedIn.has(e.out) || e.to === returnOf(layer).id && removedOut.has(e.port)));
    removed += dropped.length;
    if (dropped.length) affected2.set(layer.id || "", dropped.map((e) => e.to));
    const nodes = board.nodes.map((n) => {
      if (definition2 && boundary(n)) return { ...n, ports: n.role === "start" ? inputs : outputs };
      if (calls.has(n.id)) return { ...n, params: Object.fromEntries(Object.entries(n.params).filter(([k]) => !removedIn.has(k))) };
      return n;
    });
    return { ...board, nodes, ...definition2 && { title } };
  };
  let next = { ...update(project), flows: project.flows.map((f) => update(f, f.id === id)) };
  const semantic = (ports2) => ports2.map(({ name, ...p }) => p).sort((a, b) => a.id.localeCompare(b.id));
  if (JSON.stringify([semantic(startOf(original).ports), semantic(returnOf(original).ports)]) !== JSON.stringify([semantic(inputs), semantic(outputs)])) {
    for (const [scope, targets] of affected2)
      next = replaceSheet(next, scope, dirtyFrom(sheet(next, scope), targets));
    const active = sheet(next, id);
    next = replaceSheet(next, id, dirtyFrom(active, [startOf(active).id]));
    next = invalidateCalls(next, id);
  }
  return { project: readBoard(next), removed };
}
function portableSelection(editor) {
  const project = editor.project, scope = editor.scope;
  const ids = editor.selectionIds();
  const graph = editor.board;
  if (scope && graph.nodes.some((n) => boundary(n) && ids.has(n.id))) {
    const call = makeCall(scope, { x: 110, y: 70 });
    return packageSelection(project, { nodes: [call], edges: [], frames: [] });
  }
  const fragment = editor.selection("export") || { nodes: [], edges: [], frames: [] };
  const visible = fragment.nodes.filter((n) => !boundary(n));
  const keep = new Set(visible.map((n) => n.id));
  const edges = fragment.edges.filter((e) => keep.has(e.from) && keep.has(e.to));
  const nodes = visible.map((n) => {
    if (!n.globalId) return n;
    const { globalId, ...reader } = n;
    if (project.nodes.some((v) => v.id === globalId)) edges.push({ id: uid(), from: globalId, to: n.id, kind: n.kind, port: "variable" });
    return reader;
  });
  return packageSelection(project, { nodes, edges, frames: fragment.frames });
}
function packageSelection(project, fragment) {
  const nodes = new Map(fragment.nodes.map((n) => [n.id, n]));
  const edges = new Map(fragment.edges.map((e) => [e.id, e]));
  const byId = new Map(project.nodes.map((n) => [n.id, n]));
  const flows = flowMap(project), required = /* @__PURE__ */ new Map();
  const dependencies = new Set(fragment.edges.filter(reference).map((e) => e.from));
  const visitCalls = (list) => {
    for (const n of list) if (isCall(n) && !required.has(n.flowId)) {
      const flow = flows.get(n.flowId);
      required.set(flow.id, flow);
      for (const n2 of flow.nodes) if (n2.globalId) dependencies.add(n2.globalId);
      visitCalls(flow.nodes);
    }
  };
  visitCalls(fragment.nodes);
  for (const id of dependencies) {
    const node = byId.get(id);
    if (!node) continue;
    nodes.set(id, node);
    visitCalls([node]);
    for (const edge of project.edges) if (edge.to === id) {
      edges.set(edge.id, edge);
      dependencies.add(edge.from);
    }
  }
  return readBoard(nameCopies([], { ...emptyBoard(), frames: fragment.frames, nodes: [...nodes.values()], edges: [...edges.values()], flows: [...required.values()] }));
}
function importedFlows(project, archive, group) {
  const ids = new Map(archive.flows.map((flow) => [flow.id, uid()]));
  const globals = new Map(archive.nodes.map((n, i) => [n.id, group.nodes[i].id]));
  const flows = [...project.flows || []];
  const remap = (n) => isCall(n) ? { ...n, flowId: ids.get(n.flowId), cache: [] } : n.globalId ? { ...n, globalId: globals.get(n.globalId) || uid() } : n;
  group.nodes = group.nodes.map(remap);
  for (const flow of archive.flows) {
    flows.push({ ...flow, id: ids.get(flow.id), title: freshName(flows, flow.title), nodes: flow.nodes.map(remap) });
  }
  return { ...project, flows };
}

// src/media.js
var failure = (code) => Object.assign(new Error(code), { code });
function surface(width, height) {
  if (!(width > 0 && height > 0)) throw failure("mediaFailed");
  if (width > 8192 || height > 8192 || width * height > 16777216) throw failure("tooLarge");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw failure("mediaFailed");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}
function drawTile(ctx, image, x, y, w, h, fit2) {
  if (fit2 === "stretch") return ctx.drawImage(image, x, y, w, h);
  const scale = (fit2 === "cover" ? Math.max : Math.min)(w / image.width, h / image.height);
  const width = image.width * scale, height = image.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(image, x + (w - width) / 2, y + (h - height) / 2, width, height);
  ctx.restore();
}
function png(ctx) {
  return new Promise((resolve, reject) => ctx.canvas.toBlob((blob) => {
    if (!blob) reject(failure("mediaFailed"));
    else if (blob.size > 15 * 1024 * 1024) reject(failure("tooLarge"));
    else resolve(blob);
  }, "image/png"));
}
function extractPalette(data, count) {
  const bins = /* @__PURE__ */ new Map();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = data.subarray(i, i + 4);
    if (a < 64) continue;
    const key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    const bin = bins.get(key) || [0, 0, 0, 0];
    bin[0] += r;
    bin[1] += g;
    bin[2] += b;
    bin[3]++;
    bins.set(key, bin);
  }
  const picked = [];
  for (const [r, g, b, n] of [...bins.values()].sort((a, b2) => b2[3] - a[3])) {
    const color = [r, g, b].map((c) => Math.round(c / n));
    if (picked.some((p) => p.reduce((d, v, i) => d + (color[i] - v) ** 2, 0) < 26 ** 2)) continue;
    picked.push(color);
    if (picked.length >= count) break;
  }
  if (!picked.length) throw failure("mediaFailed");
  return picked.map((rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()).join(" ");
}
function eventOnce(video, type, signal) {
  return new Promise((resolve, reject) => {
    function end(error) {
      clearTimeout(timer);
      video.removeEventListener(type, ready);
      video.removeEventListener("error", failed);
      signal.removeEventListener("abort", failed);
      if (error) reject(error);
      else resolve();
    }
    const ready = () => end(), failed = () => end(failure(signal.aborted ? "cancelled" : "mediaFailed"));
    const timer = setTimeout(failed, 25e3);
    video.addEventListener(type, ready);
    video.addEventListener("error", failed);
    signal.addEventListener("abort", failed, { once: true });
    if (signal.aborted) failed();
  });
}
async function still(url, second, signal) {
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  video.playsInline = true;
  try {
    const ready = eventOnce(video, "loadeddata", signal);
    video.src = url;
    await ready;
    if (second > 0) {
      if (second >= video.duration) throw failure("badTime");
      const seeked = eventOnce(video, "seeked", signal);
      video.currentTime = second;
      await seeked;
    }
    const ctx = surface(video.videoWidth, video.videoHeight);
    ctx.drawImage(video, 0, 0);
    return await png(ctx);
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}
function toWave(buffer, params) {
  const rate = buffer.sampleRate, channels = Math.min(buffer.numberOfChannels, 2);
  const start = Math.round(Number(params.start) * rate);
  const end = Number(params.end) ? Math.round(Number(params.end) * rate) : buffer.length;
  const frames = end - start, size = frames * channels * 2;
  if (start < 0 || end > buffer.length || frames <= 0) throw failure("badTime");
  if (size + 44 > 32 * 1024 * 1024) throw failure("tooLarge");
  const data = new DataView(new ArrayBuffer(44 + size));
  function tag(i, name) {
    for (const ch of name) data.setUint8(i++, ch.charCodeAt(0));
  }
  const u32 = (i, v) => data.setUint32(i, v, true), u16 = (i, v) => data.setUint16(i, v, true);
  tag(0, "RIFF");
  u32(4, 36 + size);
  tag(8, "WAVEfmt ");
  u32(16, 16);
  u16(20, 1);
  u16(22, channels);
  u32(24, rate);
  u32(28, rate * channels * 2);
  u16(32, channels * 2);
  u16(34, 16);
  tag(36, "data");
  u32(40, size);
  const fade = Math.min(Math.floor(frames / 2), Math.round(Number(params.fade) * rate));
  const gain = Number(params.volume) / 100;
  for (let c = 0; c < channels; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 0; i < frames; i++) {
      const level = fade ? Math.min(1, i / fade, (frames - 1 - i) / fade) : 1;
      const value = Math.round(samples[start + i] * gain * level * 32768);
      data.setInt16(44 + (i * channels + c) * 2, Math.max(-32768, Math.min(32767, value)), true);
    }
  }
  return new Blob([data.buffer], { type: "audio/wav" });
}
function mediaInputs(index2, node) {
  const kind = specFor(node)?.media;
  return index2.incoming.get(node.id).filter((e) => e.kind === kind).map((e) => output(incomingSource(index2, e)));
}
async function processMedia(editor, node, signal) {
  const { graph: index2, api } = editor;
  const { media } = specFor(node);
  const { values: p } = toolValue(index2, node);
  const assets = mediaInputs(index2, node);
  if (!assets.length || assets.some((asset) => !asset)) throw failure("localOnly");
  if (node.role === "compare") return { asset: assets[p.take === "a" ? 0 : 1] };
  const urls = assets.map((asset) => api.file(media, asset));
  async function read(url) {
    const response = await fetch(url, { signal, credentials: "same-origin", mode: "same-origin" });
    if (!response.ok) throw failure("fileMissing");
    return response.blob();
  }
  async function save(blob) {
    signal.throwIfAborted();
    return api.upload(node.kind, blob, signal);
  }
  if (node.role === "still") return save(await still(urls[0], Number(p.second), signal));
  if (node.role === "trimAudio") {
    const bytes = await (await read(urls[0])).arrayBuffer();
    const decoder = new OfflineAudioContext(2, 1, 44100);
    const buffer = await decoder.decodeAudioData(bytes);
    signal.throwIfAborted();
    return save(toWave(buffer, p));
  }
  const columns = Math.min(Number(p.columns), urls.length), rows2 = Math.ceil(urls.length / columns);
  const tile = Number(p.tile), gap = Number(p.gap);
  const ctx = node.role === "collage" ? surface(columns * tile + (columns - 1) * gap, rows2 * tile + (rows2 - 1) * gap) : node.role === "palette" ? surface(96, 96) : surface(Number(p.width), Number(p.height));
  if (node.role === "collage") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  for (const [i, url] of urls.entries()) {
    const bitmap = await createImageBitmap(await read(url));
    try {
      signal.throwIfAborted();
      if (node.role === "palette") {
        ctx.drawImage(bitmap, 0, 0, 96, 96);
        return { text: extractPalette(ctx.getImageData(0, 0, 96, 96).data, Number(p.colors)) };
      }
      if (node.role === "collage") drawTile(ctx, bitmap, i % columns * (tile + gap), Math.floor(i / columns) * (tile + gap), tile, tile, p.fit);
      else drawTile(ctx, bitmap, 0, 0, ctx.canvas.width, ctx.canvas.height, p.fit);
    } finally {
      bitmap.close();
    }
  }
  return save(await png(ctx));
}
async function runLocal(editor, node, signal) {
  try {
    const result = await processMedia(editor, node, signal);
    signal.throwIfAborted();
    return { ...result, time: Date.now(), model: node.role };
  } catch (error) {
    if (signal.aborted) throw failure("cancelled");
    throw error.code && typeof error.code === "string" ? error : failure("mediaFailed");
  }
}

// src/sections.js
var header = 42;
var wrap = (box, pad = 30) => ({ x: box.x - pad, y: box.y - pad - header, width: box.width + pad * 2, height: box.height + header + pad * 2 });
function includes(frame, node, index2) {
  const w = widthOf(node), h = node.height ?? heightOf(node, index2);
  return node.x >= frame.x - 0.01 && node.y >= frame.y + header - 0.01 && node.x + w <= frame.x + frame.width + 0.01 && node.y + h <= frame.y + frame.height + 0.01;
}
function members(board, frame, index2) {
  return {
    nodes: board.nodes.filter((n) => includes(frame, n, index2)),
    frames: (board.frames || []).filter((f) => f !== frame && includes(frame, f, index2))
  };
}
function framed(board, selected, index2, at, title, frameIds = []) {
  const chosen = new Set(selected);
  const nodes = board.nodes.filter((n) => chosen.has(n.id));
  const nested = (board.frames || []).filter((frame) => {
    if (frameIds.includes(frame.id)) return true;
    const content2 = members(board, frame, index2).nodes;
    return content2.length && content2.every((n) => chosen.has(n.id));
  });
  const geometry = nodes.length || nested.length ? wrap(bounds([...nodes, ...nested], index2)) : { x: at.x, y: at.y, width: 530, height: 340 };
  return { ...geometry, id: uid(), title, note: "", color: (board.frames?.length || 0) % tints.length };
}
function resizeFrame(frame, dx, dy) {
  return {
    ...frame,
    width: Math.min(FRAME_MAX, Math.max(FRAME_MIN.width, frame.width + dx)),
    height: Math.min(FRAME_MAX, Math.max(FRAME_MIN.height, frame.height + dy))
  };
}
function accommodate(before, after, index2, catalog) {
  if (!before.frames?.length || before.frames !== after.frames || before.nodes === after.nodes && before.edges === after.edges) return after;
  const next = inspect(after, catalog);
  const frames = before.frames.map((f) => {
    let bottom = f.y + f.height;
    for (const n of before.nodes) {
      const changed = next.nodes.get(n.id);
      if (!changed || n.x !== changed.x || n.y !== changed.y || !includes(f, n, index2)) continue;
      const y = n.y + heightOf(changed, next);
      if (y > bottom) bottom = y + 25;
    }
    return bottom > f.y + f.height ? { ...f, height: Math.min(FRAME_MAX, bottom - f.y) } : f;
  });
  for (const f of [...before.frames].sort((a, b) => a.width * a.height - b.width * b.height)) {
    const i = before.frames.indexOf(f);
    if (frames[i].height === f.height) continue;
    for (let j = 0; j < frames.length; j++) if (includes(before.frames[j], f, index2)) {
      const parent = frames[j];
      frames[j] = { ...parent, height: Math.min(FRAME_MAX, Math.max(parent.height, frames[i].y + frames[i].height - parent.y + 16)) };
    }
  }
  return { ...after, frames };
}
function tidyBoard(board, index2, catalog) {
  if (!board.frames?.length) return arrange(board, index2);
  const frames = /* @__PURE__ */ new Map(), nodes = /* @__PURE__ */ new Map();
  const byArea = [...board.frames].sort((a, b) => a.width * a.height - b.width * b.height);
  const owner = (n) => byArea.find((f) => includes(f, n, index2))?.id;
  const owners = new Map([...board.nodes, ...byArea].map((n) => [n.id, owner(n)]));
  function place(id, x, y) {
    const direct = board.nodes.filter((n) => owners.get(n.id) === id);
    const ids = new Set(direct.map((n) => n.id));
    const subset = { ...board, nodes: direct, edges: board.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) };
    let width = 0, height = 0;
    if (direct.length) {
      const local = arrange(subset, inspect(subset, catalog));
      const area = bounds(local.nodes, index2);
      width = area.width;
      height = area.height;
      for (const n of local.nodes) nodes.set(n.id, { ...n, x: x + n.x - area.x, y: y + n.y - area.y });
    }
    for (const frame of board.frames.filter((f) => owners.get(f.id) === id).sort((a, b) => a.y - b.y)) {
      if (height) height += 54;
      const inner = place(frame.id, x + 30, y + height + header + 30);
      const size = inner.width ? { width: inner.width + 60, height: inner.height + header + 60 } : { width: frame.width, height: frame.height };
      frames.set(frame.id, { ...frame, ...size, x, y: y + height });
      height += size.height;
      width = Math.max(width, size.width);
    }
    return { width, height };
  }
  place(void 0, 0, 0);
  return { ...board, frames: board.frames.map((f) => frames.get(f.id)), nodes: board.nodes.map((n) => nodes.get(n.id)) };
}
function duplicateFragment(fragment, dx, dy, reset = false) {
  const ids = new Map(fragment.nodes.map((n) => [n.id, uid()]));
  return {
    nodes: fragment.nodes.map((n) => ({
      ...n,
      id: ids.get(n.id),
      x: n.x + dx,
      y: n.y + dy,
      ...n.role === "call" && { cache: reset ? [] : n.cache.map((c) => ({ ...c, dirty: true })) },
      ...executes(n) && { dirty: true, ...reset && { results: [] } }
    })),
    edges: fragment.edges.map((e) => ({ ...e, id: uid(), from: ids.get(e.from) ?? e.from, to: ids.get(e.to) })),
    frames: (fragment.frames || []).map((f) => ({ ...f, id: uid(), x: f.x + dx, y: f.y + dy }))
  };
}
function append(board, fragment) {
  fragment = nameCopies(board.nodes, fragment);
  return readBoard({
    ...board,
    nodes: [...board.nodes, ...fragment.nodes],
    edges: [...board.edges, ...fragment.edges],
    frames: [...board.frames || [], ...fragment.frames || []]
  });
}
function expandRows(board, index2, node, items, catalog) {
  if (!items || items.length < 2 || items.length > expansionLimit || items.some((s) => !s.trim()))
    throw Error("batchLimit");
  const branch = descendants(index2.outgoing, [node.id]);
  const nodes = board.nodes.filter((n) => branch.has(n.id));
  const edges = board.edges.filter((e) => branch.has(e.to) && e.to !== node.id);
  const original = bounds([...board.nodes, ...board.frames || []], index2);
  const additions = { nodes: [], edges: [], frames: [] };
  const sub = { ...board, nodes, edges: edges.filter((e) => branch.has(e.from)) };
  const arranged = arrange(sub, inspect(sub, catalog));
  const x = original.x + original.width + 132;
  let y = original.y;
  if (nodes.length * items.length + board.nodes.length > 500 || edges.length * items.length + board.edges.length > 3e3)
    throw Error("tooLarge");
  for (const [i, row] of items.entries()) {
    const fragment = duplicateFragment({ nodes: arranged.nodes.map((n) => n.id !== node.id ? n : {
      id: n.id,
      x: n.x,
      y: n.y,
      kind: "text",
      role: "source",
      prompt: row,
      title: node.title,
      url: "",
      asset: ""
    }), edges }, x, y, true);
    const box = wrap(bounds(fragment.nodes.map((n, j) => ({
      ...n,
      height: Math.max(heightOf(n), heightOf(arranged.nodes[j], index2))
    })), index2));
    additions.frames.push({ ...box, id: uid(), color: i % tints.length, title: (i + 1 + " · " + row).slice(0, 120), note: "" });
    additions.nodes.push(...fragment.nodes);
    additions.edges.push(...fragment.edges);
    y += box.height + 50;
  }
  return additions;
}

// src/api.js
function canvasApi(session) {
  const base = "/api/mo-infcanvas/";
  function url(route, params = {}) {
    if (route === "agreement") return base + route;
    return base + route + "?" + new URLSearchParams({ session, ...params });
  }
  async function send(route, method = "GET", value, params, signal) {
    const binary = value instanceof Blob;
    const response = await fetch(url(route, params), {
      signal,
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "X-Mo-InfCanvas": "1", ...!binary && value && { "Content-Type": "application/json" } },
      body: binary ? value : JSON.stringify(value)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw Object.assign(new Error(data?.code || "requestFailed"), {
      code: data?.code || (response.status === 403 || response.status === 401 ? "forbidden" : "requestFailed")
    });
    return data;
  }
  return {
    agreement: (signal) => send("agreement", "GET", void 0, {}, signal),
    accept: (body2) => send("agreement", "POST", body2),
    load: () => send("board"),
    save: (board, revision) => send("board", "PUT", { board, revision }),
    catalog: () => send("catalog"),
    presence: (active) => send("assistant", "POST", void 0, { active: active ? "1" : "0" }),
    draft: () => send("assistant"),
    consume: (id) => send("assistant", "DELETE", void 0, { id }),
    optimize: (body2, signal) => send("optimize", "POST", body2, {}, signal),
    file: (kind, id) => url("file", { kind, id }),
    upload: (kind, file, signal) => send("upload", "POST", file, { kind }, signal),
    start: (id, body2) => send("job", "POST", body2, { id }),
    poll: (id) => send("job", "GET", void 0, { id }),
    cancel: (id) => send("job", "DELETE", void 0, { id })
  };
}

// src/jobs.js
function jobTicket(session) {
  const key = "mo-infcanvas:job:" + session;
  let memory;
  return {
    get() {
      if (memory) return memory;
      try {
        const item = JSON.parse(sessionStorage.getItem(key));
        if (item && typeof item.id === "string" && typeof item.job === "string" && Number.isSafeInteger(item.revision)) return item;
      } catch {
      }
    },
    set(item) {
      memory = item;
      try {
        if (item) sessionStorage.setItem(key, JSON.stringify(item));
        else sessionStorage.removeItem(key);
      } catch {
      }
    }
  };
}
var pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitForResult(api, task, payload, delay = pause) {
  let status;
  if (payload) {
    try {
      status = await api.start(task.job, payload);
    } catch (error) {
      if (error.code && error.code !== "requestFailed") throw error;
    }
  }
  let misses = 0;
  while (!status || status.state === "running") {
    if (status || misses || payload) await delay(650 + misses * 450);
    try {
      status = task.cancel ? await api.cancel(task.job) : await api.poll(task.job);
      misses = 0;
    } catch (error) {
      if (error.code === "jobMissing" && (status || !payload || misses >= 2)) throw error;
      if (++misses > 4) throw Object.assign(new Error("uncertain"), { code: "uncertain", pending: true });
    }
  }
  if (status.state !== "done") throw Object.assign(new Error(), status);
  return status.result;
}

// lib/workflows.js
function check(value, message) {
  if (!value) throw Object.assign(new Error(message), { workflow: true });
}
function validateAdditions(board, additions, catalog) {
  const targets = new Set(additions.nodes.map((n) => n.id));
  check(additions.edges.every((e) => targets.has(e.to)), "Connect only to new nodes");
  const combined = readBoard({ ...board, nodes: [...board.nodes, ...additions.nodes], edges: [...board.edges, ...additions.edges] });
  const index2 = inspect(combined, catalog);
  for (const node of additions.nodes) {
    check(!index2.issues.has(node.id), (node.title || node.kind) + " · " + index2.issues.get(node.id));
    if (!generating(node)) continue;
    const fields = index2.fields.get(node.id);
    for (const key of ["size", "aspect", "tier", "quality", "negative", "imageMode", ...Object.keys(node.options).map((k) => "option:" + k)]) {
      if (!key.startsWith("option:") && !node[key]) continue;
      check(fields.some((f) => f.port === key), "Unsupported parameter " + key);
    }
    check(
      !node.prompt || !index2.fixed.has(node.id) && !index2.incoming.get(node.id).some((e) => portOf(e) === "text"),
      "Choose one prompt source per generator"
    );
    if (node.presetId) check(presetOf(catalog, node), "Unknown preset");
  }
  return { combined, index: index2 };
}
function compileWorkflow(args, board, catalog) {
  const { nodes: specs, edges: links = [] } = args;
  check(
    Array.isArray(specs) && specs.length && specs.length <= 40 && Array.isArray(links) && links.length <= 120,
    "Provide 1–40 new nodes and at most 120 links"
  );
  const flows = flowMap(board);
  const sources = new Map(board.nodes.map((n) => [n.id, n]));
  const nodes = specs.map((spec) => {
    check(spec && typeof spec.id === "string" && /^[\w-]{1,64}$/.test(spec.id) && !sources.has(spec.id), "Supply unique local ids");
    const { kind, role = kind === "text" ? "source" : "generate" } = spec;
    if (role === "call") {
      check(kind === "flow" && flows.has(spec.flowId), "Use a subworkflow id from mo_canvas_inspect");
      check(!spec.model && !spec.providerId && !spec.presetId && !spec.prompt && !spec.binding, "Use input port IDs to configure a call");
      const call = makeCall(spec.flowId, { x: 0, y: 0 });
      sources.set(spec.id, call);
      return call;
    }
    const tool = specFor({ role, kind });
    check(
      typeof role === "string" && KINDS.includes(kind) && (tool ? !tool.auto && kind === tool.kind : TYPES.includes(kind) && (kind === "text" ? ["source", "join", "format"] : ["source", "generate"]).includes(role)),
      "Invalid node type " + spec.id
    );
    const n = createNode(kind, role, { x: 0, y: 0 }, catalog);
    if (spec.title !== void 0) n.title = spec.title;
    if (spec.prompt !== void 0) n.prompt = spec.prompt;
    check(typeof n.prompt === "string" && n.prompt.length <= MAX_PROMPT, "Invalid prompt " + spec.id);
    if (combining(n)) {
      if (spec.parts !== void 0) n.parts = spec.parts;
      if (spec.separator !== void 0) n.separator = spec.separator;
    }
    if (tool) {
      if (tool.variable) {
        check(typeof spec.title === "string" && spec.title.trim(), "Name each variable");
        check(spec.conditional === void 0 || typeof spec.conditional === "boolean", "Use a boolean for conditional");
        n.conditional = spec.conditional ?? (n.conditional || [
          ...Array.isArray(spec.fields) ? spec.fields : [],
          ...links.filter((e) => e?.to === spec.id)
        ].some((f) => f?.port === "condition" || f?.port === "b"));
      }
      if (kind === "enum" && !tool.reader) {
        const entry = enumEntries(catalog).find((e) => sameBinding(e.binding, spec.binding));
        check(entry, "Choose an exact model parameter for this enum");
        bindEnum(n, entry);
      }
      check(
        !spec.providerId && !spec.model && !spec.presetId && !spec.parts && !spec.separator,
        "Use fields for built-in tools"
      );
      if (n.prompt) {
        check(Object.hasOwn(n.params, "text"), "This tool has no text field");
        n.params.text = n.prompt;
        n.prompt = "";
      }
    } else if (!generating(n)) {
      check(!(spec.providerId || spec.model || spec.presetId || spec.fields?.length), "Only generator nodes have models and options");
      check(!n.prompt || kind === "text", "A media source is an empty upload slot");
    }
    sources.set(spec.id, n);
    return n;
  });
  const references = [];
  for (const [i, n] of nodes.entries()) if (isReader(n)) {
    const variable2 = sources.get(specs[i].variableId);
    check(isVariable(variable2) && variable2.kind === n.kind, "Select a variable of the matching kind");
    check(!specs[i].fields?.length && !specs[i].binding && !links.some((link) => link?.to === specs[i].id), "Use only variableId for a read");
    n.title = variable2.title;
    if (n.kind === "enum") n.binding = variable2.binding;
    references.push({ id: uid(), from: variable2.id, to: n.id, kind: n.kind, port: "variable" });
  }
  const outputById = new Map([...sources.values()].map((node) => [node.id, node]));
  const freePorts = /* @__PURE__ */ new Map();
  function nextOperand(target) {
    if (!freePorts.has(target)) {
      const spec = specs[nodes.indexOf(target)];
      check(!spec.fields || Array.isArray(spec.fields), "Use an array of fields");
      const used = new Set([...spec.fields || [], ...links.filter((e) => e?.to === spec.id)].map((f) => f?.port));
      const keys = specFor(target).variadic ? OPERANDS : "a";
      freePorts.set(target, Array.from(keys).filter((key) => !used.has(key)));
    }
    const port = freePorts.get(target).shift();
    check(port, "No free input on " + target.role);
    return port;
  }
  const edges = links.map((link) => {
    const origin = sources.get(link?.from), target = sources.get(link?.to);
    check(origin && target && nodes.includes(target), "Use an existing or new output and a new input");
    const outputs = ports(origin, "out", flows);
    const out = link.out || (outputs.length === 1 ? outputs[0].id : void 0);
    const source = isCall(origin) ? outputs.find((p) => p.id === out) : !out && origin;
    check(source, "Select a valid subworkflow output ID with out");
    const tool = specFor(target);
    const port = link.port || tool?.symbol && nextOperand(target) || tool && firstPort(tool, source.kind) || generating(target) && source.kind === "enum" && source.binding?.port || source.kind;
    check(typeof port === "string" && port.length <= 530, "Invalid input port");
    return { id: uid(), from: origin.id, to: target.id, kind: source.kind, port, ...out && { out } };
  });
  for (const [i, n] of nodes.entries()) {
    if (!generating(n) && !specFor(n) && !isCall(n)) continue;
    const spec = specs[i];
    const incoming = edges.filter((e) => e.to === n.id);
    const fields = spec.fields || [];
    check(Array.isArray(fields) && fields.length <= 128 && fields.every((f) => f && typeof f.port === "string" && typeof f.value === "string" && f.value.length <= MAX_PROMPT), "Use {port,value} pairs with string values");
    if (isCall(n)) {
      const assigned2 = new Set(incoming.map((e) => e.port));
      for (const { port, value } of fields) {
        const slot = portFor(n, "in", port, flows);
        check(slot && !MEDIA.includes(slot.kind) && !assigned2.has(port), "Invalid or occupied call input " + port);
        if (slot.kind === "enum") {
          const field = enumEntries(catalog).find((e) => sameBinding(e.binding, slot.binding))?.field;
          check(field && parseField(field, value) !== void 0, "Invalid enum choice");
        } else if (slot.kind === "boolean") check(["true", "false"].includes(value), "Use true or false");
        else if (slot.kind === "number") check(value.trim() && Number.isFinite(Number(value)), "Use a finite number");
        n.params[port] = value;
        assigned2.add(port);
      }
      continue;
    }
    if (specFor(n)?.variadic) {
      const keys = [...incoming, ...fields].map((e) => e.port);
      check(keys.every((key) => key.length === 1 && OPERANDS.includes(key)), "Use operand ports a to z for " + spec.id);
      n.params = resizeOperands(n, Math.max(2, ...keys.map((key) => OPERANDS.indexOf(key) + 1)));
    }
    const tool = specFor(n);
    if (tool) {
      const assigned2 = new Set(incoming.map((e) => e.port));
      if (spec.prompt) {
        check(!assigned2.has("text"), "Conflicting text inputs for " + spec.id);
        assigned2.add("text");
      }
      for (const entry of fields) {
        const field = tool.inputs.find((f) => f.key === entry.port);
        check(
          field && !assigned2.has(entry.port) && validValue(field, entry.value),
          "Unknown, invalid or conflicting field " + spec.id + "." + entry.port
        );
        assigned2.add(entry.port);
        if (field.kind === "enum") {
          const target = enumEntries(catalog).find((item) => sameBinding(item.binding, n.binding));
          check(target && parseField(target.field, entry.value) !== void 0, "Invalid enum field " + spec.id + "." + entry.port);
        }
        n.params[entry.port] = entry.value;
      }
      continue;
    }
    n.presetId = spec.presetId || "";
    const match = preferredModel(catalog, n.kind, (candidate) => {
      if (spec.providerId && candidate.providerId !== spec.providerId || spec.model && candidate.model !== spec.model) return false;
      const test = { ...n, ...modelPatch(candidate) };
      const options2 = fieldList(candidate, test);
      if (!candidate.canGenerate && !incoming.some((e) => MEDIA.includes(e.kind))) return false;
      return fields.every((any2) => options2.some((f) => f.port === any2.port && parseField(f, any2.value) !== void 0)) && incoming.every((e) => {
        const expected = options2.find((f) => f.port === e.port)?.kind || e.port;
        const input = inputFor(test, conversionRole(e.kind, expected) ? expected : e.kind, catalog, e.port);
        const producer = outputById.get(e.from);
        const src = e.out ? portFor(producer, "out", e.out, flows) : producer;
        return !sourceIssue(src, input) && incoming.filter((other) => other.port === e.port).length <= input.max;
      });
    });
    check(match, "No compatible model for " + spec.id + ". Check model IDs, allowed values, reference types and prompt preset.");
    Object.assign(n, modelPatch(match));
    const options = fieldList(match, n);
    const assigned = new Set(incoming.map((e) => e.port));
    for (const entry of fields) {
      check(!assigned.has(entry.port), "Conflicting inputs for " + spec.id + "." + entry.port);
      assigned.add(entry.port);
      const field = options.find((f) => f.port === entry.port);
      Object.assign(n, fieldPatch(n, field, parseField(field, entry.value)));
    }
  }
  for (const edge of [...edges]) {
    const target = outputById.get(edge.to);
    const tool = specFor(target);
    const expected = isCall(target) ? portFor(target, "in", edge.port, flows)?.kind : tool ? tool.inputs.find((f) => wired(f) && f.key === edge.port)?.kind : combining(target) ? "text" : fieldList(findModel(catalog, target), target).find((f) => f.port === edge.port)?.kind || edge.port;
    const role = conversionRole(edge.kind, expected);
    if (!role) continue;
    const adapter = createNode(expected, role, { x: 0, y: 0 }, catalog);
    nodes.push(adapter);
    edges.push({ id: uid(), from: edge.from, to: adapter.id, kind: edge.kind, port: specFor(adapter).inputs[0].key, ...edge.out && { out: edge.out } });
    delete edge.out;
    edge.from = adapter.id;
    edge.kind = expected;
  }
  edges.push(...references);
  const additions = { nodes, edges };
  validateAdditions(board, additions, catalog);
  return additions;
}

// src/editor.js
var blankCatalog = { models: [], presets: {}, active: {} };
var applyNodes = (board, fn) => ({ ...board, nodes: board.nodes.map(fn) });
var Editor = class {
  constructor(session, api = canvasApi(session)) {
    this.api = api;
    this.session = session;
    this.ticket = jobTicket(session);
    this.listeners = /* @__PURE__ */ new Set();
    this.past = [];
    this.future = [];
    this.state = {
      board: emptyBoard(),
      scope: "",
      tabs: [],
      catalog: blankCatalog,
      gate: "loading",
      selected: [],
      wire: null,
      frame: null,
      selectedFrames: [],
      saving: "",
      progress: null,
      toast: null,
      error: null
    };
    this.saved = this.state.board;
    this.revision = 0;
    this.ready = false;
    this.clipboard = null;
    this.sequence = 0;
  }
  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  snapshot = () => this.state;
  set(patch) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) fn();
  }
  notify(code, extra = {}) {
    clearTimeout(this.toastTimer);
    this.set({ toast: { code, ...extra } });
    this.toastTimer = setTimeout(() => this.set({ toast: null }), extra.error ? 6200 : 2800);
  }
  get locked() {
    return !!this.state.gate || !!this.state.progress;
  }
  get project() {
    return this.state.board;
  }
  get scope() {
    return this.state.scope;
  }
  get board() {
    return sheet(this.project, this.scope);
  }
  get globalGraph() {
    if (!this.scope) return this.graph;
    if (this.globalCache?.project !== this.project || this.globalCache.catalog !== this.catalog)
      this.globalCache = { project: this.project, catalog: this.catalog, value: inspect(this.project, this.catalog) };
    return this.globalCache.value;
  }
  get variables() {
    const local = this.board.nodes.filter(isVariable).map((node) => ({ node, key: node.id }));
    return this.scope ? [...local, ...this.project.nodes.filter(isVariable).map((node) => ({ node, key: "@" + node.id, global: true }))] : local;
  }
  variableOf(reader) {
    return reader.globalId ? this.project.nodes.find((n) => n.id === reader.globalId && isVariable(n)) : definition(this.graph, reader);
  }
  switchTab(scope = "", close) {
    if (this.locked || scope && !this.project.flows?.some((f) => f.id === scope)) return;
    const tabs = this.state.tabs.filter((id) => id !== close);
    if (scope && !tabs.includes(scope)) tabs.push(scope);
    this.group = void 0;
    this.set({ scope, tabs, ...scope !== this.scope && { selected: [], wire: null, frame: null, selectedFrames: [], error: null } });
  }
  changeProject(board, scope = this.scope, selected = []) {
    if (this.locked) return;
    const tabs = this.state.tabs.filter((id) => board.flows?.some((f) => f.id === id));
    if (scope && !tabs.includes(scope)) tabs.push(scope);
    return this.commit(board, true, void 0, { tabs, scope, selected, wire: null, frame: null, selectedFrames: [] });
  }
  newFlow(rect, t, fold = false) {
    if (this.locked) return;
    try {
      const { project, flow, call } = createFlow(this, t("subflow"), rect, t, fold);
      if (this.changeProject(project, call ? this.scope : flow.id, call ? [call.id] : [])) return flow;
    } catch (error) {
      this.notify(error.code || "badGraph", { error: true });
    }
  }
  addCall(flowId, point) {
    if (this.locked || !this.graph.flows.has(flowId)) return;
    if (dependsOn(this.graph.flows, flowId, this.scope)) return this.notify("recursiveFlow", { error: true });
    const call = makeCall(flowId, point);
    Object.assign(call, vacantSpot(this.graph, call, point));
    if (this.change({ ...this.board, nodes: [...this.board.nodes, call] })) {
      this.select([call.id]);
      return call;
    }
  }
  deleteFlow(id) {
    if ([this.project, ...this.project.flows].some((layer) => layer.nodes.some((n) => n.flowId === id)))
      return this.notify("flowInUse", { error: true });
    return this.changeProject({ ...this.project, flows: this.project.flows.filter((f) => f.id !== id) }, this.scope === id ? "" : this.scope);
  }
  get catalog() {
    return this.state.catalog;
  }
  get graph() {
    const { nodes, edges, flows } = this.board;
    if (this.cached?.nodes !== nodes || this.cached.edges !== edges || this.cached.flows !== flows || this.cached.catalog !== this.catalog) {
      this.cached = { nodes, edges, flows, catalog: this.catalog, value: inspect(this.board, this.catalog) };
    }
    return this.cached.value;
  }
  get objects() {
    return [...this.board.nodes, ...this.board.frames || []];
  }
  getFrame(id = this.state.frame) {
    return this.board.frames?.find((f) => f.id === id);
  }
  getNode(id) {
    return this.graph.nodes.get(id) || this.graph.runtime?.nodes.get(id);
  }
  get runtime() {
    return this.graph.runtime || this.graph;
  }
  owner(id) {
    return this.graph.plan?.owners.get(id) || id;
  }
  async refresh(manual = false) {
    if (this.state.progress) return;
    const seq = ++this.sequence;
    if (!this.ready) this.set({ gate: "loading" });
    try {
      const catalog = await this.api.catalog();
      if (seq !== this.sequence || this.task) return;
      if (!catalog.models.some((m) => !m.unavailable)) {
        this.set({ gate: "noModels", catalog });
        return;
      }
      if (!this.ready) {
        const data = await this.api.load();
        if (seq !== this.sequence) return;
        this.revision = data.revision;
        this.saved = readBoard(data.board);
        this.ready = true;
        this.set({ board: this.saved, scope: "", tabs: [], selected: [], wire: null, frame: null, selectedFrames: [], saving: "saved" });
      }
      this.set({ gate: "", catalog });
      if (this.resume()) return;
      if (manual) this.notify("refreshed");
    } catch (error) {
      if (seq === this.sequence && !this.task) this.set({ gate: error.code || "requestFailed" });
    }
  }
  change(board, history = true, group) {
    if (this.locked) return;
    if ((board.frames?.length || 0) > MAX_FRAMES || board.nodes.length > MAX_NODES || board.edges.length > 3e3) return this.notify("tooLarge", { error: true });
    try {
      const before = this.board;
      const topology = board.edges !== before.edges || board.nodes.length !== before.nodes.length;
      if (topology && needsPlan(board)) expandGraph(board);
      board = accommodate(before, board, this.graph, this.catalog);
      const project = storeSheet(this.project, this.scope, board, before);
      if (this.scope && topology) {
        const flows = flowMap(project);
        for (const flow of flows.values()) if (flow.id !== this.scope && dependsOn(flows, flow.id, this.scope))
          expandGraph(sheet(project, flow.id));
        if (needsPlan(project)) expandGraph(project);
      }
      return this.commit(project, history, group);
    } catch (error) {
      this.notify(error.code || "badGraph", { error: true });
    }
  }
  commit(board, history, group, extra = {}) {
    if (history) {
      const now = Date.now();
      if (!group || this.group !== group || typeof group !== "symbol" && this.groupTime < now - 650) {
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
      }
      this.group = group;
      this.groupTime = now;
      this.future.length = 0;
    }
    this.set({ board, error: null, ...extra });
    this.queueSave();
    return true;
  }
  queueSave() {
    clearTimeout(this.timer);
    if (this.state.saving === "conflict") return;
    this.set({ saving: "saving" });
    this.timer = setTimeout(() => this.save(), 450);
  }
  async save() {
    clearTimeout(this.timer);
    if (!this.ready || this.state.saving === "conflict") return;
    if (this.writing) return this.writing;
    this.writing = this.flush();
    try {
      await this.writing;
    } finally {
      this.writing = null;
    }
  }
  async flush() {
    while (this.saved !== this.project) {
      const board = this.project;
      try {
        const { revision } = await this.api.save(board, this.revision);
        this.revision = revision;
        this.saved = board;
        if (this.task?.job) this.rememberJob();
      } catch (error) {
        this.set({ saving: error.code === "conflict" ? "conflict" : "saveFailed" });
        this.notify(this.state.saving, { error: true });
        return;
      }
    }
    this.set({ saving: "saved" });
  }
  async reload() {
    if (this.state.progress || this.writing) return;
    clearTimeout(this.timer);
    this.ready = false;
    this.past = [];
    this.future = [];
    await this.refresh();
  }
  view(view) {
    if (this.state.gate || view === this.board.view) return;
    this.set({ board: replaceSheet(this.project, this.scope, { ...this.board, view }) });
    this.queueSave();
  }
  checkpoint() {
    return { board: this.project, scope: this.scope, tabs: this.state.tabs, selected: this.state.selected, wire: this.state.wire, frame: this.state.frame, selectedFrames: this.state.selectedFrames };
  }
  history(redo = false) {
    if (this.locked) return;
    const stack = redo ? this.future : this.past;
    if (!stack.length) return;
    (redo ? this.past : this.future).push(this.checkpoint());
    this.group = void 0;
    const previous = stack.pop();
    const board = previous.scope === this.scope ? replaceSheet(previous.board, this.scope, { ...sheet(previous.board, this.scope), view: this.board.view }) : previous.board;
    this.set({ ...previous, board, error: null });
    this.queueSave();
  }
  select(ids, wire = null, frame = null, selectedFrames = frame ? [frame] : []) {
    this.set({ selected: ids, wire, frame: selectedFrames[0] || null, selectedFrames });
  }
  selectFrame(id) {
    this.select([], null, id);
  }
  contents(id = this.state.frame) {
    const f = this.getFrame(id);
    return f ? members(this.board, f, this.graph) : { nodes: [], frames: [] };
  }
  addFrame(at, title, group) {
    const frame = framed(this.board, this.state.selected, this.graph, at, title, this.state.selectedFrames);
    if (this.change({ ...this.board, frames: [...this.board.frames || [], frame] }, true, group)) {
      this.selectFrame(frame.id);
      return frame;
    }
  }
  patchFrame(id, patch, group) {
    const frames = this.board.frames.map((f) => f.id === id ? { ...f, ...patch } : f);
    this.change({ ...this.board, frames }, true, group);
  }
  // Capture members at pointer-down so dragging across another group never picks it up.
  selectionIds() {
    const ids = /* @__PURE__ */ new Set([...this.state.selected, ...this.state.selectedFrames]);
    for (const id of this.state.selectedFrames) {
      const { nodes, frames } = this.contents(id);
      for (const n of [...nodes, ...frames]) ids.add(n.id);
    }
    return ids;
  }
  moveSelection(dx, dy, group, ids = this.selectionIds()) {
    const move = (n) => ids.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n;
    this.change({ ...this.board, frames: this.board.frames.map(move), nodes: this.board.nodes.map(move) }, true, group);
  }
  dragFrame(id, dx, dy, group, contents = this.contents(id), resize = false) {
    const frame = this.getFrame(id);
    if (!frame) return;
    if (resize) return this.patchFrame(id, resizeFrame(frame, dx, dy), group);
    this.moveSelection(dx, dy, group, /* @__PURE__ */ new Set([id, ...contents.nodes.map((n) => n.id), ...contents.frames.map((f) => f.id)]));
  }
  expand(id, rect) {
    const node = this.getNode(id);
    if (!node || !multiple(node)) return;
    try {
      const group = expandRows(this.board, this.graph, node, toolValue(this.graph, node).items, this.catalog);
      const board = append(this.board, group);
      board.view = fit(group.frames.slice(0, 3), rect);
      if (this.change(board)) this.selectFrame(group.frames[0].id);
    } catch (error) {
      this.notify(error.message === "batchLimit" ? "batchLimit" : "tooLarge", { error: true });
    }
  }
  // Limit "run all" to active branches ending at a sink. An explicitly
  // selected task can still be run independently to inspect an alternative.
  targets(scope) {
    const graph = this.runtime, plan = this.graph.plan;
    let pool = scope || this.board.nodes;
    if (plan) {
      const allowed = new Set(pool.map((n) => n.id));
      const exposed = plan.exposed;
      pool = plan.board.nodes.filter((n) => {
        const owner = this.owner(n.id);
        if (!allowed.has(owner)) return false;
        if (owner === n.id || exposed.has(n.id)) return true;
        const call = this.getNode(owner);
        return isCall(call) && !this.graph.flows.get(call.flowId).nodes.find((x) => x.role === "return").ports.length;
      });
    }
    const ids = new Set(pool.map((n) => n.id));
    const sinks = new Set(pool.filter((n) => !graph.outgoing.get(n.id).some((e) => ids.has(e.to))).map((n) => n.id));
    const live = new Set(sinks);
    for (const id of live) for (const e of graph.incoming.get(id)) {
      if (ids.has(e.from) && !graph.inactive.has(e.id)) live.add(e.from);
    }
    return pool.filter((n) => live.has(n.id) && (executes(n) || sinks.has(n.id) && graph.pending.has(n.id))).map((n) => n.id);
  }
  selectedTargets() {
    const nodes = this.state.selected.map((id) => this.getNode(id)).filter(Boolean);
    return nodes.length ? this.targets(nodes) : [];
  }
  modeLocked(id) {
    return this.graph.incoming.get(id).some((e) => e.port === "condition" || e.port === "b");
  }
  patch(id, patch, group) {
    const node = this.getNode(id);
    let readers2;
    if (isVariable(node)) {
      if (patch.conditional === false && this.modeLocked(id)) return this.notify("lockMode", { error: true });
      if (patch.title !== void 0) {
        const title = patch.title.trim();
        if (!title || title.length > 120 || this.board.nodes.some((n) => n !== node && isVariable(n) && nameKey(n.title) === nameKey(title)))
          return this.notify("duplicateVariable", { error: true });
        patch = { ...patch, title };
        readers2 = new Set(this.graph.outgoing.get(id).filter(reference).map((e) => e.to));
      }
    } else if (isReader(node) && patch.title !== void 0) return;
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, ...patch } : readers2?.has(n.id) ? { ...n, title: patch.title } : n);
    if (readers2 && !this.scope && board.flows) board.flows = board.flows.map((f) => applyNodes(
      f,
      (n) => n.globalId === id ? { ...n, title: patch.title } : n
    ));
    return this.change(Object.keys(patch).every((k) => ["title", "expanded"].includes(k)) ? board : dirtyFrom(board, [id]), true, group);
  }
  changeOperands(id, delta) {
    const node = this.getNode(id);
    const spec = specFor(node);
    if (this.locked || !spec?.variadic || Math.abs(delta) !== 1) return;
    const count = spec.inputs.length + delta;
    if (count < 2 || count > OPERANDS.length) return;
    if (delta < 0 && this.graph.incoming.get(id).some((e) => portOf(e) === OPERANDS[count])) return;
    this.patch(id, { params: resizeOperands(node, count) });
  }
  addDraft(draft, rect) {
    if (this.locked || !draft) return false;
    try {
      if (this.scope && draft.edges.some((edge) => this.project.nodes.some((node) => node.id === edge.from))) this.switchTab("");
      const { combined, index: index2 } = validateAdditions(this.board, draft, this.catalog);
      const ids = new Set(draft.nodes.map((n) => n.id));
      const sub = { ...emptyBoard(), flows: this.project.flows, nodes: draft.nodes, edges: draft.edges.filter((e) => ids.has(e.from)) };
      const arranged = arrange(sub, inspect(sub, this.catalog));
      const old = this.objects.length && bounds(this.objects, this.graph);
      const x = old ? old.x + old.width + 125 : 0;
      const y = old ? old.y : 0;
      const added = arranged.nodes.map((n) => ({ ...n, x: n.x + x, y: n.y + y }));
      const frame = draft.frame && framed({ ...combined, nodes: added }, [...ids], index2, { x, y }, draft.title || "");
      const board = readBoard({
        ...combined,
        nodes: [...this.board.nodes, ...added],
        ...frame && { frames: [...combined.frames, frame] },
        view: fit(frame ? [frame] : added, rect, index2)
      });
      if (!this.change(board)) return false;
      if (frame) this.selectFrame(frame.id);
      else this.select([...ids]);
      this.notify("draftAdded");
      return true;
    } catch {
      this.notify("draftStale", { error: true });
      return false;
    }
  }
  addReader(variableId, position, pin) {
    const variable2 = this.variables.find((v) => v.key === variableId)?.node;
    if (this.locked || !isVariable(variable2) || pin && pin.side !== "in") return;
    if (variable2.kind === "enum" && !variable2.binding) return this.notify("missingEnum", { error: true });
    const node = createNode(variable2.kind, "readVariable", position, this.catalog);
    Object.assign(node, vacantSpot(this.graph, node, position));
    node.title = variable2.title;
    if (variable2.kind === "enum") node.binding = variable2.binding;
    const link = { id: uid(), from: variable2.id, to: node.id, kind: variable2.kind, port: "variable" };
    if (variableId.startsWith("@")) node.globalId = variable2.id;
    let board = { ...this.board, nodes: [...this.board.nodes, node], edges: node.globalId ? this.board.edges : [...this.board.edges, link] };
    if (pin) {
      const issue = connectionIssue(inspect(board, this.catalog), this.catalog, node.id, pin.id, pin.kind, pin.port);
      if (issue) return this.notify(issue, { error: true });
      const edge = { id: uid(), from: node.id, to: pin.id, kind: pin.kind, port: pin.port || pin.kind };
      board = dirtyFrom({ ...board, edges: [...board.edges, edge] }, [pin.id]);
    }
    if (this.change(board)) {
      this.select([node.id]);
      return node;
    }
  }
  bindReader(id, variableId) {
    const node = this.getNode(id), variable2 = this.variables.find((v) => v.key === variableId)?.node;
    if (this.locked || !isReader(node) || !canRead(variable2, node) || this.variableOf(node) === variable2) return;
    if (descendants(this.graph.outgoing, [id]).has(variableId)) return this.notify("cycle", { error: true });
    const edges = this.board.edges.filter((e) => e.to !== id);
    const globalId = variableId.startsWith("@") ? variable2.id : void 0;
    if (!globalId) edges.push({ id: uid(), from: variableId, to: id, kind: node.kind, port: "variable" });
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, title: variable2.title, globalId } : n);
    return this.change(dirtyFrom({ ...board, edges }, [id]));
  }
  add(kind, role, position, pin, values = {}) {
    const node = { ...createNode(kind, role, freeSpot(this.board.nodes, position), this.catalog), ...values };
    let board = { ...this.board, nodes: [...this.board.nodes, node] };
    if (isVariable(node)) {
      node.title = freeName(this.board.nodes, node.title.trim() || role);
      if (pin) {
        const parent = this.getNode(pin.id);
        if (!parent || pin.kind !== kind) return this.notify("wrongType", { error: true });
        if (pin.side === "out") node.conditional = false;
        else {
          const [edge] = this.edgesFor(pin);
          if (edge) {
            if (this.graph.invalid.has(edge.id)) return this.notify(this.graph.invalid.get(edge.id), { error: true });
            node.conditional = false;
            board.edges = board.edges.map((e) => e === edge ? { ...e, to: node.id, port: "a" } : e);
          } else if (kind !== "enum") {
            const field = this.graph.fields.get(pin.id)?.find((f) => f.port === pin.port);
            const slot = portFor(parent, "in", pin.port, this.graph.flows);
            const value = slot ? parent.params?.[pin.port] ?? slot.value : field ? fieldValue(parent, field) : combining(parent) ? parent.parts.find((_, i) => partKey(i) === pin.port) : generating(parent) ? parent.prompt : parent.params?.[pin.port];
            if (value != null && (kind === "text" || value !== "")) node.params.a = String(value);
          }
        }
      }
    }
    if (pin) {
      if (node.kind === "enum" && pin.kind === "enum") {
        const parent = this.getNode(pin.id);
        const binding = pin.side === "in" ? inputFor(parent, pin.kind, this.catalog, pin.port, this.graph)?.binding : sourceNode(this.graph, pin.id, pin.port)?.binding;
        const entry = enumEntries(this.catalog).find((e) => sameBinding(e.binding, binding));
        if (!entry) return this.notify("missingEnum", { error: true });
        const initial = generating(parent) ? fieldValue(parent, entry.field) : pin.side === "in" ? parent.params?.[pin.port] ?? portFor(parent, "in", pin.port, this.graph.flows)?.value : textOutput(this.graph, pin.id, pin.port);
        bindEnum(node, entry, initial);
      }
      if (pin.side === "out" && generating(node)) {
        const source = sourceNode(this.graph, pin.id, pin.port);
        const model = source && modelForLink(this.catalog, kind, source);
        if (!model) return this.notify("unsupported", { error: true });
        Object.assign(node, modelPatch(model), { presetId: initialPreset(kind, model) });
        if (pin.kind === "text" && fixed(presetOf(this.catalog, node))) node.presetId = "";
      }
      const from = pin.side === "out" ? pin.id : node.id;
      const to = pin.side === "in" ? pin.id : node.id;
      const port = pin.side === "in" ? pin.port || pin.kind : combining(node) ? partKey(0) : specFor(node) ? firstPort(specFor(node), pin.kind) : pin.kind === "enum" ? sourceNode(this.graph, pin.id, pin.port).binding.port : pin.kind;
      const out = pin.side === "out" && flowNode(this.getNode(pin.id)) ? pin.port : void 0;
      const issue = connectionIssue(inspect(board, this.catalog), this.catalog, from, to, pin.kind, port, false, out);
      if (issue) {
        this.notify(issue, { error: true });
        return;
      }
      board = dirtyFrom({ ...board, edges: [...board.edges, { id: uid(), from, to, kind: pin.kind, port, ...out && { out } }] }, [to]);
    }
    if (isVariable(node)) Object.assign(node, vacantSpot(this.graph, node, position));
    if (this.change(board)) {
      this.select([node.id]);
      return node;
    }
  }
  link(first, last) {
    if (first.side === last.side) return this.notify("wrongType", { error: true });
    const [out, input] = first.side === "out" ? [first, last] : [last, first];
    const to = input.id, from = out.id;
    let { kind, port = kind } = input;
    let nodes = this.board.nodes, graph = this.graph;
    if (input.append) {
      const target = graph.nodes.get(to), spec = specFor(target);
      if (!spec?.variadic || spec.inputs.length >= OPERANDS.length || this.locked) return;
      const count = spec.inputs.length + 1;
      kind = spec.inputs[0].kind;
      port = OPERANDS[count - 1];
      nodes = nodes.map((n) => n !== target ? n : { ...n, params: resizeOperands(n, count) });
      graph = inspect({ ...this.board, nodes }, this.catalog);
    }
    const outputId = flowNode(graph.nodes.get(from)) ? out.port : void 0;
    const issue = connectionIssue(graph, this.catalog, from, to, kind, port, true, outputId);
    if (issue) return this.notify(issue, { error: true });
    const edges = [...this.board.edges];
    const source = sourceNode(graph, from, outputId);
    const role = conversionFor(graph, from, to, kind, outputId);
    let origin = source;
    if (role) {
      const at = conversionSpot(graph, graph.nodes.get(from), graph.nodes.get(to), port, outputId);
      origin = createNode(kind, role, at, this.catalog);
      nodes = [...nodes, origin];
      edges.push({ id: uid(), from, to: origin.id, kind: source.kind, port: specFor(origin).inputs[0].key, ...outputId && { out: outputId } });
    }
    edges.push({ id: uid(), from: origin.id, to, kind, port, ...!role && outputId && { out: outputId } });
    if (this.change(dirtyFrom({ ...this.board, nodes, edges }, [to]))) this.select([to]);
  }
  edgesFor({ id, side, port, kind }) {
    return side === "out" ? (this.graph.outgoing.get(id) || []).filter((e) => !reference(e) && (!e.out || !port || e.out === port)) : (this.graph.incoming.get(id) || []).filter((edge) => portOf(edge) === (port || kind));
  }
  unlink(pin) {
    const wires = this.edgesFor(pin).map((e) => e.id);
    if (wires.length) this.remove([], wires);
  }
  remove(ids = this.state.selected, wire = this.state.wire) {
    const frames = wire ? this.board.frames : this.board.frames.filter((f) => !this.state.selectedFrames.includes(f.id));
    if (!ids.length && !wire && frames.length === this.board.frames.length) return;
    const removed = new Set(Array.isArray(wire) ? wire : [wire]);
    const { board, dropped } = disconnect(
      { ...this.board, frames },
      (e) => removed.has(e.id),
      ids.filter((id) => !boundary(this.getNode(id)))
    );
    if (this.change(dirtyFrom(board, dropped.map((e) => e.to)))) this.select([]);
  }
  reorder(id, direction) {
    const edges = [...this.board.edges];
    const current = edges.find((e) => e.id === id);
    const group = edges.filter((e) => e.to === current.to && portOf(e) === portOf(current));
    const other = group[group.indexOf(current) + direction];
    if (!other) return;
    const a = edges.indexOf(current), b = edges.indexOf(other);
    [edges[a], edges[b]] = [other, current];
    this.change(dirtyFrom({ ...this.board, edges }, [current.to]));
  }
  exportSelection() {
    return portableSelection(this);
  }
  selection(mode) {
    const selected = this.selectionIds();
    if (mode) {
      for (const n of this.board.nodes) if (boundary(n)) selected.delete(n.id);
    }
    if (!selected.size) return;
    if (mode === "export") {
      const required = new Set(this.board.edges.filter((e) => reference(e) && selected.has(e.to)).map((e) => e.from));
      for (const id of required) {
        selected.add(id);
        for (const edge of this.graph.incoming.get(id)) required.add(edge.from);
      }
    }
    return {
      nodes: this.board.nodes.filter((n) => selected.has(n.id)),
      edges: this.board.edges.filter((e) => selected.has(e.to) && (selected.has(e.from) || mode === "copy" && reference(e))),
      frames: this.board.frames.filter((f) => selected.has(f.id))
    };
  }
  copy() {
    const fragment = this.selection("copy");
    if (fragment) this.clipboard = { ...fragment, sourceScope: this.scope };
    return fragment;
  }
  cut() {
    const fragment = this.copy();
    if (!fragment) return;
    if (!fragment.frames.length) return this.remove();
    const frames = this.board.frames.filter((f) => !fragment.frames.includes(f));
    const { board, dropped } = disconnect({ ...this.board, frames }, () => false, fragment.nodes.map((n) => n.id));
    if (this.change(dirtyFrom(board, dropped.map((e) => e.to)))) this.select([]);
  }
  paste(point, fragment = this.clipboard, rect) {
    if (!fragment || this.locked || !(fragment.nodes.length || fragment.frames?.length)) return;
    const box = bounds([...fragment.nodes, ...fragment.frames || []], this.graph);
    const dx = point ? point.x - box.x : fragment.frames?.length ? box.width + 54 : 44;
    const dy = point ? point.y - box.y : fragment.frames?.length ? 0 : 48;
    const group = duplicateFragment(fragment, dx, dy);
    const ids = new Set(group.nodes.map((n) => n.id));
    const byId = new Map(group.nodes.map((n) => [n.id, n]));
    group.edges = group.edges.filter((e) => {
      if (!reference(e) || ids.has(e.from)) return true;
      if (fragment.sourceScope === this.scope) return this.graph.nodes.has(e.from);
      if (!fragment.sourceScope && this.scope && this.project.nodes.some((n) => n.id === e.from))
        byId.get(e.to).globalId = e.from;
      return false;
    });
    if (!this.scope) {
      for (const n of group.nodes) if (n.globalId) {
        if (canRead(this.getNode(n.globalId), n)) group.edges.push({ id: uid(), kind: n.kind, from: n.globalId, to: n.id, port: "variable" });
        delete n.globalId;
      }
    }
    try {
      const imported = !!fragment.flows?.length;
      const host = imported ? importedFlows(this.project, fragment, group) : this.board;
      const board = append(host, group);
      if (rect) board.view = fit([...group.nodes, ...group.frames], rect, inspect(board, this.catalog));
      if (imported ? this.changeProject(board, "") : this.change(board)) {
        if (group.frames.length) this.selectFrame(group.frames[0].id);
        else this.select(group.nodes.map((n) => n.id));
        if (fragment === this.clipboard) this.clipboard = { ...group, sourceScope: this.scope };
        return true;
      }
    } catch (error) {
      this.notify(["cycle", "recursiveFlow", "flowLimit"].includes(error.code) ? error.code : "tooLarge", { error: true });
    }
  }
  move(ids, dx, dy, group) {
    this.change(applyNodes(this.board, (n) => ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n), true, group);
  }
  tidy(rect) {
    const board = tidyBoard(this.board, this.graph, this.catalog);
    this.change({ ...board, view: fit([...board.nodes, ...board.frames || []], rect, this.graph) });
  }
  template(rect) {
    const text2 = createNode("text", "source", { x: 0, y: 0 }, this.catalog);
    const image = createNode("image", "generate", { x: WIDTH + 86, y: 0 }, this.catalog);
    const video = createNode("video", "generate", { x: 2 * (WIDTH + 86), y: 0 }, this.catalog);
    const start = preferredModel(this.catalog, "image", (m) => m.canGenerate && m.inputs.text);
    const finish = modelForLink(this.catalog, "video", image);
    if (!start || !finish) return this.notify("noTemplate", { error: true });
    Object.assign(image, modelPatch(start), { presetId: "" });
    Object.assign(video, modelPatch(finish), { presetId: "" });
    const nodes = [text2, image, video];
    this.change({ ...emptyBoard(), flows: this.project.flows, nodes, edges: [
      { id: uid(), from: text2.id, to: image.id, kind: "text" },
      { id: uid(), from: image.id, to: video.id, kind: "image" }
    ], view: fit(nodes, rect) });
    this.select([text2.id]);
  }
  async upload(file, position, pin, replace) {
    if (this.locked || !file) return;
    if (!replace && (!pin || pin.kind === "text") && /\.(txt|csv|tsv|md|json)$/i.test(file.name)) {
      try {
        if (file.size > 64e3) return this.notify("tooLarge", { error: true });
        const text2 = await file.text();
        if (text2.length > 16e3) return this.notify("tooLarge", { error: true });
        const role = /\.(csv|tsv)$/i.test(file.name) ? "table" : /\.json$/i.test(file.name) ? "pickJson" : "document";
        const defaults = createNode("text", role, position, this.catalog).params;
        return this.add("text", role, position, pin, { params: { ...defaults, text: text2 }, title: file.name.slice(0, 120) });
      } catch {
        return this.notify("badReference", { error: true });
      }
    }
    const kind = file.type.startsWith("audio/") ? "audio" : file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : "";
    if (!kind || pin && pin.kind !== kind || replace && replace.kind !== kind) return this.notify("badReference", { error: true });
    if (pin && !inputFor(this.getNode(pin.id), kind, this.catalog, pin.port || kind, this.graph)?.local) return this.notify("unsupported", { error: true });
    try {
      const data = await this.api.upload(kind, file);
      if (this.locked) throw new Error();
      const patch = { asset: data.asset, url: "", title: file.name.slice(0, 120) };
      if (replace && this.getNode(replace.id)) this.patch(replace.id, patch);
      else this.add(kind, "source", position, pin, patch);
    } catch (error) {
      this.notify(error.code || "requestFailed", { error: true });
    }
  }
  chooseResult(id, index2) {
    const node = this.getNode(id);
    const results = [...node.results];
    results.unshift(...results.splice(index2, 1));
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, results, dirty: false } : n);
    this.change(dirtyFrom(board, this.graph.outgoing.get(id).filter((e) => !this.graph.inactive.has(e.id)).map((e) => e.to)));
  }
  check(ids) {
    try {
      return planRun(this.board, this.catalog, ids);
    } catch (error) {
      const id = this.owner(error.node);
      this.select(id ? [id] : []);
      this.set({ error: { id, code: error.code } });
      this.notify(error.code, { error: true });
      return [];
    }
  }
  rememberJob() {
    const { id, job } = this.task;
    this.ticket.set({ id, job, revision: this.revision, ...this.scope && { scope: this.scope } });
  }
  resume() {
    const ticket = this.ticket.get();
    if (!ticket || this.locked) return false;
    if (ticket.scope && ticket.scope !== this.scope && ticket.revision === this.revision) this.switchTab(ticket.scope);
    if (ticket.revision !== this.revision || !executes(this.getNode(ticket.id)) || specFor(this.getNode(ticket.id))?.run === "local" || this.saved !== this.project) {
      this.ticket.set(null);
      this.notify("jobChanged", { error: true });
      return true;
    }
    void this.run([ticket.id], ticket);
    return true;
  }
  async run(ids, ticket) {
    if (this.locked || !ticket && this.resume()) return;
    const order = ticket ? [ticket.id] : this.check(ids);
    if (!order.length) return;
    const task = { cancel: false, controller: new AbortController() };
    this.task = task;
    this.set({ error: null, progress: { order, step: 0 } });
    try {
      for (const [step, id] of order.entries()) {
        if (task.cancel) break;
        this.set({ progress: { order, step } });
        if (!ticket && this.saved !== this.project) {
          await this.save();
          if (this.saved !== this.project) throw Object.assign(new Error(this.state.saving), { code: this.state.saving });
          if (task.cancel) break;
        }
        const node = this.getNode(id);
        task.id = id;
        if (!ticket && step > 0) planRun(this.board, this.catalog, [id]);
        let result;
        if (specFor(node)?.run === "local") result = await runLocal({ graph: this.runtime, api: this.api }, node, task.controller.signal);
        else {
          task.job = ticket?.job ?? uid();
          this.rememberJob();
          result = await waitForResult(this.api, task, ticket ? void 0 : requestFor(node, this.graph));
          task.job = null;
        }
        const results = [result, ...node.results.filter((r) => (r.asset ?? r.text) !== (result.asset ?? result.text))].slice(0, 12);
        const board = recordResult(this.board, this.graph.plan, id, results);
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
        this.future.length = 0;
        this.group = void 0;
        const marked = dirtyFrom(board, this.runtime.outgoing.get(id).filter((e) => !this.runtime.inactive.has(e.id)).map((e) => e.to));
        const updated = accommodate(this.board, marked, this.graph, this.catalog);
        this.set({ board: replaceSheet(this.project, this.scope, updated) });
        await this.save();
        if (this.saved !== this.project) throw Object.assign(new Error(this.state.saving), { code: this.state.saving, pending: true });
        this.ticket.set(null);
      }
      this.notify(task.cancel ? "cancelled" : ticket ? "recovered" : order.every((id) => specFor(this.getNode(id))?.run === "local") ? "processed" : "complete");
    } catch (error) {
      if (!error.pending) this.ticket.set(null);
      const code = task.cancel ? "cancelled" : error.uncertain ? "uncertain" : error.code || "requestFailed";
      const id = this.owner(order[this.state.progress.step]);
      this.set({ error: { id, code, http: error.http } });
      this.notify(code, { error: true });
    } finally {
      this.task = null;
      this.set({ progress: null });
    }
  }
  stop() {
    if (!this.task) return;
    this.task.cancel = true;
    this.task.controller.abort();
    if (this.task.job) this.api.cancel(this.task.job).catch(() => {
    });
    this.set({ progress: { ...this.state.progress, stopping: true } });
  }
};

// src/workspace.jsx
var import_react14 = __toESM(require("react"), 1);
var import_react_dom2 = require("react-dom");

// src/recipes.js
var recipes = [
  { key: "recipeTable", icons: ["table", "replaceText", "document"] },
  { key: "recipeCompare", icons: ["resize", "compare", "palette"] },
  { key: "recipeVideo", icons: ["video", "still", "collage"] },
  { key: "recipeDraft", icons: ["document", "writeText", "branch"] }
];
function makeRecipe(key, t, editor) {
  const nodes = [], edges = [];
  function add(id, role, kind = "text", fields = {}, title = "") {
    nodes.push({ id, kind, role, title, fields: Object.entries(fields).map(([port, value]) => ({ port, value })) });
  }
  const link = (from, to, port) => edges.push({ from, to, port });
  switch (key) {
    case "recipeTable": {
      const csv = [t("document"), t("sampleDay"), t("sampleNight")].map((s) => '"' + s.replaceAll('"', '""') + '"').join("\n");
      add("rows", "table", "text", { text: csv });
      add("names", "replaceText", "text", { find: t("sampleRiver"), sub: t("sampleLake") });
      add("out", "document");
      link("rows", "names");
      link("names", "out");
      break;
    }
    case "recipeDraft":
      add("source", "document", "text", { text: t("sampleDay") });
      add("rewrite", "writeText", "text", { instruction: t("instructionExample") });
      add("pick", "branch");
      link("source", "rewrite");
      link("source", "pick", "a");
      link("rewrite", "pick", "b");
      break;
    case "recipeCompare":
      add("original", "source", "image");
      add("square", "resize", "image");
      add("pair", "compare", "image", { take: "b" });
      add("colors", "palette");
      link("original", "square");
      link("original", "pair");
      link("square", "pair");
      link("original", "colors");
      break;
    case "recipeVideo":
      add("video", "source", "video");
      add("spread", "collage", "image", { columns: "3" });
      for (const s of ["0", "1", "2"]) {
        add("frame" + s, "still", "image", { second: s }, t("still") + " · " + s + "s");
        link("video", "frame" + s);
        link("frame" + s, "spread");
      }
      break;
    default:
      throw new Error("badGraph");
  }
  return { ...compileWorkflow({ nodes, edges }, emptyBoard(), editor.catalog), title: t(key), frame: true };
}

// src/frame.jsx
var import_react2 = __toESM(require("react"), 1);

// src/icons.jsx
var import_react = __toESM(require("react"), 1);
var paths = {
  frame: "M8 3H4Q3 3 3 4V9M15 3H20Q21 3 21 4V9M3 15V20Q3 21 4 21H9M21 15V20Q21 21 20 21H15M7 8H17M7 12H13",
  grip: "M8 20L20 8M14 20L20 14",
  document: "M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H14",
  list: "M4 5H5M4 12H5M4 19H5M9 5H20M9 12H20M9 19H20",
  table: "M3 4H21V20H3ZM3 9H21M3 14H21M10 9V20",
  pickJson: "M8 3Q5 3 5 6V9Q5 12 2 12Q5 12 5 15V18Q5 21 8 21M16 3Q19 3 19 6V9Q19 12 22 12Q19 12 19 15V18Q19 21 16 21M10 15L14 9",
  replaceText: "M4 7H20L16 3M20 17H4L8 21M4 12H8M16 12H20",
  number: "M10 4L7 20M17 4L14 20M5 9H20M4 15H19",
  boolean: "M8 7H16A5 5 0 0 1 16 17H8A5 5 0 0 1 8 7ZM16 10A2 2 0 1 0 16 14A2 2 0 1 0 16 10",
  enum: "M4 5H20V19H4ZM8 10L12 14L16 10",
  convert: "M10 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM10 8C14 8 10 16 14 16M16 12H20Q22 12 22 14V18Q22 20 20 20H16Q14 20 14 18V14Q14 12 16 12Z",
  numberCompare: "M4 5L11 12L4 19M14 9H21M14 15H21",
  logic: "M6 5H12A7 7 0 0 1 12 19H6ZM2 9H6M2 15H6M19 12H22",
  math: "M4 7H10M7 4V10M14 7H20M5 14L10 19M5 19L10 14M14 15H20M14 19H20",
  variable: "M7 4H5Q3 4 3 7V17Q3 20 5 20H7M17 4H19Q21 4 21 7V17Q21 20 19 20H17M8 9L11 16H12L16 9",
  readVariable: "M10 5H5Q3 5 3 7V17Q3 19 5 19H10M8 12H21M16 7L21 12L16 17",
  subflow: "M3 6H7V10H3ZM17 14H21V18H17ZM7 8H10Q12 8 12 10V14Q12 16 14 16H17M3 16H8M16 8H21",
  library: "M4 4H20Q21 4 21 5V19Q21 20 20 20H4Q3 20 3 19V5Q3 4 4 4ZM14 4V20M17 8H18M17 12H18",
  start: "M7 4L20 12L7 20Z",
  return: "M20 5V12Q20 15 17 15H4M9 10L4 15L9 20",
  branch: "M4 5H7Q11 5 11 9V15Q11 19 7 19H4M11 12H21L17 8M21 12L17 16",
  writeText: "M3 19L6 13L16 3L21 8L11 18L4 20ZM13 6L18 11M15 20H21M4 3V9M1 6H7",
  resize: "M4 10V4H10M14 20H20V14M20 10V4H14M10 20H4V14M4 4L10 10M20 20L14 14",
  collage: "M3 4H21V20H3ZM11 4V20M11 12H21",
  compare: "M12 2V22M8 5H3V19H8M16 5H21V19H16M8 10L6 12L8 14M16 10L18 12L16 14",
  still: "M3 4H21V20H3ZM3 9H21M5 4L8 9M11 4L14 9M17 4L20 9M10 12L15 14.5L10 17Z",
  palette: "M12 3A9 9 0 1 0 12 21C16 21 10 15 15 15H17C24 15 21 3 12 3ZM7 11V12M10 7V8M15 7V8M18 10V11",
  trimAudio: "M4 4H7V20H4M20 4H17V20H20M10 9V15M14 6V18",
  chat: "M3 6Q3 3 6 3H18Q21 3 21 6V15Q21 18 18 18H10L5 21V18Q3 18 3 15ZM7 9H17M7 13H13",
  canvas: "M1.7 17V7M1.7 10.3C1.7 6 7.5 6 7.5 10.3V17M7.5 10.3C7.5 6 12 5.9 13.6 10L15.4 14.4C17.3 19.2 22.3 17.3 22.3 12C22.3 6.7 17.3 4.8 15.4 9.6L13.6 14Q12.4 17 11.45 17",
  text: "M4 7V4H20V7M12 4V20M8 20H16",
  join: "M3 5H7C13 5 9 12 15 12H21M3 19H7C13 19 9 12 15 12M17 8L21 12L17 16",
  format: "M9 3Q6 3 6 6V9Q6 12 3 12Q6 12 6 15V18Q6 21 9 21M15 3Q18 3 18 6V9Q18 12 21 12Q18 12 18 15V18Q18 21 15 21M10 12H14",
  image: "M5 3.8H19Q21 3.8 21 6V18Q21 20.2 19 20.2H5Q3 20.2 3 18V6Q3 3.8 5 3.8ZM3 16L8 11L12 15L15.5 11.5L21 17M16 7.5a1 1 0 1 0 .01 0",
  video: "M5 5H14Q16 5 16 7V17Q16 19 14 19H5Q3 19 3 17V7Q3 5 5 5ZM16 10L21 7V17L16 14",
  audio: "M3 10V14M7.5 5V19M12 2V22M16.5 7V17M21 9.5V14.5",
  select: "M5 3L20 12L13 13.5L10 21Z",
  hand: "M8.3 12V5.4a1.6 1.6 0 0 1 3.2 0V10V3.6a1.6 1.6 0 0 1 3.2 0V10V5a1.6 1.6 0 0 1 3.2 0V11V7.8a1.6 1.6 0 0 1 3.2 0V14Q21 21 14 21Q9 21 6 17L2.7 12.7Q1.6 10.3 4.3 10.4L8.3 14Z",
  add: "M5 12H19M12 5V19",
  minus: "M5 12H19",
  close: "M6 6L18 18M6 18L18 6",
  down: "M6 9L12 15L18 9",
  right: "M9 6L15 12L9 18",
  left: "M15 6L9 12L15 18",
  play: "M7 4L20 12L7 20Z",
  stop: "M5 5H19V19H5Z",
  more: "M5 12H5.1M12 12H12.1M19 12H19.1",
  copy: "M9 9H20V21H9ZM15 6V3H4V15H6",
  cut: "M5 6a3 3 0 1 0 0-.1M5 18a3 3 0 1 0 0-.1M8 8L20 20M8 16L20 4",
  trash: "M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17",
  undo: "M4 10L9 5M4 10L9 15M5 10H14Q20 10 20 16V19",
  redo: "M20 10L15 5M20 10L15 15M19 10H10Q4 10 4 16V19",
  download: "M4 15V20H20V15M12 3V15M7 10L12 15L17 10",
  upload: "M4 15V20H20V15M12 3V15M7 8L12 3L17 8",
  fit: "M3 9V4H8M16 4H21V9M3 15V20H8M16 20H21V15M8 8H16V16H8Z",
  expand: "M14 4H20V10M4 14V20H10M20 4L13 11M4 20L11 13",
  shrink: "M13 5V11H19M5 13H11V19M20 4L13 11M4 20L11 13",
  arrange: "M3 8H10V16H3ZM15 3H21V9H15ZM15 15H21V21H15ZM10 12H12.5V6H15M12.5 12V18H15",
  presets: "M5 4H19V21L12 16L5 21Z",
  ai: "M10 4Q10.9 12.1 19 13Q10.9 13.9 10 22Q9.1 13.9 1 13Q9.1 12.1 10 4ZM19 1V9M15 5H23",
  check: "M4 12L9 17L20 6",
  refresh: "M20 9A8 8 0 1 0 20 15M20 4V9H15",
  options: "M4 7H9M14 7H20M4 17H12M17 17H20M9 4V10M16 14V20",
  history: "M4 10A8.5 8.5 0 1 1 5 17M4 4V10H10M12 7V12L15 14",
  help: "M12 21A9 9 0 1 0 12 3A9 9 0 1 0 12 21ZM9 9Q9 6 12 6Q15 6 15 9C15 12 12 11 12 14M12 17V17.2",
  warning: "M12 3L22 21H2ZM12 9V14M12 17V17.2",
  link: "M10 8L13 5A4.2 4.2 0 0 1 19 11L16 14M14 16L11 19A4.2 4.2 0 0 1 5 13L8 10M9 15L15 9",
  search: "M10 17A7 7 0 1 0 10 3A7 7 0 1 0 10 17ZM15 15L21 21",
  map: "M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21",
  save: "M4 3H16L20 7V21H4ZM8 3V9H16V3M8 21V14H16V21",
  plugin: "M6 8V15H9V18H15V15H18V8ZM9 8V3M15 8V3M12 18V22",
  edit: "M4 16L16 4Q18 2 20 4Q22 6 20 8L8 20L3 21ZM14 6L18 10",
  grid: "M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z"
};
function Icon({ name, size = 16, className = "" }) {
  return /* @__PURE__ */ import_react.default.createElement(
    "svg",
    {
      className: "mi-icon " + className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      fill: name === "play" || name === "stop" ? "currentColor" : "none",
      stroke: "currentColor",
      strokeWidth: name === "canvas" ? 2.35 : name === "more" ? 3.8 : 1.8,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ import_react.default.createElement("path", { d: paths[name] || (name.startsWith("if") ? paths.branch : void 0) })
  );
}
function Brand({ dark }) {
  const gradient = import_react.default.useId();
  return /* @__PURE__ */ import_react.default.createElement("svg", { className: "mi-icon mi-brand", width: "26", height: "26", viewBox: "0 0 24 24", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("defs", null, /* @__PURE__ */ import_react.default.createElement("linearGradient", { id: gradient }, /* @__PURE__ */ import_react.default.createElement("stop", { stopColor: dark ? "#5ef0cf" : "#008476" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: ".6", stopColor: dark ? "#82afff" : "#3268d8" }), /* @__PURE__ */ import_react.default.createElement("stop", { offset: "1", stopColor: dark ? "#c5a2ff" : "#8150d5" }))), /* @__PURE__ */ import_react.default.createElement("path", { d: paths.canvas, fill: "none", stroke: "url(#" + gradient + ")", strokeWidth: "2.35", strokeLinecap: "round", strokeLinejoin: "round" }));
}
function Button({ icon, label, children, className = "", size, ...props }) {
  return /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      "aria-label": label,
      title: label,
      className: "mi-btn " + (!children ? "mi-square " : "") + className,
      ...props
    },
    icon && /* @__PURE__ */ import_react.default.createElement(Icon, { name: icon, size }),
    children
  );
}
function WelcomeArt() {
  return /* @__PURE__ */ import_react.default.createElement("svg", { className: "mi-art", viewBox: "0 0 226 88", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("g", { strokeWidth: "1.7" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M45 41C70 41 65 32 91 32", stroke: "var(--text)" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M137 32C159 32 155 19 177 19", stroke: "var(--image)" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M137 32C162 32 150 67 177 67", stroke: "var(--image)" })), ["text", "image", "video", "audio"].map((kind, i) => {
    const [x, y] = [[4, 22], [91, 11], [177, 2], [177, 50]][i];
    return /* @__PURE__ */ import_react.default.createElement("g", { key: kind, transform: "translate(" + x + " " + y + ")", "data-kind": kind }, /* @__PURE__ */ import_react.default.createElement("rect", { width: i === 1 ? 46 : 41, height: i === 1 ? 44 : 36, rx: "9", fill: "var(--card)", stroke: "var(--edge)" }), /* @__PURE__ */ import_react.default.createElement("g", { transform: i === 1 ? "translate(12 11)" : "translate(11 8)", color: "var(--type)" }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: kind, size: i === 1 ? 22 : 20 })), /* @__PURE__ */ import_react.default.createElement("circle", { cx: i > 1 ? 0 : i === 1 ? 46 : 41, cy: i === 0 ? 19 : i === 1 ? 21 : 17, r: "3.6", fill: i > 1 ? "var(--image)" : "var(--type)", stroke: "var(--card)" }), i === 1 && /* @__PURE__ */ import_react.default.createElement("circle", { cy: "21", r: "3.6", fill: "var(--text)", stroke: "var(--card)" }));
  }));
}

// src/frame.jsx
function InlineField({ ui, frame, edit }) {
  const { editor, t } = ui;
  const ref = import_react2.default.useRef(null);
  const cancel = import_react2.default.useRef(false);
  const title = edit.field === "title";
  const Control = title ? "input" : "textarea";
  import_react2.default.useLayoutEffect(() => {
    ref.current.focus({ preventScroll: true });
    ref.current.select();
  }, []);
  return /* @__PURE__ */ import_react2.default.createElement(
    Control,
    {
      ref,
      defaultValue: frame[edit.field],
      "aria-label": t(title ? "rename" : "frameNote"),
      className: title ? "mi-frame-title" : "mi-frame-note",
      maxLength: title ? 120 : 2e3,
      rows: title ? void 0 : 1,
      onPointerDown: (e) => e.stopPropagation(),
      onDoubleClick: (e) => e.stopPropagation(),
      onKeyDown: (e) => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing || !(e.key === "Escape" || e.key === "Enter" && (title || !e.shiftKey))) return;
        e.preventDefault();
        cancel.current = e.key === "Escape";
        e.currentTarget.blur();
        ui.focus();
      },
      onBlur: (e) => {
        const value = e.currentTarget.value.trim() || (title ? frame.title : "");
        if (!cancel.current && value !== frame[edit.field]) editor.patchFrame(frame.id, { [edit.field]: value }, edit.group);
        ui.editFrame(null);
      }
    }
  );
}
function Frame({ ui, frame: f, selected }) {
  const { t, editor } = ui;
  const { nodes } = editor.contents(f.id);
  const edit = () => {
    editor.selectFrame(f.id);
    if (!editor.locked) ui.dialog("editFrame", f.id);
  };
  const play = () => {
    editor.selectFrame(f.id);
    ui.run(editor.targets(nodes), true);
  };
  const name = f.title || t("frame");
  const editing = ui.editingFrame?.id === f.id ? ui.editingFrame : null;
  return /* @__PURE__ */ import_react2.default.createElement(
    "div",
    {
      className: "mi-frame" + (selected ? " is-selected" : ""),
      "data-frame": f.id,
      style: { width: f.width, height: f.height, transform: "translate(" + f.x + "px," + f.y + "px)", "--tint": tints[f.color] }
    },
    /* @__PURE__ */ import_react2.default.createElement("header", { title: f.note ? name + "\n" + f.note : t("frameHint"), onDoubleClick: (e) => {
      e.stopPropagation();
      if (!e.target.closest("[data-frame-field]")) edit();
    } }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "frame", size: 17 }), /* @__PURE__ */ import_react2.default.createElement("div", null, editing?.field === "title" ? /* @__PURE__ */ import_react2.default.createElement(InlineField, { ui, frame: f, edit: editing }) : /* @__PURE__ */ import_react2.default.createElement("strong", { "data-frame-field": "title" }, name), editing?.field === "note" ? /* @__PURE__ */ import_react2.default.createElement(InlineField, { ui, frame: f, edit: editing }) : (f.note || selected) && /* @__PURE__ */ import_react2.default.createElement("small", { "data-frame-field": "note" }, f.note || t("addSubtitle"))), /* @__PURE__ */ import_react2.default.createElement("span", null, nodes.length), /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "play", size: 13, label: t("runFrame"), disabled: editor.locked || !editor.targets(nodes).length, onClick: play }), /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "edit", size: 14, label: t("editFrame"), disabled: editor.locked, onClick: edit }), /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "more", size: 14, label: t("more"), onClick: (e) => ui.openMenu("frame", e.currentTarget, f.id) })),
    /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-resize-frame", title: t("resizeFrame") }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "grip", size: 19 }))
  );
}
function FrameForm({ ui, id, close, group }) {
  const { editor, t } = ui;
  const frame = editor.getFrame(id);
  const [title, setTitle] = import_react2.default.useState(frame.title);
  const [note, setNote] = import_react2.default.useState(frame.note);
  const [color, setColor] = import_react2.default.useState(frame.color);
  return /* @__PURE__ */ import_react2.default.createElement("form", { className: "mi-frame-form", onSubmit: (e) => {
    e.preventDefault();
    editor.patchFrame(id, { title: title.trim() || t("frame"), note: note.trim(), color }, group);
    close();
  } }, /* @__PURE__ */ import_react2.default.createElement("input", { "aria-label": t("rename"), value: title, onChange: (e) => setTitle(e.target.value), maxLength: 120 }), /* @__PURE__ */ import_react2.default.createElement("textarea", { "aria-label": t("frameNote"), placeholder: t("frameNote"), value: note, maxLength: 2e3, onChange: (e) => setNote(e.target.value) }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-swatches" }, tints.map((c, i) => /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      key: c,
      type: "button",
      "aria-pressed": color === i,
      className: "mi-swatch",
      "aria-label": t("frameColor") + " " + (i + 1),
      style: { backgroundColor: c },
      onClick: () => setColor(i)
    },
    color === i && /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "check", size: 16 })
  ))), /* @__PURE__ */ import_react2.default.createElement("p", { className: "mi-detail" }, t("frameHint")), /* @__PURE__ */ import_react2.default.createElement("footer", null, /* @__PURE__ */ import_react2.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply"))));
}

// src/flow-library.jsx
var import_react5 = __toESM(require("react"), 1);

// src/flow-cards.jsx
var import_react4 = __toESM(require("react"), 1);

// src/checkbox.jsx
var import_react3 = __toESM(require("react"), 1);
function Checkbox({ t, label, value, disabled, onChange, param, inheritable = false, linked = false, compact = false }) {
  const ref = import_react3.default.useRef(null);
  const unset = value === "";
  const checked = value === true || value === "true" || value === 1 || value === "1";
  import_react3.default.useLayoutEffect(() => {
    ref.current.indeterminate = unset;
  }, [unset]);
  const status = unset ? linked ? "…" : t("defaults") : t(inheritable ? checked ? "on" : "off" : String(checked));
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-checkbox", title: label + " · " + status }, /* @__PURE__ */ import_react3.default.createElement("label", null, /* @__PURE__ */ import_react3.default.createElement(
    "input",
    {
      ref,
      type: "checkbox",
      "aria-label": label,
      "data-param": param,
      disabled,
      checked,
      onChange: (e) => onChange(e.target.checked)
    }
  ), !compact && /* @__PURE__ */ import_react3.default.createElement("span", null, status)), inheritable && !unset && !linked && /* @__PURE__ */ import_react3.default.createElement(
    Button,
    {
      icon: "undo",
      label: t("defaults"),
      className: "mi-inherit",
      size: 13,
      disabled,
      onClick: () => onChange("")
    }
  ));
}

// src/flow-cards.jsx
var show = (kind, value, t) => kind === "boolean" && value ? t(value) : value;
function Reader({ ui, node, Pin: Pin2 }) {
  const { editor, t } = ui;
  const variable2 = editor.variableOf(node);
  const issue = editor.graph.issues.get(node.id);
  const value = editor.graph.pending.has(node.id) ? "…" : show(node.kind, textOutput(editor.graph, node.id), t);
  const name = variable2?.title || node.title;
  const key = variable2 ? (node.globalId ? "@" : "") + variable2.id : "";
  const options = editor.variables.filter((v) => canRead(v.node, node));
  return /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement(
    Button,
    {
      icon: "readVariable",
      size: 16,
      label: t("locateVariable"),
      disabled: !variable2,
      onClick: () => ui.locate(key)
    }
  ), /* @__PURE__ */ import_react4.default.createElement("strong", { title: name }, name), /* @__PURE__ */ import_react4.default.createElement(
    "select",
    {
      value: key,
      "aria-label": t("readVariable"),
      title: t("readVariable"),
      disabled: editor.locked || !options.length,
      onChange: (e) => editor.bindReader(node.id, e.target.value)
    },
    !variable2 && /* @__PURE__ */ import_react4.default.createElement("option", { value: "", disabled: true }, t("missingVariable")),
    options.map((v) => /* @__PURE__ */ import_react4.default.createElement("option", { key: v.key, value: v.key }, v.global ? t("mainCanvas") + " · " : "", v.node.title))
  ), /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "down", size: 13 }), /* @__PURE__ */ import_react4.default.createElement("output", { className: "mi-scalar-result", title: issue ? t(issue) : value }, issue ? "!" : value || "—"), /* @__PURE__ */ import_react4.default.createElement(Pin2, { ui, node, side: "out", kind: node.kind, y: 19 }));
}
function FlowValue({ ui, port, value, disabled, set }) {
  const { t, editor } = ui;
  const { kind, id, name } = port;
  const props = { "aria-label": name, disabled, "data-param": id, value, onChange: (e) => set(e.target.value) };
  if (kind === "boolean") return /* @__PURE__ */ import_react4.default.createElement(
    Checkbox,
    {
      t,
      label: name,
      param: id,
      disabled,
      value,
      onChange: (v) => set(String(v))
    }
  );
  if (kind === "enum") {
    const entry = enumEntries(editor.catalog).find((e) => sameBinding(e.binding, port.binding));
    const choices = entry?.field.choices || [];
    if (entry?.field.custom && !choices.length) return /* @__PURE__ */ import_react4.default.createElement("input", { ...props, maxLength: 24, placeholder: "1024x1024" });
    return /* @__PURE__ */ import_react4.default.createElement("select", { ...props, disabled: disabled || !choices.length }, !choices.some((c) => String(c) === value) && /* @__PURE__ */ import_react4.default.createElement("option", { value, disabled: true }, value || t("missingEnum")), choices.map((c) => /* @__PURE__ */ import_react4.default.createElement("option", { key: String(c), value: String(c) }, entry.field.labels?.[c] ?? String(c))));
  }
  return /* @__PURE__ */ import_react4.default.createElement("input", { ...props, type: kind === "number" ? "number" : "text", step: kind === "number" ? "any" : void 0, maxLength: MAX_PROMPT });
}
function FlowCard({ ui, node, selected, moving, Pin: Pin2 }) {
  const { editor, t } = ui;
  const graph = editor.graph, layout = layoutOf(node, graph);
  const call = isCall(node);
  const id = call ? node.flowId : editor.scope;
  const title = call ? graph.flows.get(id)?.title : t(node.role);
  const issue = graph.issues.get(node.id) || editor.state.error?.id === node.id && editor.state.error.code;
  const tasks = call ? editor.targets([node]) : [];
  const progress = editor.state.progress;
  const running = progress && editor.owner(progress.order[progress.step]) === node.id;
  const edit = () => ui.dialog("flowSettings", id);
  function row(p, side) {
    const input = side === "in";
    const y = (input ? layout.pins : layout.outs).get(p.id);
    const linked = input && wireAt(graph, node.id, p.id);
    const source = input ? linked && (linked.out ? graph.plan.outputs.get(endpoint(linked.from, linked.out)) : linked.from) : graph.plan.outputs.get(endpoint(node.id, p.id));
    const media = MEDIA.includes(p.kind);
    const value = input ? textAt(graph, node.id, p.id, node.params?.[p.id] ?? p.value) : textOutput(graph, node.id, p.id);
    const pending = source && graph.pending.has(source);
    const asset = source && output(editor.runtime.nodes.get(source));
    const label = pending ? "…" : media ? t(p.kind) : show(p.kind, value, t) || "—";
    return /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, { key: side + p.id }, /* @__PURE__ */ import_react4.default.createElement(
      "div",
      {
        className: "mi-field-line mi-flow-field" + (input ? "" : " is-output"),
        "data-kind": p.kind,
        "data-input": input ? p.id : void 0,
        style: { top: y - 15 }
      },
      /* @__PURE__ */ import_react4.default.createElement("span", { title: p.name + " · " + t(p.kind) }, p.name),
      input && call && !media ? /* @__PURE__ */ import_react4.default.createElement(
        FlowValue,
        {
          ui,
          port: p,
          disabled: editor.locked || !!linked,
          value,
          set: (v) => editor.patch(node.id, { params: { ...node.params, [p.id]: v } }, node.id + p.id)
        }
      ) : media && asset ? /* @__PURE__ */ import_react4.default.createElement(Button, { icon: p.kind, size: 14, label: t("preview"), onClick: () => ui.dialog("preview", source) }, t("preview")) : /* @__PURE__ */ import_react4.default.createElement("output", { title: label }, label)
    ), /* @__PURE__ */ import_react4.default.createElement(Pin2, { ui, node, side, port: p.id, y, kind: p.kind }));
  }
  return /* @__PURE__ */ import_react4.default.createElement(
    "article",
    {
      "data-id": node.id,
      "data-kind": "flow",
      "data-role": node.role,
      "aria-label": title,
      "aria-selected": selected,
      className: "mi-node mi-flow mi-condition" + (selected ? " is-selected" : "") + (moving ? " is-moving" : "") + (running ? " is-running" : ""),
      style: { width: widthOf(node), height: layout.height, transform: "translate(" + node.x + "px," + node.y + "px)" },
      onDoubleClick: (e) => {
        if (e.target.closest("button,select,input,label") || editor.locked) return;
        e.stopPropagation();
        if (call) ui.openFlow(id);
        else edit();
      }
    },
    /* @__PURE__ */ import_react4.default.createElement("header", { className: "mi-head" }, /* @__PURE__ */ import_react4.default.createElement("i", { className: "mi-chip" }, /* @__PURE__ */ import_react4.default.createElement(Icon, { name: call ? "subflow" : node.role })), /* @__PURE__ */ import_react4.default.createElement("strong", { title }, title), node.role === "start" && /* @__PURE__ */ import_react4.default.createElement("small", null, t("flowDefault")), tasks.length > 0 && /* @__PURE__ */ import_react4.default.createElement(
      Button,
      {
        icon: running ? "stop" : "play",
        size: 13,
        label: t(running ? "stop" : "run"),
        disabled: !running && editor.locked,
        onClick: () => running ? editor.stop() : ui.run(tasks, true)
      }
    ), call && /* @__PURE__ */ import_react4.default.createElement(Button, { icon: "expand", size: 14, label: t("openFlow"), onClick: () => ui.openFlow(id) }), /* @__PURE__ */ import_react4.default.createElement(Button, { icon: "options", size: 15, label: t("flowSettings"), disabled: editor.locked, onClick: edit }), call && /* @__PURE__ */ import_react4.default.createElement(Button, { className: "mi-more", icon: "more", label: t("more"), onClick: (e) => ui.openMenu("node", e.currentTarget, node.id) })),
    layout.inputs.map((p) => row(p, "in")),
    layout.outputs.map((p) => row(p, "out")),
    !layout.inputs.length && !layout.outputs.length && /* @__PURE__ */ import_react4.default.createElement(Button, { className: "mi-empty-ports", icon: "add", label: t("addPort"), onClick: edit }, t("addPort")),
    issue && /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react4.default.createElement("span", null, t(issue)))
  );
}

// src/flow-library.jsx
function Tabs({ ui }) {
  const { editor, t } = ui;
  const list = import_react5.default.useRef(null);
  import_react5.default.useLayoutEffect(() => {
    const strip = list.current, active = strip.querySelector("[aria-selected=true]");
    if (!active) return;
    const left = active.parentElement.offsetLeft, right = left + active.parentElement.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollLeft = left;
    else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth;
  }, [editor.scope, editor.state.tabs]);
  return /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-tabs" }, /* @__PURE__ */ import_react5.default.createElement(
    "div",
    {
      ref: list,
      className: "mi-tab-list",
      role: "tablist",
      "aria-label": t("library"),
      onWheel: (e) => {
        if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY;
      }
    },
    ["", ...editor.state.tabs].map((id) => {
      const name = id ? editor.graph.flows.get(id)?.title : t("mainCanvas");
      return /* @__PURE__ */ import_react5.default.createElement("div", { key: id, className: "mi-tab" + (id === editor.scope ? " is-active" : "") }, /* @__PURE__ */ import_react5.default.createElement(
        "button",
        {
          role: "tab",
          "aria-selected": id === editor.scope,
          title: name,
          disabled: editor.locked,
          onClick: () => ui.openFlow(id),
          onDoubleClick: () => id && ui.dialog("flowSettings", id)
        },
        /* @__PURE__ */ import_react5.default.createElement(Icon, { name: id ? "subflow" : "grid", size: 14 }),
        /* @__PURE__ */ import_react5.default.createElement("span", null, name)
      ), id && /* @__PURE__ */ import_react5.default.createElement(
        Button,
        {
          icon: "close",
          label: t("close") + " · " + name,
          size: 12,
          disabled: editor.locked,
          onClick: () => ui.openFlow(editor.scope === id ? "" : editor.scope, id)
        }
      ));
    })
  ), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "add", size: 15, label: t("newFlow"), disabled: editor.locked, onClick: ui.newFlow }), editor.scope && /* @__PURE__ */ import_react5.default.createElement(
    Button,
    {
      icon: "options",
      size: 14,
      label: t("flowSettings"),
      disabled: editor.locked,
      onClick: () => ui.dialog("flowSettings", editor.scope)
    },
    t("flowSettings")
  ), /* @__PURE__ */ import_react5.default.createElement(
    Button,
    {
      className: "mi-toggle-library",
      icon: "library",
      size: 16,
      label: t(ui.library ? "hideLibrary" : "showLibrary"),
      "aria-expanded": ui.library,
      "aria-controls": "mi-library",
      onClick: ui.toggleLibrary
    },
    t("library")
  ));
}
var libraryDrag = "application/x-infcanvas-item";
function Library({ ui }) {
  const { editor, t } = ui;
  const locked = editor.locked;
  const drag = (event, type, id) => {
    ui.dragItem.current = { type, id };
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData(libraryDrag, type);
  };
  function variables(local) {
    const list = editor.variables.filter((v) => !editor.scope || local !== !!v.global);
    const label = t(local ? "localVariables" : "variables");
    return /* @__PURE__ */ import_react5.default.createElement("section", { "aria-label": label }, /* @__PURE__ */ import_react5.default.createElement("header", null, /* @__PURE__ */ import_react5.default.createElement(Icon, { name: "variable", size: 15 }), /* @__PURE__ */ import_react5.default.createElement("strong", null, label), /* @__PURE__ */ import_react5.default.createElement("small", null, list.length), /* @__PURE__ */ import_react5.default.createElement(
      Button,
      {
        icon: "add",
        label: t("addVariable") + " · " + label,
        disabled: locked,
        onClick: (e) => ui.openMenu("addVariable", e.currentTarget, local ? "local" : "global")
      }
    )), /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-library-list" }, !list.length && /* @__PURE__ */ import_react5.default.createElement("p", null, t("emptyVariables")), list.map(({ node, key, global }) => {
      const index2 = global ? editor.globalGraph : editor.graph;
      const value = index2.pending.has(node.id) ? "…" : textOutput(index2, node.id);
      const display = node.kind === "boolean" && value ? t(value) : value;
      return /* @__PURE__ */ import_react5.default.createElement(
        "div",
        {
          className: "mi-library-item" + (!global && editor.state.selected.includes(key) ? " is-active" : ""),
          key,
          "data-kind": node.kind,
          draggable: !locked,
          onDragStart: (e) => drag(e, "reader", key),
          onDragEnd: () => {
            ui.dragItem.current = null;
          }
        },
        /* @__PURE__ */ import_react5.default.createElement("button", { title: node.title + " · " + t(node.kind) + " · " + display, disabled: locked, onClick: () => ui.locate(key) }, /* @__PURE__ */ import_react5.default.createElement("i", null), /* @__PURE__ */ import_react5.default.createElement("span", null, node.title), /* @__PURE__ */ import_react5.default.createElement("small", null, display || "—")),
        /* @__PURE__ */ import_react5.default.createElement(
          Button,
          {
            size: 14,
            icon: "readVariable",
            label: t("readVariable") + " · " + node.title,
            disabled: locked || node.kind === "enum" && !node.binding,
            onClick: () => ui.readVariable(key)
          }
        )
      );
    })));
  }
  const flows = editor.project.flows || [];
  return /* @__PURE__ */ import_react5.default.createElement("aside", { id: "mi-library", "aria-label": t("library"), className: "mi-float mi-library", "data-sections": editor.scope ? 3 : 2 }, variables(false), /* @__PURE__ */ import_react5.default.createElement("section", { "aria-label": t("subflows") }, /* @__PURE__ */ import_react5.default.createElement("header", null, /* @__PURE__ */ import_react5.default.createElement(Icon, { name: "subflow", size: 15 }), /* @__PURE__ */ import_react5.default.createElement("strong", null, t("subflows")), /* @__PURE__ */ import_react5.default.createElement("small", null, flows.length), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "add", label: t("newFlow"), disabled: locked, onClick: ui.newFlow })), /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-library-list" }, !flows.length && /* @__PURE__ */ import_react5.default.createElement("p", null, t("emptyFlows")), flows.map((flow) => {
    const recursive = dependsOn(editor.graph.flows, flow.id, editor.scope);
    return /* @__PURE__ */ import_react5.default.createElement(
      "div",
      {
        key: flow.id,
        "data-kind": "flow",
        className: "mi-library-item" + (editor.scope === flow.id ? " is-active" : ""),
        draggable: !locked && !recursive,
        onDragStart: (e) => drag(e, "call", flow.id),
        onDragEnd: () => {
          ui.dragItem.current = null;
        }
      },
      /* @__PURE__ */ import_react5.default.createElement("button", { title: t("openFlow") + " · " + flow.title, disabled: locked, onClick: () => ui.openFlow(flow.id) }, /* @__PURE__ */ import_react5.default.createElement(Icon, { name: "subflow", size: 14 }), /* @__PURE__ */ import_react5.default.createElement("span", null, flow.title)),
      /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "options", label: t("flowSettings") + " · " + flow.title, size: 14, disabled: locked, onClick: () => ui.dialog("flowSettings", flow.id) }),
      /* @__PURE__ */ import_react5.default.createElement(
        Button,
        {
          icon: "add",
          label: t(recursive ? "recursiveFlow" : "callFlow") + " · " + flow.title,
          size: 14,
          disabled: locked || recursive,
          onClick: () => ui.callFlow(flow.id)
        }
      )
    );
  }))), editor.scope && variables(true));
}
function PortList({ ui, rows: rows2, set, input }) {
  const { t, editor } = ui;
  const entries2 = import_react5.default.useMemo(() => enumEntries(editor.catalog), [editor.catalog]);
  const label = input ? t("input") : t("output");
  const update = (i, patch) => set(rows2.map((p, j) => j === i ? { ...p, ...patch } : p));
  const swap = (i, j) => {
    const next = [...rows2];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  return /* @__PURE__ */ import_react5.default.createElement("section", { className: "mi-port-list" }, /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-port-list-head" }, /* @__PURE__ */ import_react5.default.createElement("strong", null, label), /* @__PURE__ */ import_react5.default.createElement("small", null, rows2.length), /* @__PURE__ */ import_react5.default.createElement(
    Button,
    {
      icon: "add",
      size: 14,
      label: t("addPort") + " · " + label,
      disabled: rows2.length >= MAX_PORTS,
      onClick: () => set([...rows2, makePort("text", freshName(rows2, label))])
    },
    t("addPort")
  )), rows2.map((p, i) => {
    const selected = entries2.findIndex((e) => sameBinding(e.binding, p.binding));
    return /* @__PURE__ */ import_react5.default.createElement("div", { key: p.id, className: "mi-port-setting", "data-kind": p.kind }, /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-port-data" }, /* @__PURE__ */ import_react5.default.createElement("input", { "aria-label": t("portName"), value: p.name, maxLength: 80, onChange: (e) => update(i, { name: e.target.value }) }), /* @__PURE__ */ import_react5.default.createElement("select", { value: p.kind, "aria-label": t("portType"), onChange: (e) => update(i, { ...makePort(e.target.value, p.name, entries2[0]), id: p.id }) }, KINDS.map((k) => /* @__PURE__ */ import_react5.default.createElement("option", { key: k, value: k, disabled: k === "enum" && !entries2.length }, t(k)))), /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-field-line", title: t("flowDefault") }, input && SCALARS.includes(p.kind) && /* @__PURE__ */ import_react5.default.createElement(FlowValue, { ui, port: p, value: p.value, set: (value) => update(i, { value }) })), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "left", label: t("earlier"), size: 13, disabled: !i, onClick: () => swap(i, i - 1) }), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "right", label: t("later"), size: 13, disabled: i === rows2.length - 1, onClick: () => swap(i, i + 1) }), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "trash", label: t("delete"), size: 14, onClick: () => set(rows2.filter((_, j) => i !== j)) })), p.kind === "enum" && /* @__PURE__ */ import_react5.default.createElement(
      "select",
      {
        "aria-label": t("enumTarget"),
        value: selected,
        onChange: (e) => update(i, enumPatch(entries2[Number(e.target.value)]))
      },
      selected < 0 && /* @__PURE__ */ import_react5.default.createElement("option", { value: -1, disabled: true }, t("missingEnum")),
      entries2.map(({ field, model }, j) => /* @__PURE__ */ import_react5.default.createElement("option", { key: j, value: j }, [
        model.providerName || model.providerId,
        model.name || model.model,
        ui.language === "zh" && field.labelZh || field.label || field.key || t(field.port)
      ].join(" / ")))
    ));
  }));
}
function FlowSettings({ ui, id, close }) {
  const { editor, t } = ui;
  const flow = editor.graph.flows.get(id);
  const [title, setTitle] = import_react5.default.useState(flow.title);
  const [inputs, setInputs] = import_react5.default.useState(startOf(flow).ports);
  const [outputs, setOutputs] = import_react5.default.useState(returnOf(flow).ports);
  const [error, setError] = import_react5.default.useState("");
  const [pending, setPending] = import_react5.default.useState(0);
  function change(fn, value) {
    setPending(0);
    setError("");
    fn(value);
  }
  function apply2() {
    const names = (list) => new Set(list.map((p) => nameKey(p.name)));
    if (!title.trim() || editor.project.flows.some((f) => f !== flow && nameKey(f.title) === nameKey(title)) || [inputs, outputs].some((list) => names(list).has("") || names(list).size !== list.length)) return setError("duplicateVariable");
    if (title.trim() === flow.title && JSON.stringify([inputs, outputs]) === JSON.stringify([startOf(flow).ports, returnOf(flow).ports])) {
      close();
      return;
    }
    try {
      const { project, removed } = changeInterface(editor.project, id, title.trim(), inputs, outputs);
      if (removed && removed !== pending) return setPending(removed);
      if (editor.changeProject(project)) close();
    } catch (error2) {
      setError(error2.code || "badGraph");
    }
  }
  return /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-flow-settings" }, /* @__PURE__ */ import_react5.default.createElement("label", null, t("flowName"), /* @__PURE__ */ import_react5.default.createElement(
    "input",
    {
      "aria-label": t("flowName"),
      autoFocus: true,
      value: title,
      maxLength: 120,
      onFocus: (e) => e.target.select(),
      onChange: (e) => change(setTitle, e.target.value)
    }
  )), /* @__PURE__ */ import_react5.default.createElement("p", { className: "mi-detail" }, t("flowHint")), /* @__PURE__ */ import_react5.default.createElement(PortList, { ui, rows: inputs, set: (v) => change(setInputs, v), input: true }), /* @__PURE__ */ import_react5.default.createElement(PortList, { ui, rows: outputs, set: (v) => change(setOutputs, v) }), (error || !!pending) && /* @__PURE__ */ import_react5.default.createElement("p", { className: "mi-problem", role: "alert" }, error ? t(error) : t("lostWires") + " · " + pending), /* @__PURE__ */ import_react5.default.createElement("footer", null, /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "trash", label: t("deleteFlow"), onClick: () => {
    close();
    ui.dialog("deleteFlow", id, { message: "deleteFlowHint", confirm: () => editor.deleteFlow(id) });
  } }, t("deleteFlow")), /* @__PURE__ */ import_react5.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "check", label: t("apply"), className: "mi-primary", onClick: apply2 }, t("apply"))));
}

// src/cards.jsx
var import_react7 = __toESM(require("react"), 1);

// src/tool-card.jsx
var import_react6 = __toESM(require("react"), 1);
var optionLabel = (v, t) => ["cover", "contain", "stretch"].includes(v) ? t(v) : v.toUpperCase();
function OperandButtons({ ui, node, spec }) {
  if (!spec.variadic) return null;
  const { t, editor } = ui;
  const count = spec.inputs.length;
  const connected = !!wireAt(editor.graph, node.id, spec.inputs.at(-1).key);
  const append2 = ui.link?.pin.side === "out";
  return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, count > 2 && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "minus",
      className: "mi-remove-operand",
      label: t("removePart"),
      size: 14,
      disabled: editor.locked || connected,
      onClick: () => editor.changeOperands(node.id, -1)
    }
  ), /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "add",
      className: "mi-add-operand",
      label: t("addOperand"),
      size: 15,
      disabled: editor.locked || count >= OPERANDS.length,
      onClick: () => append2 ? ui.keyboardLink({ id: node.id, side: "in", append: true }) : editor.changeOperands(node.id, 1)
    }
  ));
}
function EnumTarget({ ui, node, entry }) {
  const { editor, t, language } = ui;
  const entries2 = editor.graph.enums;
  const param = (field) => field.key === void 0 ? t(field.port === "imageMode" ? "mode" : field.port) : language === "zh" && field.labelZh || field.label || field.key;
  const label = ({ model, field }) => [model.providerName || model.providerId, model.name || model.model, param(field)].join(" / ");
  const linked = editor.graph.outgoing.get(node.id).length || !editor.scope && editor.project.flows?.some((f) => f.nodes.some((n) => n.globalId === node.id)) || editor.graph.incoming.get(node.id).some((e) => e.kind === "enum");
  const name = entry ? label(entry) : node.binding ? [node.binding.providerId, node.binding.model, node.binding.port].join(" / ") : t("missingEnum");
  const picker = !linked && /* @__PURE__ */ import_react6.default.createElement(
    "select",
    {
      "aria-label": t("enumTarget"),
      value: entries2.indexOf(entry),
      disabled: editor.locked || !entries2.length,
      onChange: (e) => {
        const next = bindEnum({ ...node, params: { ...node.params } }, entries2[Number(e.target.value)]);
        editor.patch(node.id, { binding: next.binding, params: next.params });
      }
    },
    !entry && /* @__PURE__ */ import_react6.default.createElement("option", { value: "-1", disabled: true }, name),
    entries2.map((item, i) => /* @__PURE__ */ import_react6.default.createElement("option", { key: i, value: i }, label(item)))
  );
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-enum-target mi-field-line", title: name }, picker || /* @__PURE__ */ import_react6.default.createElement("div", null, name));
}
var examples = { list: "listExample", table: "tableExample", pickJson: "jsonExample", writeText: "instructionExample" };
function ToolField({ ui, node, data, field, entry }) {
  const { editor, t } = ui;
  const { key, label, height, multiline, min, max, step, choices } = field;
  const linked = !!wireAt(editor.graph, node.id, key);
  const inactive = !activeInput(node, key, data.values.condition);
  const disabled = editor.locked || linked;
  const invalid = data.invalid.includes(key);
  const value = data.values[key];
  const set = (v) => editor.patch(node.id, { params: { ...node.params, [key]: v } }, node.id + ":" + key);
  const name = field.letter ? t(label) + " " + field.letter : t(label);
  const props = { "aria-label": name, "data-param": key, disabled, value, onChange: (e) => set(e.target.value) };
  if (multiline) return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-tool-area", style: { height } }, /* @__PURE__ */ import_react6.default.createElement("div", null, /* @__PURE__ */ import_react6.default.createElement("span", null, t(label)), linked && /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "link", size: 12 }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "expand", size: 13, label: t("editText"), onClick: () => ui.dialog("editText", node.id, { field: key }) })), /* @__PURE__ */ import_react6.default.createElement(
    "textarea",
    {
      className: "mi-text-source",
      ...props,
      maxLength: MAX_PROMPT,
      placeholder: linked ? t("linked") : node.role === "writeText" && key === "text" ? t("input") : examples[node.role] ? t(examples[node.role]) : t("write")
    }
  ));
  function input() {
    if (field.kind === "boolean") return /* @__PURE__ */ import_react6.default.createElement(
      Checkbox,
      {
        t,
        param: key,
        label: name,
        value,
        disabled,
        compact: !!field.letter,
        linked,
        onChange: (v) => set(String(v))
      }
    );
    if (field.kind === "enum") {
      const target = entry?.field;
      if (target?.custom && !target.choices?.length) return /* @__PURE__ */ import_react6.default.createElement("input", { ...props, maxLength: 24, placeholder: "1024x1024" });
      const list = target?.choices || [];
      return /* @__PURE__ */ import_react6.default.createElement("select", { ...props, disabled: disabled || !list.length }, !list.some((x) => String(x) === value) && /* @__PURE__ */ import_react6.default.createElement("option", { value, disabled: true }, value || t("defaults")), list.map((x) => /* @__PURE__ */ import_react6.default.createElement("option", { key: String(x), value: String(x) }, target.port === "imageMode" ? t(x) : String(target.labels?.[x] ?? x))));
    }
    if (choices) return /* @__PURE__ */ import_react6.default.createElement("select", { ...props }, choices.map((c) => /* @__PURE__ */ import_react6.default.createElement("option", { key: c, value: c }, optionLabel(c, t))));
    if (key === "column" && data.headers?.length && !linked) return /* @__PURE__ */ import_react6.default.createElement("select", { ...props }, Number(value) > data.headers.length && /* @__PURE__ */ import_react6.default.createElement("option", { value }, value), data.headers.map((c, i) => /* @__PURE__ */ import_react6.default.createElement("option", { key: i, value: i + 1 }, i + 1, " · ", c.slice(0, 90))));
    if (key === "row" && data.items?.length && !linked) return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "left", size: 12, label: t("earlier"), disabled: disabled || +value <= 1, onClick: () => set(String(+value - 1)) }), /* @__PURE__ */ import_react6.default.createElement("input", { ...props, type: "number", min: 1, max: data.items.length }), /* @__PURE__ */ import_react6.default.createElement("small", null, "/ ", data.items.length), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "right", size: 12, label: t("later"), disabled: disabled || +value >= data.items.length, onClick: () => set(String(+value + 1)) }));
    return /* @__PURE__ */ import_react6.default.createElement("input", { ...props, ...min === void 0 || linked ? { maxLength: MAX_PROMPT, placeholder: key === "path" ? "shots[0].title" : "" } : { type: "number", min, max, step } });
  }
  return /* @__PURE__ */ import_react6.default.createElement("div", { "data-param-row": key, className: "mi-field-line mi-tool-line" + (inactive ? " is-inactive" : "") + (invalid ? " is-broken" : "") }, /* @__PURE__ */ import_react6.default.createElement("span", { title: name }, field.letter || name), input(), specFor(node).variable && field.kind === "text" && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "expand",
      label: t("editText"),
      size: 13,
      onClick: () => ui.dialog("editText", node.id, { field: key })
    }
  ));
}
function Wipe({ ui, node }) {
  const [split, move] = import_react6.default.useState(50);
  const { editor, t } = ui;
  const assets = mediaInputs(editor.graph, node);
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-wipe" }, assets[0] && assets[1] ? /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, [1, 0].map((i) => /* @__PURE__ */ import_react6.default.createElement(
    "img",
    {
      key: i,
      draggable: false,
      alt: i ? "B" : "A",
      src: editor.api.file("image", assets[i]),
      style: { clipPath: i ? "inset(0 0 0 " + split + "%)" : "inset(0 " + (100 - split) + "% 0 0)" }
    }
  )), /* @__PURE__ */ import_react6.default.createElement("span", { style: { left: split + "%" } }), /* @__PURE__ */ import_react6.default.createElement("b", null, "A"), /* @__PURE__ */ import_react6.default.createElement("b", null, "B"), /* @__PURE__ */ import_react6.default.createElement("input", { type: "range", min: "0", max: "100", value: split, "aria-label": t("compare"), onChange: (e) => move(Number(e.target.value)) }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "expand", size: 14, label: t("preview"), onClick: () => ui.dialog("compare", node.id) })) : /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "compare", size: 36 }));
}
function downloadText(node, text2, ext = "txt") {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([text2], { type: "text/plain;charset=utf-8" }));
  a.href = url;
  a.download = (node.title || node.role).replace(/\.[^.]+$/, "") + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5e3);
}
function TextResult({ ui, node, text: text2 }) {
  const { t } = ui;
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-text-result" }, node.role === "palette" && text2 && /* @__PURE__ */ import_react6.default.createElement("div", null, text2.split(" ").filter((s) => /^#[a-f\d]{6}$/i.test(s)).slice(0, 12).map((color, i) => /* @__PURE__ */ import_react6.default.createElement("i", { key: i, title: color, style: { backgroundColor: color } }))), /* @__PURE__ */ import_react6.default.createElement("textarea", { "aria-label": t("output"), value: text2, readOnly: true, placeholder: t("output") }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "expand", size: 13, label: t("preview"), onClick: () => ui.dialog("textResult", node.id) }));
}
function ToolCard({ ui, node, layout, Preview: Preview2 }) {
  const { t, editor } = ui;
  const { graph, state } = editor;
  const data = toolValue(graph, node);
  const spec = specFor(node);
  const issue = state.error?.id === node.id ? state.error.code : graph.issues.get(node.id);
  const progress = state.progress;
  const running = progress?.order[progress.step] === node.id;
  const queued = progress?.order.includes(node.id);
  const result = output(node);
  const pending = !spec.run && graph.pending.has(node.id);
  const hasText = node.kind === "text" && !!data.text;
  const entry = node.kind === "enum" && graph.enums.find((e) => sameBinding(e.binding, node.binding));
  const resultLabel = node.kind === "boolean" && data.text ? t(data.text) : data.text;
  if (spec.variable) return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-var-mode" }, [false, true].map((conditional) => {
    const key = conditional ? "conditionalValue" : "directValue";
    const locked = !conditional && editor.modeLocked(node.id);
    return /* @__PURE__ */ import_react6.default.createElement(
      "button",
      {
        key,
        type: "button",
        "aria-pressed": node.conditional === conditional,
        title: t(locked ? "lockMode" : key),
        disabled: editor.locked || locked,
        onClick: () => node.conditional !== conditional && editor.patch(node.id, { conditional })
      },
      t(key)
    );
  })), node.kind === "enum" && /* @__PURE__ */ import_react6.default.createElement(EnumTarget, { ui, node, entry }), layout.fields.map((field) => /* @__PURE__ */ import_react6.default.createElement(ToolField, { key: field.key, entry, ui, node, data, field })), issue && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react6.default.createElement("span", null, t(issue))), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-run-row mi-tool-footer" }, /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "readVariable",
      size: 14,
      disabled: editor.locked || node.kind === "enum" && !entry,
      label: t("readVariable"),
      onClick: () => ui.readVariable(node.id, { x: node.x + 318, y: node.y + layout.out - 20 })
    },
    t("readVariable")
  ), pending && /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "play", size: 13, label: t("process"), disabled: editor.locked || !!issue, onClick: () => ui.run([node.id]) }), /* @__PURE__ */ import_react6.default.createElement("output", { className: "mi-scalar-result", title: resultLabel, "aria-label": t("output") }, pending ? "…" : resultLabel || "—")));
  if (spec.symbol) return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, layout.fields.map((field) => /* @__PURE__ */ import_react6.default.createElement(ToolField, { key: field.key, ui, node, data, field })), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-op-output", style: { top: layout.out } }, pending && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "play",
      label: t("process"),
      disabled: editor.locked || !!issue,
      size: 13,
      onClick: () => ui.run([node.id])
    }
  ), /* @__PURE__ */ import_react6.default.createElement("output", { className: "mi-scalar-result", "aria-label": t("output"), title: resultLabel }, pending ? "…" : resultLabel || "—")), issue && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react6.default.createElement("span", null, t(issue))));
  const info = node.kind !== "text" && !spec.run ? resultLabel : node.dirty && result ? t("dirty") : spec.run ? t(spec.run === "llm" ? "defaultAI" : "localOnlyTask") : data.text.length + " / " + MAX_PROMPT;
  return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, !spec.media && !spec.conditional && /* @__PURE__ */ import_react6.default.createElement("span", { className: "mi-tool-hint" }, t(spec.group)), node.kind === "enum" && /* @__PURE__ */ import_react6.default.createElement(EnumTarget, { ui, node, entry }), layout.fields.map((field) => /* @__PURE__ */ import_react6.default.createElement(ToolField, { key: field.key, entry, ui, node, data, field })), node.role === "compare" ? /* @__PURE__ */ import_react6.default.createElement(Wipe, { ui, node }) : node.kind === "text" ? node.role !== "document" && /* @__PURE__ */ import_react6.default.createElement(TextResult, { ui, node, text: data.text }) : result && /* @__PURE__ */ import_react6.default.createElement(Preview2, { ui, node, asset: result }), issue && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react6.default.createElement("span", null, t(issue))), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-run-row mi-tool-footer" }, spec.run && result && /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "history", size: 14, label: t("history"), onClick: () => ui.dialog("history", node.id) }, node.results.length), hasText && /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "copy", size: 14, label: t("copyText"), onClick: async () => {
    try {
      await navigator.clipboard.writeText(data.text);
      editor.notify("copied");
    } catch {
      ui.dialog("textResult", node.id);
    }
  } }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "download", size: 14, label: t("download"), onClick: () => downloadText(node, data.text) })), node.kind !== "text" && !spec.run ? /* @__PURE__ */ import_react6.default.createElement("output", { className: "mi-scalar-result", title: info }, t("output"), " · ", pending ? "…" : info || "—") : /* @__PURE__ */ import_react6.default.createElement("span", { className: "mi-meta", title: info }, info), multiple(node) && !pending && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "list",
      size: 14,
      className: "mi-expand-batch",
      label: t("expandRows"),
      disabled: editor.locked || !data.items?.length,
      onClick: () => ui.batch(node.id)
    },
    t("expandRows")
  ), (spec.run || pending) && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: running ? "stop" : "play",
      size: 13,
      label: t(running ? "stop" : "process"),
      className: "mi-generate" + (running ? " is-running" : ""),
      disabled: !running && (editor.locked || graph.issues.has(node.id)),
      onClick: () => running ? editor.stop() : ui.run([node.id])
    },
    t(running ? "processing" : queued ? "queued" : "process")
  )));
}

// src/cards.jsx
var labelOf = (node, t) => node.title || t(flowNode(node) ? node.role === "call" ? "subflow" : node.role : combining(node) || specFor(node) ? node.role : node.kind + (generating(node) ? "Node" : "Source"));
function pinData(element) {
  const port = element?.closest?.("[data-port]");
  if (port) return { id: port.dataset.node, side: port.dataset.port, kind: port.dataset.kind, port: port.dataset.field };
}
function Pin({ ui, node, kind, side, port = kind, y = PIN_Y }) {
  const { editor, t, link } = ui;
  const input = side === "in" ? inputFor(node, kind, editor.catalog, port, editor.graph) : null;
  const enabled = side === "out" || !!input;
  const active = link?.pin;
  const related = active && active.side !== side && active.id !== node.id && !connectionIssue(
    editor.graph,
    editor.catalog,
    side === "in" ? active.id : node.id,
    side === "in" ? node.id : active.id,
    side === "in" ? kind : active.kind,
    side === "in" ? port : active.port,
    true,
    side === "in" ? flowNode(editor.getNode(active.id)) ? active.port : void 0 : flowNode(node) ? port : void 0
  );
  const edges = editor.edgesFor({ id: node.id, side, port, kind });
  const broken = edges.some((e) => editor.graph.invalid.has(e.id));
  const connected = edges.some((e) => !editor.graph.invalid.has(e.id));
  const spec = specFor(node);
  const compact = flowNode(node) || spec?.reader || spec?.variable || spec?.auto || spec?.symbol || spec?.conditional || side === "in" && SCALARS.includes(kind);
  const field = spec?.inputs.find((f) => f.key === port);
  const option = editor.graph.fields.get(node.id)?.find((f) => f.port === port);
  const slot = portFor(node, side, port, editor.graph.flows);
  const type = slot ? slot.name + " · " + t(kind) : side === "out" || spec?.auto ? t(kind) : field ? t(field.label) + (field.letter ? " " + field.letter : "") : option ? fieldLabel(option, ui) : compact ? port === "text" ? t("prompt") : port.replace(/^(part|option):/, "") : t(kind);
  const hint = !enabled ? t(port === "text" && fixed(presetOf(editor.catalog, node)) ? "fixedPreset" : "unsupported") : input ? compact ? t(kind) : [!input.local && t("urlOnly"), (input.exact ? t("required") : t("limit")) + " " + input.max].filter(Boolean).join(" · ") : t("linkHint");
  const label = type + " · " + t(side === "in" ? "input" : "output");
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-pin mi-" + side + (!enabled ? " is-disabled" : "") + (related && enabled ? " is-target" : "") + (broken && !connected ? " is-broken" : "") + (connected ? " is-connected" : ""), "data-kind": kind, style: { top: y }, title: label + (hint ? " · " + hint : "") }, /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-port",
      "data-node": node.id,
      "data-port": side,
      "data-kind": kind,
      "data-field": port,
      "aria-label": label,
      disabled: !enabled || editor.locked,
      "aria-disabled": !enabled || editor.locked,
      onClick: (e) => {
        if (e.detail === 0 && enabled) ui.keyboardLink(pinData(e.currentTarget));
      }
    },
    /* @__PURE__ */ import_react7.default.createElement("span", null)
  ), !compact && /* @__PURE__ */ import_react7.default.createElement("span", { className: "mi-pin-label" }, type), input && !compact && /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, edges.length > 0 && /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-count",
      title: t("order"),
      onClick: () => ui.dialog(specFor(node) ? "order" : "settings", node.id)
    },
    edges.length,
    "/",
    input.max
  ), edges.length < input.max && /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      disabled: editor.locked,
      className: "mi-plus",
      "aria-label": t("add") + " · " + type,
      title: input.local ? t("upload") : t("urlOnly"),
      onClick: (e) => ui.addInput(e.currentTarget, node, kind, input)
    },
    /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "add", size: 12 })
  )));
}
function Player({ ui, kind, asset, large = false }) {
  const src = ui.editor.api.file(kind, asset);
  const [failed, setFailed] = import_react7.default.useState(false);
  import_react7.default.useEffect(() => setFailed(false), [src]);
  if (failed) return /* @__PURE__ */ import_react7.default.createElement("span", { className: "mi-file-error" }, ui.t("fileMissing"));
  const props = { src, onError: () => setFailed(true), draggable: false };
  if (kind === "image") return /* @__PURE__ */ import_react7.default.createElement("img", { ...props, alt: ui.t("preview") });
  if (kind === "video") return /* @__PURE__ */ import_react7.default.createElement("video", { ...props, playsInline: true, controls: true, preload: large ? "auto" : "metadata" });
  return /* @__PURE__ */ import_react7.default.createElement("audio", { ...props, controls: true, preload: "metadata" });
}
function Preview({ ui, node, asset }) {
  const { editor, t } = ui;
  const src = editor.api.file(node.kind, asset);
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-preview mi-" + node.kind + "-preview", onDoubleClick: (e) => e.stopPropagation() }, node.kind === "image" ? /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-thumb",
      onClick: () => ui.dialog("preview", node.id),
      "aria-label": t("preview")
    },
    /* @__PURE__ */ import_react7.default.createElement(Player, { ui, kind: node.kind, asset })
  ) : /* @__PURE__ */ import_react7.default.createElement(Player, { ui, kind: node.kind, asset }), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-preview-tools" }, node.kind !== "audio" && /* @__PURE__ */ import_react7.default.createElement(Button, { icon: "expand", label: t("preview"), size: 14, onClick: () => ui.dialog("preview", node.id) }), /* @__PURE__ */ import_react7.default.createElement("a", { className: "mi-btn mi-square", href: src, download: asset, title: t("download"), "aria-label": t("download") }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "download", size: 14 }))));
}
function Source({ ui, node }) {
  const { t, editor } = ui;
  const busy = editor.locked;
  if (node.kind === "text") return /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      className: "mi-text-open",
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      onClick: () => ui.dialog("openPrompt", node.id)
    },
    t("prompt")
  ), /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      className: "mi-text-source",
      "aria-label": t("prompt"),
      placeholder: t("write"),
      maxLength: MAX_PROMPT,
      readOnly: busy,
      value: node.prompt,
      onChange: (e) => editor.patch(node.id, { prompt: e.target.value }, node.id + "prompt")
    }
  ));
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-source" }, node.asset ? /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement(Preview, { ui, node, asset: node.asset }), /* @__PURE__ */ import_react7.default.createElement(Button, { icon: "refresh", label: t("replace"), size: 13, disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, t("replace"))) : /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("button", { className: "mi-upload", type: "button", disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "upload", size: 22 }), t("choose")), /* @__PURE__ */ import_react7.default.createElement("label", { className: "mi-url" }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "link", size: 15 }), /* @__PURE__ */ import_react7.default.createElement(
    "input",
    {
      type: "url",
      readOnly: busy,
      "aria-label": t("url"),
      value: node.url,
      placeholder: t("url"),
      maxLength: 8192,
      onChange: (e) => editor.patch(node.id, { url: e.target.value }, node.id + "url")
    }
  ))));
}
function fieldLabel({ port, key, unsupported, labelZh, label }, { t, language }) {
  if (unsupported) return port.replace(/^option:/, "");
  if (key === void 0) return t(port === "imageMode" ? "mode" : port);
  return language === "zh" && labelZh || typeof label === "string" && label || key;
}
function SizePicker({ props, choices, custom, t, option, example }) {
  const [editing, setEditing] = import_react7.default.useState(false);
  const customValue = props.value && !choices.some((choice2) => String(choice2) === props.value);
  const manual = custom && (editing || customValue);
  const input = import_react7.default.useRef(null);
  import_react7.default.useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-size-picker" + (manual ? " is-custom" : "") }, manual && /* @__PURE__ */ import_react7.default.createElement("input", { ...props, ref: input, type: "text", maxLength: 24, placeholder: example }), /* @__PURE__ */ import_react7.default.createElement(
    "select",
    {
      ...props,
      "aria-label": manual ? t("sizePresets") : props["aria-label"],
      value: manual ? "@custom" : props.value,
      onChange: (e) => {
        if (e.target.value === "@custom") {
          setEditing(true);
          return;
        }
        setEditing(false);
        props.onChange(e);
      }
    },
    /* @__PURE__ */ import_react7.default.createElement("option", { value: "" }, t("defaults")),
    !custom && customValue && /* @__PURE__ */ import_react7.default.createElement("option", { value: props.value, disabled: true }, props.value),
    choices.map(option),
    custom && /* @__PURE__ */ import_react7.default.createElement("option", { value: "@custom" }, t("customSize"))
  ), manual && /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "down", size: 14 }));
}
function Field({ field, ui, node, setDraft }) {
  const { editor, t } = ui;
  const { port, key, type, unsupported } = field;
  const linked = !!wireAt(editor.graph, node.id, port);
  const disabled = editor.locked || linked || unsupported;
  const value = textAt(editor.graph, node.id, port, fieldValue(node, field));
  const id = import_react7.default.useId();
  const choices = field.choices;
  const label = fieldLabel(field, ui);
  const option = (choice2) => {
    const text2 = typeof choice2 === "boolean" ? t(choice2 ? "on" : "off") : port === "imageMode" ? t(choice2) : field.labels?.[choice2] || String(choice2);
    return /* @__PURE__ */ import_react7.default.createElement("option", { key: String(choice2), value: String(choice2) }, typeof text2 === "string" ? text2 : String(choice2));
  };
  const update = (raw) => {
    const next = choices?.length && !field.custom && raw !== "" ? parseField(field, raw) : raw;
    const patch = fieldPatch(node, field, next);
    if (setDraft) setDraft(patch);
    else editor.patch(node.id, patch, node.id + port);
  };
  const suggestions = [.../* @__PURE__ */ new Set([...choices || [], ...field.suggestions || [], ...Object.keys(field.labels || {})])];
  const props = { disabled, value: String(value), onChange: (e) => update(e.target.value), "aria-label": label };
  const example = { size: "1024x1024 · 16:9", object: "{ … }", array: "[ … ]", json: "JSON" }[type];
  if (field.multiline) return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-prompt mi-negative" + (linked ? " mi-fixed" : ""), "data-input": port }, /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      ...props,
      maxLength: Math.min(MAX_PROMPT, field.maxLength || MAX_PROMPT),
      placeholder: label,
      title: linked ? t("linked") : label
    }
  ), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-prompt-tools" }, /* @__PURE__ */ import_react7.default.createElement("span", { title: key || label }, label), !setDraft && /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: "expand",
      size: 13,
      label: t("openPrompt") + " · " + label,
      className: "mi-prompt-open",
      onClick: () => ui.dialog("negative", node.id, { field })
    }
  )));
  if (field.kind === "boolean") return /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-field-line", "data-input": port, title: field.description || key || label }, /* @__PURE__ */ import_react7.default.createElement("span", null, label), /* @__PURE__ */ import_react7.default.createElement(Checkbox, { t, label, disabled, value, linked, inheritable: true, onChange: update }));
  const invalid = unsupported || value !== "" && parseField(field, value) === void 0;
  const limits = [field.min, field.max].filter((x) => x !== void 0).join(" – ");
  return /* @__PURE__ */ import_react7.default.createElement(
    "label",
    {
      className: "mi-field-line" + (invalid ? " is-broken" : ""),
      "data-input": port,
      title: [label, key && label !== key && key, limits, field.description].filter(Boolean).join(" · ")
    },
    /* @__PURE__ */ import_react7.default.createElement("span", null, label),
    type === "size" && choices?.length && (!linked || !field.custom) ? /* @__PURE__ */ import_react7.default.createElement(SizePicker, { key: node.providerId + "/" + node.model, ...{ props, choices, custom: field.custom === true, t, option, example } }) : (field.kind === "enum" || choices?.length) && !field.custom ? /* @__PURE__ */ import_react7.default.createElement("select", { ...props, disabled: disabled || !choices?.length }, /* @__PURE__ */ import_react7.default.createElement("option", { value: "" }, t("defaults")), value !== "" && !choices?.some((x) => String(x) === String(value)) && /* @__PURE__ */ import_react7.default.createElement("option", { value: String(value), disabled: true }, String(value)), choices?.map(option)) : /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement(
      "input",
      {
        ...props,
        ...field.kind === "number" && !linked ? {
          type: "number",
          inputMode: "decimal",
          min: field.min,
          max: field.max,
          step: field.step ?? (field.integer || ["int", "integer"].includes(type) ? 1 : "any")
        } : { type: "text" },
        maxLength: Math.min(MAX_PROMPT, field.maxLength || MAX_PROMPT),
        list: suggestions.length ? id : void 0,
        placeholder: unsupported ? t("unsupported") : example || limits || t("defaults")
      }
    ), suggestions.length > 0 && /* @__PURE__ */ import_react7.default.createElement("datalist", { id }, suggestions.map(option)))
  );
}
function Combine({ ui, node }) {
  const { editor, t } = ui;
  const count = node.parts.length;
  const output2 = textOutput(editor.graph, node.id);
  const busy = editor.locked;
  const format = node.role === "format";
  return /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-part-controls" }, /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: "minus",
      label: t("removePart"),
      size: 13,
      disabled: busy || count <= 2 || !!wireAt(editor.graph, node.id, partKey(count - 1)),
      onClick: () => editor.patch(node.id, { parts: node.parts.slice(0, -1) })
    }
  ), /* @__PURE__ */ import_react7.default.createElement("span", null, count), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: "add",
      label: t("addPart"),
      size: 13,
      disabled: busy || count >= MAX_PARTS,
      onClick: () => editor.patch(node.id, {
        parts: [...node.parts, ""],
        ...format && { prompt: (node.prompt + " {" + (count + 1) + "}").slice(0, MAX_PROMPT) }
      })
    }
  )), node.parts.map((part, i) => {
    const port = partKey(i);
    const edge = wireAt(editor.graph, node.id, port);
    return /* @__PURE__ */ import_react7.default.createElement("label", { className: "mi-field-line mi-part", "data-input": port, key: port }, /* @__PURE__ */ import_react7.default.createElement("span", null, "{" + (i + 1) + "}"), /* @__PURE__ */ import_react7.default.createElement(
      "input",
      {
        "aria-label": t("input") + " " + (i + 1),
        placeholder: t("write"),
        value: textAt(editor.graph, node.id, port, part),
        disabled: !!edge || busy,
        maxLength: MAX_PROMPT,
        onChange: (e) => {
          const parts = [...node.parts];
          parts[i] = e.target.value;
          editor.patch(node.id, { parts }, node.id + port);
        }
      }
    ));
  }), format ? /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      className: "mi-format",
      "aria-label": t("format"),
      maxLength: MAX_PROMPT,
      readOnly: busy,
      value: node.prompt,
      onChange: (e) => editor.patch(node.id, { prompt: e.target.value }, node.id + "prompt")
    }
  ) : /* @__PURE__ */ import_react7.default.createElement("label", { className: "mi-field-line" }, /* @__PURE__ */ import_react7.default.createElement("span", null, t("separator")), /* @__PURE__ */ import_react7.default.createElement(
    "input",
    {
      value: node.separator.replaceAll("\n", "\\n"),
      "aria-label": t("separator"),
      placeholder: t("direct"),
      maxLength: 256,
      disabled: busy,
      onChange: (e) => editor.patch(node.id, { separator: e.target.value.replaceAll("\\n", "\n") }, node.id + "separator")
    }
  )), /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: "mi-combined" + (output2.length > MAX_PROMPT ? " mi-problem" : ""),
      title: output2
    },
    output2.length > MAX_PROMPT ? t("tooLarge") : output2 || t("output")
  ));
}
function Generator({ ui, node, layout }) {
  const { editor, t } = ui;
  const { graph, catalog, state } = editor;
  const model = findModel(catalog, node);
  const preset = presetOf(catalog, node);
  const locked = fixed(preset);
  const linked = !!wireAt(graph, node.id, "text");
  const issue = graph.issues.get(node.id) || state.error?.id === node.id && state.error.code;
  const step = state.progress?.order.indexOf(node.id) ?? -1;
  const running = step >= 0 && state.progress.step === step;
  const queued = step >= 0 && step > state.progress.step;
  const hiddenModel = !model || model.unavailable;
  const blocked = editor.locked;
  const asset = output(node);
  const presets = catalog.presets[node.kind] || [];
  const aiHint = locked ? "fixedPreset" : linked ? "linked" : !catalog.ai ? "noAI" : !node.prompt.trim() ? "emptyPrompt" : "aiTitle";
  return /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-model-row" }, /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-model" + (hiddenModel ? " mi-muted" : ""),
      "aria-label": t("model"),
      disabled: blocked,
      onClick: (e) => ui.openMenu("models", e.currentTarget, node.id),
      title: model ? model.providerName + " / " + model.model : t("modelMissing")
    },
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "mi-provider" }, model?.providerName || "—"),
    /* @__PURE__ */ import_react7.default.createElement("strong", null, model?.name || node.model || t("modelMissing")),
    /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "down", size: 14 })
  ), /* @__PURE__ */ import_react7.default.createElement(Button, { className: "mi-params", icon: "options", label: t("settings"), disabled: blocked || !model, onClick: () => ui.dialog("settings", node.id) })), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-prompt" + (locked || linked ? " mi-fixed" : ""), "data-input": "text" }, /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      "aria-label": t("prompt"),
      maxLength: MAX_PROMPT,
      disabled: locked || linked,
      readOnly: blocked,
      title: locked ? t("fixedPreset") : linked ? t("linked") : void 0,
      value: locked ? preset.content : textAt(graph, node.id, "text", node.prompt),
      placeholder: t(linked ? "linked" : "write"),
      onChange: (e) => editor.patch(node.id, { prompt: e.target.value }, node.id + "prompt")
    }
  ), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-prompt-tools" }, /* @__PURE__ */ import_react7.default.createElement("label", { className: "mi-preset" + (preset ? " is-active" : ""), title: preset?.content || t("preset") }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "presets", size: 13 }), /* @__PURE__ */ import_react7.default.createElement("span", null, preset?.name || t("preset")), /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "down", size: 12 }), /* @__PURE__ */ import_react7.default.createElement(
    "select",
    {
      "aria-label": t("preset"),
      value: node.presetId,
      disabled: blocked,
      onChange: (e) => {
        if (e.target.selectedOptions[0]?.dataset.action === "edit") {
          e.target.value = node.presetId;
          const request = new CustomEvent("mo-anything-edit-presets", {
            cancelable: true,
            detail: { kind: node.kind }
          });
          if (window.dispatchEvent(request)) editor.notify("presetUpgrade", { error: true });
        } else editor.patch(node.id, { presetId: e.target.value });
      }
    },
    /* @__PURE__ */ import_react7.default.createElement("option", { value: "" }, t("none")),
    node.presetId && !preset && /* @__PURE__ */ import_react7.default.createElement("option", { disabled: true, value: node.presetId }, t("presetMissing")),
    presets.map((p) => /* @__PURE__ */ import_react7.default.createElement("option", { key: p.id, value: p.id }, p.name)),
    /* @__PURE__ */ import_react7.default.createElement("option", { "data-action": "edit", value: "@edit-presets" }, "✎  ", t("editPresets"), "…")
  )), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      className: "mi-prompt-open",
      onClick: () => ui.dialog("openPrompt", node.id)
    }
  ), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: "ai",
      size: 14,
      label: t(aiHint),
      className: "mi-ai",
      disabled: blocked || aiHint !== "aiTitle" || hiddenModel,
      onClick: () => ui.dialog("ai", node.id)
    },
    t("ai")
  ))), layout.prompts.map((field) => /* @__PURE__ */ import_react7.default.createElement(Field, { key: field.port, field, ui, node })), layout.visible.map((field) => /* @__PURE__ */ import_react7.default.createElement(Field, { key: field.port, field, ui, node })), asset && /* @__PURE__ */ import_react7.default.createElement(Preview, { ui, node, asset }), issue && /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-issue", role: "status" }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react7.default.createElement("span", null, t(issue), state.error?.id === node.id && state.error.http ? " · HTTP " + state.error.http : "")), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-run-row" }, layout.fields.length > 0 && /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: node.expanded ? "down" : "right",
      className: "mi-expand-fields",
      size: 13,
      label: t(node.expanded ? "collapse" : "expandFields"),
      "aria-expanded": !!node.expanded,
      disabled: blocked,
      onClick: () => editor.patch(node.id, { expanded: !node.expanded })
    },
    /* @__PURE__ */ import_react7.default.createElement("span", null, t(node.expanded ? "collapse" : "expandFields")),
    layout.fields.length
  ), asset && /* @__PURE__ */ import_react7.default.createElement(Button, { icon: "history", size: 14, label: t("history"), onClick: () => ui.dialog("history", node.id) }, node.results.length), /* @__PURE__ */ import_react7.default.createElement("span", { className: "mi-meta" }, node.dirty && asset ? t("dirty") : node.size || [node.aspect, node.tier].filter(Boolean).join(" · ") || node.imageMode && t(node.imageMode) || ""), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      icon: running ? "stop" : "play",
      size: 13,
      label: t(running ? "stop" : "run"),
      className: "mi-generate" + (running ? " is-running" : ""),
      disabled: !running && (blocked || graph.issues.has(node.id)),
      onClick: () => running ? editor.stop() : ui.run([node.id])
    },
    t(running ? "running" : queued ? "queued" : "run")
  )));
}
function Card({ ui, node, selected, moving, number: number2 }) {
  const { t, editor } = ui;
  const spec = specFor(node);
  if (flowNode(node)) return /* @__PURE__ */ import_react7.default.createElement(FlowCard, { ...{ ui, node, selected, moving, Pin } });
  if (spec?.reader) {
    const problem = editor.graph.issues.get(node.id);
    return /* @__PURE__ */ import_react7.default.createElement(
      "article",
      {
        className: "mi-node mi-reader" + (selected ? " is-selected" : "") + (problem ? " is-broken" : ""),
        "data-id": node.id,
        "data-kind": node.kind,
        "data-role": node.role,
        "aria-label": t("readVariable") + " · " + node.title,
        "aria-selected": selected,
        title: problem ? t(problem) : node.title,
        style: { width: widthOf(node), height: 40, transform: "translate(" + node.x + "px," + node.y + "px)" }
      },
      /* @__PURE__ */ import_react7.default.createElement(Reader, { ui, node, Pin })
    );
  }
  if (spec?.auto) {
    const input = spec.inputs[0];
    const issue = editor.graph.issues.get(node.id);
    const hint = t(input.kind) + " → " + t(node.kind) + (issue ? " · " + t(issue) : "");
    return /* @__PURE__ */ import_react7.default.createElement(
      "article",
      {
        "data-id": node.id,
        "data-kind": node.kind,
        "data-role": node.role,
        "aria-label": hint,
        title: hint,
        "aria-selected": selected,
        className: "mi-node mi-convert" + (selected ? " is-selected" : "") + (issue ? " is-broken" : ""),
        style: { width: widthOf(node), height: COMPACT_HEIGHT, transform: "translate(" + node.x + "px," + node.y + "px)" }
      },
      /* @__PURE__ */ import_react7.default.createElement(Pin, { ui, node, side: "in", kind: input.kind, port: input.key, y: COMPACT_HEIGHT / 2 }),
      /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "convert", className: "mi-conversion-mark", size: 17 }),
      /* @__PURE__ */ import_react7.default.createElement(Pin, { ui, node, side: "out", kind: node.kind, y: COMPACT_HEIGHT / 2 })
    );
  }
  const operation2 = spec?.symbol;
  const title = labelOf(node, t);
  const layout = layoutOf(node, editor.graph);
  const progress = editor.state.progress;
  const active = progress?.order[progress.step] === node.id;
  return /* @__PURE__ */ import_react7.default.createElement(
    "article",
    {
      className: "mi-node" + (operation2 ? " mi-operation" : spec?.variable ? " mi-condition mi-variable" : spec?.conditional ? " mi-condition" : "") + (selected ? " is-selected" : "") + (moving ? " is-moving" : "") + (active ? " is-running" : ""),
      "data-id": node.id,
      "data-kind": node.kind,
      "data-role": node.role,
      "aria-label": title,
      "aria-selected": selected,
      style: { width: widthOf(node), transform: "translate(" + node.x + "px," + node.y + "px)" }
    },
    /* @__PURE__ */ import_react7.default.createElement("header", { className: "mi-head", onDoubleClick: (e) => {
      e.stopPropagation();
      if (!editor.locked && !e.target.closest("button")) ui.dialog("rename", node.id);
    } }, operation2 ? /* @__PURE__ */ import_react7.default.createElement("i", { className: "mi-op-symbol", "aria-hidden": "true" }, operation2) : /* @__PURE__ */ import_react7.default.createElement("i", { className: "mi-chip" }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: spec?.variable ? "variable" : combining(node) || spec ? node.role : node.kind })), /* @__PURE__ */ import_react7.default.createElement("strong", { title }, title), operation2 ? /* @__PURE__ */ import_react7.default.createElement(OperandButtons, { ui, node, spec }) : spec?.variable ? /* @__PURE__ */ import_react7.default.createElement(Button, { icon: "edit", label: t("rename"), size: 13, disabled: editor.locked, onClick: () => ui.rename(node.id) }) : /* @__PURE__ */ import_react7.default.createElement("small", null, String(number2).padStart(2, "0")), /* @__PURE__ */ import_react7.default.createElement(Button, { className: "mi-more", icon: "more", label: t("more"), onClick: (e) => ui.openMenu("node", e.currentTarget, node.id) })),
    /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-content", style: { paddingTop: layout.top ?? PIN_Y + 16 } }, spec ? /* @__PURE__ */ import_react7.default.createElement(ToolCard, { ui, node, layout, Preview }) : generating(node) ? /* @__PURE__ */ import_react7.default.createElement(Generator, { ui, node, layout }) : combining(node) ? /* @__PURE__ */ import_react7.default.createElement(Combine, { ui, node }) : /* @__PURE__ */ import_react7.default.createElement(Source, { ui, node })),
    [...layout.pins].map(([port, y]) => /* @__PURE__ */ import_react7.default.createElement(
      Pin,
      {
        key: port,
        ui,
        node,
        port,
        y,
        side: "in",
        kind: portKind(node, port, editor.graph)
      }
    )),
    /* @__PURE__ */ import_react7.default.createElement(Pin, { ui, node, side: "out", kind: node.kind, y: layout.out })
  );
}

// src/overlays.jsx
var import_react10 = __toESM(require("react"), 1);

// src/node-menu.js
var groups = [
  ["nodes", "ai"],
  ["sources", "image"],
  ["processors", "text"],
  ["dataTools", "table"],
  ["math", "math"],
  ["numberCompare", "numberCompare"],
  ["logic", "logic"],
  ["conditions", "branch"],
  ["variables", "variable"],
  ["localMedia", "resize"]
];
var entries = [
  ...MEDIA.map((kind) => ({ key: kind + "Node", group: "nodes", kind, role: "generate", icon: kind })),
  ...TYPES.map((kind) => ({ key: kind + "Source", group: "sources", kind, role: "source", icon: kind })),
  ...["join", "format", ...roles].map((role) => {
    const spec = specFor({ role });
    return { key: role, group: spec?.group || "processors", kind: spec?.kind || "text", role, icon: spec?.variable ? "variable" : role, symbol: spec?.symbol };
  })
];
function accepts(editor, pin) {
  if (!pin) return () => true;
  const target = editor.getNode(pin.id);
  const node = pin.side === "out" && flowNode(target) ? sourceNode(editor.graph, pin.id, pin.port) : target;
  if (!node) return () => false;
  if (pin.side === "in") {
    const input = inputFor(node, pin.kind, editor.catalog, pin.port, editor.graph);
    if (!input || editor.edgesFor(pin).length >= input.max) return () => false;
    return ({ kind, role }) => kind === pin.kind && (SCALARS.includes(kind) || role === "source" || input.local);
  }
  return ({ kind, role }) => {
    const spec = specFor({ role });
    if (spec?.variable) return kind === pin.kind && (kind !== "enum" || !!node.binding);
    if (spec) {
      const input = toolInput(spec, pin.kind, firstPort(spec, pin.kind));
      return pin.kind === "enum" ? !!input && !!node.binding : !sourceIssue(node, input);
    }
    if (role === "join" || role === "format") return pin.kind === "text";
    return role === "generate" && !!modelForLink(editor.catalog, kind, node);
  };
}
function nodeGroups(editor, pin) {
  const accept = accepts(editor, pin);
  const allowed = entries.filter(accept);
  if (!pin || pin.side === "in") for (const { node, key, global } of editor.variables || []) {
    if (pin && (!accept(node) || !canRead(node, { kind: pin.kind, binding: inputFor(
      editor.getNode(pin.id),
      pin.kind,
      editor.catalog,
      pin.port,
      editor.graph
    )?.binding }))) continue;
    allowed.push({
      key: "readVariable",
      group: "variables",
      role: "readVariable",
      icon: "readVariable",
      variable: key,
      name: node.title,
      kind: node.kind,
      global
    });
  }
  return groups.map(([key, icon]) => ({ key, icon, rows: allowed.filter((row) => row.group === key) })).filter((group) => group.rows.length);
}
var aliases = {
  sum: ["plus", "addition", "加", "求和"],
  subtract: ["-", "minus", "减"],
  multiply: ["*", "乘", "x"],
  divide: ["/", "除"],
  modulo: ["mod", "余数", "取模"],
  power: ["**", "幂", "次方"],
  min: ["最小"],
  max: ["最大"],
  greaterEqual: [">=", "≥"],
  lessEqual: ["<=", "≤"],
  equal: ["=", "===", "相等"],
  notEqual: ["!=", "!==", "<>"],
  and: ["&", "与"],
  or: ["|", "或"],
  not: ["!", "非", "取反"],
  xor: ["⊕", "异或"],
  nand: ["与非"],
  nor: ["或非"],
  xnor: ["同或"]
};
function searchRows(rows2, query, t) {
  const text2 = query.toLowerCase().trim();
  const exact = rows2.filter((row) => row.symbol && [
    row.symbol.toLowerCase(),
    row.role,
    t(row.key).toLowerCase(),
    ...aliases[row.role] || []
  ].includes(text2));
  if (exact.length) return exact;
  const terms = text2.split(/\s+/);
  return rows2.filter((row) => {
    const media = specFor(row)?.media;
    const content2 = [
      t(row.key),
      row.key,
      row.role,
      row.kind,
      row.group && t(row.group),
      media,
      media && t(media),
      row.kind && t(row.kind),
      row.symbol,
      row.name,
      ...aliases[row.role] || [],
      row.role?.startsWith("if") && "if else",
      row.alias
    ].join(" ").toLowerCase();
    return terms.every((term) => content2.includes(term));
  });
}
function placeMenu({ x, y }, { left, top, width, height }, preferredHeight) {
  const gap = 6;
  const w = Math.min(240, Math.max(1, width - 2 * gap));
  const maxHeight = Math.max(1, height - 2 * gap);
  const minX = left + gap, maxX = left + width - gap - w;
  const minY = top + gap, maxY = top + maxHeight + gap - preferredHeight;
  const anchor = Math.max(minX, Math.min(x, maxX));
  const compact = width < 2 * w + gap * 2 + 8;
  const right = Math.min(anchor, maxX - w);
  const reverse = Math.max(anchor, minX + w);
  const flip = !compact && anchor - right > reverse - anchor;
  const panelTop = Math.max(minY, Math.min(y, maxY));
  return {
    left: compact ? anchor : flip ? reverse : right,
    top: panelTop,
    width: w,
    maxHeight,
    compact,
    flip,
    panelHeight: Math.min(520, top + height - gap - panelTop)
  };
}

// src/add-menu.jsx
var import_react8 = __toESM(require("react"), 1);
function viewport(root) {
  const page = root.closest("[data-mi-view],.mi-page") || root.parentElement;
  return page?.clientWidth && page.clientHeight ? page : root;
}
function visibleArea(root) {
  const box = root.getBoundingClientRect();
  const page = viewport(root);
  const clip = page.getBoundingClientRect();
  const left = Math.max(box.left, clip.left, 0);
  const top = Math.max(box.top, clip.top, 0);
  return {
    left: left - box.left,
    top: top - box.top,
    width: Math.min(box.right, clip.left + page.clientWidth, window.innerWidth) - left,
    height: Math.min(box.bottom, clip.top + page.clientHeight, window.innerHeight) - top
  };
}
function AddMenu({ ui, menu }) {
  const { editor, t } = ui;
  const { at, pin } = menu;
  const ref = import_react8.default.useRef(null);
  const list = import_react8.default.useRef(null);
  const child = import_react8.default.useRef(null);
  const timer = import_react8.default.useRef();
  const focus = import_react8.default.useRef(null);
  const [query, setQuery] = import_react8.default.useState("");
  const [active, setActive] = import_react8.default.useState(null);
  const [layout, setLayout] = import_react8.default.useState({ width: 240 });
  const [offset, setOffset] = import_react8.default.useState(0);
  const { compact, flip, panelHeight, ...position } = layout;
  const groups2 = nodeGroups(editor, pin);
  const commands = [];
  const actions = [];
  const command = (key, icon, run, hint, alias, available = false) => ({ key, icon, run, hint, alias, disabled: !available && editor.locked });
  if (!pin) {
    commands.push(
      command("examples", "grid", () => ui.dialog("examples"), null, "templates"),
      command("addFrame", "frame", () => ui.comment(at), "C", "frame comment"),
      command("upload", "upload", () => ui.pickFile({ position: at }))
    );
    if (editor.clipboard) commands.push(command("paste", "copy", () => editor.paste(at), "Ctrl V"));
    if (editor.objects.length) {
      actions.push(
        command("fit", "fit", ui.fit, "Home", null, true),
        command("arrange", "arrange", ui.arrange),
        command("selectAll", "select", ui.selectAll, "Ctrl A", null, true)
      );
    }
  }
  const categories = actions.length ? [...groups2, { key: "canvasActions", icon: "canvas", rows: actions }] : groups2;
  const group = categories.find((entry) => entry.key === active);
  const searching = !!query.trim();
  const inline = compact && group;
  const stopHover = () => clearTimeout(timer.current);
  const parentItem = (key) => list.current.querySelector('[data-category="' + key + '"]');
  import_react8.default.useLayoutEffect(() => {
    const root = ref.current.parentElement;
    const page = viewport(root);
    const height = ref.current.offsetHeight;
    const update = () => setLayout(placeMenu(menu, visibleArea(root), height));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(page);
    window.addEventListener("resize", update);
    page.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      page.removeEventListener("scroll", update);
      stopHover();
    };
  }, [menu]);
  import_react8.default.useLayoutEffect(() => {
    if (!group || compact) return;
    const row = parentItem(active)?.getBoundingClientRect();
    if (!row || !child.current) return;
    const origin = ref.current.getBoundingClientRect();
    const area = visibleArea(ref.current.parentElement);
    const min = area.top + 6 - layout.top;
    setOffset(Math.max(min, Math.min(row.top - origin.top - 7, min + layout.maxHeight - child.current.offsetHeight)));
  }, [active, compact, layout, group?.rows.length]);
  import_react8.default.useLayoutEffect(() => {
    const target = focus.current;
    focus.current = null;
    if (target === "first") (child.current || list.current).querySelector("button:enabled")?.focus();
    else if (target) parentItem(target)?.focus();
  });
  import_react8.default.useLayoutEffect(() => {
    list.current.scrollTop = 0;
  }, [query, inline?.key]);
  function open(key, keyboard = false) {
    stopHover();
    if (keyboard && active === key && child.current) {
      child.current.querySelector("button:enabled")?.focus();
      return;
    }
    focus.current = keyboard ? "first" : null;
    setActive(key);
  }
  function back() {
    stopHover();
    focus.current = active;
    setActive(null);
  }
  function hover(e, key) {
    if (compact || e.pointerType !== "mouse") return;
    stopHover();
    if (active !== key) timer.current = setTimeout(() => open(key), active ? 180 : 100);
  }
  function keyDown(e) {
    if (e.nativeEvent.isComposing) return;
    stopHover();
    const key = e.key;
    const input = e.target.tagName === "INPUT";
    const sub = child.current?.contains(e.target);
    const category2 = e.target.dataset.category;
    if (group && (key === "Escape" || key === "ArrowLeft" && !input)) {
      back();
    } else if (key === "ArrowRight" && category2) {
      open(category2, true);
    } else if (["ArrowDown", "ArrowUp", "Enter", "Home", "End"].includes(key)) {
      if (input && (key === "Home" || key === "End")) return;
      const rows2 = [...(sub ? child : list).current.querySelectorAll("button:enabled")];
      const index2 = rows2.indexOf(e.target);
      if (key === "Enter") {
        if (e.target.matches(".mi-add-back")) back();
        else (rows2[index2] || rows2[0])?.click();
      } else if (rows2.length) {
        if (!sub && !compact) setActive(null);
        const next = key === "Home" ? 0 : key === "End" ? rows2.length - 1 : key === "ArrowDown" ? (index2 + 1) % rows2.length : (index2 <= 0 ? rows2.length : index2) - 1;
        rows2[next].focus();
      }
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
  function item(row) {
    const label = row.variable ? t(row.global ? "variables" : "readVariable") + " · " + row.name : t(row.key);
    const disabled = row.run ? row.disabled : editor.locked;
    return /* @__PURE__ */ import_react8.default.createElement(
      "button",
      {
        key: row.variable || row.key,
        type: "button",
        className: "mi-menu-row",
        role: "menuitem",
        title: label,
        "data-kind": row.kind,
        "data-node-role": row.role,
        disabled,
        onPointerEnter: (e) => child.current?.contains(e.currentTarget) ? stopHover() : hover(e, null),
        onClick: () => {
          ui.closeMenu();
          if (row.run) row.run();
          else if (row.variable) ui.readVariable(row.variable, at, pin);
          else ui.create(row.kind, row.role, at, pin);
        }
      },
      row.symbol ? /* @__PURE__ */ import_react8.default.createElement("i", { className: "mi-op-symbol", "aria-hidden": "true" }, row.symbol) : /* @__PURE__ */ import_react8.default.createElement(Icon, { name: row.icon, size: 16 }),
      /* @__PURE__ */ import_react8.default.createElement("span", null, label),
      row.hint && /* @__PURE__ */ import_react8.default.createElement("kbd", null, row.hint)
    );
  }
  function category({ key, icon, rows: rows2 }) {
    const label = t(key);
    return /* @__PURE__ */ import_react8.default.createElement(
      "button",
      {
        key,
        type: "button",
        className: "mi-menu-row" + (active === key ? " is-active" : ""),
        role: "menuitem",
        "data-category": key,
        "aria-haspopup": "menu",
        "aria-expanded": active === key,
        title: label,
        onPointerEnter: (e) => hover(e, key),
        onClick: () => open(key, true)
      },
      /* @__PURE__ */ import_react8.default.createElement(Icon, { name: icon, size: 16 }),
      /* @__PURE__ */ import_react8.default.createElement("span", null, label),
      /* @__PURE__ */ import_react8.default.createElement("span", { className: "mi-add-count", "aria-hidden": "true" }, rows2.length),
      /* @__PURE__ */ import_react8.default.createElement(Icon, { name: flip ? "left" : "right", size: 14 })
    );
  }
  const matches = searching && searchRows([...groups2.flatMap((g) => g.rows), ...commands, ...actions], query, t);
  return /* @__PURE__ */ import_react8.default.createElement(
    "div",
    {
      ref,
      className: "mi-menu mi-menu-add",
      style: position,
      onKeyDown: keyDown,
      onContextMenu: (e) => e.preventDefault(),
      onPointerLeave: stopHover
    },
    /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-popover mi-add-main", style: { maxHeight: panelHeight } }, /* @__PURE__ */ import_react8.default.createElement("label", { className: "mi-search", onPointerEnter: (e) => hover(e, null) }, /* @__PURE__ */ import_react8.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react8.default.createElement(
      "input",
      {
        autoFocus: true,
        type: "search",
        "aria-label": t("search"),
        placeholder: t("search"),
        value: query,
        onChange: (e) => {
          open(null);
          setQuery(e.target.value);
        }
      }
    )), inline && /* @__PURE__ */ import_react8.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-menu-row mi-add-back",
        title: t("backToCategories"),
        "aria-label": t("backToCategories"),
        onClick: back
      },
      /* @__PURE__ */ import_react8.default.createElement(Icon, { name: "left", size: 15 }),
      /* @__PURE__ */ import_react8.default.createElement("span", null, t(active))
    ), /* @__PURE__ */ import_react8.default.createElement(
      "div",
      {
        ref: list,
        className: "mi-add-list",
        role: "menu",
        "aria-label": t(inline ? active : "add"),
        onScroll: () => {
          if (group && !compact) open(null);
        }
      },
      searching ? matches.map(item) : inline ? group.rows.map(item) : /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, groups2.map(category), !!commands.length && /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("hr", null), commands.map(item)), !!actions.length && category(categories.at(-1))),
      !(searching ? matches.length : groups2.length) && /* @__PURE__ */ import_react8.default.createElement("small", null, t("nothing"))
    )),
    group && !compact && /* @__PURE__ */ import_react8.default.createElement(
      "div",
      {
        key: active,
        ref: child,
        className: "mi-popover mi-add-sub",
        role: "menu",
        "aria-label": t(active),
        onPointerEnter: stopHover,
        style: { left: flip ? "-100%" : "100%", top: offset, maxHeight: layout.maxHeight }
      },
      group.rows.map(item)
    )
  );
}

// src/examples.jsx
var import_react9 = __toESM(require("react"), 1);
function RecipeList({ ui, close }) {
  const { t, editor } = ui;
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("p", { className: "mi-detail" }, t("recipeHint")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-examples" }, recipes.map(({ key, icons }) => {
    const disabled = key === "recipeDraft" && editor.catalog.ai === false;
    return /* @__PURE__ */ import_react9.default.createElement(
      "button",
      {
        type: "button",
        key,
        "data-recipe": key,
        disabled: disabled || editor.locked,
        onClick: () => {
          close();
          ui.addRecipe(key);
        }
      },
      /* @__PURE__ */ import_react9.default.createElement("span", null, icons.map((name, i) => /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, { key: name }, i > 0 && /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "right", size: 13 }), /* @__PURE__ */ import_react9.default.createElement("i", { "data-kind": specFor({ role: name })?.kind || name, title: t(name) }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name, size: 17 }))))),
      /* @__PURE__ */ import_react9.default.createElement("strong", null, t(key)),
      /* @__PURE__ */ import_react9.default.createElement("small", null, disabled ? t("noAI") : t(key + "Hint"))
    );
  })));
}

// src/overlays.jsx
function MenuRow({ icon, label, hint, kind, children, active, danger, disabled, onClick }) {
  return /* @__PURE__ */ import_react10.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-menu-row" + (active ? " is-active" : "") + (danger ? " is-danger" : ""),
      role: "menuitem",
      disabled,
      onClick,
      "data-kind": kind,
      title: label
    },
    /* @__PURE__ */ import_react10.default.createElement(Icon, { name: icon, size: 16 }),
    /* @__PURE__ */ import_react10.default.createElement("span", null, label, children),
    hint && /* @__PURE__ */ import_react10.default.createElement("kbd", null, hint),
    active && /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "check", size: 14 })
  );
}
function Menu(props) {
  const { menu } = props;
  return menu.kind === "add" ? /* @__PURE__ */ import_react10.default.createElement(AddMenu, { key: menu.x + "," + menu.y, ...props }) : /* @__PURE__ */ import_react10.default.createElement(OtherMenu, { ...props });
}
function OtherMenu({ ui, menu }) {
  const { editor, t } = ui;
  const { kind, id, pin } = menu;
  const node = editor.getNode(id);
  const [query, setQuery] = import_react10.default.useState("");
  const ref = import_react10.default.useRef(null);
  const [provider, setProvider] = import_react10.default.useState(null);
  const openProvider = (value) => {
    setProvider(value);
    ref.current.querySelector(".mi-search input")?.focus({ preventScroll: true });
  };
  import_react10.default.useLayoutEffect(() => {
    const panel = ref.current.querySelector(".mi-model-list");
    if (panel) panel.scrollTop = 0;
  }, [provider, query]);
  const [position, setPosition] = import_react10.default.useState({ left: menu.x, top: menu.y });
  import_react10.default.useLayoutEffect(() => {
    const box = ref.current.getBoundingClientRect();
    const parent = ref.current.parentElement.getBoundingClientRect();
    const height = kind === "models" ? Math.min(366, parent.height - 12) : box.height;
    setPosition({
      left: Math.max(6, Math.min(menu.x, parent.width - box.width - 6)),
      top: Math.max(6, Math.min(menu.y, parent.height - height - 6))
    });
  }, [menu.x, menu.y, kind]);
  const action = (fn) => () => {
    ui.closeMenu();
    fn();
  };
  const match = (text2) => text2.toLowerCase().includes(query.trim().toLowerCase());
  const item = (icon, key, fn, hint, disabled, danger) => /* @__PURE__ */ import_react10.default.createElement(
    MenuRow,
    {
      key,
      icon,
      label: t(key),
      hint,
      disabled,
      danger,
      onClick: action(fn)
    }
  );
  const locked = editor.locked;
  const providers = /* @__PURE__ */ new Map();
  if (kind === "models") for (const m of editor.catalog.models) {
    if (m.kind !== node?.kind || !match([m.providerName, m.providerId, m.name, m.model].join(" "))) continue;
    if (!providers.has(m.providerId)) providers.set(m.providerId, []);
    providers.get(m.providerId).push(m);
  }
  const models = providers.get(provider?.id) || [];
  const selected = editor.state.selected;
  const generators = editor.selectedTargets();
  return /* @__PURE__ */ import_react10.default.createElement(
    "div",
    {
      className: "mi-popover mi-menu mi-menu-" + kind,
      ref,
      style: position,
      role: "menu",
      onContextMenu: (e) => e.preventDefault(),
      onKeyDown: (e) => {
        if (e.nativeEvent.isComposing) return;
        if (provider && (e.key === "Escape" || e.key === "ArrowLeft" && e.target.tagName === "BUTTON")) {
          e.preventDefault();
          e.stopPropagation();
          openProvider(null);
          return;
        }
        if (e.key === "ArrowRight" && e.target.matches("[data-provider]")) {
          e.preventDefault();
          e.target.click();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
        const items = [...ref.current.querySelectorAll(kind === "models" ? ".mi-model-list button:not(:disabled)" : "button:not(:disabled)")];
        if (!items.length) return;
        e.preventDefault();
        const index2 = items.indexOf(e.target);
        if (e.key === "Enter") (items[index2] || items[0]).click();
        else items[((index2 < 0 && e.key === "ArrowUp" ? 0 : index2) + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
      }
    },
    kind === "addVariable" && Object.entries(variableRole).map(([kind2, role]) => /* @__PURE__ */ import_react10.default.createElement(
      MenuRow,
      {
        key: role,
        kind: kind2,
        icon: "variable",
        label: t(role),
        disabled: locked,
        onClick: action(() => {
          if (id === "global" && editor.scope) ui.openFlow("");
          ui.create(kind2, role);
        })
      }
    )),
    kind === "models" && /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-search" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react10.default.createElement(
      "input",
      {
        autoFocus: true,
        type: "search",
        placeholder: t("searchModels"),
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    )),
    kind === "models" && node && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, provider && /* @__PURE__ */ import_react10.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-menu-row mi-model-back",
        onClick: () => openProvider(null),
        title: t("allProviders"),
        "aria-label": t("allProviders")
      },
      /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "left", size: 15 }),
      /* @__PURE__ */ import_react10.default.createElement("span", null, provider.name)
    ), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-model-list" }, !provider && [...providers].map(([id2, list]) => {
      const name = list[0].providerName || id2;
      return /* @__PURE__ */ import_react10.default.createElement(
        "button",
        {
          key: id2,
          className: "mi-menu-row" + (id2 === node.providerId ? " is-active" : ""),
          "data-provider": id2,
          type: "button",
          role: "menuitem",
          "aria-haspopup": "menu",
          title: name,
          onClick: () => openProvider({ id: id2, name })
        },
        /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "plugin", size: 16 }),
        /* @__PURE__ */ import_react10.default.createElement("span", null, name),
        /* @__PURE__ */ import_react10.default.createElement("kbd", null, list.length),
        /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "right", size: 14 })
      );
    }), models.map((m) => /* @__PURE__ */ import_react10.default.createElement(
      MenuRow,
      {
        key: JSON.stringify([m.providerId, m.model]),
        icon: m.kind,
        kind: m.kind,
        label: m.name,
        disabled: m.unavailable,
        active: node.providerId === m.providerId && node.model === m.model,
        onClick: action(() => {
          if (node.model !== m.model || node.providerId !== m.providerId) editor.patch(node.id, modelPatch(m));
        })
      },
      /* @__PURE__ */ import_react10.default.createElement("em", null, m.providerName, m.name !== m.model ? " · " + m.model : ""),
      /* @__PURE__ */ import_react10.default.createElement("span", { className: "mi-model-inputs" }, TYPES.map((k) => m.inputs[k] && /* @__PURE__ */ import_react10.default.createElement("i", { key: k, "data-kind": k, title: t(k) })))
    )), !(provider ? models.length : providers.size) && /* @__PURE__ */ import_react10.default.createElement("small", null, t("nothing"))), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("refresh", "models", () => editor.refresh(true))),
    kind === "frame" && editor.getFrame(id) && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, item("subflow", "foldFlow", ui.fold, "Ctrl G", locked), item("edit", "editFrame", () => ui.dialog("editFrame", id), "F2", locked), item("play", "runFrame", () => ui.run(editor.targets(editor.contents(id).nodes), true), "Ctrl ↵", locked || !editor.targets(editor.contents(id).nodes).length), item("fit", "focus", () => ui.fit(true), "F"), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("copy", "copy", () => editor.copy(), "Ctrl C"), item("copy", "duplicate", ui.duplicate, "Ctrl D", locked), item("download", "exportSelection", () => ui.exportBoard(true)), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("trash", "removeFrame", () => editor.remove(), "Del", locked, true)),
    kind === "node" && boundary(node) && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, item("options", "flowSettings", () => ui.rename(id), "F2", locked), item("fit", "focus", () => ui.fit(true), "F")),
    kind === "node" && node && !boundary(node) && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, isCall(node) && item("subflow", "openFlow", () => ui.openFlow(node.flowId), null, locked), isVariable(node) && item("readVariable", "readVariable", () => ui.readVariable(id), null, locked), isReader(node) && item(
      "variable",
      "locateVariable",
      () => ui.locate(node.globalId ? "@" + node.globalId : editor.variableOf(node).id),
      null,
      locked || !editor.variableOf(node)
    ), item("subflow", "foldFlow", ui.fold, "Ctrl G", locked), item("frame", "addFrame", () => ui.comment(), "C", locked), item("download", "exportSelection", () => ui.exportBoard(true)), specFor(node)?.media && item("options", "order", () => ui.dialog("order", id), null, locked), generators.length > 0 && item("play", "runSelected", () => ui.run(generators), "Ctrl ↵", locked), generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), item("edit", flowNode(node) ? "flowSettings" : "rename", () => ui.rename(id), "F2", locked), item("fit", "focus", () => ui.fit(true), "F"), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("copy", "copy", () => editor.copy(), "Ctrl C"), item("copy", "duplicate", ui.duplicate, "Ctrl D", locked), item("cut", "cut", ui.cut, "Ctrl X", locked), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("trash", "delete", () => editor.remove(), "Del", locked, true)),
    kind === "pin" && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, pin.side === "out" && isVariable(node) && item("readVariable", "readVariable", () => ui.readVariable(node.id), null, locked), variableRole[pin.kind] && !specFor(node)?.auto && !(pin.side === "out" && isVariable(node)) && item("variable", "promoteVariable", () => ui.promote(pin), null, locked), pin.side === "in" && nodeGroups(editor, pin).find((g) => g.key === "variables")?.rows.filter((r) => r.variable).map((row) => /* @__PURE__ */ import_react10.default.createElement(
      MenuRow,
      {
        key: row.variable,
        kind: row.kind,
        icon: "readVariable",
        label: t(row.global ? "variables" : "readVariable") + " · " + row.name,
        disabled: locked,
        onClick: action(() => ui.readVariable(row.variable, null, pin))
      }
    )), generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), editor.edgesFor(pin).length > 0 && item("cut", "unlink", () => editor.unlink(pin), "Alt + " + t("click"), locked, true)),
    kind === "edge" && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, editor.graph.invalid.has(id) && /* @__PURE__ */ import_react10.default.createElement("small", { className: "mi-problem" }, t(editor.graph.invalid.get(id))), item("cut", "unlink", () => editor.remove([], id), "Del", locked, true)),
    kind === "more" && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, item("grid", "examples", () => ui.dialog("examples"), null, locked), item("refresh", "models", () => editor.refresh(true), null, locked), item("save", "save", () => editor.save(), "Ctrl S"), item("download", "export", ui.exportBoard), (editor.state.frame || selected.length > 0) && item("download", "exportSelection", () => ui.exportBoard(true)), item("add", "appendBoard", () => ui.importBoard(true), null, locked), item("upload", "import", ui.importBoard, "Ctrl O", locked), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("arrange", "arrange", ui.arrange, null, locked), item("map", "map", ui.toggleMap), item("grid", ui.grid ? "hideGrid" : "showGrid", ui.toggleGrid, "G"), item("help", "shortcuts", () => ui.dialog("shortcuts"), "?"), item("document", "termsRead", () => ui.dialog("termsTitle")), /* @__PURE__ */ import_react10.default.createElement("hr", null), item("trash", "clear", () => ui.dialog("clear"), null, locked || !editor.objects.length, true))
  );
}
function InputOrder({ ui, node, model, incoming }) {
  const { t, editor } = ui;
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, incoming.length > 0 && /* @__PURE__ */ import_react10.default.createElement("h4", null, t("order")), incoming.map((e) => {
    const siblings = incoming.filter((other) => portOf(other) === portOf(e));
    const index2 = siblings.indexOf(e);
    const slot = model?.inputs[e.kind]?.slots?.[index2];
    const role = node.role === "compare" && e.kind === "image" ? index2 ? "B" : "A" : !MEDIA.includes(e.kind) ? portOf(e) === "text" ? t("prompt") : portOf(e).replace(/^option:/, "") : index2 + 1;
    const label = [role, slot, labelOf(editor.getNode(e.from), t)].filter(Boolean).join(" · ");
    return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-ref-row" + (editor.graph.invalid.has(e.id) ? " is-broken" : ""), key: e.id, "data-kind": e.kind }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: e.kind }), /* @__PURE__ */ import_react10.default.createElement("span", { title: label }, label), siblings.length > 1 && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: editor.locked || index2 === 0, onClick: () => editor.reorder(e.id, -1) }), /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "right", label: t("later"), disabled: editor.locked || index2 === siblings.length - 1, onClick: () => editor.reorder(e.id, 1) })), /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "close", label: t("unlink"), disabled: editor.locked, onClick: () => editor.remove([], e.id) }));
  }));
}
function Settings({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const [draft, setDraft] = import_react10.default.useState({});
  const [bad, setBad] = import_react10.default.useState(false);
  const [query, setQuery] = import_react10.default.useState("");
  const fields = editor.graph.fields.get(node.id) || [];
  const filter = query.trim().toLowerCase();
  const visible = filter ? fields.filter((f) => [fieldLabel(f, ui), f.port, f.description].join(" ").toLowerCase().includes(filter)) : fields;
  const update = (patch) => {
    setBad(false);
    setDraft((current) => ({ ...current, ...patch }));
  };
  const candidate = { ...node, ...draft };
  const incoming = editor.graph.incoming.get(node.id);
  const preset = presetOf(editor.catalog, node);
  return /* @__PURE__ */ import_react10.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (resolvedFields(candidate, editor.graph).bad) {
      setQuery("");
      setBad(true);
      return;
    }
    if (Object.keys(draft).length) editor.patch(node.id, draft);
    close();
  } }, /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, model ? model.providerName + " / " + model.model : t("modelMissing")), fields.length >= 6 && /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-search mi-search-fields" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      type: "search",
      "aria-label": t("searchFields"),
      placeholder: t("searchFields"),
      value: query,
      onChange: (e) => setQuery(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter") e.preventDefault();
      }
    }
  ), /* @__PURE__ */ import_react10.default.createElement("small", null, visible.length, "/", fields.length)), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-fields" }, !!filter && !visible.length && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, t("nothing")), visible.map((field) => /* @__PURE__ */ import_react10.default.createElement(Field, { key: field.port, field, ui, node: candidate, setDraft: update }))), preset && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-recipe" }, preset.content), /* @__PURE__ */ import_react10.default.createElement("h4", null, t("input")), MEDIA.filter((k) => model?.inputs[k]).map((k) => {
    const port = model.inputs[k];
    return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-support", key: k, "data-kind": k }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: k }), t(k), /* @__PURE__ */ import_react10.default.createElement("span", null, port.local ? t("upload") : t("urlOnly"), " · ", t(port.exact ? "required" : "limit"), " ", port.max));
  }), !MEDIA.some((k) => model?.inputs[k]) && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-support", "data-kind": "text" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "text" }), t("text")), /* @__PURE__ */ import_react10.default.createElement(InputOrder, { ui, node, model, incoming }), bad && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-problem" }, t("badOption")), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { label: t("defaults"), onClick: () => update({ options: {}, size: "", aspect: "", tier: "", quality: "", imageMode: "", negative: "" }) }, t("defaults")), /* @__PURE__ */ import_react10.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply"))));
}
function PromptEditor({ ui, node, close }) {
  const { editor, t } = ui;
  const preset = generating(node) && presetOf(editor.catalog, node);
  const linked = !!wireAt(editor.graph, node.id, "text");
  const locked = fixed(preset);
  const readOnly = locked || linked || editor.locked;
  const [draft, setDraft] = import_react10.default.useState(node.prompt);
  const text2 = locked ? preset.content : textAt(editor.graph, node.id, "text", draft);
  const formatted = preset && !locked && preset.content.replaceAll("{prompt}", () => text2);
  return /* @__PURE__ */ import_react10.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (!readOnly && draft !== node.prompt) editor.patch(node.id, { prompt: draft });
    close();
  } }, /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, labelOf(node, t), preset && " · " + preset.name), readOnly ? /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, (locked || linked) && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, t(locked ? "fixedPreset" : "linked")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-recipe" }, text2)) : /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      autoFocus: true,
      className: "mi-long-prompt",
      placeholder: t("write"),
      "aria-label": t("prompt"),
      value: draft,
      onChange: (e) => setDraft(e.target.value),
      maxLength: MAX_PROMPT
    }
  ), formatted && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("h4", null, t("fullPrompt")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-recipe" }, formatted)), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement("small", null, text2.length, !readOnly && " / " + MAX_PROMPT), /* @__PURE__ */ import_react10.default.createElement(Button, { label: t(readOnly ? "close" : "cancel"), onClick: close }, t(readOnly ? "close" : "cancel")), !readOnly && /* @__PURE__ */ import_react10.default.createElement(Button, { type: "submit", className: "mi-primary", icon: "check", label: t("apply") }, t("apply"))));
}
function Refine({ ui, node, close }) {
  const { editor, t } = ui;
  const [suggestion, setSuggestion] = import_react10.default.useState("");
  const [error, setError] = import_react10.default.useState("");
  import_react10.default.useEffect(() => {
    const controller = new AbortController();
    const { kind, providerId, model, presetId, prompt } = node;
    editor.api.optimize({ kind, providerId, model, presetId, prompt }, controller.signal).then((result) => setSuggestion(result.suggestion)).catch((e) => {
      if (!controller.signal.aborted) setError(e.code || "aiFailed");
    });
    return () => controller.abort();
  }, []);
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, t("aiHint")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-recipe" }, node.prompt), error ? /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-problem" }, t(error)) : /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      className: "mi-suggestion",
      maxLength: MAX_PROMPT,
      "aria-label": t("suggestion"),
      value: suggestion,
      onChange: (e) => setSuggestion(e.target.value),
      placeholder: "…"
    }
  ), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      className: "mi-primary",
      icon: "check",
      label: t("apply"),
      disabled: !suggestion.trim() || !!error,
      onClick: () => {
        editor.patch(node.id, { prompt: suggestion });
        close();
      }
    },
    t("apply")
  )));
}
function Help({ t }) {
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-legend" }, KINDS.map((k) => /* @__PURE__ */ import_react10.default.createElement("span", { key: k, "data-kind": k }, /* @__PURE__ */ import_react10.default.createElement("i", null), t(k)))), /* @__PURE__ */ import_react10.default.createElement("p", null, t("linkHint")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-problem" }, t("redHint")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, t("categoryHint")), /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail mi-use-hint" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "warning", size: 15 }), t("useHint")), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-shortcuts" }, [
    ["foldFlow", "Ctrl G"],
    ["addFrame", "C"],
    ["editFrame", "F2"],
    ["moveFrame", "Alt + " + t("drag")],
    ["runFrame", "Ctrl ↵"],
    ["add", "Shift A"],
    ["pan", "Space + " + t("drag")],
    ["zoom", "Ctrl + " + t("wheel")],
    ["marquee", t("drag")],
    ["multi", "Shift + " + t("click")],
    ["fit", "Home"],
    ["focus", "F"],
    ["toggleGrid", "G"],
    ["selectAll", "Ctrl A"],
    ["copy", "Ctrl C"],
    ["paste", "Ctrl V"],
    ["duplicate", "Ctrl D"],
    ["delete", "Del"],
    ["unlink", "Alt + " + t("click")],
    ["undo", "Ctrl Z"],
    ["redo", "Ctrl Y"],
    ["save", "Ctrl S"],
    ["runSelected", "Ctrl ↵"],
    ["stop", "Ctrl Alt ↵"],
    ["close", "Esc"]
  ].map(([key, value]) => /* @__PURE__ */ import_react10.default.createElement("span", { key }, t(key), /* @__PURE__ */ import_react10.default.createElement("kbd", null, value)))));
}
function TextDialog({ ui, node, field, close }) {
  const { editor, t } = ui;
  const data = toolValue(editor.graph, node);
  const [draft, setDraft] = import_react10.default.useState(field ? data.values[field] : data.text);
  const readOnly = !field || editor.locked || !!wireAt(editor.graph, node.id, field);
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      autoFocus: true,
      className: "mi-long-prompt",
      value: draft,
      readOnly,
      maxLength: MAX_PROMPT,
      "aria-label": t(field ? "editText" : "output"),
      onChange: (e) => setDraft(e.target.value)
    }
  ), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "download", label: t("download"), onClick: () => downloadText(node, draft) }, ".txt"), /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "download", label: "Markdown", onClick: () => downloadText(node, draft, "md") }, ".md"), !readOnly && /* @__PURE__ */ import_react10.default.createElement(Button, { className: "mi-primary", label: t("apply"), onClick: () => {
    editor.patch(node.id, { params: { ...node.params, [field]: draft } });
    close();
  } }, t("apply"))));
}
function NegativeEditor({ ui, node, field, close }) {
  const { editor, t } = ui;
  const [draft, setDraft] = import_react10.default.useState(() => textAt(editor.graph, node.id, field.port, fieldValue(node, field)));
  const locked = editor.locked || !!wireAt(editor.graph, node.id, field.port);
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      className: "mi-long-prompt",
      autoFocus: true,
      "aria-label": fieldLabel(field, ui),
      readOnly: locked,
      maxLength: Math.min(MAX_PROMPT, field.maxLength || MAX_PROMPT),
      value: draft,
      onChange: (e) => setDraft(e.target.value)
    }
  ), !locked && /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { className: "mi-primary", label: t("apply"), onClick: () => {
    editor.patch(node.id, fieldPatch(node, field, draft));
    close();
  } }, t("apply"))));
}
function Dialog({ ui, modal, close }) {
  const { t, editor } = ui;
  const { kind, id, confirm, items } = modal;
  const node = editor.getNode(id);
  const ref = import_react10.default.useRef(null);
  const [name, setName] = import_react10.default.useState(node?.title || "");
  const [index2, setIndex] = import_react10.default.useState(0);
  const result = node?.results?.[index2];
  const asset = result?.asset || node?.asset;
  import_react10.default.useLayoutEffect(() => {
    const original = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    if (kind === "rename" || kind === "editFrame") dialog.querySelector("input").select();
    return () => {
      dialog.close();
      original?.focus?.({ preventScroll: true });
    };
  }, []);
  return /* @__PURE__ */ import_react10.default.createElement(
    "dialog",
    {
      className: "mi-popover mi-dialog mi-dialog-" + kind,
      ref,
      onCancel: (e) => {
        e.preventDefault();
        close();
      },
      onClick: (e) => {
        if (e.target === e.currentTarget) close();
      },
      "aria-label": t(kind === "ai" ? "aiTitle" : kind)
    },
    /* @__PURE__ */ import_react10.default.createElement("div", null, /* @__PURE__ */ import_react10.default.createElement("header", null, /* @__PURE__ */ import_react10.default.createElement("strong", null, t(kind === "ai" ? "aiTitle" : kind)), /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "close", label: t("close"), onClick: close })), kind === "flowSettings" && /* @__PURE__ */ import_react10.default.createElement(FlowSettings, { ui, id, close }), kind === "shortcuts" && /* @__PURE__ */ import_react10.default.createElement(Help, { t }), kind === "ai" && /* @__PURE__ */ import_react10.default.createElement(Refine, { ui, node, close }), kind === "negative" && /* @__PURE__ */ import_react10.default.createElement(NegativeEditor, { ui, node, field: modal.field, close }), kind === "openPrompt" && /* @__PURE__ */ import_react10.default.createElement(PromptEditor, { ui, node, close }), kind === "examples" && /* @__PURE__ */ import_react10.default.createElement(RecipeList, { ui, close }), kind === "editFrame" && /* @__PURE__ */ import_react10.default.createElement(FrameForm, { ui, id, close, group: modal.group }), kind === "compare" && /* @__PURE__ */ import_react10.default.createElement(Wipe, { ui, node }), kind === "order" && /* @__PURE__ */ import_react10.default.createElement(InputOrder, { ui, node, incoming: editor.graph.incoming.get(id).filter((e) => MEDIA.includes(e.kind)) }), ["editText", "textResult"].includes(kind) && /* @__PURE__ */ import_react10.default.createElement(TextDialog, { ui, node, field: modal.field, close }), kind === "settings" && /* @__PURE__ */ import_react10.default.createElement(Settings, { ui, node, close }), kind === "rename" && /* @__PURE__ */ import_react10.default.createElement("form", { onSubmit: (e) => {
      e.preventDefault();
      if (editor.patch(id, { title: name.trim() })) close();
    } }, isVariable(node) && (!name.trim() || editor.board.nodes.some((n) => isVariable(n) && n.id !== id && nameKey(n.title) === nameKey(name))) && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-problem", role: "alert" }, t("duplicateVariable")), /* @__PURE__ */ import_react10.default.createElement("input", { value: name, maxLength: 120, "aria-label": t("rename"), placeholder: labelOf(node, t), onChange: (e) => setName(e.target.value) }), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply")))), ["history", "preview"].includes(kind) && (asset || result?.text) && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, asset ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-large" }, /* @__PURE__ */ import_react10.default.createElement(Player, { ui, kind: node.kind, asset, large: true })) : /* @__PURE__ */ import_react10.default.createElement("textarea", { readOnly: true, className: "mi-long-prompt", "aria-label": t("output"), value: result.text }), result && /* @__PURE__ */ import_react10.default.createElement("p", { className: "mi-detail" }, specFor(node)?.run === "local" ? t(node.role) : result.model, " · ", new Date(result.time).toLocaleString()), /* @__PURE__ */ import_react10.default.createElement("footer", null, kind === "history" && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: index2 === 0, onClick: () => setIndex(index2 - 1) }), index2 + 1, " / ", node.results.length, /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "right", label: t("later"), disabled: index2 + 1 >= node.results.length, onClick: () => setIndex(index2 + 1) }), /* @__PURE__ */ import_react10.default.createElement(
      Button,
      {
        icon: "check",
        label: t("useResult"),
        disabled: editor.locked || index2 === 0 && !node.dirty,
        onClick: () => {
          editor.chooseResult(id, index2);
          close();
        }
      },
      t("useResult")
    )), asset ? /* @__PURE__ */ import_react10.default.createElement("a", { href: editor.api.file(node.kind, asset), download: asset, className: "mi-btn mi-primary" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "download" }), t("download")) : /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "download", label: t("download"), onClick: () => downloadText(node, result.text) }, t("download")))), confirm && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("p", null, t(modal.message)), modal.rows && /* @__PURE__ */ import_react10.default.createElement("ol", { className: "mi-batch-preview" }, modal.rows.map((s, i) => /* @__PURE__ */ import_react10.default.createElement("li", { key: i }, s.slice(0, 160)))), items && /* @__PURE__ */ import_react10.default.createElement("ol", null, items.map((i) => {
      const node2 = editor.getNode(i), call = editor.getNode(editor.owner(i));
      const flow = isCall(call) && editor.graph.flows.get(call.flowId);
      return /* @__PURE__ */ import_react10.default.createElement("li", { key: i }, flow && flow.title + " · ", labelOf(node2, t), " · ", node2.model || t("defaultAI"));
    })), /* @__PURE__ */ import_react10.default.createElement("footer", null, /* @__PURE__ */ import_react10.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "mi-primary", label: t(kind), onClick: () => {
      close();
      confirm();
    } }, t(kind), items && " · " + items.length))))
  );
}

// src/assistant.jsx
var import_react11 = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
var Composer = "[data-composer-seat]";
var Card2 = "[data-composer-card]";
var Publish = import_react11.default.createContext(null);
function TranscriptOutlet({ renderSlot }) {
  const publish = import_react11.default.useContext(Publish);
  import_react11.default.useLayoutEffect(() => {
    publish(() => renderSlot);
    return () => publish(null);
  }, [publish, renderSlot]);
  return null;
}
function installTranscript(ctx) {
  let target = null;
  const listeners = /* @__PURE__ */ new Set();
  const subscribe = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  const current = () => target;
  const update = (next) => {
    target = next;
    for (const fn of listeners) fn();
  };
  const keepDraftOwner = () => () => {
  };
  function SessionChat({ sessionId, destination, renderSession }) {
    if (sessionId !== destination.session || !destination.element.isConnected) return null;
    return (0, import_react_dom.createPortal)(renderSession("conversation.session", {
      view: "chat",
      bindDraftPersistence: keepDraftOwner
    }), destination.element);
  }
  function TranscriptProvider({ SessionProvider, renderFactorySlot, renderSlot }) {
    const destination = import_react11.default.useSyncExternalStore(subscribe, current);
    const [renderSession, publish] = import_react11.default.useState(null);
    if (!destination || !SessionProvider || !renderFactorySlot) return null;
    return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement(Publish.Provider, { value: publish }, /* @__PURE__ */ import_react11.default.createElement(SessionProvider, { session: void 0, empty: () => /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-session-template", hidden: true, inert: true }, renderFactorySlot("conversation.content", {
      variant: "embedded",
      phase: "active",
      hero: false
    }, { slots: { widthControls: TranscriptOutlet } })) })), renderSession && renderSlot("mo-infcanvas.transcript", { destination, renderSession }));
  }
  ctx.slots.inject("shell.overlay", () => ctx.slots.register({
    name: "shell.overlay",
    id: "mo-infcanvas-chat",
    order: 86,
    children: { "mo-infcanvas.transcript": { kind: "single", scope: "session" } }
  }, TranscriptProvider));
  ctx.slots.inject("mo-infcanvas.transcript", () => ctx.slots.register({
    name: "mo-infcanvas.transcript"
  }, SessionChat));
  return (element, session) => {
    update({ element, session });
    return () => {
      if (target?.element === element) update(null);
    };
  };
}
function WorkflowPreview({ editor, draft, t, onAccept, onDismiss, busy }) {
  const nodes = new Map([...editor.project.nodes, ...draft.nodes].map((n) => [n.id, n]));
  const flows = editor.graph.flows;
  const label = (n) => flows.get(n?.flowId)?.title || n && labelOf(n, t);
  const link = (e) => {
    const source = nodes.get(e.from), target = nodes.get(e.to);
    const output2 = portFor(source, "out", e.out, flows);
    const input = portFor(target, "in", e.port, flows);
    return [label(source), output2?.name].filter(Boolean).join(" · ") + " → " + (reference(e) ? t("readVariable") : input?.name || e.port);
  };
  return /* @__PURE__ */ import_react11.default.createElement("section", { className: "mi-plan", "aria-label": t("proposal") }, /* @__PURE__ */ import_react11.default.createElement("details", null, /* @__PURE__ */ import_react11.default.createElement("summary", { title: t("preview") }, draft.title || t("proposal"), " · ", draft.nodes.length, " ", /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "grid", size: 13 }), " ", draft.edges.length, " ", /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "link", size: 13 })), /* @__PURE__ */ import_react11.default.createElement("ol", null, draft.nodes.map((n) => /* @__PURE__ */ import_react11.default.createElement("li", { key: n.id }, /* @__PURE__ */ import_react11.default.createElement("strong", null, label(n)), n.model && " · " + n.model, n.prompt && /* @__PURE__ */ import_react11.default.createElement("p", null, n.prompt), n.params && /* @__PURE__ */ import_react11.default.createElement("p", null, (n.conditional === false ? [n.params.a] : Object.values(n.params)).filter(Boolean).join(" · ").slice(0, 240)), n.parts && /* @__PURE__ */ import_react11.default.createElement("p", null, n.parts.filter(Boolean).join(n.separator)), draft.edges.filter((e) => e.to === n.id).map((e) => /* @__PURE__ */ import_react11.default.createElement("small", { key: e.id }, link(e))))))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-plan-actions" }, /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", disabled: busy, onClick: onDismiss }, t("dismissDraft")), /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", className: "mi-plan-apply", onClick: onAccept, disabled: editor.locked || busy }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "add", size: 14 }), t("addDraft"))));
}
function useDraft(editor, enabled, running, chat, showChat) {
  const [draft, setDraft] = import_react11.default.useState(null);
  const latest = import_react11.default.useRef("");
  const serial = import_react11.default.useRef(0);
  const refresh = import_react11.default.useCallback(async () => {
    const seq = ++serial.current;
    try {
      const { draft: next } = await editor.api.draft();
      if (seq !== serial.current) return;
      if (next && next.id !== latest.current) showChat(true);
      latest.current = next?.id || "";
      setDraft(next);
    } catch {
    }
  }, [editor, showChat]);
  import_react11.default.useEffect(() => {
    if (!enabled) return;
    refresh();
    const timer = running && setInterval(refresh, 1700);
    return () => {
      ++serial.current;
      if (timer) clearInterval(timer);
    };
  }, [enabled, running, chat, refresh]);
  return [draft, refresh];
}
function ChatPanel({ attach, editor, t, running, close, children }) {
  const area = import_react11.default.useRef(null);
  import_react11.default.useLayoutEffect(() => attach(area.current, editor.session), [attach, editor]);
  return /* @__PURE__ */ import_react11.default.createElement("aside", { className: "mi-mini", "aria-label": t("chatProgress") }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-chat-title" }, /* @__PURE__ */ import_react11.default.createElement("i", { className: running ? "is-busy" : "" }), /* @__PURE__ */ import_react11.default.createElement("strong", null, t("chatProgress")), /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", "aria-label": t("hideChat"), title: t("hideChat"), onClick: close }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "minus", size: 16 }))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-chat-scroll", "data-conversation-scroll": "", ref: area }), children);
}
function useSeat(root, expanded, gate2, editor) {
  const [seat, setSeat] = import_react11.default.useState(null);
  const [short, setShort] = import_react11.default.useState(false);
  import_react11.default.useLayoutEffect(() => {
    if (gate2) return;
    const scroller = root.current?.closest("[data-conversation-scroll]");
    const host = scroller?.closest("[data-conversation-content]");
    const seat2 = scroller?.querySelector(":scope > " + Composer);
    if (!seat2 || !host) return;
    setSeat(seat2);
    host.setAttribute("data-mi-view", "");
    scroller.setAttribute("data-mi-workspace", "");
    seat2.setAttribute("data-mi-composer", "");
    const refresh = () => {
      const card2 = seat2.querySelector(Card2);
      if (!card2) return;
      const css = getComputedStyle(card2);
      if (css.backgroundColor !== "rgba(0, 0, 0, 0)") seat2.style.setProperty("--mi-panel", css.backgroundColor);
      seat2.style.setProperty("--mi-radius", css.borderTopLeftRadius);
      if (css.boxShadow !== "none") seat2.style.setProperty("--mi-shadow", css.boxShadow);
      else seat2.style.removeProperty("--mi-shadow");
    };
    const zoom2 = root.current.querySelector(".mi-zoom");
    const resize = () => {
      const w = scroller.clientWidth;
      setShort(scroller.clientHeight < 470);
      const margin = zoom2 ? Math.ceil(zoom2.getBoundingClientRect().right - scroller.getBoundingClientRect().left) + 13 : 254;
      seat2.style.setProperty("--mi-spacing", 2 * margin + "px");
      scroller.dataset.miWidth = w < 2 * margin + 190 ? "xs" : w < 2 * margin + 470 ? "sm" : "lg";
      seat2.toggleAttribute("data-mi-narrow", w < 490);
      seat2.style.setProperty("--mi-w", w + "px");
      const room = seat2.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      seat2.style.setProperty("--mi-chat-space", Math.max(100, Math.min(scroller.clientHeight - 130, room - 67)) + "px");
      refresh();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(seat2);
    observer.observe(scroller);
    if (zoom2) observer.observe(zoom2);
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, { attributes: true });
    theme.observe(document.body, { attributes: true });
    theme.observe(document.head, { childList: true, subtree: true, characterData: true });
    const card = seat2.querySelector(Card2);
    if (card) theme.observe(card, { attributes: true });
    window.addEventListener("mo-image-theme", refresh);
    const flush = (e) => {
      if (e.type === "keydown" && (e.key !== "Enter" || e.shiftKey || e.isComposing)) return;
      if (e.target.closest(Card2)) editor.save();
    };
    seat2.addEventListener("click", flush, true);
    seat2.addEventListener("keydown", flush, true);
    resize();
    return () => {
      observer.disconnect();
      theme.disconnect();
      window.removeEventListener("mo-image-theme", refresh);
      seat2.removeEventListener("click", flush, true);
      seat2.removeEventListener("keydown", flush, true);
      seat2.removeAttribute("data-mi-narrow");
      for (const key of ["--mi-spacing", "--mi-w", "--mi-panel", "--mi-radius", "--mi-shadow", "--mi-chat-space"]) seat2.style.removeProperty(key);
      host.scrollLeft = 0;
      host.removeAttribute("data-mi-view");
      host.removeAttribute("data-mi-expanded");
      scroller.removeAttribute("data-mi-workspace");
      scroller.removeAttribute("data-mi-width");
      seat2.removeAttribute("data-mi-composer");
      setSeat(null);
    };
  }, [editor, gate2, root]);
  import_react11.default.useLayoutEffect(() => {
    seat?.closest("[data-mi-view]")?.toggleAttribute("data-mi-expanded", expanded);
  }, [seat, expanded]);
  return { seat, short };
}
function Assistant({ root, editor, expanded, gate: gate2, reading, host, t, attach, stage }) {
  const { seat, short } = useSeat(root, expanded, gate2, editor);
  const [open, show2] = import_react11.default.useState(false);
  const [chat, showChat] = import_react11.default.useState(false);
  const running = host.useSession((s) => !!s.running);
  const pending = host.useSessionStatus((s) => !!s.get(editor.session)?.pendingInteraction);
  const [draft, refresh] = useDraft(editor, !gate2, running, chat, showChat);
  const [busy, setBusy] = import_react11.default.useState(false);
  const previous = import_react11.default.useRef(running);
  import_react11.default.useEffect(() => {
    if (running && !previous.current) showChat(true);
    previous.current = running;
  }, [running]);
  import_react11.default.useEffect(() => {
    if (pending) {
      show2(true);
      showChat(true);
    }
  }, [pending]);
  import_react11.default.useLayoutEffect(() => {
    if (reading && (open || chat)) {
      show2(false);
      showChat(false);
    }
  }, [reading, open, chat]);
  const visible = !reading && (open && !(short && chat) || pending);
  const transcript = !reading && chat && !(short && pending);
  import_react11.default.useLayoutEffect(() => {
    if (!seat || !visible || pending) return;
    seat.querySelector("[data-composer-input]")?.focus({ preventScroll: true });
  }, [seat, visible, pending]);
  import_react11.default.useEffect(() => {
    if (!visible || gate2) return;
    const mark = () => editor.api.presence(true).catch(() => {
    });
    mark();
    const timer = setInterval(mark, 45e3);
    return () => {
      clearInterval(timer);
      editor.api.presence(false).catch(() => {
      });
    };
  }, [editor, visible, gate2]);
  if (!seat || gate2) return null;
  const resolve = async (apply2) => {
    if (busy || !draft) return;
    setBusy(true);
    try {
      if (apply2) {
        const current = await editor.api.draft();
        if (current.draft?.id !== draft.id) throw new Error("draftStale");
        if (!stage.current || !editor.addDraft(current.draft, stage.current.getBoundingClientRect())) return;
        showChat(false);
        show2(false);
        stage.current.focus({ preventScroll: true });
        await editor.save();
        if (editor.state.saving !== "saved") return;
      }
      await editor.api.consume(draft.id);
    } catch (error) {
      editor.notify(error.message === "draftStale" ? "draftStale" : "requestFailed", { error: true });
    } finally {
      setBusy(false);
      await refresh();
    }
  };
  const toggle = () => {
    if (short) showChat(false);
    show2(!visible);
    if (visible) stage.current?.focus({ preventScroll: true });
  };
  return (0, import_react_dom.createPortal)(/* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-assist", "data-open": visible, "data-chat": chat }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-launcher" }, /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-toggle-input",
      onClick: toggle,
      disabled: pending,
      "aria-expanded": visible,
      "aria-label": t(visible ? "hideInput" : "assistant"),
      title: t(visible ? "hideInput" : "chatHint")
    },
    /* @__PURE__ */ import_react11.default.createElement(Icon, { name: visible ? "down" : "ai", size: 17 }),
    !visible && /* @__PURE__ */ import_react11.default.createElement("span", null, t("assistant"))
  ), /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-toggle-chat",
      "aria-expanded": chat,
      onClick: () => showChat(!chat),
      title: t(chat ? "hideChat" : "chatProgress"),
      "aria-label": t(chat ? "hideChat" : "chatProgress")
    },
    /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "chat", size: 16 }),
    (running || draft) && /* @__PURE__ */ import_react11.default.createElement("i", null)
  )), transcript && /* @__PURE__ */ import_react11.default.createElement(ChatPanel, { t, editor, attach, running, close: () => showChat(false) }, draft && /* @__PURE__ */ import_react11.default.createElement(WorkflowPreview, { key: draft.id, ...{ editor, draft, t, busy }, onAccept: () => resolve(true), onDismiss: () => resolve(false) }))), seat);
}

// src/agreement.jsx
var import_react12 = __toESM(require("react"), 1);

// lib/terms.js
var TERMS_VERSION = "1.2";
var READING_SECONDS = 20;
var LANGUAGES = ["zh", "en", "ja", "es", "fr", "de", "ru", "pt"];

// src/agreement-strings.js
var clauses = [
  ["termsScope", "termsService", "termsControl"],
  ["termsConduct", "termsAbuse", "termsRights"],
  ["termsData", "termsFees", "termsFiles", "termsExampleCost"],
  ["termsLiability", "termsResults", "termsResponsibility", "termsExampleService"],
  ["termsAttribution", "termsLicense", "termsDistribution"]
];
var questionsUrl = "https://github.com/CM-Silence/dsh-mo-infcanvas/issues";
var termsRows = `termsTitle|InfCanvas 用户协议|InfCanvas User Agreement|InfCanvas 利用規約|Acuerdo de uso de InfCanvas|Conditions d’utilisation d’InfCanvas|Nutzungsbedingungen für InfCanvas|Пользовательское соглашение InfCanvas|Acordo de uso do InfCanvas
termsRead|查看用户协议|View user agreement|利用規約を表示|Ver acuerdo de uso|Voir les conditions d’utilisation|Nutzungsbedingungen ansehen|Открыть соглашение|Ver acordo de uso
termsRequired|使用 InfCanvas 前须接受用户协议|Acceptance of the user agreement is required to use InfCanvas|InfCanvas の利用には規約への同意が必要です|Para usar InfCanvas se requiere aceptar el acuerdo|L’utilisation d’InfCanvas exige l’acceptation des conditions|Die Nutzung von InfCanvas setzt die Zustimmung zu den Bedingungen voraus|Для работы с InfCanvas необходимо принять соглашение|O uso do InfCanvas exige a aceitação do acordo
termsDecline|不接受|Decline|同意しない|Rechazar|Refuser|Ablehnen|Отклонить|Recusar
termsAccept|接受|Accept|同意する|Aceptar|Accepter|Akzeptieren|Принять|Aceitar
termsCheck|用户已阅读并同意《InfCanvas 用户协议》|The user has read and agrees to the InfCanvas User Agreement|利用者は InfCanvas 利用規約を読み、同意します|El usuario ha leído y acepta el Acuerdo de uso de InfCanvas|L’utilisateur a lu et accepte les conditions d’utilisation d’InfCanvas|Der Nutzer hat die Nutzungsbedingungen für InfCanvas gelesen und stimmt ihnen zu.|Пользователь ознакомился с соглашением InfCanvas и принимает его условия|O usuário leu e aceita o Acordo de uso do InfCanvas
termsMismatch|协议版本已更新，请重新加载 DSH。|The agreement has changed. Reload DSH.|規約が更新されました。DSH の再読み込みが必要です。|El acuerdo ha cambiado. Es necesario volver a cargar DSH.|Les conditions ont changé. Un rechargement de DSH est nécessaire.|Die Bedingungen wurden geändert. DSH muss neu geladen werden.|Соглашение изменилось. Требуется перезагрузка DSH.|O acordo foi atualizado. É necessário recarregar o DSH.
termsExpired|本次确认已过期，请重新打开协议。|The confirmation has expired. Reopen the agreement.|確認の有効期限が切れました。規約を開き直してください。|La confirmación ha caducado. Es necesario volver a abrir el acuerdo.|Cette confirmation a expiré. Rouvrir les conditions.|Die Bestätigung ist abgelaufen. Die Bedingungen müssen erneut geöffnet werden.|Срок подтверждения истёк. Требуется повторно открыть соглашение.|A confirmação expirou. É necessário reabrir o acordo.
termsSaveError|无法保存确认记录，请检查 DSH 数据目录的写入权限后重试。|Could not save acceptance. Check write access to the DSH data folder and try again.|同意を保存できません。DSH データフォルダの書き込み権限を確認し、再試行してください。|No se pudo guardar la aceptación. Comprobar los permisos de escritura de la carpeta de datos de DSH y volver a intentarlo.|Enregistrement impossible. Vérifier les droits d’écriture du dossier de données DSH et réessayer.|Zustimmung konnte nicht gespeichert werden. Bitte die Schreibrechte im DSH-Datenordner prüfen und erneut versuchen.|Не удалось сохранить согласие. Необходимо проверить права записи в папку данных DSH и повторить попытку.|Não foi possível salvar o aceite. Verificar a permissão de escrita na pasta de dados do DSH e tentar novamente.
termsPending|请等阅读倒计时结束。|Wait for the reading timer to finish.|カウントダウンが終わるまでお待ちください。|Es necesario esperar a que termine la cuenta atrás.|Attendre la fin du compte à rebours.|Bitte das Ende des Countdowns abwarten.|Необходимо дождаться окончания обратного отсчёта.|É necessário aguardar o fim da contagem regressiva.
termsIntro|使用前请仔细阅读以下条款，重点内容已用红色加粗。拒绝不影响 DSH 的其他功能。|Please read these terms before use, especially the bold text in red. Declining does not affect other DSH features.|利用前に、特に赤い太字の部分に注意して規約をお読みください。同意しなくても DSH の他の機能は利用できます。|Antes del uso se recomienda leer las condiciones, en especial los pasajes en rojo y negrita. El rechazo no afecta a otras funciones de DSH.|Avant toute utilisation, une lecture attentive des conditions est recommandée, en particulier des passages en gras et en rouge. Un refus ne bloque pas les autres fonctions de DSH.|Vor der Nutzung bitte die Bedingungen lesen und besonders die fett und rot markierten Stellen beachten. Eine Ablehnung hat keine Auswirkungen auf andere DSH-Funktionen.|До начала работы следует прочитать условия, в особенности текст, выделенный красным полужирным шрифтом. Отказ не влияет на другие функции DSH.|Antes do uso, é importante ler as condições, em especial os trechos em vermelho e negrito. A recusa não afeta outros recursos do DSH.
termsScope|工具与服务范围|Scope of the tool|ツールとサービスの範囲|Alcance de la herramienta|Portée de l’outil|Umfang des Werkzeugs|Назначение инструмента|Escopo da ferramenta
termsService|作者不运营用户选用的模型服务，也不监看用户的画布。|The author does not operate the model services chosen by users or monitor users’ canvases.|作者は利用者が選択するモデルサービスを運営せず、利用者のキャンバスを監視しません。|El autor no opera los servicios de modelos elegidos por los usuarios ni supervisa los lienzos de los usuarios.|L’auteur n’exploite pas les services de modèles choisis par les utilisateurs et ne surveille pas leurs canevas.|Der Autor betreibt die von Nutzern gewählten Modelldienste nicht und überwacht keine Leinwände der Nutzer.|Автор не управляет выбранными пользователями сервисами генерации и не следит за холстами пользователей.|O autor não opera os serviços de modelos escolhidos pelos usuários nem monitora as telas dos usuários.
termsControl|作者提供工作流编辑和模型连接工具。用户自行选择素材、模型和发布渠道。第三方平台上的滥用问题请向相应平台反映。|The author provides tools for editing workflows and connecting models. Users choose the source materials, models and publishing channels. Reports of misuse on third-party platforms should be directed to the relevant platform.|作者はワークフローの編集とモデル接続のためのツールを提供します。素材、モデル、公開先は利用者が選択します。不正利用の通報は該当するプラットフォームが窓口です。|El autor ofrece herramientas para editar flujos y conectar modelos. El usuario elige los materiales, los modelos y los canales de publicación. Las denuncias de uso indebido deben dirigirse a la plataforma correspondiente.|L’auteur propose des outils pour créer des flux et connecter des modèles. L’utilisateur choisit les ressources, les modèles et les canaux de publication. Les abus relèvent de la plateforme concernée.|Der Autor stellt Werkzeuge für Arbeitsabläufe und die Anbindung von Modellen bereit. Nutzer wählen Materialien, Modelle und Veröffentlichungsorte. Missbrauch ist bei der jeweils zuständigen Plattform zu melden.|Автор предоставляет инструменты для создания процессов и подключения моделей. Пользователь выбирает материалы, модели и каналы публикации. О нарушениях следует сообщать соответствующей платформе.|O autor fornece ferramentas para editar fluxos e conectar modelos. O usuário escolhe os materiais, modelos e canais de publicação. As denúncias de abuso devem ser encaminhadas à plataforma responsável.
termsConduct|合法使用|Lawful use|適法な利用|Uso lícito|Utilisation licite|Rechtmäßige Nutzung|Законное использование|Uso legal
termsAbuse|用户不得利用 InfCanvas 实施诈骗、冒充他人、侵犯隐私、传播侵权内容或未经同意制作私密影像。|Users must not use InfCanvas for fraud, impersonation, privacy violations, unlawful distribution of protected content or creation of intimate imagery without consent.|利用者は、詐欺、なりすまし、プライバシー侵害、権利を侵害するコンテンツの配信、同意のない性的な画像や動画の作成に InfCanvas を使用してはなりません。|Queda prohibido usar InfCanvas para fraudes, suplantación de identidad, violaciones de la privacidad, difusión ilícita de contenido o creación de imágenes íntimas sin consentimiento.|Il est interdit d’utiliser InfCanvas à des fins de fraude, d’usurpation d’identité, d’atteinte à la vie privée, de diffusion illicite ou de création d’images intimes sans consentement.|Die Nutzung von InfCanvas für Betrug, Identitätsmissbrauch, Verletzung der Privatsphäre, rechtswidrige Verbreitung von Inhalten oder das Erstellen intimer Aufnahmen ohne Einwilligung ist unzulässig.|Запрещено использовать InfCanvas для мошенничества, выдачи себя за другое лицо, нарушения частной жизни, незаконного распространения материалов и создания интимных изображений без согласия.|É proibido usar o InfCanvas para fraudes, falsidade de identidade, violação de privacidade, divulgação ilegal de conteúdo ou criação de imagens íntimas sem consentimento.
termsRights|用户应确认素材、肖像和声音的使用权限，核实生成结果，按适用法律和平台规则标识 AI 内容，并对使用和发布行为依法负责。|Users must verify the rights to use materials, likenesses and voices, review outputs and label AI content as required by applicable law and platform rules. Users are responsible under applicable law for their use and publication of content.|利用者は素材、肖像、音声の使用権限と生成結果を確認し、法令や公開先の規則に従って AI 生成であることを表示します。利用者は利用と公開について法令に基づく責任を負います。|El usuario debe comprobar los permisos sobre los materiales, la imagen y la voz, revisar los resultados e identificar el contenido de IA según la ley y las reglas de la plataforma. El usuario responde legalmente por el uso y las publicaciones.|L’utilisateur vérifie les droits sur les ressources, l’image et la voix des personnes, contrôle les résultats et identifie les contenus générés par IA selon la loi et les règles des plateformes. L’utilisateur répond légalement de son utilisation et de ses publications.|Nutzer müssen die Rechte an Materialien, Abbildungen und Stimmen prüfen, Ergebnisse kontrollieren und KI-Inhalte gemäß geltendem Recht und Plattformregeln kennzeichnen. Nutzer tragen die gesetzliche Verantwortung für ihre Nutzung und Veröffentlichungen.|Пользователь обязан проверить права на материалы, изображения и голоса людей, проверить результат и маркировать материалы ИИ согласно закону и правилам платформ. Пользователь отвечает за свои действия и публикации в соответствии с законом.|O usuário deve verificar as permissões para uso dos materiais, imagens e vozes, revisar os resultados e identificar conteúdo de IA conforme a lei e as regras das plataformas. O usuário responde pelo uso e pelas publicações nos termos da lei.
termsData|数据与费用|Data and fees|データと料金|Datos y costes|Données et frais|Daten und Kosten|Данные и расходы|Dados e custos
termsFees|调用模型或使用助手可能会向所选服务商发送文字或素材，并产生费用。|Using a model or the assistant may send text or media to the selected provider and incur charges.|モデルやアシスタントの利用により、文章や素材が選択した事業者に送信され、料金が発生する場合があります。|Los modelos y el asistente pueden enviar texto o archivos al proveedor elegido y generar cargos.|Les modèles ou l’assistant peuvent transmettre des textes ou fichiers au prestataire choisi et entraîner des frais.|Bei der Nutzung von Modellen oder des Assistenten können Texte oder Medien an den ausgewählten Anbieter gesendet werden und Kosten entstehen.|При использовании моделей и помощника текст или файлы могут передаваться выбранному поставщику. Возможна плата.|O uso de modelos ou do assistente pode enviar textos ou arquivos ao provedor escolhido e gerar cobranças.
termsFiles|画布和导入的文件保存在当前 DSH 环境。使用远程 DSH 时，文件会传到该主机。用户分享工作流前应检查文字、注释和链接，避免泄露隐私或密钥。|The canvas and imported files are saved in the current DSH environment. With remote DSH, files are transferred to the DSH host. Users should check text, notes and links for private data or keys before sharing workflows.|キャンバスとファイルは現在の DSH 環境に保存されます。リモート DSH の場合はそのホストに転送されます。利用者は共有前に文章、注釈、リンクに個人情報やキーが含まれていないか確認する必要があります。|El lienzo y los archivos se guardan en el entorno DSH actual. Con DSH remoto, los archivos se transfieren al servidor. Antes de compartir, el usuario debe comprobar que los textos, notas y enlaces no revelen datos privados ni claves.|Le canevas et les fichiers sont conservés dans l’environnement DSH actif. Avec DSH distant, les fichiers sont transférés à son hôte. Avant tout partage, l’utilisateur vérifie que les textes, notes et liens ne contiennent ni données privées ni clés.|Leinwand und importierte Dateien liegen in der jeweiligen DSH-Umgebung. Bei einem entfernten DSH-Server werden Dateien dorthin übertragen. Vor dem Teilen sollten Nutzer Texte, Notizen und Links auf private Daten und Schlüssel prüfen.|Холст и файлы сохраняются в текущей среде DSH. При удалённом подключении файлы передаются на сервер DSH. Перед публикацией пользователь проверяет тексты, заметки и ссылки на наличие личных данных и ключей.|A tela e os arquivos importados ficam no ambiente DSH atual. No DSH remoto, os arquivos são transferidos para o servidor. Antes de compartilhar, o usuário deve conferir textos, notas e links para evitar expor dados privados ou chaves.
termsLiability|责任范围|Liability|責任の範囲|Responsabilidad|Responsabilité|Haftung|Ответственность|Responsabilidade
termsResults|作者不保证第三方服务持续可用，也不保证生成结果准确或不侵权。|The author does not guarantee uninterrupted third-party services or the accuracy or non-infringement of outputs.|作者は第三者のサービスが中断しないことや、出力の正確性、権利を侵害しないことを保証しません。|El autor no garantiza la continuidad de servicios externos ni que los resultados sean exactos o estén libres de infracciones.|L’auteur ne garantit ni la disponibilité continue des services tiers, ni l’exactitude des résultats, ni l’absence d’atteinte aux droits d’autrui.|Der Autor garantiert weder die Verfügbarkeit fremder Dienste noch die Richtigkeit oder Rechtsmängelfreiheit der Ergebnisse.|Автор не гарантирует доступность сторонних сервисов, точность результатов и отсутствие нарушений чужих прав.|O autor não garante o funcionamento contínuo de serviços de terceiros, a precisão dos resultados ou a ausência de violação de direitos.
termsResponsibility|因用户或第三方独立行为造成的损害，由相应责任方依法承担。|The responsible parties bear liability under applicable law for harm caused by independent acts of users or third parties.|利用者または第三者の独自の行為による損害は、法令に従って責任のある当事者が負担します。|Cada parte responde, conforme a la ley aplicable, por los daños causados por sus propios actos.|Chaque partie répond, selon la loi applicable, des dommages résultant de ses propres actes.|Für Schäden aus eigenständigen Handlungen der Nutzer oder Dritter haftet die jeweils verantwortliche Partei nach geltendem Recht.|За вред от самостоятельных действий пользователя или третьих лиц отвечает соответствующая сторона согласно закону.|Danos causados por atos independentes do usuário ou de terceiros cabem à respectiva parte responsável, conforme a lei aplicável.
termsAttribution|开源许可与署名|License and attribution|ライセンスとクレジット|Licencia y atribución|Licence et attribution|Lizenz und Namensnennung|Лицензия и указание авторства|Licença e atribuição
termsLicense|InfCanvas 采用 Apache License 2.0，允许修改和商用。|InfCanvas is licensed under the Apache License 2.0, which permits modification and commercial use.|InfCanvas は Apache License 2.0 に基づき、改変と商用利用が可能です。|Apache License 2.0 permite modificar InfCanvas y usarlo con fines comerciales.|La licence Apache License 2.0 autorise la modification et l’utilisation commerciale d’InfCanvas.|Die Apache License 2.0 erlaubt Änderungen und die kommerzielle Nutzung von InfCanvas.|Apache License 2.0 разрешает изменять InfCanvas и использовать плагин в коммерческих целях.|A Apache License 2.0 permite modificar o InfCanvas e usá-lo para fins comerciais.
termsDistribution|分发插件或其衍生版本时，应随附许可证全文，按 NOTICE 保留原仓库名 dsh-mo-infcanvas 和原作者署名，并在修改过的文件中显著注明改动。|When distributing the plugin or a derivative, include the full license, retain the original repository name dsh-mo-infcanvas and author credit as listed in NOTICE, and prominently mark modified files.|プラグインや派生版の配布時にはライセンス全文を添付し、NOTICE に記載された元のリポジトリ名 dsh-mo-infcanvas と作者名を残し、変更したファイルに変更の旨を明記してください。|Al distribuir el complemento o una versión derivada, se debe incluir la licencia completa, conservar el nombre del repositorio dsh-mo-infcanvas y la autoría original según NOTICE e indicar claramente los cambios en cada archivo modificado.|Toute distribution du module ou d’une version dérivée doit inclure la licence complète, conserver le nom du dépôt dsh-mo-infcanvas et le crédit de l’auteur d’origine selon NOTICE, et signaler clairement les modifications dans chaque fichier concerné.|Bei Weitergabe des Plugins oder einer abgeleiteten Version sind der vollständige Lizenztext beizulegen, der ursprüngliche Repository-Name dsh-mo-infcanvas und die Autorenangabe gemäß NOTICE beizubehalten und geänderte Dateien deutlich zu kennzeichnen.|При распространении плагина или производной версии необходимо приложить полный текст лицензии, сохранить название исходного репозитория dsh-mo-infcanvas и имя автора согласно NOTICE и явно указать изменения в каждом изменённом файле.|Ao distribuir o plugin ou uma versão derivada, é necessário incluir a licença completa, preservar o nome do repositório dsh-mo-infcanvas e o crédito do autor original conforme NOTICE e destacar as alterações nos arquivos modificados.
termsExampleCost|服务商接收任务后，即使用户关闭画布，服务商仍可能继续处理和计费。用户发起任务前应查看服务商的收费和数据处理规则。|Once a provider receives a job, processing and billing may continue after the user closes the canvas. Users should review fees and data practices before submitting a job.|事業者が処理を受け付けると、利用者がキャンバスを閉じても処理と課金が続く場合があります。送信前に料金とデータの取り扱いの確認が必要です。|Tras recibir una tarea, el proveedor puede seguir procesándola y cobrando aunque el usuario cierre el lienzo. Conviene comprobar las tarifas y el tratamiento de datos antes del envío.|Le prestataire peut continuer à traiter et facturer une tâche après la fermeture du canevas. L’utilisateur devrait consulter les tarifs et les règles de traitement des données avant tout envoi.|Nach Annahme eines Auftrags kann der Anbieter auch bei geschlossener Leinwand weiterarbeiten und abrechnen. Nutzer sollten vorab Preise und Datenverarbeitung prüfen.|После получения задачи поставщик может продолжить обработку и начисление платы, даже если пользователь закрыл холст. До отправки следует проверить тарифы и условия обработки данных.|Depois de receber a tarefa, o provedor pode continuar o processamento e a cobrança mesmo após o fechamento da tela. O usuário deve conferir os preços e as regras de tratamento de dados antes do envio.
termsExampleService|模型服务中断时，作者无法代替服务商恢复服务或办理退款。用户可向实际收费方核实订单，依法主张权利。|If a model service is interrupted, the author cannot restore the service or issue refunds on the provider’s behalf. Users can contact the billing party about orders and available remedies.|モデルのサービスが停止しても作者は事業者に代わって復旧や返金はできません。注文の確認や救済については請求元が窓口です。|Si el servicio se interrumpe, el autor no puede restablecerlo ni realizar devoluciones en nombre del proveedor. El usuario puede consultar el pedido y reclamar ante la entidad que haya cobrado.|En cas de panne, l’auteur ne peut ni rétablir le service ni effectuer de remboursement à la place du prestataire. L’utilisateur peut contacter l’organisme de facturation pour vérifier la commande et faire valoir ses droits.|Bei Ausfällen kann der Autor den fremden Dienst weder wiederherstellen noch für den Anbieter Geld erstatten. Nutzer können sich mit Fragen zur Bestellung und zu Ansprüchen an die abrechnende Stelle wenden.|При сбое автор не может восстановить сервис или вернуть деньги за поставщика. По вопросам заказа и защиты прав пользователь может обратиться к получателю платежа.|Se o serviço for interrompido, o autor não pode restabelecer o serviço nem emitir reembolsos em nome do provedor. O usuário pode consultar a entidade que efetuou a cobrança sobre o pedido e os direitos aplicáveis.
termsQuestions|如需进一步说明，用户可在项目 Issues 询问具体条款。|Users can request clarification of specific clauses in the project’s Issues.|条項の説明を希望する利用者はプロジェクトの Issues で質問できます。|El usuario puede solicitar aclaraciones sobre una cláusula en Issues del proyecto.|Les utilisateurs peuvent demander des précisions sur une clause dans la rubrique Issues du projet.|Nutzer können Fragen zu einzelnen Klauseln in den Issues des Projekts stellen.|Пользователь может задать вопросы по конкретным условиям в Issues проекта.|O usuário pode solicitar esclarecimentos sobre cláusulas específicas na seção Issues do projeto.`;

// src/agreement.jsx
function Gate({ code, retry, t }) {
  const agreement = code === "termsRequired";
  const label = t(agreement ? "termsRead" : "retry");
  return /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-gate" }, /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-ghost", "aria-hidden": "true" }, /* @__PURE__ */ import_react12.default.createElement(WelcomeArt, null)), /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-gate-message" }, /* @__PURE__ */ import_react12.default.createElement(Icon, { name: code === "loading" || agreement ? "canvas" : "plugin", size: 35 }), /* @__PURE__ */ import_react12.default.createElement("strong", null, t(code)), ["missing", "upgrade", "noModels"].includes(code) && /* @__PURE__ */ import_react12.default.createElement("p", null, t("missingHint")), code !== "loading" && /* @__PURE__ */ import_react12.default.createElement(Button, { icon: agreement ? "document" : "refresh", label, onClick: retry }, label)));
}
function useReadingTime(enabled) {
  const [seconds, setSeconds] = import_react12.default.useState(enabled ? READING_SECONDS : 0);
  import_react12.default.useEffect(() => {
    if (!enabled) return;
    let remaining = READING_SECONDS * 1e3;
    let start = document.hidden ? null : performance.now();
    const update = () => {
      const now = performance.now();
      if (start !== null) remaining -= now - start;
      start = document.hidden ? null : now;
      setSeconds(Math.max(0, Math.ceil(remaining / 1e3)));
      if (remaining <= 0) stop();
    };
    const timer = setInterval(update, 150);
    const stop = () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
    document.addEventListener("visibilitychange", update);
    return stop;
  }, [enabled]);
  return seconds;
}
function TermsDialog({ t, close, accept, reload }) {
  const ref = import_react12.default.useRef(null);
  const busy = import_react12.default.useRef(false);
  const [checked, setChecked] = import_react12.default.useState(false);
  const [saving, setSaving] = import_react12.default.useState(false);
  const [error, setError] = import_react12.default.useState("");
  const seconds = useReadingTime(!!accept);
  const ready = !seconds && checked && !saving;
  const retry = error === "termsExpired" || error === "termsMismatch";
  const heading = import_react12.default.useId();
  import_react12.default.useLayoutEffect(() => {
    const dialog = ref.current;
    const original = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      original?.focus?.({ preventScroll: true });
    };
  }, []);
  async function confirm() {
    if (busy.current || !ready) return;
    busy.current = true;
    setError("");
    setSaving(true);
    try {
      await accept();
    } catch (err) {
      const known = ["termsMismatch", "termsExpired", "termsPending", "termsSaveError", "forbidden"];
      setError(known.includes(err.code) ? err.code : "requestFailed");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return /* @__PURE__ */ import_react12.default.createElement(
    "dialog",
    {
      ref,
      className: "mi-popover mi-terms",
      "aria-labelledby": heading,
      onKeyDown: (e) => e.stopPropagation(),
      onCancel: (e) => {
        e.preventDefault();
        if (!busy.current) close();
      }
    },
    /* @__PURE__ */ import_react12.default.createElement("header", null, /* @__PURE__ */ import_react12.default.createElement("h2", { id: heading }, t("termsTitle")), !accept && /* @__PURE__ */ import_react12.default.createElement(Button, { icon: "close", label: t("close"), onClick: close })),
    /* @__PURE__ */ import_react12.default.createElement("article", { tabIndex: 0, "aria-label": t("termsTitle") }, /* @__PURE__ */ import_react12.default.createElement("p", { className: "mi-terms-intro" }, t("termsIntro")), clauses.map(([title, key, detail, example], i) => /* @__PURE__ */ import_react12.default.createElement("section", { key: title }, /* @__PURE__ */ import_react12.default.createElement("h3", null, i + 1, ". ", t(title)), /* @__PURE__ */ import_react12.default.createElement("p", null, /* @__PURE__ */ import_react12.default.createElement("strong", null, t(key)), " ", t(detail)), example && /* @__PURE__ */ import_react12.default.createElement("p", { className: "mi-terms-example" }, t(example)))), /* @__PURE__ */ import_react12.default.createElement("p", { className: "mi-terms-contact" }, t("termsQuestions"), " ", /* @__PURE__ */ import_react12.default.createElement("a", { href: questionsUrl, target: "_blank", rel: "noopener noreferrer" }, "GitHub ↗"))),
    /* @__PURE__ */ import_react12.default.createElement("footer", null, error && /* @__PURE__ */ import_react12.default.createElement("p", { role: "alert" }, t(error)), accept && /* @__PURE__ */ import_react12.default.createElement("label", { className: "mi-terms-check" }, /* @__PURE__ */ import_react12.default.createElement("input", { type: "checkbox", checked, disabled: saving, onChange: (e) => setChecked(e.target.checked) }), /* @__PURE__ */ import_react12.default.createElement("span", null, t("termsCheck"))), /* @__PURE__ */ import_react12.default.createElement("div", null, accept ? /* @__PURE__ */ import_react12.default.createElement(import_react12.default.Fragment, null, /* @__PURE__ */ import_react12.default.createElement(Button, { className: "mi-terms-decline", label: t("termsDecline"), disabled: saving, onClick: close }, t("termsDecline")), retry ? /* @__PURE__ */ import_react12.default.createElement(Button, { className: "mi-primary", label: t("termsRead"), onClick: reload }, t("termsRead")) : /* @__PURE__ */ import_react12.default.createElement(Button, { className: "mi-primary mi-terms-accept", disabled: !ready, label: t("termsAccept"), onClick: confirm }, t("termsAccept"), seconds > 0 && /* @__PURE__ */ import_react12.default.createElement("span", { role: "timer" }, seconds, "s"), saving && "…")) : /* @__PURE__ */ import_react12.default.createElement(Button, { className: "mi-primary", label: t("close"), onClick: close }, t("close"))))
  );
}
function AgreementGate({ api, dark, t, children }) {
  const [state, set] = import_react12.default.useState({ code: "loading" });
  const [attempt, recheck] = import_react12.default.useReducer((n) => n + 1, 0);
  const language = t("language");
  const retry = () => {
    set({ code: "loading" });
    recheck();
  };
  import_react12.default.useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.agreement(signal).then((value) => {
      if (signal.aborted) return;
      if (value.version !== TERMS_VERSION || !LANGUAGES.includes(language)) set({ code: "termsMismatch" });
      else if (value.accepted === true) set({ accepted: true });
      else if (value.ticket) set({ code: "termsRequired", ticket: value.ticket });
      else set({ code: "requestFailed" });
    }).catch((error) => {
      if (signal.aborted) return;
      const known = ["missing", "upgrade", "noModels", "forbidden"];
      set({ code: known.includes(error.code) ? error.code : "requestFailed" });
    });
    return () => controller.abort();
  }, [api, attempt]);
  import_react12.default.useEffect(() => {
    if (!["missing", "upgrade", "noModels"].includes(state.code)) return;
    window.addEventListener("focus", retry);
    window.addEventListener("mo-image-config-saved", retry);
    window.addEventListener("mo-anything-media-saved", retry);
    return () => {
      window.removeEventListener("focus", retry);
      window.removeEventListener("mo-image-config-saved", retry);
      window.removeEventListener("mo-anything-media-saved", retry);
    };
  }, [state.code]);
  if (state.accepted) return children;
  async function accept() {
    const result = await api.accept({ version: TERMS_VERSION, language, ticket: state.ticket, accepted: true });
    if (result.version !== TERMS_VERSION || result.accepted !== true)
      throw Object.assign(new Error("termsMismatch"), { code: "termsMismatch" });
    set({ accepted: true });
  }
  const reading = state.code === "loading" || state.code === "termsRequired";
  return /* @__PURE__ */ import_react12.default.createElement("section", { className: "mi-root mi-locked", "data-mi-reading": reading || void 0, "data-theme": dark ? "dark" : "light", "aria-label": t("tab") }, /* @__PURE__ */ import_react12.default.createElement(Gate, { code: state.code, retry, t }), state.ticket && /* @__PURE__ */ import_react12.default.createElement(
    TermsDialog,
    {
      t,
      key: state.ticket + language,
      accept,
      reload: retry,
      close: () => set({ code: "termsRequired" })
    }
  ));
}

// src/gestures.js
var import_react13 = __toESM(require("react"), 1);
var editable = (el) => !!el?.closest?.('input,textarea,select,[contenteditable="true"]');
var interactive = (el) => !!el?.closest?.("button,input,textarea,select,label,a,video,audio");
function relative(e, element) {
  const r = element.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function rectOf(a, b) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}
function useGestures(ui, stage, tool, setTool, modal, menu, expanded) {
  const { editor } = ui;
  const gesture = import_react13.default.useRef(null);
  const space = import_react13.default.useRef(false);
  const last = import_react13.default.useRef(null);
  const noMenu = import_react13.default.useRef(0);
  const [box, setBox] = import_react13.default.useState(null);
  const [moving, setMoving] = import_react13.default.useState(null);
  const [link, setLink] = import_react13.default.useState(null);
  const [panning, setPanning] = import_react13.default.useState(false);
  const [drop, setDrop] = import_react13.default.useState(false);
  const current = import_react13.default.useRef(null);
  current.current = { ui, menu, modal, expanded };
  const stagePoint = (e) => relative(e, stage.current);
  const point = (e) => world(stagePoint(e), editor.board.view);
  const cancel = () => {
    gesture.current = null;
    setMoving(null);
    setBox(null);
    setLink(null);
    setPanning(false);
  };
  const startLink = (pin) => {
    if (pin.side === "in" && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port, editor.graph)) {
      editor.notify("unsupported", { error: true });
      return;
    }
    setLink({ pin, point: socketPoint(editor.getNode(pin.id), pin.side, pin.port, editor.graph) });
  };
  const keyboardLink = (pin) => {
    if (link) {
      editor.link(link.pin, pin);
      setLink(null);
    } else startLink(pin);
  };
  import_react13.default.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (e) => {
      if (current.current.modal || current.current.menu || editor.state.gate) return;
      if (!e.ctrlKey && !e.metaKey && e.target.closest("textarea") && e.target.scrollHeight > e.target.clientHeight) return;
      e.preventDefault();
      e.stopPropagation();
      const view = editor.board.view;
      const scale = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? el.clientHeight : 1;
      if (e.ctrlKey || e.metaKey) {
        if (e.deltaY) editor.view(zoom(view, relative(e, el), stepZoom(view.z, -e.deltaY)));
      } else {
        const sideways = e.shiftKey && !e.deltaX;
        const page = el.closest("[data-mi-view],.mi-page") || el.closest('[data-slot="conversation.view"]');
        if (page && page.scrollWidth > page.clientWidth && (sideways || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
          page.scrollLeft += (sideways ? e.deltaY : e.deltaX) * scale;
          return;
        }
        editor.view({ ...view, x: view.x - (sideways ? e.deltaY : e.deltaX) * scale, y: view.y - (sideways ? 0 : e.deltaY * scale) });
      }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    const blur = () => {
      space.current = false;
      cancel();
    };
    const keyup = (e) => {
      if (e.code === "Space") {
        space.current = false;
        if (!gesture.current) setPanning(false);
      }
    };
    window.addEventListener("blur", blur);
    window.addEventListener("keyup", keyup);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keyup", keyup);
    };
  }, [editor, expanded, !!editor.state.gate]);
  function keyDown(e) {
    if (e.nativeEvent.isComposing || e.isComposing) return;
    if (modal) {
      e.stopPropagation();
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const { selected, wire, progress } = editor.state;
    const run = () => ui.run(ui.generators, !!editor.state.frame);
    let fn;
    if (key === "escape") fn = () => {
      if (menu) ui.closeMenu();
      else if (link || gesture.current) cancel();
      else if (editable(e.target)) stage.current.focus({ preventScroll: true });
      else if (expanded) ui.toggleExpand();
      else editor.select([]);
    };
    else if (menu) return;
    else if (mod && key === "enter") fn = () => {
      if (e.altKey) editor.stop();
      else if (!progress && !e.repeat) run();
    };
    else if (mod && key === "s") fn = () => editor.save();
    else if (editable(e.target)) {
      e.stopPropagation();
      return;
    } else if (mod) {
      fn = {
        a: ui.selectAll,
        g: ui.fold,
        c: () => editor.copy(),
        x: ui.cut,
        d: ui.duplicate,
        z: () => editor.history(e.shiftKey),
        y: () => editor.history(true),
        o: ui.importBoard,
        "0": () => ui.zoom(1),
        "=": () => ui.zoomBy(1),
        "+": () => ui.zoomBy(1),
        "-": () => ui.zoomBy(-1)
      }[key];
    } else if (key === " " && !e.target.closest("button")) fn = () => {
      space.current = true;
      setPanning(true);
    };
    else if (key === "delete" || key === "backspace") fn = () => editor.remove(selected, wire);
    else if (key === "c" && !e.repeat && !e.altKey && !editor.locked) fn = () => ui.comment();
    else if (key === "f2" && editor.state.frame && !editor.locked) fn = () => ui.dialog("editFrame", editor.state.frame);
    else if (key === "f2" && selected.length === 1 && !editor.locked) fn = () => ui.rename(selected[0]);
    else if (key === "home" || key === "f") fn = () => ui.fit(key === "f");
    else if (key === "h" || key === "v") fn = () => setTool(key === "h" ? "pan" : "select");
    else if (key === "g" && !e.repeat && !e.altKey) fn = ui.toggleGrid;
    else if (key === "?") fn = () => ui.dialog("shortcuts");
    else if (key === "a" && e.shiftKey && !editor.locked) fn = () => ui.addAt(last.current || center(stage.current.getBoundingClientRect()));
    else if (key.startsWith("arrow") && (selected.length || editor.state.frame)) fn = () => {
      const step = e.shiftKey ? 16 : 1;
      const move2 = editor.state.frame ? editor.moveSelection.bind(editor) : editor.move.bind(editor, selected);
      move2(
        (Number(key === "arrowright") - Number(key === "arrowleft")) * step,
        (Number(key === "arrowdown") - Number(key === "arrowup")) * step,
        "nudge"
      );
    };
    if (typeof fn === "function") {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  }
  function down(e) {
    if (gesture.current || e.button > 2 || editor.state.gate) return;
    const pin = pinData(e.target);
    const node = e.target.closest(".mi-node");
    const wire = e.target.closest("[data-wire]");
    const frame = e.target.closest("[data-frame]");
    const id = node?.dataset.id;
    const pan = e.button === 1 || e.button === 2 || space.current || tool === "pan";
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    const selected = editor.state.selected;
    if (editable(e.target) || e.target.closest("video,audio")) {
      if (id && !selected.includes(id)) editor.select([id]);
      return;
    }
    if (!pin && interactive(e.target) && !space.current && e.button === 0) return;
    e.preventDefault();
    e.stopPropagation();
    ui.closeMenu();
    stage.current.focus({ preventScroll: true });
    const start = stagePoint(e);
    const g = { pointer: e.pointerId, start, view: editor.board.view, at: point(e), selected, previous: start, button: e.button };
    if (pan) {
      g.type = "pan";
      setPanning(true);
    } else if (pin && !editor.locked) {
      if (e.altKey) {
        setLink(null);
        editor.unlink(pin);
        return;
      }
      if (e.target.closest("[aria-disabled=true]")) {
        editor.notify("unsupported", { error: true });
        return;
      }
      if (link) {
        keyboardLink(pin);
        return;
      }
      g.type = "link";
      g.pin = pin;
      startLink(pin);
    } else if (link) {
      setLink(null);
      return;
    } else if (wire) {
      if (e.altKey) editor.remove([], wire.dataset.wire);
      else editor.select([], wire.dataset.wire);
      return;
    } else if (frame) {
      const frameId = frame.dataset.frame;
      const frames = editor.state.selectedFrames;
      const wasSelected = frames.includes(frameId);
      if (additive) {
        editor.select(selected, null, null, wasSelected ? frames.filter((id2) => id2 !== frameId) : [...frames, frameId]);
        if (wasSelected) return;
      } else if (!wasSelected || e.altKey || e.target.closest(".mi-resize-frame")) editor.selectFrame(frameId);
      else g.edit = e.target.closest("[data-frame-field]")?.dataset.frameField;
      if (editor.locked) return;
      g.type = "frame";
      g.id = frame.dataset.frame;
      g.group = Symbol();
      g.resize = !!e.target.closest(".mi-resize-frame");
      g.members = e.altKey ? /* @__PURE__ */ new Set([g.id]) : editor.selectionIds();
    } else if (node) {
      const ids = additive ? selected.includes(id) ? selected.filter((i) => i !== id) : [...selected, id] : selected.includes(id) ? selected : [id];
      const keepFrames = additive || selected.includes(id);
      editor.select(ids, null, null, keepFrames ? editor.state.selectedFrames : []);
      if (editor.state.frame) g.members = editor.selectionIds();
      if (editor.locked || !ids.includes(id)) return;
      g.type = "move";
      g.ids = ids;
      g.group = Symbol();
    } else {
      g.type = "box";
      g.additive = additive;
      g.frames = editor.state.selectedFrames;
      if (!additive) editor.select([]);
    }
    gesture.current = g;
    const capture = g.type === "frame" ? e.target.closest("header,.mi-resize-frame") || frame : g.type === "move" ? e.target.closest(".mi-head") || node : stage.current;
    capture.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const now = last.current = stagePoint(e);
    const g = gesture.current;
    if (link) setLink({ ...link, point: point(e) });
    if (!g || g.pointer !== e.pointerId) return;
    const dx = now.x - g.start.x, dy = now.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < (g.button === 2 ? 6 : 3)) return;
    g.moved = true;
    if (g.type === "pan") editor.view({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    if (g.type === "move") {
      setMoving(g.ids);
      const mx = (now.x - g.previous.x) / g.view.z, my = (now.y - g.previous.y) / g.view.z;
      if (g.members) editor.moveSelection(mx, my, g.group, g.members);
      else editor.move(g.ids, mx, my, g.group);
      g.previous = now;
    }
    if (g.type === "frame") {
      const mx = (now.x - g.previous.x) / g.view.z, my = (now.y - g.previous.y) / g.view.z;
      if (g.resize) editor.dragFrame(g.id, mx, my, g.group, null, true);
      else editor.moveSelection(mx, my, g.group, g.members);
      g.previous = now;
    }
    if (g.type === "box") {
      setBox(rectOf(g.start, now));
      const bounds2 = rectOf(g.at, point(e));
      const hits = editor.board.nodes.filter((n) => intersect(n, bounds2, editor.graph)).map((n) => n.id);
      const frames = editor.board.frames.filter(
        (f) => bounds2.x <= f.x + f.width && bounds2.x + bounds2.width >= f.x && bounds2.y <= f.y + f.height && bounds2.y + bounds2.height >= f.y && (bounds2.y <= f.y + 42 || bounds2.x <= f.x || bounds2.x + bounds2.width >= f.x + f.width || bounds2.y + bounds2.height >= f.y + f.height)
      ).map((f) => f.id);
      const union = (old, now2) => g.additive ? [.../* @__PURE__ */ new Set([...old, ...now2])] : now2;
      editor.select(union(g.selected, hits), null, null, union(g.frames, frames));
    }
  }
  function up(e) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    gesture.current = null;
    setMoving(null);
    setBox(null);
    setPanning(space.current);
    if (g.type === "pan" && g.button === 2 && g.moved) noMenu.current = Date.now() + 200;
    if (g.type === "frame" && g.edit && !g.moved) ui.editFrame({ id: g.id, field: g.edit });
    if (g.type !== "link" || !g.moved) return;
    setLink(null);
    const end = document.elementFromPoint(e.clientX, e.clientY);
    const target = pinData(end);
    if (target) return editor.link(g.pin, target);
    if (end?.closest(".mi-node")) {
      const id = end.closest(".mi-node").dataset.id;
      const node = editor.getNode(id);
      if (g.pin.side === "in") {
        const out = ports(node, "out", editor.graph.flows).find((p) => p.kind === g.pin.kind);
        return editor.link(g.pin, { id, side: "out", kind: out?.kind || node.kind, port: out?.id });
      }
      if (end.closest(".mi-add-operand")) return editor.link(g.pin, { id, side: "in", append: true });
      const kind = g.pin.kind;
      const direct = end.closest("[data-input]")?.dataset.input ?? end.closest("[data-param]")?.dataset.param ?? end.closest("[data-param-row]")?.dataset.paramRow;
      const spec = specFor(node);
      const tool2 = spec?.inputs.filter((f) => wired(f) && (f.kind === kind || spec.symbol));
      const source = sourceNode(editor.graph, g.pin.id, g.pin.port);
      const slot = flowNode(node) && ports(node, "in", editor.graph.flows).find((p) => p.kind === kind && !wireAt(editor.graph, id, p.id));
      const port = direct || slot?.id || tool2?.find((f) => !wireAt(editor.graph, id, f.key))?.key || tool2?.[0]?.key || (kind === "text" && combining(node) ? node.parts.map((_, i) => partKey(i)).find((p) => !wireAt(editor.graph, id, p)) || partKey(0) : kind === "enum" ? source.binding?.port : kind);
      editor.link(g.pin, { id, side: "in", kind: portKind(node, port, editor.graph) || kind, port });
    } else if (stage.current.contains(end)) ui.addAt(stagePoint(e), g.pin);
  }
  function context(e) {
    if (editable(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() < noMenu.current || gesture.current?.moved) return;
    cancel();
    const id = e.target.closest(".mi-node")?.dataset.id;
    const frame = e.target.closest("[data-frame]")?.dataset.frame;
    if (frame) return ui.openMenu("frame", e, frame);
    const edge = e.target.closest("[data-wire]")?.dataset.wire;
    const pin = pinData(e.target);
    if (pin && (editor.edgesFor(pin).length || SCALARS.includes(pin.kind) && !e.target.closest("[aria-disabled=true]"))) return ui.openMenu("pin", e, id, pin);
    if (id && !editor.state.selected.includes(id)) editor.select([id]);
    if (edge) editor.select([], edge);
    if (edge || id) ui.openMenu(edge ? "edge" : "node", e, edge || id);
    else ui.addAt(stagePoint(e));
  }
  function importFiles(files, at, target) {
    const pin = pinData(target);
    const source = target?.closest?.('.mi-node[data-role="source"]');
    const replace = source && editor.getNode(source.dataset.id);
    if (pin?.side === "in" && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port, editor.graph)) return editor.notify("unsupported", { error: true });
    if (replace?.kind === "text") return;
    const list = [...files].slice(0, replace ? 1 : 24);
    void (async () => {
      for (const [i, file] of list.entries()) {
        await editor.upload(
          file,
          { x: at.x - WIDTH / 2 + i % 3 * (WIDTH + 24), y: at.y - 40 + Math.floor(i / 3) * 310 },
          pin?.side === "in" ? pin : null,
          replace
        );
      }
    })();
  }
  const onPaste = (e) => {
    if (modal || menu || editable(e.target) || editor.locked) return;
    if (e.clipboardData.files.length) {
      e.preventDefault();
      importFiles(e.clipboardData.files, world(last.current || center(stage.current.getBoundingClientRect()), editor.board.view));
    } else if (editor.clipboard) {
      e.preventDefault();
      if (editor.paste() && editor.state.frame) ui.fit(true);
    } else if (e.clipboardData.getData("text/plain")) {
      e.preventDefault();
      const at = world(last.current || center(stage.current.getBoundingClientRect()), editor.board.view);
      editor.add("text", "source", at, null, { prompt: e.clipboardData.getData("text/plain").slice(0, 16e3) });
    }
  };
  return {
    moving,
    box,
    panning,
    drop,
    link,
    keyboardLink,
    cancel,
    rootEvents: { onKeyDown: keyDown, onPaste },
    stageEvents: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: cancel,
      onContextMenu: context,
      onDoubleClick: (e) => {
        if (!e.target.closest(".mi-node,[data-wire],[data-frame],button") && !editor.locked) ui.addAt(stagePoint(e));
      },
      onDragOver: (e) => {
        if (!editor.locked && (e.dataTransfer.types.includes("Files") || ui.dragItem.current && e.dataTransfer.types.includes(libraryDrag))) {
          e.preventDefault();
          if (!ui.dragItem.current) setDrop(true);
        }
      },
      onDragLeave: (e) => {
        if (!stage.current.contains(e.relatedTarget)) setDrop(false);
      },
      onDrop: (e) => {
        e.preventDefault();
        setDrop(false);
        if (editor.locked) return;
        const item = ui.dragItem.current;
        ui.dragItem.current = null;
        if (!item || !e.dataTransfer.types.includes(libraryDrag)) return importFiles(e.dataTransfer.files, point(e), e.target);
        const p = point(e), pin = pinData(e.target);
        if (item.type === "call") ui.callFlow(item.id, { x: p.x - 134, y: p.y - 18 });
        else if (pin?.side === "in") ui.readVariable(item.id, null, pin);
        else ui.readVariable(item.id, { x: p.x - 107, y: p.y - 20 });
      }
    }
  };
}

// src/workspace.jsx
function Edges({ ui }) {
  const { editor, link, t } = ui;
  const { wire } = editor.state;
  const board = editor.board;
  const { nodes, invalid } = editor.graph;
  const pin = link?.pin;
  const origin = pin && nodes.has(pin.id) && socketPoint(nodes.get(pin.id), pin.side, pin.port, editor.graph);
  return /* @__PURE__ */ import_react14.default.createElement("svg", { className: "mi-wires", width: "1", height: "1", overflow: "visible" }, board.edges.filter((e) => !reference(e)).map((e) => {
    const a = socketPoint(nodes.get(e.from), "out", e.out || e.kind, editor.graph);
    const b = socketPoint(nodes.get(e.to), "in", portOf(e), editor.graph);
    const { x, y, path: d } = wireRoute(a, b, board.nodes, editor.graph);
    const error = invalid.get(e.id);
    return /* @__PURE__ */ import_react14.default.createElement(
      "g",
      {
        key: e.id,
        "data-kind": e.kind,
        "data-wire": e.id,
        className: "mi-wire" + (editor.graph.inactive.has(e.id) ? " is-inactive" : "") + (error ? " is-broken" : "") + (wire === e.id ? " is-selected" : "")
      },
      /* @__PURE__ */ import_react14.default.createElement("title", null, t(error || e.kind)),
      /* @__PURE__ */ import_react14.default.createElement("path", { className: "mi-wire-hit", d }),
      /* @__PURE__ */ import_react14.default.createElement("path", { className: "mi-wire-main", d }),
      /* @__PURE__ */ import_react14.default.createElement("g", { transform: "translate(" + x + " " + y + ")", className: "mi-wire-point" }, /* @__PURE__ */ import_react14.default.createElement("circle", { r: "9" }), /* @__PURE__ */ import_react14.default.createElement("path", { d: error ? "M0 -4V1M0 4V4.1" : "M-2 -3L2 0L-2 3" }))
    );
  }), origin && /* @__PURE__ */ import_react14.default.createElement(
    "path",
    {
      className: "mi-wire-draft",
      "data-kind": pin.kind,
      d: pin.side === "out" ? curve(origin, link.point) : curve(link.point, origin)
    }
  ));
}
function MiniMap({ ui, size }) {
  const { editor, t } = ui;
  const { nodes, view } = editor.board;
  const scene = bounds(editor.objects, editor.graph);
  const viewport2 = { x: -view.x / view.z, y: -view.y / view.z, width: size.width / view.z, height: size.height / view.z };
  const x = Math.min(scene.x, viewport2.x), y = Math.min(scene.y, viewport2.y);
  const width = Math.max(scene.x + scene.width, viewport2.x + viewport2.width) - x;
  const height = Math.max(scene.y + scene.height, viewport2.y + viewport2.height) - y;
  const s = Math.min(136 / width, 80 / height);
  const left = x + width / 2 - 76 / s, top = y + height / 2 - 48 / s;
  const drag = import_react14.default.useRef(null);
  function go(e) {
    const map = drag.current;
    if (!map) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) * 152 / r.width, py = (e.clientY - r.top) * 96 / r.height;
    editor.view({
      ...view,
      x: size.width / 2 - (map.left + px / map.s) * view.z,
      y: size.height / 2 - (map.top + py / map.s) * view.z
    });
  }
  return /* @__PURE__ */ import_react14.default.createElement(
    "svg",
    {
      className: "mi-minimap mi-float",
      "aria-label": t("map"),
      viewBox: "0 0 152 96",
      onPointerDown: (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { left, top, s };
        go(e);
      },
      onPointerMove: go,
      onPointerUp: () => drag.current = null,
      onPointerCancel: () => drag.current = null
    },
    editor.board.frames?.map((f) => /* @__PURE__ */ import_react14.default.createElement(
      "rect",
      {
        key: f.id,
        x: (f.x - left) * s,
        y: (f.y - top) * s,
        width: f.width * s,
        height: f.height * s,
        rx: "1.5",
        stroke: tints[f.color],
        strokeWidth: ".8",
        fill: tints[f.color],
        fillOpacity: ".15"
      }
    )),
    nodes.map((node) => /* @__PURE__ */ import_react14.default.createElement(
      "rect",
      {
        key: node.id,
        x: (node.x - left) * s,
        y: (node.y - top) * s,
        width: widthOf(node) * s,
        height: heightOf(node, editor.graph) * s,
        rx: "1.5",
        "data-kind": node.kind,
        fill: "var(--type)",
        opacity: ".65"
      }
    )),
    /* @__PURE__ */ import_react14.default.createElement(
      "rect",
      {
        x: (viewport2.x - left) * s,
        y: (viewport2.y - top) * s,
        width: viewport2.width * s,
        height: viewport2.height * s,
        rx: "2",
        stroke: "var(--primary)",
        strokeWidth: "1.2",
        fill: "var(--primary)",
        fillOpacity: ".1"
      }
    )
  );
}
function Toolbar({ ui, tool, setTool, expanded }) {
  const { editor, t, generators } = ui;
  const { saving, progress, selected } = editor.state;
  const runKey = editor.state.frame ? "runFrame" : generators.some((id) => selected.includes(editor.owner(id))) ? "runSelected" : "runAll";
  return /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-toolbar", role: "toolbar", "aria-label": t("toolbar") }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-group" }, /* @__PURE__ */ import_react14.default.createElement(Brand, { dark: ui.dark }), /* @__PURE__ */ import_react14.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-save " + saving,
      title: t(saving || "save"),
      onClick: () => saving === "conflict" ? ui.dialog("reload", null, { message: "conflict", confirm: () => editor.reload() }) : editor.save()
    },
    /* @__PURE__ */ import_react14.default.createElement("i", null),
    t(saving || "save")
  )), /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-group mi-edit-tools" }, /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "select", label: t("select") + " (V)", "aria-pressed": tool === "select", onClick: () => setTool("select") }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "hand", label: t("pan") + " (H)", "aria-pressed": tool === "pan", onClick: () => setTool("pan") }), /* @__PURE__ */ import_react14.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "undo", label: t("undo") + " (Ctrl Z)", disabled: !editor.past.length || editor.locked, onClick: () => editor.history() }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "redo", label: t("redo") + " (Ctrl Y)", disabled: !editor.future.length || editor.locked, onClick: () => editor.history(true) }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "arrange", className: "mi-wide", label: t("arrange"), disabled: !editor.objects.length || editor.locked, onClick: ui.arrange })), /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-group mi-actions" }, progress ? /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "stop", className: "mi-stop", size: 13, label: t("stop"), disabled: progress.stopping, onClick: () => editor.stop() }, t(progress.stopping ? "stopping" : "stop"), " ", progress.step + 1, "/", progress.order.length) : /* @__PURE__ */ import_react14.default.createElement(
    Button,
    {
      className: "mi-primary",
      icon: "play",
      size: 13,
      label: t(runKey),
      disabled: !generators.length,
      onClick: () => ui.run(generators, !!editor.state.frame)
    },
    /* @__PURE__ */ import_react14.default.createElement("span", null, t(runKey))
  ), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: expanded ? "shrink" : "expand", label: t(expanded ? "shrink" : "expand"), onClick: ui.toggleExpand }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "more", label: t("more"), onClick: (e) => ui.openMenu("more", e.currentTarget) })));
}
function Palette({ ui }) {
  const { editor, t } = ui;
  return /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-palette mi-float" }, /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "add", className: "mi-add", size: 20, label: t("add"), disabled: editor.locked, onClick: (e) => ui.openMenu("add", e.currentTarget) }), /* @__PURE__ */ import_react14.default.createElement("hr", null), TYPES.map((k) => /* @__PURE__ */ import_react14.default.createElement(
    Button,
    {
      key: k,
      icon: k,
      label: t(k + (k === "text" ? "Source" : "Node")),
      "data-kind": k,
      size: 18,
      disabled: editor.locked,
      onClick: () => ui.create(k, k === "text" ? "source" : "generate")
    }
  )), /* @__PURE__ */ import_react14.default.createElement("hr", null), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "frame", size: 18, label: t("addFrame") + " (C)", disabled: editor.locked, onClick: () => ui.comment() }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "upload", size: 17, label: t("upload"), disabled: editor.locked, onClick: () => ui.pickFile({}) }));
}
var GRID_KEY = "dsh-mo-infcanvas.grid";
function Workspace({ editor, t, dark, host, attach }) {
  const state = import_react14.default.useSyncExternalStore(editor.subscribe, editor.snapshot);
  const { selected, gate: gate2, toast } = state;
  const board = editor.board;
  const dragItem = import_react14.default.useRef(null);
  const [libraryChoice, setLibrary] = import_react14.default.useState(() => {
    try {
      const v = localStorage.getItem("mi-library");
      return v === null ? null : v === "open";
    } catch {
      return null;
    }
  });
  const { nodes, view } = board;
  const root = import_react14.default.useRef(null), stage = import_react14.default.useRef(null);
  const [size, setSize] = import_react14.default.useState({ width: 900, height: 560 });
  const library = libraryChoice ?? (size.width >= 1060 && size.height >= 525);
  const [modal, setModal] = import_react14.default.useState(null);
  const [editingFrame, editFrame] = import_react14.default.useState(null);
  const [menu, setMenu] = import_react14.default.useState(null);
  const [tool, setTool] = import_react14.default.useState("select");
  const [expanded, setExpanded] = import_react14.default.useState(false);
  const [map, setMap] = import_react14.default.useState(true);
  const [grid, setGrid] = import_react14.default.useState(() => {
    try {
      return localStorage.getItem(GRID_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const appendFile = import_react14.default.useRef(false);
  const pick = import_react14.default.useRef(null), files = import_react14.default.useRef(null), workflow = import_react14.default.useRef(null);
  const rect = () => stage.current?.getBoundingClientRect() || size;
  const usable = () => {
    const r = rect();
    return { width: r.width - (library && r.width >= 760 ? 240 : 0), height: r.height };
  };
  const focus = () => stage.current?.focus({ preventScroll: true });
  const closeMenu = () => {
    if (menu) {
      setMenu(null);
      focus();
    }
  };
  const dialog = (kind, id, extra = {}) => {
    if (kind === "clear") extra = { message: "clearHint", confirm: () => {
      if (editor.scope) editor.change({ ...board, nodes: board.nodes.filter(boundary), edges: [], frames: [] });
      else editor.change({ ...emptyBoard(), flows: editor.project.flows });
      editor.select([]);
    } };
    setModal({ kind, id, ...extra });
  };
  const createSpot = () => {
    const at = world(center(usable()), editor.board.view);
    return { x: at.x - WIDTH / 2, y: at.y - 140 };
  };
  const generators = import_react14.default.useMemo(() => {
    if (state.frame) return editor.targets(editor.selection().nodes);
    const scoped = selected.some((id) => {
      const n = editor.getNode(id);
      return executes(n) || isCall(n) || n?.role === "branch" || editor.graph.pending.has(id);
    });
    return scoped ? editor.selectedTargets() : editor.targets();
  }, [editor.graph, board.frames, state.frame, selected]);
  const ui = {
    t,
    dark,
    language: t("language"),
    editor,
    dialog,
    closeMenu,
    generators,
    editingFrame,
    editFrame,
    focus,
    dragItem,
    library,
    toggleLibrary() {
      setLibrary(!library);
      try {
        localStorage.setItem("mi-library", library ? "closed" : "open");
      } catch {
      }
    },
    openFlow(id, close) {
      gestures.cancel();
      setMenu(null);
      editFrame(null);
      editor.switchTab(id, close);
      focus();
    },
    newFlow() {
      const flow = editor.newFlow(usable(), t);
      if (flow) dialog("flowSettings", flow.id);
    },
    fold() {
      const flow = editor.newFlow(usable(), t, true);
      if (flow) dialog("flowSettings", flow.id);
    },
    reveal(node) {
      if (!node) return;
      const { width, height } = usable(), view2 = editor.board.view;
      const shift = (start, extent, low, high) => Math.max(low - start, Math.min(0, high - start - extent));
      const dx = shift(view2.x + node.x * view2.z, widthOf(node) * view2.z, 70, width - 26);
      const dy = shift(view2.y + node.y * view2.z, heightOf(node, editor.graph) * view2.z, 18, height - 52);
      if (dx || dy) editor.view({ ...view2, x: view2.x + dx, y: view2.y + dy });
      setTool("select");
      focus();
    },
    callFlow(id, at = createSpot()) {
      ui.reveal(editor.addCall(id, at));
    },
    rename(id) {
      const node = editor.getNode(id);
      if (flowNode(node)) return dialog("flowSettings", node.flowId || editor.scope);
      if (isReader(node)) {
        const variable2 = editor.variableOf(node);
        if (!variable2) return editor.notify("missingVariable", { error: true });
        if (node.globalId) ui.openFlow("");
        id = variable2.id;
      }
      dialog("rename", id);
    },
    locate(key) {
      if (key.startsWith("@")) {
        ui.openFlow("");
        key = key.slice(1);
      }
      editor.select([key]);
      ui.fit(true);
      focus();
    },
    atPin(pin, offset) {
      const node = editor.getNode(pin.id);
      const p = socketPoint(node, pin.side, pin.port, editor.graph);
      return { x: p.x + (pin.side === "in" ? -WIDTH - 82 : 82), y: p.y - offset };
    },
    promote(pin) {
      ui.create(pin.kind, variableRole[pin.kind], ui.atPin(pin, 88), pin);
    },
    readVariable(id, at, pin) {
      if (!at) {
        if (pin) at = ui.atPin(pin, 20);
        else {
          at = createSpot();
          at.x += 42;
          at.y += 120;
        }
      }
      if (pin?.side === "in") at = { ...at, x: at.x + WIDTH - 214 };
      ui.reveal(editor.addReader(id, at, pin));
    },
    openMenu(kind, anchor, id, pin) {
      const r = root.current.getBoundingClientRect();
      const a = anchor.getBoundingClientRect?.();
      const x = a ? a.left : anchor.clientX;
      const y = a ? a.bottom + 5 : anchor.clientY;
      if (id && kind === "frame") editor.selectFrame(id);
      if (id && kind === "node" && !selected.includes(id)) editor.select([id]);
      setMenu({ kind, id, pin, x: x - r.left, y: y - r.top, at: createSpot() });
    },
    addAt(local, pin) {
      const r = root.current.getBoundingClientRect();
      const s = rect();
      const at = world(local, editor.board.view);
      if (pin?.side === "in") at.x -= WIDTH;
      setMenu({ kind: "add", x: s.left - r.left + local.x, y: s.top - r.top + local.y, at, pin });
    },
    create(kind, role, at = createSpot(), pin) {
      const width = widthOf({ kind, role });
      if (width !== WIDTH) {
        if (pin?.side === "in") at = { ...at, x: at.x + WIDTH - width };
        else if (!pin) at = { ...at, x: at.x + (WIDTH - width) / 2 };
      }
      const values = {};
      if (isVariable({ role })) {
        const field = pin?.side === "in" && editor.graph.fields.get(pin.id)?.find((f) => f.port === pin.port);
        values.title = field ? fieldLabel(field, ui) : t(role);
      }
      const created = editor.add(kind, role, at, pin, values);
      if (isVariable(created)) ui.reveal(created);
      else if (created) {
        setTool("select");
        focus();
      }
    },
    comment(at) {
      if (editor.locked) return;
      const p = world(center(rect()), editor.board.view);
      const group = Symbol();
      const frame = editor.addFrame(at || { x: p.x - 265, y: p.y - 170 }, t("frame") + " " + ((editor.board.frames?.length || 0) + 1), group);
      if (frame) {
        setTool("select");
        editFrame({ id: frame.id, field: "title", group });
      }
    },
    addRecipe(key) {
      if (editor.locked) return;
      try {
        if (editor.addDraft(makeRecipe(key, t, editor), rect())) {
          setTool("select");
          focus();
        }
      } catch {
        editor.notify("badGraph", { error: true });
      }
    },
    batch(id) {
      const node = editor.getNode(id);
      const data = toolValue(editor.graph, node);
      if (!data.items || data.items.length < 2 || data.items.length > expansionLimit || data.items.some((s) => !s.trim()))
        return editor.notify("batchLimit", { error: true });
      dialog("expandRows", id, { message: "batchHint", rows: data.items, confirm: () => editor.expand(id, rect()) });
    },
    addInput(anchor, node, kind, port) {
      const pin = { id: node.id, side: "in", kind };
      const at = { x: node.x - WIDTH - 96, y: node.y };
      if (port.local) ui.pickFile({ position: at, pin });
      else ui.create(kind, "source", at, pin);
    },
    pickFile(options) {
      pick.current = options;
      const kind = options.pin?.kind || options.replace?.kind;
      files.current.accept = kind === "image" ? "image/png,image/jpeg,image/webp,image/gif" : kind === "video" ? "video/mp4,video/webm,video/quicktime" : kind === "audio" ? "audio/*" : "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*,.txt,.md,.csv,.tsv,.json";
      files.current.click();
    },
    run(ids, group = false) {
      if (editor.locked || !ids.length) return;
      const order = editor.check(ids);
      if (!order.length) {
        if (editor.state.error) ui.fit(true);
        return;
      }
      const paid = order.filter((id) => specFor(editor.getNode(id))?.run !== "local");
      if (paid.length && (group || order.length > 1 || editor.owner(paid[0]) !== paid[0] || !ids.includes(paid[0]) || editor.getNode(paid[0])?.role === "writeText"))
        dialog("run", null, { message: "runCount", items: paid, confirm: () => editor.run(ids) });
      else editor.run(ids);
    },
    fit(selection = false) {
      const current = editor.objects;
      const ids = selection && editor.selectionIds();
      const list = ids?.size ? current.filter((n) => ids.has(n.id)) : current;
      editor.view(fit(list, usable(), editor.graph));
    },
    zoom(z) {
      editor.view(zoom(editor.board.view, center(rect()), z));
    },
    zoomBy(step) {
      ui.zoom(stepZoom(editor.board.view.z, step));
    },
    grid,
    toggleGrid() {
      setGrid(!grid);
      try {
        localStorage.setItem(GRID_KEY, grid ? "off" : "on");
      } catch {
      }
    },
    toggleExpand() {
      setExpanded((v) => !v);
    },
    toggleMap() {
      setMap((v) => !v);
    },
    arrange() {
      editor.tidy(usable());
    },
    selectAll() {
      editor.select(nodes.map((n) => n.id), null, null, board.frames.map((f) => f.id));
    },
    duplicate() {
      if (editor.copy()) {
        editor.paste();
        if (editor.state.frame) ui.fit(true);
      }
    },
    cut() {
      if (!editor.locked) editor.cut();
    },
    exportBoard(selection = false) {
      let board2;
      try {
        board2 = selection ? editor.exportSelection() : editor.project;
      } catch (error) {
        return editor.notify(error.code || "badGraph", { error: true });
      }
      const blob = new Blob([JSON.stringify(board2, null, 2)], { type: "application/json" });
      const src = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = src;
      a.download = "infcanvas-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(src), 5e3);
      editor.notify("exportHint");
    },
    importBoard(append2 = false) {
      if (!editor.locked) {
        appendFile.current = append2 === true;
        workflow.current.click();
      }
    }
  };
  const gestures = useGestures(ui, stage, tool, setTool, modal, menu, expanded);
  Object.assign(ui, { link: gestures.link, keyboardLink: gestures.keyboardLink });
  const interacting = import_react14.default.useRef(false);
  interacting.current = !!(editingFrame || modal || menu || gestures.link || gestures.moving);
  import_react14.default.useEffect(() => {
    if (gate2) {
      setExpanded(false);
      setMenu(null);
      setModal(null);
    }
  }, [gate2]);
  import_react14.default.useLayoutEffect(() => {
    if (!stage.current) return;
    const resize = () => setSize({ width: rect().width, height: rect().height });
    const observer = new ResizeObserver(resize);
    observer.observe(stage.current);
    resize();
    focus();
    return () => observer.disconnect();
  }, [editor, expanded, !!gate2]);
  import_react14.default.useEffect(() => {
    editor.refresh();
    const refresh = () => {
      if (!document.hidden && !interacting.current && !editor.state.progress) editor.refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("mo-image-config-saved", refresh);
    window.addEventListener("mo-anything-media-saved", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 45e3);
    const flush = () => editor.save();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("mo-image-config-saved", refresh);
      window.removeEventListener("mo-anything-media-saved", refresh);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(timer);
      editor.save();
    };
  }, [editor]);
  import_react14.default.useEffect(() => {
    if (!menu) return;
    function close(e) {
      if (!root.current?.querySelector(".mi-menu")?.contains(e.target)) setMenu(null);
    }
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu]);
  const { box, moving, link, panning, drop } = gestures;
  const cards = import_react14.default.useMemo(
    () => nodes.map((node, i) => /* @__PURE__ */ import_react14.default.createElement(
      Card,
      {
        key: node.id,
        ui,
        node,
        selected: selected.includes(node.id),
        moving: moving?.includes(node.id),
        number: i + 1
      }
    )),
    [editor.graph, state.progress, state.error, selected, moving, link?.pin, ui.language, gate2]
  );
  const frames = import_react14.default.useMemo(
    () => [...board.frames || []].sort((a, b) => b.width * b.height - a.width * a.height).map((f) => /* @__PURE__ */ import_react14.default.createElement(Frame, { key: f.id, ui, frame: f, selected: state.selectedFrames.includes(f.id) })),
    [editor.graph, board.frames, state.selectedFrames, state.progress, gate2, ui.language, editingFrame]
  );
  const wires = import_react14.default.useMemo(() => /* @__PURE__ */ import_react14.default.createElement(Edges, { ui }), [editor.graph, state.wire, link, ui.language]);
  const reading = modal?.kind === "termsTitle";
  const body2 = /* @__PURE__ */ import_react14.default.createElement(
    "section",
    {
      className: "mi-root" + (expanded && !host ? " mi-expanded" : ""),
      "data-theme": dark ? "dark" : "light",
      ref: root,
      "data-mi-reading": reading || void 0,
      "aria-label": t("tab"),
      ...gestures.rootEvents
    },
    gate2 ? /* @__PURE__ */ import_react14.default.createElement(Gate, { code: gate2, retry: () => editor.refresh(), t }) : /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement(Toolbar, { ui, tool, setTool, expanded }), /* @__PURE__ */ import_react14.default.createElement(Tabs, { ui }), /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-content-area" }, /* @__PURE__ */ import_react14.default.createElement(
      "div",
      {
        ref: stage,
        tabIndex: 0,
        "aria-label": t("tab"),
        role: "application",
        className: "mi-stage" + (tool === "pan" ? " mi-hand" : "") + (panning ? " mi-panning" : "") + (link ? " mi-linking" : ""),
        style: gridStyle(view, grid),
        ...gestures.stageEvents
      },
      /* @__PURE__ */ import_react14.default.createElement(
        "div",
        {
          className: "mi-world",
          "data-overview": view.z < 0.7 || void 0,
          style: { "--mi-caption": Math.min(44, Math.round(12 / view.z)) + "px", transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")" }
        },
        frames,
        wires,
        cards
      ),
      box && /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-box", style: { left: box.x, top: box.y, width: box.width, height: box.height } }),
      !editor.objects.length && /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-welcome" }, /* @__PURE__ */ import_react14.default.createElement(WelcomeArt, null), /* @__PURE__ */ import_react14.default.createElement("strong", null, t("welcome")), /* @__PURE__ */ import_react14.default.createElement("p", null, t("welcomeHint")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-group" }, /* @__PURE__ */ import_react14.default.createElement(
        Button,
        {
          icon: "add",
          label: t("add"),
          className: "mi-primary",
          onClick: (e) => ui.openMenu("add", e.currentTarget)
        },
        t("add")
      ), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "arrange", label: t("template"), onClick: () => editor.template(rect()) }, t("template"))), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "grid", className: "mi-examples-open", label: t("examples"), onClick: () => dialog("examples") }, t("examples")))
    ), /* @__PURE__ */ import_react14.default.createElement(Palette, { ui }), library && /* @__PURE__ */ import_react14.default.createElement(Library, { ui }), /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-zoom mi-float" }, /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "minus", size: 15, label: t("zoomOut"), disabled: view.z <= MIN_ZOOM, onClick: () => ui.zoomBy(-1) }), /* @__PURE__ */ import_react14.default.createElement(Button, { className: "mi-percent", label: t("reset"), onClick: () => ui.zoom(1) }, Math.round(view.z * 100), "%"), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "add", size: 15, label: t("zoomIn"), disabled: view.z >= MAX_ZOOM, onClick: () => ui.zoomBy(1) }), /* @__PURE__ */ import_react14.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "fit", label: t("fit") + " (Home)", onClick: () => ui.fit() }), /* @__PURE__ */ import_react14.default.createElement(Button, { className: "mi-wide", icon: "map", label: t("map"), "aria-pressed": map, onClick: ui.toggleMap }), /* @__PURE__ */ import_react14.default.createElement(Button, { icon: "help", label: t("shortcuts"), onClick: () => dialog("shortcuts") })), map && !!editor.objects.length && size.width >= 580 && size.height >= 380 && (!library || size.height >= 470) && /* @__PURE__ */ import_react14.default.createElement(MiniMap, { ui, size }), link && /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-tip mi-float" }, t("linkHint")), drop && /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-drop" }, t("drop")), toast && /* @__PURE__ */ import_react14.default.createElement("div", { role: "status", className: "mi-toast mi-float" + (toast.error ? " mi-problem" : "") }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: toast.error ? "warning" : "check" }), t(toast.code))), /* @__PURE__ */ import_react14.default.createElement("input", { hidden: true, type: "file", ref: files, onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      const { position, pin, replace } = pick.current;
      await editor.upload(file, position || createSpot(), pin, replace);
      if (pin) ui.fit();
    } }), /* @__PURE__ */ import_react14.default.createElement("input", { hidden: true, ref: workflow, type: "file", accept: ".json,application/json", onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) return editor.notify("tooLarge", { error: true });
      try {
        const imported = readBoard(JSON.parse(await file.text()));
        if (appendFile.current) {
          if (!imported.nodes.length && !imported.frames.length) return editor.notify("badGraph", { error: true });
          const scene = editor.objects.length && bounds(editor.objects, editor.graph);
          editor.paste(scene ? { x: scene.x + scene.width + 124, y: scene.y } : { x: 0, y: 0 }, imported, rect());
          return;
        }
        dialog("import", null, { message: "importHint", confirm: () => {
          editor.changeProject(imported, "");
        } });
      } catch {
        editor.notify("badGraph", { error: true });
      }
    } }), menu && /* @__PURE__ */ import_react14.default.createElement(Menu, { key: menu.kind + (menu.id || ""), ui, menu }), reading ? /* @__PURE__ */ import_react14.default.createElement(TermsDialog, { t, close: () => {
      setModal(null);
      focus();
    } }) : modal && /* @__PURE__ */ import_react14.default.createElement(Dialog, { ui, modal, close: () => {
      setModal(null);
      focus();
    } }))
  );
  if (!host) return expanded ? (0, import_react_dom2.createPortal)(/* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-page" }, body2), document.body) : body2;
  return /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, body2, /* @__PURE__ */ import_react14.default.createElement(Assistant, { ...{ host, attach, root, editor, t, expanded, stage, reading, gate: !!gate2 } }));
}

// src/agreement.css
var agreement_default = "/* The host owns the composer even before the canvas mounts. Hide only\n   this conversation's seat, keeping the editor and its draft alive. */\n[data-conversation-scroll]:has(.mi-root[data-mi-reading]) > [data-composer-seat] {\n  display:none!important;\n}\n\n/* The native modal is in the top layer. Keep the decision controls in\n   reach even when the DSH conversation itself has a horizontal scrollbar. */\n.mi-root dialog.mi-terms {\n  --terms-red:#b51d30;\n  position:fixed; inset:0; margin:auto; width:min(704px,100vw - 28px);\n  max-width:none; max-height:calc(100dvh - 40px); padding:0; border-radius:17px;\n  color:var(--ink); background:var(--card); outline:none; font:inherit;\n  user-select:text; overflow:hidden; line-height:1.65; text-align:start;\n}\n.mi-root[data-theme=dark] dialog.mi-terms { --terms-red:#ff919e }\n.mi-root dialog.mi-terms[open] { display:flex; flex-direction:column }\n.mi-root dialog.mi-terms::backdrop { background:#0307128a; backdrop-filter:blur(3px) }\n.mi-root .mi-terms > header { display:flex; align-items:center; gap:12px; border-bottom:1px solid var(--edge); padding:16px 22px; flex:none }\n.mi-root .mi-terms h2 { flex:1; font-size:18px; font-weight:650; line-height:1.35; margin:0 0 2px }\n.mi-root .mi-terms article { min-height:0; overflow:auto; overscroll-behavior:contain; padding:15px 22px; scrollbar-width:thin; overflow-wrap:anywhere }\n.mi-root .mi-terms article:focus-visible { outline:2px solid var(--primary); outline-offset:-2px }\n.mi-root .mi-terms h3 { font-size:14px; font-weight:600; margin:14px 0 4px }\n.mi-root .mi-terms strong { display:block; text-wrap:pretty; margin-bottom:2px }\n.mi-root .mi-terms strong, .mi-root .mi-terms [role=alert] { color:var(--terms-red); font-weight:650 }\n.mi-root .mi-terms .mi-terms-example { margin-top:5px }\n.mi-root .mi-terms .mi-terms-contact { border-top:1px solid var(--edge); margin-top:14px; padding-top:10px }\n.mi-root .mi-terms a { cursor:pointer; color:var(--primary); font-weight:500 }\n.mi-root .mi-terms a { text-decoration:underline; white-space:nowrap }\n.mi-root .mi-terms > footer { display:flex; flex:none; flex-direction:column; gap:12px; padding:14px 22px 18px; border-top:1px solid var(--edge) }\n.mi-root .mi-terms footer > div { display:flex; align-items:center; justify-content:flex-end; gap:10px }\n.mi-root .mi-terms .mi-terms-check { display:flex; align-items:flex-start; line-height:1.45; gap:8px; cursor:pointer; font-weight:500 }\n.mi-root .mi-terms-check input[type=checkbox] { appearance:auto; width:16px; height:16px; margin-top:1px; flex:none; cursor:pointer; accent-color:var(--accent) }\n.mi-root .mi-terms input[type=checkbox]:focus-visible { outline:2px solid var(--primary); outline-offset:2px }\n.mi-root .mi-terms footer .mi-btn { height:34px; min-width:min(110px,35%); max-width:100%; border-radius:8px; font-size:13px; font-weight:500 }\n.mi-root .mi-terms-decline { background:var(--inside); color:var(--ink); border:1px solid var(--edge) }\n.mi-root .mi-terms [role=timer] { font-variant-numeric:tabular-nums }\n.mi-root .mi-terms .mi-terms-accept:disabled { opacity:1; background:var(--ghost); color:var(--muted) }\n@media (max-width:520px), (max-height:540px) {\n  .mi-root dialog.mi-terms { width:min(610px,100vw - 16px); max-height:calc(100dvh - 16px); border-radius:12px }\n  .mi-root .mi-terms > header, .mi-root .mi-terms > footer, .mi-root .mi-terms article { padding:10px 13px; gap:8px }\n  .mi-root .mi-terms h2 { font-size:15px }\n  .mi-root .mi-terms footer .mi-btn { min-width:min(90px,30%); white-space:normal; height:auto; min-height:32px }\n}\n@media (max-height:315px) {\n  .mi-root dialog.mi-terms { overflow:auto }\n  .mi-root .mi-terms article { min-height:95px }\n}\n";

// src/locale.js
var rows = `tab|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas
language|zh|en|ja|es|fr|de|ru|pt
${termsRows}
numberBoolean|数字转布尔|Number to boolean|数値から真偽値|Número a booleano|Nombre en booléen|Zahl in Wahrheitswert|Число в логику|Número em booleano
booleanNumber|布尔转数字|Boolean to number|真偽値から数値|Booleano a número|Booléen en nombre|Wahrheitswert in Zahl|Логика в число|Booleano em número
textBoolean|文本转布尔|Text to boolean|テキストから真偽値|Texto a booleano|Texte en booléen|Text in Wahrheitswert|Текст в логику|Texto em booleano
variables|变量|Variables|変数|Variables|Variables|Variablen|Переменные|Variáveis
localVariables|局部变量|Local variables|ローカル変数|Variables locales|Variables locales|Lokale Variablen|Локальные переменные|Variáveis locais
varText|文本变量|Text variable|テキスト変数|Variable de texto|Variable de texte|Textvariable|Текстовая переменная|Variável de texto
varNumber|数字变量|Number variable|数値変数|Variable numérica|Variable numérique|Zahlenvariable|Числовая переменная|Variável numérica
varBoolean|布尔变量|Boolean variable|真偽値変数|Variable booleana|Variable booléenne|Boolesche Variable|Логическая переменная|Variável booleana
varEnum|枚举变量|Enum variable|列挙型変数|Variable de enumeración|Variable énumérée|Aufzählungsvariable|Переменная перечисления|Variável de enumeração
value|值|Value|値|Valor|Valeur|Wert|Значение|Valor
directValue|直接赋值|Direct|直接指定|Directo|Directe|Direkt|Прямое|Direto
conditionalValue|条件赋值|Conditional|条件指定|Condicional|Conditionnelle|Bedingt|По условию|Condicional
promoteVariable|提升为变量|Promote to variable|変数に昇格|Convertir en variable|Convertir en variable|In Variable umwandeln|Создать переменную|Converter em variável
readVariable|读取变量|Read variable|変数を取得|Leer variable|Lire la variable|Variable lesen|Читать переменную|Ler variável
addVariable|新建变量|New variable|変数を作成|Nueva variable|Nouvelle variable|Neue Variable|Новая переменная|Nova variável
locateVariable|定位变量|Go to definition|定義に移動|Ir a la definición|Accéder à la définition|Zur Definition|К определению|Ir para a definição
missingVariable|变量已移除，请重新选择|Variable removed. Select a replacement.|変数が削除されました。再選択してください。|Variable eliminada. Elige otra.|Variable supprimée. En choisir une autre.|Variable entfernt. Andere auswählen.|Переменная удалена. Выберите другую.|Variável removida. Selecione outra.
duplicateVariable|请填写名称，同一范围内不能重名|Enter a unique name in this scope.|同じ範囲内で一意の名前を入力してください。|Asigna un nombre único en este ámbito.|Choisir un nom unique dans cette portée.|Eindeutigen Namen im Bereich eingeben.|Укажите уникальное имя в этой области.|Use um nome único neste escopo.
lockMode|请先断开条件和假分支的连线|Disconnect the condition and false branch first.|条件と偽の接続を先に外してください。|Desconecta la condición y la rama falsa.|Déconnecter la condition et la branche fausse.|Zuerst Bedingung und Falsch-Zweig trennen.|Сначала отключите условие и ветвь «Ложь».|Desconecte a condição e o ramo falso.
mainCanvas|主画布|Main canvas|メインキャンバス|Lienzo principal|Canevas principal|Hauptfläche|Основной холст|Tela principal
subflow|子工作流|Subworkflow|サブワークフロー|Subflujo|Sous-flux|Teilworkflow|Подпроцесс|Subfluxo
subflows|子工作流|Subworkflows|サブワークフロー|Subflujos|Sous-flux|Teilworkflows|Подпроцессы|Subfluxos
newFlow|新建子工作流|New subworkflow|サブワークフローを作成|Nuevo subflujo|Nouveau sous-flux|Neuer Teilworkflow|Новый подпроцесс|Novo subfluxo
foldFlow|折叠为子工作流|Collapse to subworkflow|サブワークフローにまとめる|Agrupar en un subflujo|Regrouper en sous-flux|Als Teilworkflow gruppieren|Свернуть в подпроцесс|Agrupar em subfluxo
openFlow|打开子工作流|Open subworkflow|サブワークフローを開く|Abrir subflujo|Ouvrir le sous-flux|Teilworkflow öffnen|Открыть подпроцесс|Abrir subfluxo
callFlow|添加调用节点|Add a call|呼び出しを追加|Añadir llamada|Ajouter un appel|Aufruf hinzufügen|Добавить вызов|Adicionar chamada
flowSettings|名称与接口|Name and ports|名前とポート|Nombre y puertos|Nom et ports|Name und Anschlüsse|Имя и порты|Nome e portas
flowName|子工作流名称|Subworkflow name|サブワークフロー名|Nombre del subflujo|Nom du sous-flux|Name des Teilworkflows|Имя подпроцесса|Nome do subfluxo
portName|端口名称|Port name|ポート名|Nombre del puerto|Nom du port|Anschlussname|Имя порта|Nome da porta
portType|端口类型|Port type|ポートの型|Tipo de puerto|Type de port|Anschlusstyp|Тип порта|Tipo de porta
addPort|添加端口|Add port|ポートを追加|Añadir puerto|Ajouter un port|Anschluss hinzufügen|Добавить порт|Adicionar porta
start|Start|Start|Start|Start|Start|Start|Start|Start
return|返回|Return|戻り値|Retorno|Retour|Rückgabe|Возврат|Retorno
flow|子工作流|Subworkflow|サブワークフロー|Subflujo|Sous-flux|Teilworkflow|Подпроцесс|Subfluxo
library|变量与子工作流|Variables and subworkflows|変数とサブワークフロー|Variables y subflujos|Variables et sous-flux|Variablen und Teilworkflows|Переменные и подпроцессы|Variáveis e subfluxos
showLibrary|展开侧栏|Show sidebar|サイドバーを開く|Mostrar panel|Afficher le panneau|Seitenleiste öffnen|Развернуть панель|Mostrar painel
hideLibrary|收起侧栏|Hide sidebar|サイドバーを閉じる|Ocultar panel|Masquer le panneau|Seitenleiste schließen|Свернуть панель|Ocultar painel
emptyVariables|点 + 新建，或右键端口提升为变量|Use + or right-click a port to create a variable.|＋ またはポートを右クリックして作成|Usa + o haz clic derecho en un puerto.|Utiliser + ou le clic droit sur un port.|Mit + oder Rechtsklick auf einen Anschluss erstellen.|Нажмите + или щёлкните порт правой кнопкой.|Use + ou clique com o botão direito em uma porta.
emptyFlows|点 + 新建，或选中节点按 Ctrl + G|Use + or select nodes and press Ctrl + G.|＋ またはノードを選択して Ctrl + G|Usa + o selecciona nodos y pulsa Ctrl + G.|Utiliser + ou sélectionner des nœuds et appuyer sur Ctrl + G.|Mit + oder Auswahl und Strg + G erstellen.|Нажмите + или выделите узлы и нажмите Ctrl + G.|Use + ou selecione nós e pressione Ctrl + G.
selectNodes|请先选择要折叠的节点|Select nodes to collapse first.|まとめるノードを選択してください。|Selecciona los nodos para agrupar.|Sélectionner les nœuds à regrouper.|Zuerst Knoten auswählen.|Сначала выберите узлы.|Selecione os nós primeiro.
splitSelection|选区折叠后会形成回路，请一并选中中间的节点|Include the intervening nodes to avoid a loop.|ループを避けるため中間ノードも選択してください。|Incluye los nodos intermedios para evitar un ciclo.|Inclure les nœuds intermédiaires pour éviter une boucle.|Zwischenknoten einschließen, um Schleifen zu vermeiden.|Включите промежуточные узлы, чтобы избежать цикла.|Inclua os nós intermediários para evitar um ciclo.
missingOutput|请连接返回节点的输出值|Connect the missing value to Return.|戻り値を接続してください。|Conecta el valor de retorno.|Connecter la valeur de retour.|Rückgabewert verbinden.|Подключите возвращаемое значение.|Conecte o valor de retorno.
recursiveFlow|子工作流不能直接或间接调用自身|A subworkflow cannot call itself, even indirectly.|直接または間接的な自己呼び出しはできません。|Un subflujo no puede llamarse a sí mismo.|Un sous-flux ne peut pas s’appeler lui-même.|Ein Teilworkflow darf sich nicht selbst aufrufen.|Подпроцесс не может вызывать сам себя.|Um subfluxo não pode chamar a si mesmo.
flowLimit|端口数量、嵌套层数或展开后的节点数量超出上限|Too many ports, nested calls or expanded nodes.|ポート数、呼び出し階層または展開後のノード数が上限を超えました。|Demasiados puertos, niveles o nodos.|Trop de ports, de niveaux ou de nœuds.|Zu viele Anschlüsse, Ebenen oder Knoten.|Слишком много портов, уровней или узлов.|Muitas portas, níveis ou nós.
flowInUse|请先移除引用此子工作流的调用节点|Remove calls to this subworkflow first.|先にこの呼び出しを削除してください。|Elimina antes las llamadas a este subflujo.|Supprimer les appels à ce sous-flux.|Zuerst die Aufrufe entfernen.|Сначала удалите вызовы подпроцесса.|Remova as chamadas a este subfluxo primeiro.
deleteFlow|删除子工作流|Delete subworkflow|サブワークフローを削除|Eliminar subflujo|Supprimer le sous-flux|Teilworkflow löschen|Удалить подпроцесс|Excluir subfluxo
deleteFlowHint|删除此子工作流和其中的节点？此操作可撤销。|Delete this subworkflow and its contents? This can be undone.|このサブワークフローと内容を削除しますか？元に戻せます。|¿Eliminar el subflujo y su contenido? Se puede deshacer.|Supprimer le sous-flux et son contenu ? Action annulable.|Teilworkflow und Inhalt löschen? Rückgängig möglich.|Удалить подпроцесс и его содержимое? Можно отменить.|Excluir este subfluxo e seu conteúdo? É possível desfazer.
lostWires|再次确认后将移除受影响的连线|Confirm again to remove affected wires|もう一度確定すると対象の接続が削除されます|Confirma para quitar los enlaces afectados|Confirmer pour supprimer les liens concernés|Erneut bestätigen, um betroffene Verbindungen zu lösen|Подтвердите удаление затронутых связей|Confirme novamente para remover as ligações afetadas
flowDefault|默认值|Default value|既定値|Valor predeterminado|Valeur par défaut|Standardwert|Значение по умолчанию|Valor padrão
flowHint|输入从 Start 引出，输出连到返回节点。修改接口会同步到所有调用处。|Wire inputs from Start and outputs into Return. Port edits update all calls.|入力は Start から、出力は戻り値へ接続します。変更は全呼び出しに反映されます。|Conecta las entradas desde Start y las salidas a Retorno. Los cambios se aplican a todas las llamadas.|Relier les entrées depuis Start et les sorties au retour. Les changements affectent tous les appels.|Eingänge ab Start, Ausgänge an Rückgabe verbinden. Änderungen gelten für alle Aufrufe.|Соедините входы со Start, а выходы с узлом возврата. Изменения касаются всех вызовов.|Conecte as entradas de Start e as saídas ao retorno. As mudanças valem para todas as chamadas.
conditions|条件选择|Conditions|条件分岐|Condiciones|Conditions|Bedingungen|Условия|Condições
addOperand|添加输入|Add input|入力を追加|Añadir entrada|Ajouter une entrée|Eingang hinzufügen|Добавить вход|Adicionar entrada
sum|加法|Add|加算|Sumar|Addition|Addition|Сложение|Somar
subtract|减法|Subtract|減算|Restar|Soustraction|Subtraktion|Вычитание|Subtrair
multiply|乘法|Multiply|乗算|Multiplicar|Multiplication|Multiplikation|Умножение|Multiplicar
divide|除法|Divide|除算|Dividir|Division|Division|Деление|Dividir
modulo|取余|Remainder|剰余|Resto|Reste|Rest|Остаток|Resto
power|乘方|Power|べき乗|Potencia|Puissance|Potenz|Степень|Potência
greater|大于|Greater than|より大きい|Mayor que|Supérieur à|Größer als|Больше|Maior que
greaterEqual|大于等于|Greater or equal|以上|Mayor o igual|Supérieur ou égal|Größer gleich|Больше или равно|Maior ou igual
less|小于|Less than|より小さい|Menor que|Inférieur à|Kleiner als|Меньше|Menor que
lessEqual|小于等于|Less or equal|以下|Menor o igual|Inférieur ou égal|Kleiner gleich|Меньше или равно|Menor ou igual
equal|等于|Equal|等しい|Igual|Égal|Gleich|Равно|Igual
notEqual|不等于|Not equal|等しくない|Distinto|Différent|Ungleich|Не равно|Diferente
nand|与非|Not AND|否定論理積|NO Y|NON ET|NICHT UND|И-НЕ|NÃO E
nor|或非|Not OR|否定論理和|NO O|NON OU|NICHT ODER|ИЛИ-НЕ|NÃO OU
xnor|同或|Equivalence|否定排他的論理和|Equivalencia|Équivalence|Äquivalenz|Эквивалентность|Equivalência
number|数字|Number|数値|Número|Nombre|Zahl|Число|Número
boolean|布尔|Boolean|真偽値|Booleano|Booléen|Wahrheitswert|Логический|Booleano
enum|枚举|Enum|列挙値|Enumeración|Énumération|Auswahl|Перечисление|Enumeração
numberCompare|数字比较|Compare numbers|数値比較|Comparar números|Comparer des nombres|Zahlen vergleichen|Сравнение чисел|Comparar números
logic|布尔运算|Boolean logic|論理演算|Lógica booleana|Logique booléenne|Boolesche Logik|Логические операции|Lógica booleana
and|与|AND|論理積 AND|Y · AND|ET · AND|UND · AND|И · AND|E · AND
or|或|OR|論理和 OR|O · OR|OU · OR|ODER · OR|ИЛИ · OR|OU · OR
not|取反|Negate|否定|Negación|Négation|Negation|Отрицание|Negar
xor|异或|Exclusive OR|排他的論理和|O exclusivo|OU exclusif|Exklusiv-ODER|Исключающее ИЛИ|OU exclusivo
true|真|True|真|Verdadero|Vrai|Wahr|Истина|Verdadeiro
false|假|False|偽|Falso|Faux|Falsch|Ложь|Falso
condition|条件|Condition|条件|Condición|Condition|Bedingung|Условие|Condição
ifTrue|为真时|If true|真の場合|Si es verdadero|Si vrai|Falls wahr|Если истина|Se verdadeiro
ifFalse|为假时|If false|偽の場合|Si es falso|Si faux|Falls falsch|Если ложь|Se falso
ifText|条件选择 · 文本|If / else · text|条件分岐 · テキスト|Condición · texto|Condition · texte|Bedingung · Text|Условие · текст|Condição · texto
ifNumber|条件选择 · 数字|If / else · number|条件分岐 · 数値|Condición · número|Condition · nombre|Bedingung · Zahl|Условие · число|Condição · número
ifBoolean|条件选择 · 布尔|If / else · boolean|条件分岐 · 真偽値|Condición · booleano|Condition · booléen|Bedingung · Wahrheitswert|Условие · логика|Condição · booleano
ifEnum|条件选择 · 枚举|If / else · enum|条件分岐 · 列挙値|Condición · enumeración|Condition · énumération|Bedingung · Auswahl|Условие · список|Condição · enumeração
toNumber|文本转数字|Text to number|テキストから数値|Texto a número|Texte en nombre|Text in Zahl|Текст в число|Texto em número
numberText|数字转文本|Number to text|数値からテキスト|Número a texto|Nombre en texte|Zahl in Text|Число в текст|Número em texto
booleanText|布尔转文本|Boolean to text|真偽値からテキスト|Booleano a texto|Booléen en texte|Wahrheitswert in Text|Логика в текст|Booleano em texto
enumTarget|模型参数|Model parameter|モデルのパラメーター|Parámetro del modelo|Paramètre du modèle|Modellparameter|Параметр модели|Parâmetro do modelo
wrongEnum|枚举仅能连接同一提供商、同一模型的同一参数|Use the same provider, model and parameter for this enum.|同じプロバイダー、モデル、項目を選択してください|Usa el mismo proveedor, modelo y parámetro.|Choisir le même fournisseur, modèle et paramètre.|Anbieter, Modell und Parameter müssen übereinstimmen.|Нужны те же поставщик, модель и параметр.|Use o mesmo provedor, modelo e parâmetro.
missingEnum|模型参数不可用，请检查模型配置|Parameter unavailable. Check the model settings.|モデルのパラメーター設定を確認してください|Parámetro no disponible. Revisa el modelo.|Paramètre indisponible. Vérifier le modèle.|Parameter fehlt. Modelleinstellungen prüfen.|Параметр недоступен. Проверьте настройки модели.|Parâmetro indisponível. Confira o modelo.
pendingCondition|请先运行提供条件的上游节点，再选择分支|Run the inputs to the condition first.|条件の入力元を先に実行してください|Ejecuta primero las entradas de la condición.|Exécuter d’abord les entrées de la condition.|Zuerst die Bedingung berechnen.|Сначала вычислите условие.|Execute primeiro as entradas da condição.
canvasActions|画布操作|Canvas actions|キャンバス操作|Acciones del lienzo|Actions du canevas|Leinwandaktionen|Действия с холстом|Ações da tela
backToCategories|返回分类|Back to categories|カテゴリに戻る|Volver a las categorías|Retour aux catégories|Zurück zu den Kategorien|К категориям|Voltar às categorias
categoryHint|在空白处右键或按 Shift + A，按分类添加节点，也可以直接搜索。用方向键切换，按 Enter 选择，Esc 返回。|Right-click empty space or press Shift + A to browse or search for nodes. Use the arrow keys, Enter to select and Esc to go back.|空白を右クリックするか Shift + A で、カテゴリからノードを選ぶか検索できます。矢印キーで移動、Enter で選択、Esc で戻ります。|Haz clic derecho en un espacio vacío o pulsa Mayús + A para explorar o buscar nodos. Usa las flechas, Intro para elegir y Esc para volver.|Clic droit dans une zone vide ou Maj + A pour parcourir les catégories ou chercher un nœud. Naviguez avec les flèches, validez avec Entrée et revenez avec Échap.|Rechtsklick auf eine freie Fläche oder Umschalt + A öffnet die Knotensuche und Kategorien. Mit Pfeiltasten navigieren, mit Enter auswählen und mit Esc zurückgehen.|Щёлкните правой кнопкой по пустому месту или нажмите Shift + A для поиска и выбора узлов по категориям. Стрелки перемещают фокус, Enter выбирает, Esc возвращает назад.|Clique com o botão direito em uma área vazia ou pressione Shift + A para navegar pelas categorias ou buscar nós. Use as setas, Enter para selecionar e Esc para voltar.
useHint|使用有权使用的素材，尊重他人的肖像、声音和隐私。请勿冒充他人或用于诈骗。调用模型前检查将要发送的内容，分享前检查敏感信息和 AI 标识。|Use only authorized material. Respect privacy, likeness and voice rights. Avoid impersonation and fraud. Review what goes to the model and check for sensitive data and AI labels before sharing.|利用する権利のある素材を使い、肖像・声・プライバシーを尊重してください。なりすましや詐欺に使わず、モデルへの送信内容を確認し、共有前に機密情報や AI 表示を確認してください。|Usa materiales autorizados y respeta la imagen, la voz y la privacidad de los demás. Evita la suplantación y el fraude. Revisa lo que envías al modelo y comprueba los datos sensibles y las etiquetas de IA antes de compartir.|Utilisez des contenus autorisés et respectez la vie privée, l’image et la voix d’autrui. Évitez toute usurpation ou fraude. Vérifiez les envois au modèle et, avant de partager, les données sensibles et les mentions d’IA.|Nutze nur erlaubtes Material und respektiere Privatsphäre, Bild- und Stimmrechte. Vermeide Identitätsmissbrauch und Betrug. Prüfe die Daten vor dem Senden an das Modell und vor dem Teilen auch sensible Inhalte und KI-Kennzeichnungen.|Допускается использование материалов с соответствующими правами. Уважайте частную жизнь, изображение и голос других людей. Не выдавайте себя за других и не совершайте мошенничество. Проверяйте данные для модели, а перед публикацией — личные сведения и маркировку ИИ.|Use materiais autorizados e respeite a imagem, a voz e a privacidade das pessoas. Evite fraudes e falsidade ideológica. Confira o que envia ao modelo e verifique dados sensíveis e rótulos de IA antes de compartilhar.
dataTools|数据处理|Data tools|データ処理|Datos|Traitement des données|Datenverarbeitung|Обработка данных|Dados
localMedia|本地媒体处理|Local media tools|ローカルメディア処理|Medios locales|Traitement local|Lokale Medien|Обработка медиа|Mídia local
list|逐行列表|Line list|行リスト|Lista por líneas|Liste par lignes|Zeilenliste|Список строк|Lista por linha
table|表格取值 · CSV|Table lookup · CSV|表の値を取得 · CSV|Leer tabla · CSV|Lire un tableau · CSV|Tabelle auslesen · CSV|Ячейка таблицы · CSV|Ler tabela · CSV
pickJson|JSON 提取|Extract JSON|JSON を抽出|Extraer JSON|Extraire du JSON|JSON auslesen|Извлечь из JSON|Extrair JSON
replaceText|查找替换|Find and replace|検索と置換|Buscar y reemplazar|Rechercher et remplacer|Suchen und ersetzen|Найти и заменить|Localizar e substituir
branch|文字选择 A/B|Text switch A/B|テキスト切替 A/B|Selector de texto A/B|Choix du texte A/B|Textauswahl A/B|Выбор текста A/B|Escolher texto A/B
math|数学运算|Arithmetic|算術演算|Aritmética|Arithmétique|Arithmetik|Арифметика|Aritmética
document|文稿|Document|文書|Documento|Document|Dokument|Документ|Documento
writeText|AI 写作|AI writing|AI ライティング|Redacción con IA|Rédaction IA|KI-Schreiben|Текст с ИИ|Redação com IA
resize|图片裁切与缩放|Crop and resize|切り抜きとサイズ変更|Recortar y redimensionar|Rogner et redimensionner|Zuschnitt und Größe|Обрезка и размер|Cortar e redimensionar
collage|图片拼版|Image grid|画像グリッド|Cuadrícula de imágenes|Grille d’images|Bildraster|Коллаж|Grade de imagens
compare|图片对比 A/B|Compare images A/B|画像比較 A/B|Comparar imágenes A/B|Comparer les images A/B|Bildvergleich A/B|Сравнить изображения A/B|Comparar imagens A/B
still|视频截帧|Video frame|動画のフレーム抽出|Fotograma de vídeo|Extraire une image vidéo|Videobild extrahieren|Кадр из видео|Quadro de vídeo
palette|图片取色|Extract palette|配色を抽出|Extraer paleta|Extraire la palette|Farbpalette extrahieren|Извлечь палитру|Extrair paleta
trimAudio|音频剪辑|Audio trim|音声カット|Recortar audio|Découper l’audio|Audio zuschneiden|Обрезка аудио|Cortar áudio
onePerLine|每行一项|One item per line|1 行に 1 件|Un elemento por línea|Un élément par ligne|Ein Eintrag pro Zeile|По одному на строку|Um item por linha
csvText|表格 · 首行为列名|Table with headers|先頭行は列名|Tabla con encabezado|Tableau avec en-têtes|Tabelle mit Kopfzeile|Таблица с заголовками|Tabela com cabeçalho
jsonText|JSON 内容|JSON data|JSON データ|Datos JSON|Données JSON|JSON-Daten|Данные JSON|Dados JSON
jsonPath|字段路径|Field path|フィールドパス|Ruta del campo|Chemin du champ|Feldpfad|Путь к полю|Caminho do campo
pickColumn|取第几列|Column|列|Columna|Colonne|Spalte|Столбец|Coluna
pickRow|取第几行|Row|行|Fila|Ligne|Zeile|Строка|Linha
findText|查找|Find|検索|Buscar|Rechercher|Suchen|Найти|Localizar
replaceWith|替换为|Replace with|置換後|Reemplazar por|Remplacer par|Ersetzen durch|Заменить на|Substituir por
inputA|输入 A|Input A|入力 A|Entrada A|Entrée A|Eingang A|Вход A|Entrada A
inputB|输入 B|Input B|入力 B|Entrada B|Entrée B|Eingang B|Вход B|Entrada B
branchPick|使用哪一路|Use input|使用する入力|Usar entrada|Entrée active|Eingang wählen|Выбрать вход|Usar entrada
min|最小值|Minimum|最小|Mínimo|Minimum|Minimum|Минимум|Mínimo
max|最大值|Maximum|最大|Máximo|Maximum|Maximum|Максимум|Máximo
instruction|写作要求|Instructions|指示|Instrucciones|Consignes|Anweisungen|Инструкции|Instruções
widthPx|宽度 px|Width px|幅 px|Ancho px|Largeur px|Breite px|Ширина px|Largura px
heightPx|高度 px|Height px|高さ px|Alto px|Hauteur px|Höhe px|Высота px|Altura px
sizing|适配方式|Fit|配置方法|Ajuste|Ajustement|Einpassung|Масштаб|Ajuste
cover|居中裁切|Center crop|中央で切り抜く|Recorte central|Rogner au centre|Mittig zuschneiden|Обрезать по центру|Corte central
contain|完整放入|Fit inside|全体を収める|Encajar|Afficher en entier|Einpassen|Вписать|Encaixar
stretch|拉伸填满|Stretch|引き伸ばす|Estirar|Étirer|Strecken|Растянуть|Esticar
columns|每行张数|Columns|列数|Columnas|Colonnes|Spalten|Столбцов|Colunas
tilePx|每格边长 px|Tile size px|タイル幅 px|Celda px|Case px|Kachelgröße px|Ячейка px|Célula px
gapPx|间距 px|Gap px|間隔 px|Espacio px|Écart px|Abstand px|Отступ px|Espaço px
forward|输出原图|Send original|出力する原画|Enviar original|Image à transmettre|Original ausgeben|Передать оригинал|Enviar original
second|时间点（秒）|Time (s)|位置（秒）|Tiempo (s)|Instant (s)|Position (s)|Время (с)|Instante (s)
colorCount|颜色数|Colors|色数|Colores|Couleurs|Farben|Цветов|Cores
startSec|起点（秒）|Start (s)|開始（秒）|Inicio (s)|Début (s)|Start (s)|Начало (с)|Início (s)
endSec|终点（秒，0 到末尾）|End (s, 0 to end)|終了（秒、0 で最後）|Fin (s, 0 hasta el final)|Fin (s, 0 jusqu’au bout)|Ende (s, 0 bis Ende)|Конец (с, 0 до конца)|Fim (s, 0 até o final)
volume|音量 %|Volume %|音量 %|Volumen %|Volume %|Lautstärke %|Громкость %|Volume %
fadeSec|淡入淡出（秒）|Fade in/out (s)|フェード（秒）|Fundido (s)|Fondu (s)|Blende (s)|Затухание (с)|Fade (s)
frame|注释框|Comment frame|コメント枠|Marco de comentario|Cadre de commentaire|Kommentarrahmen|Рамка комментария|Quadro de comentário
addFrame|添加注释框|Add comment frame|コメント枠を追加|Añadir marco|Ajouter un cadre|Rahmen hinzufügen|Добавить рамку|Adicionar quadro
editFrame|编辑注释框|Edit comment frame|コメント枠を編集|Editar marco|Modifier le cadre|Rahmen bearbeiten|Изменить рамку|Editar quadro
addSubtitle|添加副标题|Add subtitle|サブタイトルを追加|Añadir subtítulo|Ajouter un sous-titre|Untertitel hinzufügen|Добавить подзаголовок|Adicionar subtítulo
frameNote|写下这一组的用途、步骤或注意事项|Add a note about this group|グループの用途や手順を入力|Añade una nota sobre el grupo|Ajouter une note sur ce groupe|Notiz zur Gruppe|Заметка к этой группе|Adicione uma nota sobre o grupo
frameColor|注释框颜色|Frame color|枠の色|Color del marco|Couleur du cadre|Rahmenfarbe|Цвет рамки|Cor do quadro
frameHint|拖标题可移动框内完整包含的节点。按住 Alt 拖动只移框，拖右下角调整大小。|Drag the title to move all fully enclosed nodes. Alt-drag to move only the frame. Drag the bottom right to resize.|タイトルで枠内のノードを移動。Alt で枠のみ移動。右下でサイズ変更。|Arrastra el título para mover los nodos dentro. Alt mueve solo el marco. Ajusta el tamaño desde la esquina inferior derecha.|Faites glisser le titre pour déplacer les nœuds inclus. Alt déplace le cadre seul. Redimensionnez par le coin inférieur droit.|Titel zieht alle enthaltenen Knoten mit. Alt verschiebt nur den Rahmen. Größe unten rechts ändern.|Тяните заголовок для переноса всех вложенных узлов, с Alt только рамки. Размер меняется за правый нижний угол.|Arraste o título para mover os nós contidos. Alt move só o quadro. Redimensione pelo canto inferior direito.
resizeFrame|调整注释框大小|Resize frame|枠のサイズ変更|Redimensionar marco|Redimensionner le cadre|Rahmengröße ändern|Размер рамки|Redimensionar quadro
moveFrame|只移动框|Move frame only|枠のみ移動|Mover solo el marco|Déplacer le cadre seul|Nur Rahmen verschieben|Переместить только рамку|Mover só o quadro
removeFrame|移除注释框，保留节点|Remove frame, keep nodes|ノードを残し枠を削除|Quitar marco y dejar nodos|Retirer le cadre, garder les nœuds|Rahmen entfernen, Knoten behalten|Удалить рамку, сохранив узлы|Remover quadro, manter nós
runFrame|运行框内节点|Run frame|枠内を実行|Ejecutar marco|Exécuter le cadre|Rahmen ausführen|Запустить группу|Executar quadro
exportSelection|导出选中部分|Export selection|選択範囲を書き出す|Exportar selección|Exporter la sélection|Auswahl exportieren|Экспорт выделенного|Exportar seleção
appendBoard|追加工作流|Append workflow|ワークフローを追加|Añadir flujo|Ajouter un flux|Workflow anfügen|Добавить процесс|Anexar fluxo
editText|打开正文|Open text|テキストを開く|Abrir texto|Ouvrir le texte|Text öffnen|Открыть текст|Abrir texto
textResult|文字结果|Text result|テキスト出力|Resultado de texto|Texte obtenu|Textausgabe|Текстовый результат|Resultado de texto
copyText|复制文字|Copy text|テキストをコピー|Copiar texto|Copier le texte|Text kopieren|Копировать текст|Copiar texto
copied|已复制|Copied|コピーしました|Copiado|Copié|Kopiert|Скопировано|Copiado
expandRows|按行展开|Expand rows|行ごとに展開|Expandir filas|Développer les lignes|Zeilen aufteilen|Развернуть строки|Expandir linhas
batchHint|每行会复制一组下游节点，放到画布右侧。保留原流程，不会自动运行。|Each row adds a copy of the downstream nodes to the right. The original stays intact. Nothing runs automatically.|各行の後続ノードを右側に複製します。元は残り、自動実行しません。|Cada fila copia los nodos siguientes a la derecha. Se conserva el original y no se ejecuta nada.|Chaque ligne copie les nœuds suivants à droite. L’original est conservé. Aucune exécution automatique.|Jede Zeile kopiert die Folgeknoten nach rechts. Das Original bleibt. Kein automatischer Start.|Каждая строка создаст копию следующих узлов справа. Исходная схема сохранится. Запуска не будет.|Cada linha copia os nós seguintes à direita. O original permanece. Nada será executado.
batchLimit|请提供 2 到 32 行非空内容|Supply 2 to 32 non-empty rows|空でない行を 2〜32 件用意してください|Usa de 2 a 32 filas no vacías|Fournissez 2 à 32 lignes non vides|2 bis 32 ausgefüllte Zeilen nötig|Нужно от 2 до 32 непустых строк|Use de 2 a 32 linhas não vazias
defaultAI|DSH 默认对话模型|DSH default chat model|DSH の既定チャットモデル|Modelo de chat de DSH|Modèle de discussion DSH|DSH-Standardchatmodell|Чат-модель DSH|Modelo de chat do DSH
localOnlyTask|本地处理|Processed locally|ローカル処理|Proceso local|Traitement local|Lokal verarbeitet|Локально|Processo local
listExample|输入多行文字，每行一个版本|Enter one variation per line|1 行に 1 パターン|Escribe una variante por línea|Une variante par ligne|Eine Variante je Zeile|По одному варианту на строку|Uma variação por linha
tableExample|粘贴表格，或把 CSV 文件拖入画布|Paste cells or drop a CSV onto the canvas|表を貼り付けるか CSV をキャンバスにドロップ|Pega celdas o arrastra un CSV al lienzo|Collez le tableau ou déposez un CSV sur le canevas|Zellen einfügen oder CSV auf die Leinwand ziehen|Вставьте таблицу или перетащите CSV на холст|Cole células ou arraste um CSV para a tela
jsonExample|例如 {"shots":[{"title":"日出"}]}|Example {"shots":[{"title":"Sunrise"}]}|例 {"shots":[{"title":"日の出"}]}|Ejemplo {"shots":[{"title":"Amanecer"}]}|Exemple {"shots":[{"title":"Aube"}]}|Beispiel {"shots":[{"title":"Morgen"}]}|Пример {"shots":[{"title":"Восход"}]}|Exemplo {"shots":[{"title":"Amanhecer"}]}
instructionExample|例如，把上文改写为三句旁白|For example, rewrite as three lines of narration|例文を 3 行のナレーションに書き換えて|Reescribe como tres líneas de narración|Reformule en trois phrases de narration|In drei Sätze Erzähltext umschreiben|Перепишите в три строки дикторского текста|Transforme em três falas de narração
zeroDivisor|除数不能为 0|Cannot divide by zero|0 で割れません|No se puede dividir por cero|Division par zéro impossible|Division durch null nicht möglich|Нельзя делить на ноль|Não é possível dividir por zero
badJsonPath|请检查 JSON 和字段路径|Check the JSON and field path|JSON とパスを確認してください|Revisa el JSON y la ruta|Vérifiez le JSON et le chemin|JSON und Feldpfad prüfen|Проверьте JSON и путь|Verifique o JSON e o caminho
badTable|需要列名和至少一行数据，请检查列号|Check the header, data rows and column|列名、データ行、列番号を確認|Revisa encabezado, datos y columna|Vérifiez en-têtes, lignes et colonne|Kopfzeile, Daten und Spalte prüfen|Проверьте заголовки, данные и столбец|Verifique cabeçalho, dados e coluna
rowMissing|请输入列表并选择有效行|Add items and choose an existing row|項目を追加し、有効な行を選択|Añade datos y elige una fila válida|Ajoutez des données et choisissez une ligne valide|Einträge hinzufügen und gültige Zeile wählen|Добавьте данные и выберите строку|Adicione itens e escolha uma linha válida
twoImages|请连接至少两张本地图片|Connect at least two local images|ローカル画像を 2 枚以上接続|Conecta al menos dos imágenes locales|Reliez au moins deux images locales|Mindestens zwei lokale Bilder verbinden|Подключите два локальных изображения|Conecte ao menos duas imagens locais
localOnly|请连接导入的素材或上游生成结果|Connect an imported file or a generated result|取り込んだ素材か生成結果を接続|Conecta un archivo importado o un resultado|Reliez un fichier importé ou un résultat|Importierte Datei oder Ergebnis verbinden|Подключите файл или результат генерации|Conecte um arquivo importado ou resultado
mediaFailed|无法处理该素材，请检查文件和格式|Cannot process this file. Check its format.|ファイルと形式を確認してください|Comprueba el archivo y su formato|Vérifiez le fichier et son format|Datei und Format prüfen|Проверьте файл и его формат|Verifique o arquivo e o formato
badTime|时间超出范围或结束早于起点|Check the time range against the clip duration|時間範囲を確認してください|Revisa los tiempos del clip|Vérifiez les temps de l’extrait|Zeitbereich des Clips prüfen|Проверьте временной диапазон|Verifique os tempos do clipe
hideGrid|隐藏网格|Hide grid|グリッドを非表示|Ocultar cuadrícula|Masquer la grille|Raster ausblenden|Скрыть сетку|Ocultar grade
showGrid|显示网格|Show grid|グリッドを表示|Mostrar cuadrícula|Afficher la grille|Raster anzeigen|Показать сетку|Mostrar grade
toggleGrid|显示或隐藏网格|Toggle grid|グリッドの表示切替|Alternar cuadrícula|Afficher ou masquer la grille|Raster umschalten|Переключить сетку|Alternar grade
sizePresets|尺寸预设|Size presets|サイズのプリセット|Tamaños predefinidos|Tailles prédéfinies|Größenvorgaben|Размеры|Tamanhos predefinidos
customSize|自定义尺寸|Custom size|カスタムサイズ|Tamaño personalizado|Taille personnalisée|Eigene Größe|Свой размер|Tamanho personalizado
allProviders|返回提供商列表|Back to providers|プロバイダー一覧に戻る|Volver a proveedores|Retour aux fournisseurs|Zurück zu Anbietern|К списку провайдеров|Voltar aos provedores
editPresets|编辑提示词预设|Edit prompt presets|プロンプトのプリセットを編集|Editar preajustes de instrucciones|Modifier les préréglages de prompt|Prompt-Vorlagen bearbeiten|Изменить шаблоны промптов|Editar predefinições de prompt
presetUpgrade|请更新 dsh-mo-anything 后编辑提示词预设|Update dsh-mo-anything to edit prompt presets|プリセットを編集するには dsh-mo-anything を更新してください|Actualiza dsh-mo-anything para editar preajustes|Mettez à jour dsh-mo-anything pour modifier les préréglages|Zum Bearbeiten der Vorlagen dsh-mo-anything aktualisieren|Обновите dsh-mo-anything для изменения шаблонов|Atualize dsh-mo-anything para editar predefinições
assistant|画布助手|Canvas assistant|キャンバスアシスタント|Asistente de lienzo|Assistant du canevas|Leinwandassistent|Помощник холста|Assistente da tela
chatProgress|对话进度|Chat progress|会話の進行状況|Progreso del chat|Suivi de la discussion|Chatverlauf|Ход диалога|Progresso da conversa
hideInput|收起输入框|Hide composer|入力欄を閉じる|Ocultar entrada|Masquer la saisie|Eingabe ausblenden|Свернуть поле ввода|Ocultar entrada
hideChat|收起聊天栏|Hide chat|チャットを閉じる|Ocultar chat|Masquer la discussion|Chat ausblenden|Свернуть чат|Ocultar conversa
chatHint|向助手描述需要搭建的工作流|Describe the desired workflow|作成したいワークフローを伝えてください|Describe el flujo que quieres crear|Décrivez le flux à créer|Beschreibe den gewünschten Workflow|Опишите нужный рабочий процесс|Descreva o fluxo que deseja criar
proposal|工作流草案|Workflow draft|ワークフローの下書き|Borrador de flujo|Brouillon de flux|Workflow-Entwurf|Черновик процесса|Rascunho de fluxo
addDraft|添加到画布|Add to canvas|キャンバスに追加|Añadir al lienzo|Ajouter au canevas|Zur Leinwand hinzufügen|Добавить на холст|Adicionar à tela
dismissDraft|忽略草案|Dismiss draft|下書きを破棄|Descartar borrador|Ignorer le brouillon|Entwurf verwerfen|Отклонить черновик|Descartar rascunho
draftStale|模型或引用的节点已更改，请让助手重新搭建|Models or referenced nodes changed. Ask the assistant for a new draft.|モデルまたは参照ノードが変更されました。下書きを再作成してください|Cambiaron los modelos o nodos. Pide otro borrador.|Les modèles ou nœuds ont changé. Demandez un autre brouillon.|Modelle oder Knoten geändert. Neuen Entwurf anfordern.|Модели или узлы изменились. Запросите новый черновик.|Modelos ou nós alterados. Solicite outro rascunho.
draftAdded|工作流已添加，可撤销|Workflow added. Undo is available.|追加しました。元に戻せます|Flujo añadido. Puedes deshacerlo.|Flux ajouté. Action réversible.|Workflow hinzugefügt. Rückgängig möglich.|Процесс добавлен. Можно отменить.|Fluxo adicionado. É possível desfazer.
searchFields|搜索参数名称或说明|Search parameter names or descriptions|パラメータ名や説明を検索|Buscar parámetros o descripciones|Chercher un paramètre ou une description|Parameter oder Beschreibung suchen|Поиск по параметрам и описаниям|Buscar parâmetros ou descrições
on|开启|On|オン|Activado|Activé|Ein|Вкл.|Ativado
off|关闭|Off|オフ|Desactivado|Désactivé|Aus|Выкл.|Desativado
aspect|宽高比|Aspect ratio|縦横比|Relación de aspecto|Format d’image|Seitenverhältnis|Соотношение сторон|Proporção
tier|分辨率档位|Resolution|解像度|Resolución|Résolution|Auflösung|Разрешение|Resolução
text|文本|Text|テキスト|Texto|Texte|Text|Текст|Texto
image|图片|Image|画像|Imagen|Image|Bild|Изображение|Imagem
audio|音频|Audio|音声|Audio|Audio|Audio|Аудио|Áudio
video|视频|Video|動画|Vídeo|Vidéo|Video|Видео|Vídeo
textSource|文字提示|Text prompt|テキストプロンプト|Prompt de texto|Prompt texte|Textprompt|Текстовый запрос|Prompt de texto
imageSource|参考图片|Image reference|参照画像|Imagen de referencia|Image de référence|Referenzbild|Исходное изображение|Imagem de referência
audioSource|参考音频|Audio reference|参照音声|Audio de referencia|Audio de référence|Referenzaudio|Исходное аудио|Áudio de referência
videoSource|参考视频|Video reference|参照動画|Vídeo de referencia|Vidéo de référence|Referenzvideo|Исходное видео|Vídeo de referência
imageNode|图片生成|Generate image|画像生成|Generar imagen|Générer une image|Bild erzeugen|Создать изображение|Gerar imagem
audioNode|音频生成|Generate audio|音声生成|Generar audio|Générer du son|Audio erzeugen|Создать аудио|Gerar áudio
videoNode|视频生成|Generate video|動画生成|Generar vídeo|Générer une vidéo|Video erzeugen|Создать видео|Gerar vídeo
input|输入|Input|入力|Entrada|Entrée|Eingang|Вход|Entrada
output|输出|Output|出力|Salida|Sortie|Ausgang|Выход|Saída
sources|输入素材|Sources|入力素材|Fuentes|Sources|Quellen|Источники|Fontes
nodes|生成节点|Generators|生成ノード|Generadores|Générateurs|Generatoren|Генераторы|Geradores
add|添加节点|Add node|ノードを追加|Añadir nodo|Ajouter un nœud|Knoten hinzufügen|Добавить узел|Adicionar nó
welcome|从一个节点开始|Start with a node|ノードから始めましょう|Empieza con un nodo|Commencez par un nœud|Mit einem Knoten beginnen|Начните с узла|Comece com um nó
welcomeHint|双击空白处添加节点，或拖入文字、表格和媒体文件|Double-click to add nodes, or drop text files, tables and media|ダブルクリックでノードを追加、または文書・表・メディアをドロップ|Haz doble clic para añadir nodos o arrastra texto, tablas o multimedia|Double-cliquez pour ajouter des nœuds ou déposez du texte, des tableaux ou des médias|Doppelklicken für Knoten oder Text, Tabellen und Medien ablegen|Дважды нажмите для добавления узлов или перетащите документы, таблицы и медиа|Clique duas vezes para adicionar nós ou solte documentos, tabelas e mídia
examples|工作流示例|Workflow examples|ワークフローの例|Ejemplos de flujos|Exemples de flux|Beispiele|Примеры процессов|Exemplos de fluxos
recipeHint|选一个示例加入画布。所有节点都可以改，不会自动运行。|Add an editable example to the canvas. Nothing runs automatically.|編集できる例を追加します。自動実行はしません。|Añade un ejemplo editable al lienzo. No se ejecuta automáticamente.|Ajoutez un exemple modifiable. Rien ne s’exécute automatiquement.|Ein bearbeitbares Beispiel hinzufügen. Es startet nicht automatisch.|Добавьте пример для редактирования. Автозапуска нет.|Adicione um exemplo editável. Nada será executado automaticamente.
recipeTable|批量整理文案|Clean up a column|表の文章を一括整理|Editar una columna|Nettoyer une colonne|Spalte bearbeiten|Обработать столбец|Editar uma coluna
recipeTableHint|逐行取出表格文字，统一用词，再输出文稿。|Read rows, replace words and export a document.|表から行ごとに取り出し、語句を置換して文書にします。|Lee filas, sustituye palabras y exporta un documento.|Lisez les lignes, remplacez des mots et exportez le texte.|Zeilen lesen, Wörter ersetzen und Dokument exportieren.|Прочтите строки, замените слова и сохраните текст.|Leia as linhas, substitua palavras e exporte um documento.
recipeDraft|原稿与 AI 改写|Original or AI rewrite|原文と AI リライト|Original o versión de IA|Original ou réécriture IA|Original oder KI-Text|Исходник или текст ИИ|Original ou versão da IA
recipeDraftHint|从原稿开始，切到 B 可运行 DSH 对话模型。|Start with the original. Switch to B to use DSH chat.|まず原文を表示。B に切り替えると DSH チャットを使えます。|Empieza con el original. Elige B para usar el chat de DSH.|Commencez avec l’original. Choisissez B pour utiliser DSH.|Mit dem Original beginnen. B verwendet den DSH-Chat.|Начните с оригинала. Для чата DSH выберите B.|Comece pelo original. Escolha B para usar o chat do DSH.
recipeCompare|裁图与配色|Crop and pick colors|切り抜きと配色|Recorte y colores|Recadrage et couleurs|Zuschnitt und Farben|Обрезка и палитра|Recorte e cores
recipeCompareHint|导入一张图片，裁成方形，滑动对比并提取色号。|Import a photo, crop a square, compare and extract its palette.|画像を正方形に切り抜き、比較して色を抽出します。|Recorta una foto en cuadrado, compara y extrae la paleta.|Recadrez en carré, comparez et extrayez les couleurs.|Bild quadratisch zuschneiden, vergleichen und Farben extrahieren.|Обрежьте фото в квадрат, сравните и извлеките цвета.|Recorte uma foto em quadrado, compare e extraia a paleta.
recipeVideo|三帧分镜拼版|Three-frame storyboard|3 コマの絵コンテ|Guion de tres cuadros|Storyboard en trois images|Storyboard mit drei Bildern|Три кадра в ряд|Storyboard de três quadros
recipeVideoHint|从同一个视频截取第 0、1、2 秒的画面，拼成一排。|Capture frames at 0, 1 and 2 seconds and place them side by side.|動画の 0、1、2 秒の画像を横に並べます。|Une fotogramas de los segundos 0, 1 y 2 en una fila.|Alignez trois images prises à 0, 1 et 2 secondes.|Bilder bei 0, 1 und 2 Sekunden nebeneinander anordnen.|Расположите рядом кадры на 0, 1 и 2 секундах.|Una os quadros de 0, 1 e 2 segundos numa fileira.
sampleRiver|江面|river|川|río|fleuve|Fluss|рекой|rio
sampleLake|湖面|lake|湖|lago|lac|See|озером|lago
sampleDay|清晨，江面上的薄雾慢慢散去。|Morning mist lifts from the river.|朝、川の霧が晴れていく。|Se disipa la niebla sobre el río.|La brume du matin se lève sur le fleuve.|Der Morgennebel über dem Fluss lichtet sich.|Утром туман над рекой рассеивается.|A neblina da manhã se dissipa sobre o rio.
sampleNight|傍晚，江面映出第一盏渔灯。|The first lantern glows on the river at dusk.|夕暮れ、川に最初の漁火が映る。|El primer farol se refleja en el río al atardecer.|Le premier fanal se reflète sur le fleuve.|Die erste Laterne spiegelt sich im Fluss.|Над рекой зажигается первый фонарь.|A primeira lanterna se reflete no rio ao anoitecer.
process|运行|Run|実行|Ejecutar|Exécuter|Starten|Выполнить|Executar
processing|处理中|Processing|処理中|Procesando|En cours|Verarbeitung|Обработка|Processando
processed|处理完成|Processing complete|処理完了|Proceso completado|Traitement terminé|Verarbeitung abgeschlossen|Обработка завершена|Processamento concluído
template|图生视频模板|Image to video|画像から動画へ|Imagen a vídeo|Image en vidéo|Bild zu Video|Из фото в видео|Imagem para vídeo
noTemplate|需要生图模型和支持本地参考图的视频模型|Add an image model and a video model that accepts local images.|画像モデルとローカル画像対応の動画モデルが必要です|Añade modelos de imagen y de vídeo que acepten imágenes locales.|Ajoutez un modèle image et un modèle vidéo acceptant les images locales.|Bildmodell und Videomodell mit lokalen Bildeingaben erforderlich.|Нужны модель изображений и видеомодель с локальными изображениями.|Adicione um modelo de imagem e um de vídeo que aceite imagens locais.
search|搜索节点|Search nodes|ノードを検索|Buscar nodos|Chercher un nœud|Knoten suchen|Поиск узлов|Buscar nós
searchModels|搜索模型或提供商|Search models or providers|モデル・提供元を検索|Buscar modelos o proveedores|Rechercher un modèle ou fournisseur|Modelle oder Anbieter suchen|Поиск модели или провайдера|Buscar modelos ou provedores
nothing|无匹配项|No matches|該当なし|Sin coincidencias|Aucun résultat|Keine Treffer|Нет совпадений|Sem resultados
model|模型|Model|モデル|Modelo|Modèle|Modell|Модель|Modelo
models|刷新模型|Refresh models|モデルを更新|Actualizar modelos|Actualiser les modèles|Modelle aktualisieren|Обновить модели|Atualizar modelos
refreshed|已同步 Anything 模型|Anything models updated|モデルを同期しました|Modelos actualizados|Modèles synchronisés|Modelle aktualisiert|Модели обновлены|Modelos atualizados
prompt|提示词|Prompt|プロンプト|Prompt|Prompt|Prompt|Запрос|Prompt
openPrompt|提示词编辑与预览|Prompt editor and preview|プロンプトの編集とプレビュー|Editar y previsualizar prompt|Édition et aperçu du prompt|Prompt bearbeiten und ansehen|Редактор и просмотр запроса|Editar e visualizar prompt
fullPrompt|应用预设后|With preset applied|適用後のプロンプト|Con el preajuste|Avec le préréglage|Mit Vorlage|С шаблоном|Com predefinição
write|写下提示词…|Write a prompt…|プロンプトを入力…|Escribe un prompt…|Saisissez un prompt…|Prompt eingeben…|Введите запрос…|Escreva um prompt…
linked|已接入上游文字，断开后恢复草稿|Linked text replaces the draft until disconnected.|接続中は入力元を使用。切断すると下書きに戻ります|Desconectar para recuperar el borrador.|Déconnecter pour retrouver le brouillon.|Nach dem Trennen wird der Entwurf wiederhergestellt.|После отключения вернётся черновик.|Desconecte para restaurar o rascunho.
join|文字拼接|Join text|テキスト結合|Unir texto|Assembler du texte|Texte verbinden|Соединить текст|Juntar texto
format|文本模板|Text template|テキストテンプレート|Plantilla de texto|Modèle de texte|Textvorlage|Шаблон текста|Modelo de texto
processors|文本处理|Text tools|テキスト処理|Herramientas de texto|Outils de texte|Textwerkzeuge|Обработка текста|Ferramentas de texto
addPart|增加文字输入|Add text input|入力を追加|Añadir entrada de texto|Ajouter une entrée|Texteingang hinzufügen|Добавить вход|Adicionar entrada de texto
removePart|移除最后一个输入|Remove last input|最後の入力を削除|Quitar última entrada|Retirer la dernière entrée|Letzten Eingang entfernen|Убрать последний вход|Remover última entrada
separator|分隔符|Separator|区切り文字|Separador|Séparateur|Trennzeichen|Разделитель|Separador
direct|直接拼接|No separator|区切りなし|Sin separador|Sans séparateur|Ohne Trennzeichen|Без разделителя|Sem separador
expandFields|更多输入|More inputs|入力を展開|Más entradas|Plus d’entrées|Mehr Eingänge|Все входы|Mais entradas
collapse|收起输入|Collapse|折りたたむ|Contraer|Réduire|Einklappen|Свернуть|Recolher
negative|负面提示词|Negative prompt|ネガティブプロンプト|Prompt negativo|Prompt négatif|Negativer Prompt|Негативный запрос|Prompt negativo
preset|提示词预设|Prompt preset|プリセット|Preajuste|Préréglage|Prompt-Vorlage|Шаблон запроса|Predefinição
none|不使用预设|No preset|プリセットなし|Sin preajuste|Aucun préréglage|Keine Vorlage|Без шаблона|Sem predefinição
fixedPreset|固定预设直接使用全文|A fixed preset supplies the entire prompt.|固定プリセットの全文を使用します|Se usará el texto fijo completo.|Le texte fixe est utilisé en entier.|Feste Vorlage liefert den gesamten Prompt.|Будет использован весь текст шаблона.|O texto fixo será usado por inteiro.
ai|AI 优化|Refine|AI 最適化|Mejorar|Améliorer|Verfeinern|Улучшить|Otimizar
aiTitle|AI 提示词优化|Refine prompt with AI|AI でプロンプトを最適化|Mejorar prompt con IA|Améliorer le prompt par IA|Prompt mit KI verfeinern|Улучшить запрос с ИИ|Otimizar prompt com IA
aiHint|使用 DSH 默认对话模型，只优化本节点的文字|Uses the default DSH chat model for this node’s text only.|DSH の既定モデルでこのノードの文だけを編集します|Usa el modelo de DSH solo para este texto.|Le modèle DSH par défaut modifie seulement ce texte.|Das DSH-Standardmodell bearbeitet nur diesen Text.|Модель DSH изменит только текст этого узла.|O modelo padrão do DSH edita só este texto.
suggestion|优化建议|Suggestion|提案|Sugerencia|Suggestion|Vorschlag|Вариант|Sugestão
apply|采用|Apply|適用|Aplicar|Appliquer|Übernehmen|Применить|Aplicar
cancel|取消|Cancel|キャンセル|Cancelar|Annuler|Abbrechen|Отмена|Cancelar
close|关闭|Close|閉じる|Cerrar|Fermer|Schließen|Закрыть|Fechar
settings|节点参数|Node settings|ノード設定|Ajustes del nodo|Paramètres du nœud|Knoteneinstellungen|Настройки узла|Parâmetros do nó
defaults|沿用 Anything 设置|Use Anything settings|Anything 設定を使用|Usar ajustes de Anything|Réglages d’Anything|Anything-Einstellungen|Настройки Anything|Ajustes do Anything
quality|质量|Quality|品質|Calidad|Qualité|Qualität|Качество|Qualidade
size|尺寸|Size|サイズ|Tamaño|Dimensions|Größe|Размер|Tamanho
mode|参考图用途|Image role|画像の用途|Función de imagen|Rôle de l’image|Bildfunktion|Роль изображения|Função da imagem
first_frame|首帧|First frame|先頭フレーム|Primer fotograma|Première image|Erstes Bild|Первый кадр|Primeiro quadro
first_last_frames|首尾帧|First and last frames|先頭と最終フレーム|Primer y último fotograma|Première et dernière images|Erstes und letztes Bild|Первый и последний кадры|Quadros inicial e final
reference|主体或风格参考|Subject or style|被写体・スタイル|Sujeto o estilo|Sujet ou style|Motiv oder Stil|Объект или стиль|Assunto ou estilo
order|参考顺序|Reference order|参照の順序|Orden de referencias|Ordre des références|Referenzfolge|Порядок материалов|Ordem de referências
earlier|前移|Move earlier|前へ|Adelantar|Avancer|Nach vorn|Раньше|Antecipar
later|后移|Move later|後ろへ|Retrasar|Reculer|Nach hinten|Позже|Adiar
upload|导入素材|Import media|素材を読み込む|Importar medios|Importer un média|Medien importieren|Добавить файл|Importar mídia
choose|选择文件|Choose file|ファイルを選択|Elegir archivo|Choisir un fichier|Datei wählen|Выбрать файл|Escolher arquivo
replace|更换素材|Replace file|素材を変更|Cambiar archivo|Changer de fichier|Datei ersetzen|Заменить файл|Trocar arquivo
url|粘贴素材链接|Paste a media URL|素材の URL を貼り付け|Pegar enlace|Coller une URL|Medien-URL einfügen|Вставьте ссылку|Colar URL
download|下载|Download|ダウンロード|Descargar|Télécharger|Herunterladen|Скачать|Baixar
preview|预览|Preview|プレビュー|Vista previa|Aperçu|Vorschau|Просмотр|Prévia
history|历史结果|Output history|出力履歴|Historial|Historique|Ergebnisse|История|Histórico
useResult|设为输出|Set as output|出力に設定|Usar como salida|Utiliser comme sortie|Als Ausgabe nutzen|На выход|Usar como saída
dirty|待更新|Out of date|要更新|Sin actualizar|À actualiser|Veraltet|Устарело|Desatualizado
run|生成|Generate|生成|Generar|Générer|Erzeugen|Создать|Gerar
runAll|运行全部|Run all|すべて実行|Ejecutar todo|Tout lancer|Alle starten|Запустить всё|Executar tudo
runSelected|运行选中|Run selection|選択を実行|Ejecutar selección|Lancer la sélection|Auswahl starten|Запустить выделенные|Executar seleção
runCount|将依次提交以下生成任务，可能产生费用|These requests will run in order and may incur charges.|次の生成を順に実行します。料金がかかる場合があります|Se ejecutarán en orden y pueden generar cargos.|Ces générations seront lancées dans l’ordre et peuvent être facturées.|Diese Aufträge laufen nacheinander und können Kosten verursachen.|Задания будут выполнены по очереди. Возможна оплата.|As tarefas serão enviadas em ordem e poderão ter custos.
running|生成中|Generating|生成中|Generando|Génération|Läuft|Создание|Gerando
queued|排队中|Queued|待機中|En cola|En attente|Wartend|В очереди|Na fila
stop|停止|Stop|停止|Detener|Arrêter|Anhalten|Остановить|Parar
stopping|正在停止|Stopping|停止中|Deteniendo|Arrêt en cours|Wird gestoppt|Остановка|Parando
complete|生成完成|Generation complete|生成完了|Generación terminada|Génération terminée|Fertig|Готово|Geração concluída
cancelled|已停止，服务商可能仍在处理|Stopped. The provider may still be processing.|停止しました。提供元で処理中の可能性があります|Se detuvo. El proveedor puede seguir procesando.|Arrêté. Le fournisseur traite peut-être encore la demande.|Gestoppt. Der Anbieter arbeitet eventuell noch.|Остановлено. Провайдер ещё может выполнять запрос.|Parado. O provedor pode continuar processando.
select|选择|Select|選択|Seleccionar|Sélection|Auswahl|Выделение|Selecionar
pan|平移|Pan|移動|Desplazar|Déplacer|Verschieben|Перемещение|Mover
zoomIn|放大|Zoom in|拡大|Acercar|Agrandir|Vergrößern|Приблизить|Ampliar
zoomOut|缩小|Zoom out|縮小|Alejar|Réduire|Verkleinern|Отдалить|Reduzir
reset|重置缩放|Reset zoom|ズームをリセット|Restablecer zoom|Réinitialiser le zoom|Zoom zurücksetzen|Сбросить масштаб|Redefinir zoom
fit|适应画布|Fit view|全体を表示|Ajustar vista|Tout afficher|Alles einpassen|Показать всё|Ajustar tela
focus|聚焦选中|Focus selection|選択に合わせる|Centrar selección|Cadrer la sélection|Auswahl fokussieren|К выделению|Focar seleção
arrange|自动排列|Auto layout|自動配置|Ordenar|Réorganiser|Anordnen|Упорядочить|Organizar
map|小地图|Minimap|ミニマップ|Minimapa|Minicarte|Minikarte|Мини-карта|Minimapa
expand|展开画布|Expand canvas|拡大表示|Ampliar lienzo|Agrandir|Maximieren|Развернуть|Expandir
shrink|退出全屏|Exit full screen|全画面を終了|Salir de pantalla completa|Quitter le plein écran|Vollbild beenden|Свернуть|Sair da tela cheia
undo|撤销|Undo|元に戻す|Deshacer|Annuler|Rückgängig|Отменить|Desfazer
redo|重做|Redo|やり直す|Rehacer|Rétablir|Wiederholen|Повторить|Refazer
more|更多操作|More actions|その他|Más acciones|Autres actions|Mehr Aktionen|Ещё|Mais ações
rename|重命名|Rename|名前を変更|Renombrar|Renommer|Umbenennen|Переименовать|Renomear
copy|复制|Copy|コピー|Copiar|Copier|Kopieren|Копировать|Copiar
paste|粘贴|Paste|貼り付け|Pegar|Coller|Einfügen|Вставить|Colar
cut|剪切|Cut|切り取り|Cortar|Couper|Ausschneiden|Вырезать|Recortar
duplicate|创建副本|Duplicate|複製|Duplicar|Dupliquer|Duplizieren|Дублировать|Duplicar
delete|删除|Delete|削除|Eliminar|Supprimer|Löschen|Удалить|Excluir
unlink|断开连接|Disconnect|接続を解除|Desconectar|Déconnecter|Trennen|Отключить|Desconectar
selectAll|全选|Select all|すべて選択|Seleccionar todo|Tout sélectionner|Alle auswählen|Выделить всё|Selecionar tudo
save|保存画布|Save canvas|保存|Guardar|Enregistrer|Speichern|Сохранить|Salvar
saved|已保存|Saved|保存済み|Guardado|Enregistré|Gespeichert|Сохранено|Salvo
saving|保存中|Saving|保存中|Guardando|Enregistrement|Speichert|Сохранение|Salvando
export|导出工作流|Export workflow|ワークフローを書き出す|Exportar flujo|Exporter le flux|Ablauf exportieren|Экспорт схемы|Exportar fluxo
import|导入工作流|Import workflow|ワークフローを読み込む|Importar flujo|Importer le flux|Ablauf importieren|Импорт схемы|Importar fluxo
importHint|替换当前画布？可以撤销。素材文件仅在原会话可用。|Replace the canvas? This can be undone. Files stay in the original session.|置き換えますか？元に戻せます。素材は元のセッションのみで使えます。|¿Reemplazar? Se puede deshacer. Los archivos quedan en la sesión original.|Remplacer le canevas ? Action réversible. Les fichiers restent dans la session initiale.|Ersetzen? Rückgängig möglich. Dateien bleiben in der ursprünglichen Sitzung.|Заменить холст? Действие обратимо. Файлы остаются в исходном сеансе.|Substituir? É possível desfazer. Os arquivos ficam na sessão original.
exportHint|工作流包含提示词和链接，不含媒体文件|Includes prompts and URLs. Media files stay in this session.|プロンプトと URL のみ。素材はセッションに残ります。|Incluye prompts y enlaces. No incluye archivos.|Inclut les prompts et liens, sans fichiers.|Mit Prompts und Links, ohne Mediendateien.|С запросами и ссылками, без файлов.|Inclui prompts e links, sem arquivos.
shortcuts|快捷键与操作|Keyboard & mouse|ショートカットと操作|Teclado y ratón|Clavier et souris|Tastatur und Maus|Клавиши и мышь|Teclado e mouse
zoom|以光标为中心缩放|Zoom at cursor|カーソル位置で拡大縮小|Zoom en el cursor|Zoom sur le pointeur|Am Zeiger zoomen|Масштаб у курсора|Zoom no cursor
wheel|滚轮|Wheel|ホイール|Rueda|Molette|Mausrad|Колесо|Roda
drag|拖动|Drag|ドラッグ|Arrastrar|Glisser|Ziehen|Тянуть|Arrastar
marquee|框选节点|Box select|範囲選択|Seleccionar área|Sélection par zone|Rahmenauswahl|Рамка выделения|Selecionar área
multi|多选|Multi-select|複数選択|Selección múltiple|Sélection multiple|Mehrfachauswahl|Множественный выбор|Seleção múltipla
click|单击|Click|クリック|Clic|Clic|Klick|Щелчок|Clique
linkHint|连接高亮端口，或拖到空白处添加节点|Connect a highlighted port or drop on empty space to add a node|強調された端子につなぐか、空白にドロップして追加|Conecta un puerto resaltado o suelta en un espacio vacío para añadir|Relier un port en surbrillance ou déposer dans le vide pour ajouter|Hervorgehobenen Anschluss verbinden oder im freien Bereich ablegen|Соедините с выделенным портом или отпустите на свободном месте|Conecte a uma porta destacada ou solte no espaço vazio para adicionar
redHint|红色虚线表示输入失效，切回兼容的模型即可恢复|Red dashed links are inactive. Choose a compatible model to restore them.|赤い破線は無効です。対応モデルで復元できます。|Los enlaces rojos se reactivan al elegir un modelo compatible.|Un modèle compatible réactive les liens rouges en pointillés.|Rote gestrichelte Verbindungen werden mit passendem Modell wieder aktiv.|Красный пунктир неактивен. Выберите совместимую модель.|Linhas vermelhas voltam a funcionar com um modelo compatível.
loading|正在加载画布…|Loading canvas…|読み込み中…|Cargando…|Chargement…|Wird geladen…|Загрузка…|Carregando…
missing|需要安装前置插件 dsh-mo-anything|Install the dsh-mo-anything plugin|dsh-mo-anything が必要です|Instala dsh-mo-anything|Installez dsh-mo-anything|dsh-mo-anything installieren|Установите dsh-mo-anything|Instale dsh-mo-anything
upgrade|请将 dsh-mo-anything 更新至 0.5.0 或更高版本|Update dsh-mo-anything to 0.5.0 or later|dsh-mo-anything を 0.5.0 以降に更新してください|Actualiza dsh-mo-anything a 0.5.0 o posterior|Mettez à jour dsh-mo-anything vers 0.5.0 ou plus|dsh-mo-anything auf 0.5.0 oder neuer aktualisieren|Обновите dsh-mo-anything до 0.5.0 или новее|Atualize dsh-mo-anything para 0.5.0 ou superior
missingHint|在同一 DSH 配置中启用 Anything，再到设置中添加多媒体模型。|Enable Anything in the same DSH profile, then add a media model in Settings.|同じ DSH プロファイルで Anything を有効にし、設定でモデルを追加します。|Activa Anything en el mismo perfil y añade un modelo en Ajustes.|Activez Anything dans le même profil DSH et ajoutez un modèle dans Réglages.|Anything im selben DSH-Profil aktivieren und ein Medienmodell hinzufügen.|Включите Anything в этом профиле DSH и добавьте модель в настройках.|Ative Anything no mesmo perfil DSH e adicione um modelo em Configurações.
noModels|请先在 Anything 中配置多媒体模型|Configure media models in Anything|Anything でメディアモデルを設定してください|Configura modelos en Anything|Configurez des modèles dans Anything|Medienmodelle in Anything einrichten|Настройте модели в Anything|Configure modelos no Anything
retry|重新检查|Check again|再確認|Volver a comprobar|Vérifier à nouveau|Erneut prüfen|Проверить снова|Verificar novamente
modelMissing|请选择可用的模型|Select an available model|利用可能なモデルを選択|Elige un modelo disponible|Choisissez un modèle disponible|Verfügbares Modell wählen|Выберите доступную модель|Escolha um modelo disponível
presetMissing|预设已移除，请重新选择|Preset removed. Choose another.|プリセットを選び直してください|Elige otro preajuste.|Choisissez un autre préréglage.|Andere Vorlage wählen.|Выберите другой шаблон.|Escolha outra predefinição.
unsupported|当前设置未开放该输入|This input is disabled in the current settings.|現在の設定ではこの入力は無効です|Entrada desactivada en los ajustes.|Entrée désactivée dans les réglages.|Eingang derzeit deaktiviert.|Этот вход отключён в настройках.|Entrada desativada nos ajustes.
wrongType|请连接相同类型的输入与输出|Connect matching input and output types.|同じ種類の端子を接続してください|Conecta tipos iguales.|Reliez des types identiques.|Gleiche Typen verbinden.|Соедините одинаковые типы.|Conecte tipos iguais.
duplicateLink|此连接已存在|Already connected.|接続済みです|Ya conectado.|Déjà connecté.|Bereits verbunden.|Уже подключено.|Já conectado.
cycle|连接会形成循环|This would create a loop.|循環接続はできません|Esto crearía un ciclo.|Cela créerait une boucle.|Verbindung würde Kreis bilden.|Связь создаёт цикл.|Isso criaria um ciclo.
badCount|参考数量不符合模型要求|Check the required reference count.|参照素材の数を確認してください|Revisa el número de referencias.|Vérifiez le nombre de références.|Anzahl der Referenzen prüfen.|Проверьте число материалов.|Verifique a quantidade de referências.
badMode|参考图用途与模型或视频输入不兼容|Incompatible image role or video input.|画像の用途と動画入力が合いません|Función de imagen incompatible.|Rôle d’image incompatible.|Unpassende Bildfunktion.|Несовместимая роль изображения.|Função de imagem incompatível.
badOption|请检查节点参数|Check node settings.|ノード設定を確認してください|Revisa los ajustes.|Vérifiez les paramètres.|Knoteneinstellungen prüfen.|Проверьте параметры.|Verifique os parâmetros.
referenceRequired|模型需要参考素材|This model requires a reference.|参照素材が必要です|Se necesita una referencia.|Référence nécessaire.|Referenz erforderlich.|Нужен исходный материал.|É preciso uma referência.
urlOnly|此输入仅接受链接|This input requires a URL.|URL のみ対応します|Se requiere una URL.|URL nécessaire.|URL erforderlich.|Нужна ссылка.|É necessário um link.
badUrl|素材链接无效或不受支持|Invalid or unsupported URL.|URL が無効または非対応です|URL no válida.|URL incompatible ou invalide.|Ungültige oder nicht unterstützte URL.|Неподдерживаемая ссылка.|Link inválido ou incompatível.
emptyPrompt|请填写提示词|Enter a prompt.|プロンプトを入力してください|Escribe un prompt.|Ajoutez un prompt.|Prompt eingeben.|Введите запрос.|Escreva um prompt.
emptySource|请补充上游素材或文字|Complete the connected source.|入力素材またはテキストを追加してください|Completa el recurso de entrada.|Complétez la source reliée.|Quelle vervollständigen.|Заполните входной узел.|Preencha a fonte conectada.
badReference|素材格式不受支持|Unsupported media format.|未対応の素材形式です|Formato no compatible.|Format incompatible.|Format nicht unterstützt.|Формат не поддерживается.|Formato incompatível.
badGraph|工作流格式错误或包含循环|Invalid workflow or cyclic links.|ワークフローが無効または循環しています|Flujo no válido o cíclico.|Flux incorrect ou cyclique.|Ungültiger Ablauf oder Kreis.|Ошибка схемы или цикл.|Fluxo inválido ou cíclico.
tooLarge|文件、文字或画布超出大小限制|File, text or canvas exceeds the limit.|サイズ制限を超えています|Se superó el límite de tamaño.|Taille limite dépassée.|Größenlimit überschritten.|Превышен лимит размера.|Limite de tamanho excedido.
noSession|请先打开对话|Open a conversation first.|会話を開いてください|Abre una conversación.|Ouvrez une conversation.|Unterhaltung öffnen.|Откройте диалог.|Abra uma conversa.
noAI|请在 DSH 中配置默认对话模型|Set a default chat model in DSH.|DSH で既定の会話モデルを設定してください|Configura un modelo de chat en DSH.|Définissez un modèle de chat DSH.|Standard-Chatmodell in DSH einrichten.|Настройте модель чата DSH.|Defina um modelo de conversa no DSH.
aiFailed|优化未完成，原文已保留|Refinement failed. Original kept.|最適化できません。原文を保持しました|No se pudo mejorar. Se conservó el original.|Échec. Texte original conservé.|Optimierung fehlgeschlagen. Original bleibt.|Ошибка улучшения. Исходный текст сохранён.|Falha na otimização. Original preservado.
fileMissing|素材已丢失，请重新导入或生成|File missing. Import or generate it again.|素材がありません。再読み込みまたは再生成してください|Falta el archivo. Vuelve a importarlo o generarlo.|Fichier absent. Importez-le ou régénérez-le.|Datei fehlt. Erneut importieren oder erzeugen.|Файл не найден. Загрузите или создайте заново.|Arquivo ausente. Importe ou gere novamente.
forbidden|需要 DSH 所有者权限|DSH owner access required.|DSH 所有者の権限が必要です|Se requiere acceso de propietario.|Accès propriétaire requis.|DSH-Inhaberzugriff erforderlich.|Нужны права владельца DSH.|É preciso acesso de proprietário.
conflict|其他窗口已保存新版本。请先导出本地工作流再重新加载。|Another window saved changes. Export a copy before reloading.|別の画面で保存済みです。書き出してから再読み込みしてください。|Otra ventana guardó cambios. Exporta antes de recargar.|Modifié ailleurs. Exportez avant de recharger.|Anderes Fenster hat gespeichert. Vor dem Neuladen exportieren.|Изменено в другом окне. Экспортируйте перед обновлением.|Outra janela salvou. Exporte antes de recarregar.
reload|重新加载|Reload|再読み込み|Recargar|Recharger|Neu laden|Перезагрузить|Recarregar
loadFailed|无法读取画布|Cannot load canvas.|読み込みに失敗しました|No se pudo cargar.|Chargement impossible.|Laden fehlgeschlagen.|Не удалось загрузить.|Falha ao carregar.
saveFailed|保存失败，点击重试|Save failed. Click to retry.|保存失敗。クリックして再試行|Error al guardar. Reintentar.|Échec d’enregistrement. Réessayer.|Speichern fehlgeschlagen. Erneut versuchen.|Не сохранено. Нажмите для повтора.|Falha ao salvar. Tentar novamente.
requestFailed|无法连接画布服务，请检查 DSH|Check the connection to DSH.|DSH への接続を確認してください|Revisa la conexión a DSH.|Vérifiez la connexion DSH.|DSH-Verbindung prüfen.|Проверьте соединение с DSH.|Verifique a conexão ao DSH.
busy|任务较多，请稍后再试|Too many jobs. Try later.|処理中です。後でお試しください|Demasiadas tareas. Inténtalo más tarde.|Trop de tâches. Réessayez plus tard.|Zu viele Aufträge. Später versuchen.|Слишком много заданий. Повторите позже.|Muitas tarefas. Tente mais tarde.
jobMissing|找不到任务，请先核对服务商记录|Job not found. Check the provider before retrying.|ジョブが見つかりません。提供元の履歴を確認してください|Tarea ausente. Revisa el proveedor.|Tâche absente. Vérifiez chez le fournisseur.|Auftrag fehlt. Anbieter prüfen.|Задача не найдена. Проверьте провайдера.|Tarefa ausente. Verifique o provedor.
generateFailed|生成失败，请检查模型设置和凭据|Generation failed. Check model settings and credentials.|生成失敗。モデル設定と認証情報を確認してください|Error al generar. Revisa el modelo y las credenciales.|Échec de génération. Vérifiez le modèle et les identifiants.|Erzeugung fehlgeschlagen. Modell und Zugangsdaten prüfen.|Ошибка генерации. Проверьте настройки и ключи.|Falha ao gerar. Verifique o modelo e as credenciais.
uncertain|提交状态未确认，请先到服务商核对，避免重复计费|Status unknown. Check the provider before retrying to avoid duplicate charges.|状態不明。二重課金を防ぐため提供元を確認してください|Estado incierto. Consulta al proveedor antes de repetir.|État inconnu. Vérifiez avant de relancer pour éviter une double facturation.|Status unklar. Vor erneutem Start Anbieter prüfen.|Статус неизвестен. Перед повтором проверьте провайдера.|Estado incerto. Verifique o provedor antes de repetir.
toolbar|画布工具栏|Canvas tools|キャンバスツール|Herramientas|Outils du canevas|Werkzeuge|Инструменты|Ferramentas
limit|数量上限|Maximum inputs|入力上限|Máximo|Maximum|Maximum|Максимум|Máximo
required|需要|Required|必要|Obligatorio|Requis|Erforderlich|Требуется|Obrigatório
drop|松开以添加素材|Drop to add media|ドロップして素材を追加|Soltar para añadir|Déposer pour ajouter|Zum Hinzufügen ablegen|Отпустите для добавления|Solte para adicionar
recovered|已找回生成结果，后续节点可手动运行|Result restored. Run downstream nodes when ready.|結果を復元しました。後続ノードは手動で実行できます|Resultado recuperado. Ejecuta los siguientes nodos cuando quieras.|Résultat récupéré. Les nœuds suivants peuvent être lancés.|Ergebnis wiederhergestellt. Folgeknoten bei Bedarf starten.|Результат восстановлен. Следующие узлы можно запустить вручную.|Resultado recuperado. Execute os próximos nós quando quiser.
jobChanged|画布已更改，未覆盖当前结果。请先核对服务商记录|The canvas changed. Current results kept. Check the provider before retrying.|キャンバス変更のため上書きしません。再実行前に提供元を確認してください|El lienzo cambió. Resultados conservados. Comprueba el proveedor antes de repetir.|Canevas modifié. Résultats conservés. Vérifiez auprès du fournisseur avant de relancer.|Leinwand geändert. Ergebnisse behalten. Vor erneutem Start Anbieter prüfen.|Холст изменён. Результаты сохранены. Перед повтором проверьте статус у провайдера.|Tela alterada. Resultados mantidos. Confira o provedor antes de repetir.
connect|连接|Connect|接続|Conectar|Relier|Verbinden|Соединить|Conectar
clear|清空画布|Clear canvas|すべて消去|Vaciar lienzo|Effacer le canevas|Leinwand leeren|Очистить холст|Limpar tela
clearHint|移除所有节点和连线？可通过撤销恢复。|Remove all nodes and links? This can be undone.|すべてのノードと接続を削除しますか？元に戻せます。|¿Quitar todos los nodos y enlaces? Se puede deshacer.|Supprimer tous les nœuds et liens ? Action réversible.|Alle Knoten und Verbindungen entfernen? Rückgängig möglich.|Удалить все узлы и связи? Можно отменить.|Remover todos os nós e conexões? É possível desfazer.`;
var messages = Object.fromEntries(LANGUAGES.map((lang) => [lang, {}]));
for (const row of rows.split("\n")) {
  const [key, ...translations] = row.split("|");
  if (translations.length !== LANGUAGES.length || translations.some((value) => !value.trim()) || Object.hasOwn(messages.en, key)) {
    throw new Error("Invalid translation: " + key);
  }
  LANGUAGES.forEach((lang, i) => {
    messages[lang][key] = translations[i];
  });
}

// src/style.css
var style_default = '/* A narrow page scrolls the board and the floating composer together.\n   Only the active conversation gets a minimum width, never the DSH shell. */\n[data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page {\n  --mi-min-page:480px; min-width:0; min-height:0; overflow-x:auto!important; overflow-y:hidden!important;\n  scrollbar-width:auto!important; scrollbar-color:auto!important; overscroll-behavior-x:contain;\n}\n/* Explicit scrollbar styling also keeps the horizontal rail discoverable\n   when DSH uses overlay scrollbars on other parts of the application. */\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar:horizontal {\n  display:block!important; height:12px!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-track:horizontal {\n  background:var(--dsw-alias-bg-module-platform,#22242a);\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal {\n  border-radius:10px!important; border:2px solid transparent!important;\n  background:var(--dsw-alias-label-tertiary,#848a99) padding-box!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal:hover {\n  background:var(--dsw-alias-label-secondary,#a5a9b5) padding-box!important;\n}\n[data-slot="conversation.view"]:has(> .mi-root), .mi-page { display:flex; flex:1 1 auto }\n[data-mi-workspace], [data-slot="conversation.view"]:has(> .mi-root) > .mi-root, .mi-page > .mi-root {\n  min-width:var(--mi-min-page,480px)!important;\n}\n.mi-page { position:fixed; inset:0; z-index:2147483000 }\n.mi-root {\n  --bg:#f5f7fa; --card:#fff; --base:#fff; --surface:#f3f5f8; --inside:#f7f9fb; --ghost:#e8edf4;\n  --ink:#1b2333; --muted:#5e6a7c; --light:#748096; --edge:#d8dee8; --line:#e6eaf0; --dot:#d6dce5;\n  --primary:#346be3; --accent:#2f67e2; --press:#e7efff; --danger:#cf3040; --good:#23a77f;\n  --number:#007b97; --boolean:#c03a76; --enum:#ae5415;\n  --text:#148565; --image:#3975dd; --video:#895ed5; --audio:#bd7413; --node-shadow:0 4px 12px #1523440b,0 1px 2px #15234408;\n  --float-shadow:0 5px 18px #15234411,0 1px 3px #15234409; --popup-shadow:0 14px 48px #10234426,0 2px 6px #10234412;\n  color-scheme:light;\n  font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;\n  color:var(--ink); background:var(--bg); display:flex; position:relative; flex:1 1 auto; flex-direction:column;\n  min-width:0; width:100%; height:100%; min-height:340px; overflow:hidden; isolation:isolate;\n  container-type:inline-size; text-align:left; user-select:none; -webkit-app-region:no-drag;\n}\n.mi-root[data-theme=dark] {\n  --bg:#151619; --card:#24262b; --base:#1d1f23; --surface:#303238; --inside:#1b1d21; --ghost:#383b42;\n  --ink:#eef0f5; --muted:#b0b6c2; --light:#9098a7; --edge:#3b3e46; --line:#33363d; --dot:#32353c;\n  --primary:#77a6ff; --accent:#426fdb; --press:#273a5b; --danger:#ff6575; --good:#56d1a4;\n  --number:#47d5fa; --boolean:#ff86ba; --enum:#ff9657;\n  --text:#50d4ad; --image:#7faaff; --video:#b193fa; --audio:#f0bc63;\n  --node-shadow:0 5px 14px #0002,0 1px 3px #0002; --float-shadow:0 6px 20px #0003,0 2px 4px #0002;\n  --popup-shadow:0 16px 54px #0007,0 3px 12px #0003; color-scheme:dark;\n}\n.mi-root [data-kind=number] { --type:var(--number) }\n.mi-root [data-kind=boolean] { --type:var(--boolean) }\n.mi-root [data-kind=enum] { --type:var(--enum) }\n.mi-root [data-kind=text] { --type:var(--text) }\n.mi-root [data-kind=image] { --type:var(--image) }\n.mi-root [data-kind=audio] { --type:var(--audio) }\n.mi-root [data-kind=video] { --type:var(--video) }\n.mi-root *, .mi-root *::before, .mi-root *::after { box-sizing:border-box }\n.mi-root :is(button,textarea,input,select) { margin:0; font:inherit; color:inherit; background:none; padding:0; outline:none; border:0; box-shadow:none; min-width:0; text-transform:none; letter-spacing:normal }\n.mi-root :is(button,select,a) { cursor:pointer; touch-action:manipulation }\n.mi-root button:disabled { opacity:.43; cursor:not-allowed }\n.mi-root :is(button,a):focus-visible { outline:2px solid var(--primary); outline-offset:1px }\n.mi-root :is(textarea,input) { user-select:text; cursor:text; caret-color:var(--primary) }\n.mi-root :is(p,h4,ol) { margin:0 }\n.mi-root .mi-icon { flex:none; display:block; pointer-events:none; max-width:none }\n.mi-root .mi-btn {\n  height:30px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center;\n  color:var(--muted); gap:6px; padding:0 10px; white-space:nowrap; text-decoration:none; flex:none; font-size:12px;\n  font-weight:500; transition:background .12s,color .12s,box-shadow .12s;\n}\n.mi-root .mi-square { width:30px; padding:0 }\n.mi-root .mi-btn:not(:disabled):hover { background:var(--ghost); color:var(--ink) }\n.mi-root .mi-btn:not(:disabled):active { box-shadow:inset 0 0 0 18px #0001 }\n.mi-root .mi-btn[aria-pressed=true] { color:var(--primary); background:var(--press) }\n.mi-root .mi-primary { background:var(--accent); color:white; padding-inline:13px; box-shadow:inset 0 1px 0 #fff2 }\n.mi-root .mi-btn.mi-primary:not(:disabled):hover { background:color-mix(in srgb,var(--accent) 90%,white); color:white }\n.mi-root .mi-stop, .mi-root .mi-problem { color:var(--danger) }\n.mi-root .mi-stop { background:color-mix(in srgb,var(--danger) 10%,transparent) }\n.mi-root .mi-group { display:flex; gap:3px; align-items:center; flex:none }\n.mi-root .mi-divider { height:15px; width:1px; margin:0 5px; background:var(--edge) }\n.mi-root hr { margin:4px 2px; height:1px; width:calc(100% - 4px); border:0; flex:none; background:var(--line) }\n.mi-page .mi-root.mi-expanded { min-height:0; height:100% }\n.mi-root .mi-toolbar {\n  min-height:48px; padding:0 12px; background:var(--base); border-bottom:1px solid var(--line); display:flex;\n  align-items:center; justify-content:space-between; gap:8px; position:relative; z-index:3;\n}\n.mi-root .mi-toolbar .mi-brand { color:var(--primary); margin:0 5px }\n.mi-root .mi-save { margin-left:4px; display:flex; align-items:center; gap:6px; font-size:11px; color:var(--light); max-width:135px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-save i { width:6px; height:6px; background:var(--good); border-radius:50%; flex:none }\n.mi-root .mi-save.saving i { background:var(--audio) }\n.mi-root .mi-save:is(.saveFailed,.conflict) { font-size:12px; color:var(--danger) }\n.mi-root .mi-save:is(.saveFailed,.conflict) i { background:currentColor }\n.mi-root .mi-actions { gap:5px }\n.mi-root .mi-actions .mi-primary { margin-right:4px }\n.mi-root .mi-content-area { flex:1; position:relative; min-height:0; overflow:hidden; container-type:size }\n.mi-root .mi-stage, .mi-root .mi-gate {\n  position:absolute; inset:0; overflow:hidden; touch-action:none; outline:none; overscroll-behavior:none;\n}\n.mi-root .mi-world { position:absolute; left:0; top:0; width:0; height:0; overflow:visible; transform-origin:0 0; will-change:transform }\n.mi-root .mi-stage.mi-hand, .mi-root .mi-hand .mi-node { cursor:grab }\n.mi-root .mi-stage.mi-panning, .mi-root .mi-panning * { cursor:grabbing!important }\n.mi-root .mi-stage.mi-linking { cursor:crosshair }\n.mi-root .mi-box { position:absolute; pointer-events:none; border:1px solid var(--primary); background:color-mix(in srgb,var(--primary) 12%,transparent); border-radius:3px }\n.mi-root .mi-drop { position:absolute; inset:10px; border-radius:12px; display:grid; place-content:center; pointer-events:none; background:color-mix(in srgb,var(--press) 90%,transparent); color:var(--primary); border:2px dashed var(--primary); z-index:8 }\n.mi-root .mi-float { position:absolute; background:var(--card); border:1px solid var(--edge); border-radius:12px; box-shadow:var(--float-shadow); z-index:2 }\n.mi-root .mi-palette { display:flex; gap:3px; align-items:center; flex-direction:column; top:calc(50% - 16px); transform:translateY(-50%); padding:5px; left:14px }\n.mi-root .mi-palette .mi-square { width:34px; height:34px; color:var(--type,var(--muted)); border-radius:8px }\n.mi-root .mi-palette .mi-square[data-kind]:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 13%,transparent) }\n.mi-root .mi-palette .mi-add { background:var(--press); color:var(--primary) }\n.mi-root .mi-zoom { left:14px; bottom:14px; padding:4px; display:flex; gap:1px; align-items:center; border-radius:10px }\n.mi-root .mi-zoom .mi-btn { height:26px }\n.mi-root .mi-zoom .mi-percent { font-size:12px; font-variant-numeric:tabular-nums; min-width:50px; color:var(--ink); padding:0 5px }\n.mi-root .mi-minimap { right:14px; bottom:14px; width:146px; height:auto; cursor:crosshair; touch-action:none; opacity:.9 }\n.mi-root .mi-tip, .mi-root .mi-toast { padding:9px 14px; border-radius:20px; max-width:90%; left:50%; transform:translateX(-50%); font-size:12px; pointer-events:none; text-align:center; z-index:5; display:flex; align-items:center; gap:7px }\n.mi-root .mi-tip { bottom:62px; color:var(--muted) }\n.mi-root .mi-toast { top:14px }\n.mi-root .mi-welcome, .mi-root .mi-gate-message {\n  position:absolute; display:flex; flex-direction:column; align-items:center; gap:9px; width:min(440px,78%); text-align:center;\n  left:50%; top:48%; transform:translate(-50%,-50%); pointer-events:none;\n}\n.mi-root .mi-welcome::before, .mi-root .mi-gate-message::before { content:""; position:absolute; inset:-36px; z-index:-1; background:radial-gradient(ellipse closest-side,var(--bg) 48%,transparent) }\n.mi-root .mi-art { width:226px; max-width:78%; height:auto; margin-bottom:7px }\n.mi-root .mi-welcome strong, .mi-root .mi-gate-message strong { font-size:19px; line-height:1.4; letter-spacing:.1px; font-weight:600 }\n.mi-root .mi-welcome p, .mi-root .mi-gate p { font-size:13px; color:var(--muted); line-height:1.65 }\n.mi-root .mi-welcome .mi-group { gap:10px; margin-top:11px; justify-content:center; flex-wrap:wrap }\n.mi-root .mi-welcome .mi-btn, .mi-root .mi-gate .mi-btn { height:34px; pointer-events:auto; font-size:13px; padding-inline:14px; border-radius:8px }\n.mi-root .mi-welcome .mi-btn:not(.mi-primary), .mi-root .mi-gate .mi-btn { border:1px solid var(--edge); background:var(--card); color:var(--ink) }\n.mi-root .mi-gate { filter:grayscale(1); background-color:color-mix(in srgb,var(--bg) 92%,#888); }\n.mi-root .mi-gate-message { top:50%; max-width:90%; pointer-events:auto; gap:14px; }\n.mi-root .mi-gate-message strong { font-size:17px }\n.mi-root .mi-ghost { position:absolute; inset:0; opacity:.10; display:grid; place-items:center; pointer-events:none }\n.mi-root .mi-ghost .mi-art { width:460px; transform:scale(1.9); filter:blur(2px) }\n\n/* Nodes and wires use one common world transform and the same typed color tokens. */\n.mi-root .mi-wires { position:absolute; top:0; left:0; overflow:visible; pointer-events:none; fill:none }\n.mi-root .mi-wire { color:var(--type); pointer-events:stroke; cursor:pointer }\n.mi-root .mi-wire.is-broken { color:var(--danger) }\n.mi-root .mi-wire-main, .mi-root .mi-wire-draft { stroke:currentColor; stroke-width:2.4; stroke-linecap:round; fill:none; vector-effect:non-scaling-stroke; pointer-events:none }\n.mi-root .mi-wire-draft { stroke:var(--type); stroke-dasharray:5 5 }\n.mi-root .mi-wire-hit { stroke:transparent; stroke-width:16; vector-effect:non-scaling-stroke }\n.mi-root .mi-wire.is-broken .mi-wire-main { stroke-width:2.6; stroke-dasharray:6 5 }\n.mi-root .mi-wire:is(.is-selected,:hover) .mi-wire-main { stroke-width:3.4; filter:drop-shadow(0 0 4px currentColor) }\n.mi-root .mi-wire-point { opacity:0; pointer-events:all }\n.mi-root .mi-wire:is(.is-selected,.is-broken,:hover) .mi-wire-point { opacity:1 }\n.mi-root .mi-wire-point circle { stroke:currentColor; fill:var(--card); stroke-width:1.6 }\n.mi-root .mi-wire-point path { stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.8 }\n.mi-root .mi-node {\n  position:absolute; left:0; top:0; background:var(--card); border:1px solid var(--edge); border-radius:15px;\n  box-shadow:var(--node-shadow); z-index:1; cursor:default; color:var(--ink); font-size:13px; text-align:left;\n}\n.mi-root .mi-node.is-selected {\n  border-color:var(--type); z-index:2; box-shadow:0 0 0 2px color-mix(in srgb,var(--type) 20%,transparent), var(--node-shadow)\n}\n.mi-root .mi-node.is-moving { z-index:4; cursor:grabbing }\n.mi-root .mi-node:focus-within { z-index:3 }\n.mi-root .mi-node.is-running { border-color:var(--type); box-shadow:0 0 20px color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-head {\n  position:absolute; inset:0 0 auto; height:44px; display:flex; gap:9px; align-items:center; padding:0 9px 0 12px;\n  cursor:grab; border-bottom:1px solid var(--line); border-radius:14px 14px 0 0;\n  background:linear-gradient(105deg,color-mix(in srgb,var(--type) 8%,transparent),transparent 84%);\n}\n.mi-root .is-moving .mi-head, .mi-root .mi-head:active { cursor:grabbing }\n.mi-root .mi-head .mi-chip { width:25px; height:25px; border-radius:7px; background:color-mix(in srgb,var(--type) 14%,transparent); color:var(--type); display:grid; place-items:center; flex:none }\n.mi-root .mi-head strong { white-space:nowrap; text-overflow:ellipsis; overflow:hidden; font-size:13px; font-weight:600; letter-spacing:.1px }\n.mi-root .mi-head small { font:11px/1 ui-monospace,Consolas,monospace; color:var(--light); margin-right:auto }\n.mi-root .mi-head .mi-more { width:24px; height:24px; flex:none; color:var(--light) }\n.mi-root .mi-pin { position:absolute; height:24px; display:flex; align-items:center; transform:translateY(-50%); gap:5px; font-size:11.5px; line-height:1.1; color:var(--muted) }\n.mi-root .mi-in { left:-13px }\n.mi-root .mi-out { right:-13px; flex-direction:row-reverse }\n.mi-root .mi-pin .mi-port { display:grid; place-content:center; width:24px; height:24px; cursor:crosshair; border-radius:50%; margin:0 -3px 0 0; flex:none }\n.mi-root .mi-out .mi-port { margin:0 0 0 -3px }\n.mi-root .mi-port span { display:block; width:13px; height:13px; border-radius:50%; border:2px solid var(--type); background:var(--base); box-shadow:0 0 0 2px var(--card); transition:transform .12s }\n.mi-root .mi-port span, .mi-root .mi-save i, .mi-root .mi-legend i, .mi-root .mi-model-inputs i { corner-shape:round }\n.mi-root .mi-pin.is-connected .mi-port span { background:var(--type); border-color:var(--type) }\n.mi-root .mi-pin .mi-port:disabled { opacity:1; cursor:not-allowed }\n.mi-root .mi-pin:not(.is-disabled) .mi-port:hover span, .mi-root .mi-pin.is-target .mi-port span { transform:scale(1.3); box-shadow:0 0 0 4px color-mix(in srgb,var(--type) 23%,transparent) }\n.mi-root .mi-pin.is-target .mi-pin-label { color:var(--type) }\n.mi-root .mi-pin.is-disabled .mi-port { cursor:not-allowed }\n.mi-root .mi-pin.is-disabled .mi-port span { border-color:color-mix(in srgb,var(--light) 58%,var(--edge)); background:var(--surface) }\n.mi-root .mi-pin.is-disabled .mi-pin-label { color:var(--light); opacity:.7; text-decoration:line-through }\n.mi-root .mi-pin.is-broken .mi-port span { border-color:var(--danger) }\n.mi-root .mi-pin.is-broken.is-disabled .mi-port span { border-color:var(--light) }\n.mi-root .mi-pin.is-broken .mi-pin-label { color:var(--danger); opacity:1 }\n.mi-root .mi-pin .mi-plus, .mi-root .mi-pin .mi-count { height:16px; background:var(--surface); font-size:10px; display:inline-flex; align-items:center; justify-content:center; border-radius:5px; padding:0 4px }\n.mi-root .mi-pin .mi-plus { width:16px; color:var(--type); padding:0 }\n.mi-root .mi-pin .mi-plus:hover, .mi-root .mi-pin .mi-count:hover { background:var(--ghost) }\n.mi-root .mi-content { padding:0 12px 11px; display:flex; flex-direction:column; gap:9px }\n.mi-root .mi-model-row { display:flex; align-items:center; gap:6px; padding-top:3px }\n.mi-root .mi-model {\n  border-radius:7px; padding:0 8px; display:flex; flex:1; align-items:center; gap:7px; background:var(--surface); height:32px; text-align:left;\n}\n.mi-root .mi-model:hover { background:var(--ghost) }\n.mi-root .mi-model strong { flex:1; font-size:12px; font-weight:500; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }\n.mi-root .mi-provider { max-width:36%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted); font-size:11px; padding-right:7px; border-right:1px solid var(--edge) }\n.mi-root .mi-model .mi-icon, .mi-root .mi-muted { color:var(--light) }\n.mi-root .mi-params { border:1px solid var(--edge); height:32px; width:32px }\n.mi-root .mi-prompt, .mi-root .mi-text-source { border:1px solid var(--line); border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-prompt:focus-within, .mi-root .mi-text-source:focus { border-color:color-mix(in srgb,var(--type) 64%,var(--edge)) }\n.mi-root .mi-node textarea { width:100%; resize:none; padding:9px 10px; display:block; font-size:12.5px; line-height:1.6; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain }\n.mi-root .mi-node textarea::placeholder, .mi-root .mi-node input::placeholder { color:var(--light); opacity:.86 }\n.mi-root .mi-prompt textarea { height:69px; border:0 }\n.mi-root .mi-text-source { height:113px }\n.mi-root .mi-text-open { position:absolute; left:9px; top:51px; gap:4px; height:24px; padding:0 6px; font-size:11.5px }\n.mi-root .mi-fixed textarea:disabled, .mi-root .mi-field-line :is(input,select):disabled {\n  color:var(--muted); -webkit-text-fill-color:var(--muted); cursor:not-allowed; background:var(--surface); opacity:.84\n}\n.mi-root .mi-field-line { display:flex; align-items:center; gap:8px; height:31px; font-size:12px; min-width:0 }\n.mi-root .mi-field-line>span { width:38%; color:var(--muted); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-field-line :is(input,select), .mi-root .mi-node .mi-format {\n  padding:5px 8px; flex:1 1 auto; width:0; height:31px; border-radius:7px; border:1px solid var(--line); background:var(--inside)\n}\n.mi-root .mi-field-line :is(input,select):focus, .mi-root .mi-node .mi-format:focus { border-color:var(--primary) }\n.mi-root .mi-field-line.is-broken :is(input,select) { border-color:var(--danger) }\n.mi-root .mi-field-line.is-broken>span { color:var(--danger) }\n.mi-root .mi-size-picker { position:relative; display:flex; align-items:center; flex:1; min-width:0 }\n.mi-root .mi-size-picker.is-custom input { padding-right:30px }\n.mi-root .mi-size-picker.is-custom select { position:absolute; right:0; width:29px; height:100%; opacity:0 }\n.mi-root .mi-size-picker.is-custom .mi-icon { position:absolute; right:8px; color:var(--muted) }\n.mi-root .mi-size-picker.is-custom:focus-within input { border-color:var(--primary) }\n.mi-root .mi-part-controls { display:flex; position:absolute; top:52px; left:12px; align-items:center; height:24px; gap:5px; font-size:11px; color:var(--muted) }\n.mi-root .mi-part-controls .mi-btn { width:22px; height:22px; background:var(--surface) }\n.mi-root .mi-field-line.mi-part>span { width:26px; color:var(--text); text-align:center }\n.mi-root .mi-node .mi-format { height:55px; width:100% }\n.mi-root .mi-combined { height:48px; padding:6px 8px; white-space:pre-wrap; word-break:break-word; overflow:auto; overscroll-behavior:contain;\n  color:var(--text); font-size:12px; line-height:1.5; border-radius:7px; background:color-mix(in srgb,var(--text) 7%,transparent); user-select:text }\n.mi-root .mi-prompt-tools { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 6px 5px; height:32px }\n.mi-root .mi-prompt-open { width:24px; height:24px; margin-left:auto }\n.mi-root .mi-preset { height:24px; position:relative; display:flex; align-items:center; color:var(--muted); font-size:11.5px; padding:0 4px; gap:4px; min-width:0; border-radius:5px }\n.mi-root .mi-preset span, .mi-root .mi-meta { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-preset:hover { background:var(--surface) }\n.mi-root .mi-preset.is-active { color:var(--type) }\n.mi-root .mi-preset select { position:absolute; inset:0; width:100%; height:100%; opacity:0 }\n.mi-root option { color:var(--ink); background:var(--card) }\n.mi-root .mi-ai { font-size:11.5px; height:24px; padding:0 5px; gap:4px; color:var(--video); max-width:50%; overflow:hidden }\n.mi-root .mi-run-row { display:flex; gap:6px; align-items:center; height:31px }\n.mi-root .mi-run-row .mi-btn:not(.mi-generate) { padding:0 4px; height:25px; font-size:11px }\n.mi-root .mi-run-row .mi-expand-fields { gap:4px; min-width:0; flex-shrink:1 }\n.mi-root .mi-expand-fields span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mi-root .mi-meta { flex:1; font-size:11px; color:var(--light) }\n.mi-root .mi-generate { color:var(--type); font-weight:600; background:color-mix(in srgb,var(--type) 13%,transparent); min-width:78px; padding:0 14px; height:29px }\n.mi-root .mi-btn.mi-generate:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-issue { display:flex; align-items:center; gap:6px; font-size:11.5px; color:var(--danger); overflow-wrap:anywhere }\n.mi-root .mi-source { display:flex; flex-direction:column; gap:8px }\n.mi-root .mi-upload { display:flex; gap:9px; flex-direction:column; justify-content:center; align-items:center; height:124px; border:1px dashed var(--edge); border-radius:8px; color:var(--muted); font-size:12px; background:var(--inside) }\n.mi-root .mi-upload:hover { border-color:var(--type); color:var(--type) }\n.mi-root .mi-url, .mi-root .mi-search { display:flex; align-items:center; gap:6px; background:var(--inside); border:1px solid var(--edge); border-radius:7px; padding:0 9px; height:34px; color:var(--light); font-size:12px; flex:none }\n.mi-root .mi-url input, .mi-root .mi-search input { flex:1; height:100%; color:var(--ink); border:0 }\n.mi-root .mi-preview { display:grid; place-items:center; position:relative; height:160px; border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-preview .mi-thumb { cursor:zoom-in; width:100%; height:160px; padding:0 }\n.mi-root .mi-preview :is(img,video,audio) { display:block; width:100%; height:100%; object-fit:contain; min-width:0; max-height:160px }\n.mi-root .mi-preview video { background:#0e0f10 }\n.mi-root .mi-audio-preview { padding-right:30px; height:52px }\n.mi-root .mi-preview-tools { display:flex; gap:4px; position:absolute; top:6px; right:6px; opacity:0; transition:opacity .12s }\n.mi-root .mi-preview:hover .mi-preview-tools, .mi-root .mi-preview-tools:focus-within, .mi-root .mi-audio-preview .mi-preview-tools { opacity:1 }\n.mi-root .mi-audio-preview .mi-preview-tools { top:13px; right:2px }\n.mi-root .mi-preview-tools .mi-btn { width:26px; height:26px; background:var(--card); box-shadow:0 1px 4px #0002 }\n.mi-root .mi-file-error { display:block; font-size:11px; padding:5px 12px; color:var(--muted); text-align:center }\n\n.mi-root .mi-popover {\n  border-radius:13px; background:var(--card); border:1px solid var(--edge); color:var(--ink); box-shadow:var(--popup-shadow);\n  font-size:13px; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain;\n}\n.mi-root .mi-menu { position:absolute; padding:6px; z-index:10; width:min(248px,96%); max-height:calc(100% - 12px); outline:none }\n.mi-root .mi-menu-models { width:min(312px,96%); display:flex; flex-direction:column; max-height:min(366px,100% - 12px); overflow:hidden }\n.mi-root .mi-menu-models > button { flex:none }\n.mi-root .mi-menu .mi-search { margin-bottom:5px; height:32px }\n.mi-root .mi-model-list { overflow:auto; overscroll-behavior:contain; min-height:0; scrollbar-width:thin }\n.mi-root .mi-menu .mi-model-back { color:var(--muted); font-weight:500; margin-bottom:3px }\n.mi-root .mi-menu > small,.mi-root .mi-model-list > small { display:block; font-weight:500; color:var(--light); padding:6px 9px 4px; font-size:11px }\n.mi-root .mi-menu > small.mi-problem { color:var(--danger); font-size:12px }\n.mi-root .mi-menu-row { display:flex; align-items:center; gap:10px; text-align:left; width:100%; min-height:32px; padding:6px 9px; font-size:12.5px; border-radius:7px }\n.mi-root .mi-menu-row > span { flex:1; min-width:0; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-menu-row > .mi-icon { color:var(--type, var(--muted)) }\n.mi-root .mi-menu-row.is-danger, .mi-root .mi-menu-row.is-danger .mi-icon { color:var(--danger) }\n.mi-root .mi-menu-row:not(:disabled):hover, .mi-root .mi-menu-row:not(:disabled):focus-visible { background:var(--surface) }\n.mi-root .mi-menu-row.is-active { background:var(--press); color:var(--primary) }\n.mi-root .mi-menu-row em { display:block; font-size:11px; font-style:normal; color:var(--light); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-model-inputs { display:flex; gap:3px; padding-top:4px }\n.mi-root .mi-model-inputs i, .mi-root .mi-legend i { width:6px; height:6px; display:inline-block; background:var(--type); border-radius:50% }\n.mi-root kbd { font:inherit; font-size:11px; line-height:1.4; color:var(--light); white-space:nowrap; margin-left:auto }\n.mi-root dialog.mi-dialog {\n  z-index:90; position:fixed; top:0; bottom:0; left:0; right:0; margin:auto; padding:0;\n  width:min(440px,calc(100vw - 26px)); max-height:calc(100dvh - 44px); outline:none;\n}\n.mi-root dialog.mi-dialog::backdrop { background:#080b125e; backdrop-filter:blur(2px) }\n.mi-root .mi-dialog > div { padding:17px 19px 19px }\n.mi-root .mi-dialog header, .mi-root .mi-dialog footer { display:flex; align-items:center; gap:8px }\n.mi-root .mi-dialog header { font-size:15px; font-weight:600; margin-bottom:13px; justify-content:space-between }\n.mi-root .mi-dialog footer { justify-content:flex-end; margin-top:16px; flex-wrap:wrap; font-size:12px }\n.mi-root .mi-dialog h4 { font-size:13px; margin:16px 0 7px }\n.mi-root .mi-dialog :is(p,ol) { font-size:13px; margin:10px 0; line-height:1.65; overflow-wrap:anywhere }\n.mi-root .mi-dialog ol { padding-left:20px }\n.mi-root .mi-dialog p.mi-detail { color:var(--muted); font-size:12px }\n.mi-root .mi-dialog p.mi-recipe { white-space:pre-wrap; padding:10px 12px; border-radius:9px; background:var(--inside); font-size:12px; max-height:185px; overflow:auto; user-select:text }\n.mi-root .mi-dialog input, .mi-root .mi-dialog textarea, .mi-root .mi-dialog select {\n  display:block; width:100%; border-radius:7px; border:1px solid var(--edge); padding:8px 9px; font-size:13px;\n  line-height:1.5; background:var(--inside); color:var(--ink);\n}\n.mi-root .mi-dialog :is(input,select,textarea):focus { border-color:var(--primary) }\n.mi-root .mi-dialog .mi-suggestion { min-height:160px; resize:vertical }\n.mi-root dialog.mi-dialog-openPrompt { width:min(620px,94vw) }\n.mi-root .mi-dialog .mi-long-prompt { min-height:min(35vh,260px); padding:12px; resize:vertical; line-height:1.7 }\n.mi-root .mi-dialog footer small { margin-right:auto; color:var(--light); font-variant-numeric:tabular-nums }\n.mi-root .mi-fields { display:grid; gap:9px }\n.mi-root .mi-dialog .mi-search-fields { position:sticky; top:1px; z-index:1; margin-bottom:10px; box-shadow:0 0 0 5px var(--card) }\n.mi-root .mi-search-fields input[type=search] { border:0; padding:0; font-size:12px; outline:none }\n.mi-root .mi-search-fields:focus-within { border-color:var(--primary) }\n.mi-root .mi-search-fields small { font-size:11px; font-variant-numeric:tabular-nums }\n.mi-root .mi-fields .mi-field-line>span { text-overflow:clip; overflow-wrap:anywhere; white-space:normal }\n.mi-root .mi-fields .mi-field-line { height:auto; min-height:31px }\n.mi-root .mi-ref-row, .mi-root .mi-support { display:flex; align-items:center; gap:6px; padding:5px; color:var(--muted); font-size:12px }\n.mi-root .mi-support span { margin-left:auto }\n.mi-root :is(.mi-ref-row,.mi-support) > .mi-icon { color:var(--type) }\n.mi-root .mi-ref-row span { color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:0 }\n.mi-root .mi-ref-row.is-broken span { color:var(--danger) }\n.mi-root dialog:is(.mi-dialog-preview,.mi-dialog-history) { width:min(800px,92vw) }\n.mi-root .mi-large { display:grid; place-items:center; border-radius:9px; overflow:hidden; background:var(--inside) }\n.mi-root .mi-large :is(video,img,audio) { width:100%; max-height:62vh; object-fit:contain }\n.mi-root dialog.mi-dialog-shortcuts { width:min(600px,94vw) }\n.mi-root .mi-legend { display:flex; flex-wrap:wrap; gap:15px }\n.mi-root .mi-legend span { display:flex; align-items:center; gap:5px; color:var(--type); font-weight:500 }\n.mi-root .mi-legend i { width:9px; height:9px }\n.mi-root .mi-shortcuts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:6px 22px; margin-top:15px }\n.mi-root .mi-shortcuts span { font-size:12px; color:var(--muted); padding:4px 0; display:flex; align-items:center; gap:10px; justify-content:space-between }\n.mi-root .mi-shortcuts kbd { padding:2px 6px; border:1px solid var(--edge); border-radius:5px; color:var(--ink); background:var(--inside) }\n@container (max-width:615px) {\n  .mi-root .mi-toolbar { gap:4px; padding:0 7px; min-height:44px }\n  .mi-root .mi-save.saved,.mi-root .mi-save.saving,.mi-root .mi-wide { display:none }\n  .mi-root .mi-group { gap:1px }\n  .mi-root .mi-toolbar .mi-btn { width:28px; height:28px }\n  .mi-root .mi-actions .mi-primary { padding:0 9px; width:auto }\n  .mi-root .mi-welcome { left:53%; width:69% }\n}\n@container (max-width:440px) {\n  .mi-root .mi-actions .mi-primary span,.mi-root .mi-toolbar .mi-brand { display:none }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:auto }\n  .mi-root .mi-palette { left:5px; padding:3px }\n  .mi-root .mi-palette .mi-square { width:29px; height:29px }\n  .mi-root .mi-zoom { left:8px; bottom:8px; padding:3px }\n  .mi-root .mi-welcome { left:55% }\n  .mi-root .mi-welcome strong { font-size:16px }\n  .mi-root .mi-welcome p { font-size:12px }\n  .mi-root .mi-welcome .mi-group { gap:5px }\n}\n@container (max-width:310px) {\n  .mi-root .mi-toolbar { gap:1px; padding-inline:4px; overflow-x:auto; scrollbar-width:thin }\n  .mi-root .mi-toolbar .mi-btn,.mi-root .mi-zoom .mi-square { width:24px; min-width:24px }\n  .mi-root .mi-toolbar .mi-divider { margin:0 1px }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:0 }\n  .mi-root .mi-welcome .mi-art { width:135px }\n  .mi-root .mi-welcome p { display:none }\n  .mi-root .mi-welcome strong { font-size:14px }\n  .mi-root .mi-zoom { max-width:calc(100% - 16px); left:50%; transform:translateX(-50%) }\n  .mi-root .mi-zoom .mi-percent { min-width:38px }\n}\n@container (max-height:390px) {\n  .mi-root .mi-palette { top:42%; gap:0; padding:3px }\n  .mi-root .mi-palette .mi-square { height:29px }\n  .mi-root .mi-palette hr { margin-block:2px }\n  .mi-root .mi-welcome .mi-art { width:160px; margin-bottom:0 }\n  .mi-root .mi-welcome { gap:4px; top:43% }\n}\n@media (prefers-reduced-motion:reduce) { .mi-root * { transition:none!important } }\n';

// src/flows.css
var flows_default = `.mi-root [data-kind=flow] { --type:var(--primary) }
.mi-root .mi-tabs {
  flex:none; display:flex; align-items:center; height:36px; padding:0 12px; gap:5px;
  background:var(--base); border-bottom:1px solid var(--line); color:var(--muted)
}
.mi-root .mi-tabs .mi-btn { height:25px; font-size:11.5px }
.mi-root .mi-tabs .mi-square { width:25px }
.mi-root .mi-tab-list { display:flex; height:100%; overflow:auto hidden; scrollbar-width:thin; position:relative; gap:2px }
.mi-root .mi-tab { display:flex; flex:none; align-items:center; max-width:184px; position:relative; border-radius:7px 7px 0 0 }
.mi-root .mi-tab [role=tab] { display:flex; align-items:center; gap:7px; font-size:12px; font-weight:500; padding:0 11px; height:100% }
.mi-root .mi-tab [role=tab] span, .mi-root .mi-library :is(strong,span,small),.mi-root .mi-reader strong,
.mi-root .mi-flow-field output { overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.mi-root .mi-tab:not(:first-child) [role=tab] { padding-right:2px }
.mi-root .mi-tab .mi-square { width:20px; height:20px; margin:0 5px 0 4px; color:var(--light) }
.mi-root .mi-tab.is-active { color:var(--primary) }
.mi-root .mi-tab.is-active::after { content:''; position:absolute; bottom:0; height:2px; background:currentColor; inset-inline:6px; border-radius:2px }
.mi-root .mi-tab:hover { background:var(--inside) }
.mi-root .mi-toggle-library { margin-left:auto; gap:7px; padding:0 8px }
.mi-root .mi-toggle-library[aria-expanded=true] { background:var(--press); color:var(--primary) }
.mi-root .mi-library {
  --section-size:min(154px,calc((100cqh - 146px) / 2)); width:222px; right:14px; top:14px;
  overflow:hidden; background:color-mix(in srgb,var(--card) 96%,transparent); backdrop-filter:blur(14px);
}
.mi-root .mi-library[data-sections="3"] { --section-size:min(154px,calc((100cqh - 146px) / 3)) }
.mi-root .mi-library section { height:var(--section-size); display:flex; flex-direction:column; min-height:0 }
.mi-root .mi-library section + section { border-top:1px solid var(--edge) }
.mi-root .mi-library header,.mi-root .mi-port-list-head { display:flex; align-items:center; gap:7px; flex:none; height:35px; padding:0 8px 0 12px; font-size:12px }
.mi-root .mi-library header strong { font-weight:600 }
.mi-root .mi-library header>.mi-icon,.mi-root .mi-library small,.mi-root .mi-port-list-head small { color:var(--light); font-weight:400; font-size:11px }
.mi-root .mi-library .mi-square { width:23px; height:23px }
.mi-root .mi-library header .mi-square,.mi-root .mi-port-list-head .mi-btn { margin-left:auto; color:var(--primary) }
.mi-root .mi-library-list { overflow:auto; flex:1; min-height:0; padding:0 6px 6px; overscroll-behavior:contain; scrollbar-width:thin }
.mi-root .mi-library-list p { margin:3px 7px; font-size:11.5px; line-height:1.65; color:var(--light) }
.mi-root .mi-library-item { height:30px; border-radius:6px; display:flex; gap:3px; align-items:center; padding:0 2px 0 7px }
.mi-root .mi-library-item:hover { background:var(--surface) }
.mi-root .mi-library-item.is-active { background:var(--press) }
.mi-root .mi-library-item>button:first-child { flex:1; display:flex; align-items:center; gap:7px; min-width:0; text-align:left; height:100%; font-size:12px }
.mi-root .mi-library-item[draggable=true]>button:first-child { cursor:grab }
.mi-root .mi-library-item>button:first-child .mi-icon { color:var(--type) }
.mi-root .mi-library-item i { color:var(--type); width:8px; height:8px; border-radius:50%; background:currentColor; flex:none }
.mi-root .mi-library-item small { max-width:39%; margin-left:auto; text-align:right; color:var(--type) }
.mi-root .mi-library-item>.mi-btn { color:var(--light) }
.mi-root .mi-library-item:hover>.mi-btn:not(:disabled) { color:var(--ink) }
@container (height < 470px) {
  .mi-root .mi-library { top:8px; --section-size:calc((100cqh - 62px) / 2) }
  .mi-root .mi-library[data-sections="3"] { --section-size:calc((100cqh - 62px) / 3) }
  .mi-root .mi-library header { height:29px }
}
@container (width < 740px) {
  .mi-root .mi-tabs { padding-inline:7px; gap:3px }
  .mi-root .mi-toggle-library { font-size:0!important; gap:0; padding-inline:6px }
  .mi-root .mi-library { width:194px; right:8px }
}
.mi-root :is(.mi-flow,.mi-variable) .mi-head strong { margin-right:auto }
.mi-root :is(.mi-flow,.mi-variable) .mi-head .mi-square { width:22px; height:23px; color:var(--light) }
.mi-root .mi-variable .mi-var-mode { height:31px; padding:3px; background:var(--inside); border-radius:8px; display:flex; gap:3px }
.mi-root .mi-variable .mi-var-mode button { flex:1; color:var(--muted); font-size:11.5px; font-weight:500; border-radius:6px; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }
.mi-root .mi-var-mode button[aria-pressed=true] { color:var(--type); background:color-mix(in srgb,var(--type) 14%,var(--card)) }
.mi-root .mi-variable .mi-var-mode button:hover:not(:disabled) { color:var(--type) }
.mi-root .mi-variable .mi-tool-footer .mi-btn { color:var(--muted) }
.mi-root :is(.mi-variable,.mi-flow) .mi-issue { height:28px; font-size:11.5px; line-height:14px; overflow:hidden }
.mi-root .mi-reader { display:flex; align-items:center; gap:5px; padding:0 14px 0 8px; cursor:grab; border-radius:15px; font-size:12px;
  background:linear-gradient(100deg,color-mix(in srgb,var(--type) 8%,var(--card)),var(--card) 75%) }
.mi-root .mi-reader>.mi-square { width:23px; height:23px; color:var(--type) }
.mi-root .mi-reader>strong { font-weight:500; flex:1; cursor:grab }
.mi-root .mi-reader>select { position:absolute; inset:6px 64px 6px auto; width:26px; opacity:0; z-index:1 }
.mi-root .mi-reader>select:focus-visible+.mi-icon { color:var(--primary) }
.mi-root .mi-reader>.mi-icon { color:var(--light) }
.mi-root .mi-reader .mi-scalar-result { text-align:right; width:51px; flex:none }
.mi-root .mi-reader.is-broken { border-color:var(--danger) }
.mi-root .mi-reader.is-broken .mi-scalar-result { color:var(--danger) }
.mi-root .mi-flow .mi-flow-field { position:absolute; left:14px; right:14px; height:30px; font-size:12px }
.mi-root .mi-flow .mi-flow-field>span { width:40%; flex:none; color:var(--type); font-weight:500 }
.mi-root .mi-flow[data-role=return] .mi-flow-field>span,.mi-root .mi-flow .mi-flow-field.is-output>span { width:auto; max-width:62% }
.mi-root .mi-flow .mi-flow-field>output { color:var(--muted); flex:1; text-align:right; font-size:11.5px }
.mi-root .mi-flow .mi-flow-field.is-output { flex-direction:row-reverse; text-align:right }
.mi-root .mi-flow .mi-flow-field.is-output output { text-align:left; color:var(--type); font-weight:600 }
.mi-root .mi-flow .mi-flow-field:not(.is-output) + .mi-pin + .mi-flow-field.is-output::before {
  content:''; position:absolute; inset:-6px 0 auto; height:1px; background:var(--line)
}
.mi-root .mi-flow .mi-head small { margin:0; font-family:inherit; flex:none }
.mi-root .mi-flow .mi-flow-field .mi-btn { color:var(--type); height:24px; font-size:11px; padding:0 4px }
.mi-root .mi-flow .mi-issue { position:absolute; bottom:10px; left:14px; right:14px }
.mi-root .mi-empty-ports { position:absolute; top:47px; left:11px; right:11px; background:var(--inside) }
.mi-root dialog.mi-dialog-flowSettings { width:min(610px,calc(100vw - 26px)) }
.mi-root .mi-flow-settings>label { display:flex; gap:12px; align-items:center; font-size:12px; color:var(--muted) }
.mi-root .mi-flow-settings>label>input { flex:1; width:auto; margin:0; color:var(--ink) }
.mi-root .mi-flow-settings .mi-detail { margin-top:8px }
.mi-root .mi-port-list { margin:15px 0; padding:6px 10px 9px; background:var(--inside); border-radius:11px; border:1px solid var(--line) }
.mi-root .mi-port-list-head { padding:0; height:29px }
.mi-root .mi-port-list-head .mi-btn { padding:0 6px; height:24px; font-size:11.5px }
.mi-root .mi-port-setting { margin-top:6px; border-left:3px solid var(--type); padding-left:8px }
.mi-root .mi-port-data { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,.86fr) minmax(0,1fr) 23px 23px 23px; align-items:center; gap:5px }
.mi-root .mi-port-data .mi-btn { height:23px; width:23px; color:var(--light) }
.mi-root .mi-port-data .mi-btn:not(:last-child) svg { transform:rotate(90deg) }
.mi-root .mi-port-setting :is(select,input:not([type=checkbox])) {
  background:var(--card); color:var(--ink); border:1px solid var(--edge); border-radius:6px; padding:0 7px; min-width:0;
  margin:0; width:100%; height:29px; font-size:12px; text-overflow:ellipsis;
}
.mi-root .mi-port-setting>select { margin-top:5px }
.mi-root .mi-port-setting :is(select,input):focus { border-color:var(--primary) }
.mi-root .mi-flow-settings footer .mi-btn:first-child { margin-right:auto; color:var(--danger) }
.mi-root .mi-dialog .mi-problem { font-size:12px; padding-top:7px }

.mi-root .mi-stage.mi-linking ~ .mi-library { pointer-events:none; opacity:.12 }
`;

// src/tools.css
var tools_default = "\n.mi-root dialog.mi-dialog-examples { width:min(578px,calc(100vw - 28px)) }\n.mi-root .mi-examples { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(208px,100%),1fr)); gap:12px }\n.mi-root .mi-examples button { border:1px solid var(--edge); border-radius:12px; background:var(--inside); padding:15px; text-align:start; display:flex; flex-direction:column; gap:8px }\n.mi-root .mi-examples button:is(:hover,:focus-visible):not(:disabled) { background:var(--surface); border-color:var(--primary) }\n.mi-root .mi-examples button span { display:flex; gap:7px; align-items:center; color:var(--light); margin-bottom:4px }\n.mi-root .mi-examples button i { display:grid; width:32px; height:32px; place-items:center; color:var(--type); border-radius:9px; background:color-mix(in srgb,var(--type) 15%,transparent) }\n.mi-root .mi-examples button strong { font-size:14px; font-weight:600 }\n.mi-root .mi-examples button small { font-size:12px; color:var(--muted); line-height:1.6 }\n.mi-root .mi-welcome .mi-btn.mi-examples-open { background:transparent; border-color:transparent; height:26px; font-size:12px; color:var(--muted) }\n.mi-root .mi-welcome .mi-btn.mi-examples-open:hover { color:var(--primary); background:var(--surface) }\n@container (height < 335px) { .mi-root .mi-welcome .mi-art { display:none } }\n\n/* Workflow tools share the canvas theme. Keep overlays and media controls\n   scoped so host dialogs, including the chat composer, keep their own styles. */\n.mi-root .mi-menu-add { padding:0; overflow:visible }\n.mi-root .mi-add-main, .mi-root .mi-add-sub { padding:6px; width:100% }\n.mi-root .mi-add-main { display:flex; flex-direction:column; overflow:hidden; max-height:inherit }\n.mi-root .mi-add-sub { position:absolute; overscroll-behavior:contain; z-index:1 }\n.mi-root .mi-add-main .mi-search:focus-within { border-color:var(--primary) }\n.mi-root .mi-menu-row > .mi-add-count { flex:none; font-size:11px; color:var(--muted); font-variant-numeric:tabular-nums }\n.mi-root .mi-menu-row.is-active > :is(.mi-icon,.mi-add-count) { color:inherit }\n.mi-root .mi-add-back { flex:none; color:var(--muted); margin-bottom:4px }\n.mi-root .mi-dialog .mi-use-hint { display:flex; gap:8px; background:var(--inside); border-radius:8px; padding:9px 12px; line-height:1.6 }\n.mi-root .mi-use-hint .mi-icon { margin-top:2px }\n.mi-root .mi-add-list { overflow:auto; overscroll-behavior:contain; min-height:0; scrollbar-width:thin }\n.mi-root .mi-add-list > small { display:block; padding:9px 9px 4px; font-size:11px; font-weight:500; color:var(--light) }\n.mi-root .mi-wire.is-inactive:not(.is-broken,.is-selected):not(:hover) { opacity:.38 }\n.mi-root .mi-wire.is-inactive .mi-wire-main { stroke-dasharray:5 5 }\n.mi-root .mi-tool-hint { position:absolute; top:55px; left:14px; font-size:11px; line-height:18px; color:var(--light) }\n.mi-root .mi-tool-area { display:flex; flex-direction:column; gap:3px }\n.mi-root .mi-tool-area > div { height:19px; display:flex; align-items:center; gap:5px; color:var(--muted); font-size:12px }\n.mi-root .mi-tool-area .mi-btn { margin-left:auto; width:22px; height:19px }\n.mi-root .mi-tool-area textarea { flex:1; min-height:0 }\n.mi-root .mi-tool-area textarea:disabled { opacity:.7; cursor:not-allowed; background:var(--surface); color:var(--muted); -webkit-text-fill-color:var(--muted) }\n.mi-root .mi-tool-line > span { flex:none; width:42% }\n.mi-root .mi-tool-line:has(small) { gap:3px }\n.mi-root .mi-tool-line:has(small) > span { width:30% }\n.mi-root .mi-tool-line .mi-square { width:23px; height:27px; flex:none }\n.mi-root .mi-tool-line small { font-size:11px; color:var(--muted); margin:0 5px 0 2px; white-space:nowrap }\n.mi-root .mi-tool-line select { text-overflow:ellipsis }\n.mi-root .mi-text-result { height:76px; flex:none; position:relative; border:1px solid var(--line); border-radius:9px; overflow:hidden; background:var(--inside); display:flex; flex-direction:column }\n.mi-root .mi-text-result textarea { flex:1; min-height:0; width:100%; border:none; background:transparent; padding:7px 28px 7px 9px; white-space:pre-wrap; font-size:12px; cursor:text }\n.mi-root .mi-text-result > div { display:flex; height:22px; flex:none }\n.mi-root .mi-text-result i { flex:1 }\n.mi-root .mi-text-result .mi-square { position:absolute; bottom:3px; right:7px; width:23px; height:23px; color:var(--muted); background:var(--card) }\n.mi-root .mi-tool-footer .mi-meta { min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-expand-batch { color:var(--primary); flex:none }\n.mi-root .mi-batch-preview { max-height:42vh; overflow:auto; overflow-wrap:anywhere }\n.mi-root .mi-wipe { position:relative; background:var(--inside); border-radius:10px; overflow:hidden; display:grid; place-items:center; height:180px; color:var(--muted) }\n.mi-root .mi-wipe img, .mi-root .mi-wipe input[type=range] { position:absolute; inset:0; padding:0; margin:0; width:100%; height:100%; object-fit:contain; pointer-events:none }\n.mi-root .mi-wipe input[type=range] { pointer-events:auto; cursor:ew-resize; opacity:0; touch-action:none }\n.mi-root .mi-wipe:focus-within { outline:2px solid var(--primary) }\n.mi-root .mi-wipe > span { position:absolute; top:0; bottom:0; width:2px; background:white; box-shadow:0 0 3px #0007; transform:translateX(-1px) }\n.mi-root .mi-wipe > span::before { content:'‹ ›'; color:#383838; background:white; width:24px; height:24px; line-height:22px; text-align:center; border-radius:50%; position:absolute; top:50%; left:1px; transform:translate(-50%,-50%); box-shadow:0 1px 6px #0004; font:bold 16px/22px sans-serif }\n.mi-root .mi-wipe b { position:absolute; top:8px; left:8px; color:white; background:#0009; padding:3px 7px; border-radius:6px; font:600 12px/16px system-ui }\n.mi-root .mi-wipe b+b { left:auto; right:8px }\n.mi-root .mi-wipe .mi-btn { width:24px; height:24px; position:absolute; bottom:6px; right:6px; background:var(--card) }\n.mi-root dialog.mi-dialog-compare { width:min(92vw,1080px) }\n.mi-root .mi-dialog-compare .mi-wipe { height:min(72vh,720px) }\n.mi-root .mi-dialog-compare .mi-wipe .mi-btn { display:none }\n.mi-root dialog:is(.mi-dialog-textResult,.mi-dialog-editText) { width:min(82vw,760px) }\n.mi-root .mi-dialog .mi-wipe input[type=range] { height:100%; width:100%; cursor:ew-resize }\n.mi-root .mi-frame {\n  position:absolute; left:0; top:0; pointer-events:none; border-radius:17px; border:1.5px solid color-mix(in srgb,var(--tint) 54%,transparent);\n  background:color-mix(in srgb,var(--tint) 6%,transparent); color:var(--ink);\n}\n.mi-root .mi-frame.is-selected { border-color:var(--tint); box-shadow:0 0 0 2.5px color-mix(in srgb,var(--tint) 24%,transparent) }\n.mi-root .mi-frame header {\n  pointer-events:auto; display:flex; align-items:center; gap:8px; padding:0 9px 0 14px; height:42px; cursor:grab;\n  background:color-mix(in srgb,var(--tint) 20%,var(--card)); border-radius:15px 15px 0 0;\n  border-bottom:1px solid color-mix(in srgb,var(--tint) 25%,transparent);\n}\n.mi-root .mi-world[data-overview] .mi-frame:not(.is-selected) header strong { font-size:var(--mi-caption); line-height:1.05; font-weight:650 }\n.mi-root .mi-world[data-overview] .mi-frame:not(.is-selected) header small,\n.mi-root .mi-world[data-overview] .mi-frame header:not(:hover) :is(.mi-btn,span,.mi-icon) { display:none }\n.mi-root .mi-world[data-overview] .mi-frame header { padding-inline:16px; height:48px }\n.mi-root .mi-world[data-overview] .mi-resize-frame { transform:scale(1.5); transform-origin:right bottom }\n.mi-root .mi-frame [data-frame-field] { cursor:default }\n.mi-root .mi-frame :is(.mi-frame-title,.mi-frame-note) {\n  display:block; width:100%; padding:0 4px; resize:none; color:var(--ink); background:var(--inside);\n  border-radius:4px; border:0; outline:1px solid var(--tint); cursor:text; user-select:text;\n}\n.mi-root .mi-frame .mi-frame-title { font-size:14px; line-height:20px; height:20px; font-weight:650 }\n.mi-root .mi-frame .mi-frame-note { font-size:12px; line-height:17px; height:17px; white-space:pre; scrollbar-width:none }\n.mi-root .mi-frame header:active { cursor:grabbing }\n.mi-root .mi-frame header>div { flex:1; min-width:0; text-align:left }\n.mi-root .mi-frame header strong, .mi-root .mi-frame header small { display:block; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-frame header strong { font-size:14px; line-height:19px; font-weight:650 }\n.mi-root .mi-frame header small { color:var(--muted); font-size:11px; line-height:15px }\n.mi-root .mi-frame header>.mi-icon { color:color-mix(in srgb,var(--tint) 80%,var(--ink)); flex:none }\n.mi-root .mi-frame header>span { display:block; font-size:11px; padding:1px 6px; background:color-mix(in srgb,var(--card) 65%,transparent); border-radius:6px; font-variant-numeric:tabular-nums }\n.mi-root .mi-frame header .mi-btn { width:24px; height:24px; color:var(--muted); flex:none }\n.mi-root .mi-resize-frame { pointer-events:auto; display:grid; place-items:center; position:absolute; bottom:-3px; right:-3px; width:30px; height:30px; color:var(--tint); cursor:nwse-resize; touch-action:none }\n.mi-root .mi-frame-form textarea { margin-top:12px; height:115px; resize:vertical; line-height:1.5 }\n.mi-root .mi-swatches { display:flex; gap:12px; margin:16px 0 8px }\n.mi-root .mi-swatch { display:grid; place-items:center; width:26px; height:26px; border-radius:50%; color:#16191e }\n.mi-root .mi-swatch[aria-pressed=true] { outline:1px solid var(--ink); outline-offset:3px }\n@container (height < 360px) {\n  .mi-root .mi-palette { top:calc(50% - 16px); max-height:calc(100% - 55px); overflow:auto; scrollbar-width:none }\n  .mi-root .mi-palette > * { flex-shrink:0 }\n}\n\n.mi-root .mi-node .mi-scalar-result { color:var(--type); font-size:12px; font-weight:600; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }\n.mi-root .mi-tool-line.is-inactive > span { opacity:.65 }\n.mi-root .mi-field-line.mi-enum-target > :is(div,select), .mi-root .mi-negative .mi-prompt-tools span {\n  text-overflow:ellipsis; overflow:hidden; white-space:nowrap; min-width:0; font-size:12px;\n}\n.mi-root .mi-field-line.mi-enum-target > div { padding:0 5px; color:var(--muted) }\n.mi-root .mi-negative .mi-prompt-tools span { color:var(--muted); padding-left:4px }\n.mi-root .mi-dialog .mi-negative textarea { width:100%; padding:8px; resize:vertical }\n\n.mi-root .mi-node.mi-convert { min-width:0; display:grid; place-items:center; cursor:grab; border-radius:14px; color:var(--muted) }\n.mi-root .mi-node.mi-convert:active { cursor:grabbing }\n.mi-root .mi-node.mi-convert.is-broken { border-color:var(--danger); color:var(--danger) }\n\n/* A native checkbox keeps keyboard, focus and indeterminate state available\n   both in the node and in the model settings dialog. */\n.mi-root .mi-checkbox { flex:1; min-width:0; display:flex; align-items:center; gap:3px }\n.mi-root .mi-checkbox label { display:flex; min-width:0; align-items:center; gap:8px; flex:1; height:27px; cursor:pointer }\n.mi-root .mi-checkbox label span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mi-root .mi-checkbox label:has(:disabled) { cursor:not-allowed; color:var(--muted) }\n.mi-root .mi-checkbox label:has(:indeterminate) { color:var(--muted) }\n.mi-root .mi-checkbox .mi-inherit { height:24px; width:24px }\n.mi-root .mi-field-line .mi-checkbox input[type=checkbox] {\n  appearance:auto; cursor:inherit; flex:none; width:16px; height:16px; padding:0;\n  border:0; accent-color:var(--boolean); background:none\n}\n.mi-root .mi-field-line .mi-checkbox input:focus-visible { outline:2px solid var(--primary); outline-offset:2px }\n.mi-root .mi-field-line .mi-checkbox input:indeterminate { accent-color:var(--muted) }\n\n/* The live result and output pin sit half way down the list of operands. */\n.mi-root .mi-operation .mi-head { height:36px; gap:5px; padding:0 5px 0 9px }\n.mi-root .mi-operation .mi-head strong { margin-right:auto; font-size:12.5px }\n.mi-root .mi-operation .mi-head .mi-btn { height:23px; width:23px }\n.mi-root .mi-operation .mi-head .mi-add-operand { color:var(--type) }\n.mi-root .mi-op-symbol {\n  color:var(--type); background:color-mix(in srgb,var(--type) 11%,transparent);\n  display:inline-flex; align-items:center; justify-content:center; min-width:25px; height:21px; padding:0 4px;\n  flex:none; border-radius:5px; font:600 12px/1 ui-monospace,Consolas,monospace; letter-spacing:-.3px;\n}\n.mi-root .mi-menu-row .mi-op-symbol { min-width:38px; font-size:12px }\n.mi-root .mi-operation .mi-content { padding:0 13px 8px; gap:6px }\n.mi-root .mi-operation .mi-field-line { height:28px; width:54%; gap:6px }\n.mi-root .mi-operation .mi-field-line > span { width:13px; text-align:center; font:12px ui-monospace,Consolas,monospace }\n.mi-root .mi-operation .mi-field-line input:not([type=checkbox]) { height:28px; padding:3px 6px; font-variant-numeric:tabular-nums }\n.mi-root .mi-operation .mi-issue { height:28px; line-height:14px }\n.mi-root .mi-operation .mi-issue span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-operation .mi-op-output {\n  position:absolute; right:14px; max-width:35%; transform:translateY(-50%); display:flex;\n  align-items:center; color:var(--type); gap:4px; font-variant-numeric:tabular-nums\n}\n.mi-root .mi-operation .mi-op-output .mi-square { width:19px; height:23px }\n.mi-root .mi-operation .mi-op-output output { cursor:default }\n\n.mi-root .mi-condition .mi-head { height:38px; gap:7px; padding:0 7px 0 10px }\n.mi-root .mi-condition .mi-head .mi-chip { width:22px; height:22px }\n.mi-root .mi-condition .mi-scalar-result { margin-left:auto; text-align:right; padding-right:3px }\n.mi-root .mi-operation .mi-head .mi-add-operand:hover:not(:disabled) {\n  background:color-mix(in srgb,var(--type) 15%,transparent); color:var(--type)\n}\n";

// src/assistant.css
var assistant_default = '/* Detached from document flow only in the active canvas Session. */\n[data-mi-view] [data-width-handle], .mi-session-template { display:none!important }\n[data-mi-view][data-mi-expanded] {\n  position:fixed!important; inset:0!important; width:100vw!important; height:100dvh!important;\n  margin:0!important; z-index:100!important; background:var(--dsw-alias-bg-base,#151619);\n}\n[data-mi-workspace] {\n  position:relative!important; overflow:hidden!important; padding:0!important; scrollbar-gutter:auto!important;\n  --dsh-composer-height:0px!important;\n}\n[data-mi-composer] {\n  position:absolute!important; z-index:9; bottom:14px!important; top:auto!important;\n  inset-inline:0!important; margin:0 auto!important; width:min(670px,100% - var(--mi-spacing,508px))!important;\n  padding:0!important; border:0!important; background:none!important; height:auto!important; min-height:0!important;\n  display:flex!important; flex-direction:column; align-items:stretch!important; pointer-events:none;\n  --mi-surface:var(--mi-panel,var(--dsw-alias-bg-module-platform,#2c2c2e));\n  --mi-ink:var(--dsw-alias-label-primary,#eee);\n  --mi-dim:var(--dsw-alias-label-secondary,#92969e);\n  --mi-accent:var(--dsw-alias-brand-primary,#75a3ff);\n  --mi-hi:color-mix(in srgb, var(--mi-ink) 8%, transparent);\n  --mi-lift:0 6px 22px #0002,0 1px 4px #0001;\n}\n[data-mi-composer]::before, [data-mi-composer]::after,\n[data-mi-composer]:has(.mi-assist[data-open=false]) > [data-slot="conversation.composer"],\n[data-mi-composer] [data-mo-media-seat], [data-mi-composer] [data-composer-dock] { display:none!important }\n[data-mi-composer] > [data-slot="conversation.composer"] { pointer-events:auto }\n[data-mi-composer] [data-slot="conversation.composer.bar"] > :has(> [data-composer-card]) {\n  width:100%!important; max-width:100%!important; padding:0!important; margin:0!important;\n}\n[data-mi-composer] [data-composer-card] { width:100%!important; max-width:100%!important; margin:0!important }\n[data-mi-composer] [data-input-scroll] { max-height:min(200px,28vh)!important }\n[data-mi-composer] [data-slot="conversation.input.model"] { pointer-events:auto }\n[data-mi-width=sm] > [data-mi-composer] { width:min(670px,100% - 36px)!important }\n[data-mi-width=xs] > [data-mi-composer] { width:calc(100% - 18px)!important }\n[data-mi-width=xs] > [data-mi-composer],\n[data-mi-width=sm] > [data-mi-composer]:has(.mi-assist[data-open=true]) { bottom:62px!important }\n[data-mi-composer] [data-slot="conversation.input.model"] > :is(div,span) > button { max-width:min(255px,38% + 140px) }\n[data-mi-composer][data-mi-narrow] [data-composer-card] > :has([data-slot="conversation.input.model"]) {\n  flex-wrap:wrap!important; align-items:center!important; gap:3px!important; min-width:0!important;\n  flex-shrink:0!important; height:auto!important; padding-inline:8px!important;\n}\n[data-mi-narrow] [data-composer-card] > div > :has([data-slot="conversation.input.permission"]),\n[data-mi-narrow] [data-composer-card] > div > :has([data-slot="conversation.input.model"]) {\n  min-width:0!important; flex:0 0 100%!important; max-width:100%!important; gap:6px!important;\n}\n[data-mi-narrow] [data-composer-card] > div > :has([data-slot="conversation.input.model"]) { justify-content:flex-end!important }\n[data-mi-narrow] :is([data-slot="conversation.input.permission"],[data-slot="conversation.input.model"]) > :is(div,span) > button {\n  max-width:calc(var(--mi-w) - 112px)!important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;\n}\n[data-mi-narrow] [data-composer-input] { overflow-wrap:anywhere }\n[data-mi-narrow] [data-composer-placeholder] { text-overflow:ellipsis; white-space:nowrap }\n[data-mi-narrow] [data-input-scroll] { max-height:min(130px,19vh)!important }\n.mi-assist {\n  position:relative; display:flex; align-items:center; justify-content:center; width:100%; pointer-events:none;\n  color:var(--mi-ink); font-size:13px; line-height:1.5; -webkit-app-region:no-drag;\n}\n.mi-assist[data-open=true] { position:absolute; bottom:calc(100% + 9px); left:0; justify-content:flex-start }\n.mi-launcher, .mi-mini {\n  color:var(--mi-ink); pointer-events:auto; background:var(--mi-surface);\n  box-shadow:var(--mi-shadow,var(--mi-lift)); border:1px solid color-mix(in srgb,var(--mi-ink) 8%,transparent);\n}\n.mi-launcher { display:flex; align-items:center; padding:3px; border-radius:99px; gap:2px; box-sizing:border-box; max-width:100% }\n.mi-launcher button, .mi-chat-title button, .mi-plan-actions button {\n  display:flex; background:transparent; color:inherit; cursor:pointer; border:0; min-width:28px; height:28px; padding:0;\n  border-radius:20px; position:relative; align-items:center; justify-content:center; gap:7px; font-size:13px; font-family:inherit;\n}\n.mi-launcher button:first-child:has(span) { padding:0 10px }\n.mi-launcher button > span { text-overflow:ellipsis; white-space:nowrap; overflow:hidden }\n.mi-launcher .mi-toggle-input .mi-icon { color:var(--mi-accent) }\n.mi-launcher .mi-toggle-chat { color:var(--mi-dim) }\n.mi-launcher button:is(:hover,[aria-expanded=true]), .mi-chat-title button:hover, .mi-plan-actions button:hover {\n  color:var(--mi-ink); background:var(--mi-hi);\n}\n.mi-launcher button:focus-visible, .mi-chat-title button:focus-visible, .mi-plan-actions button:focus-visible {\n  outline:2px solid var(--mi-accent); outline-offset:1px;\n}\n.mi-launcher button:disabled, .mi-plan-actions button:disabled { cursor:default; opacity:.5 }\n.mi-chat-title i,.mi-launcher i { display:block; width:6px; height:6px; border-radius:50%; background:var(--mi-dim); corner-shape:round }\n.mi-chat-title i.is-busy,.mi-launcher i { background:var(--mi-accent); box-shadow:0 0 0 3px color-mix(in srgb,var(--mi-accent) 18%,transparent) }\n.mi-launcher i { position:absolute; right:3px; top:4px }\n.mi-mini {\n  box-sizing:border-box; position:absolute; right:0; bottom:calc(100% + 10px);\n  width:min(385px,100%); height:min(365px,43vh,var(--mi-chat-space,380px)); min-height:0;\n  background:color-mix(in srgb,var(--mi-surface) 86%,transparent);\n  backdrop-filter:blur(9px) saturate(1.08);\n  border-radius:var(--mi-radius,24px); display:flex; flex-direction:column; overflow:hidden;\n}\n.mi-assist[data-open=true] .mi-mini { bottom:0; max-width:calc(100% - 80px) }\n[data-mi-width=xs] .mi-assist[data-open=true] .mi-mini { bottom:calc(100% + 6px); max-width:100%; height:min(345px,40vh,var(--mi-chat-space,380px) - 42px) }\n.mi-chat-title { display:flex; flex:none; align-items:center; gap:9px; padding:7px 13px 5px 18px; color:var(--mi-dim) }\n.mi-chat-title strong { color:var(--mi-ink); font-size:13px; line-height:1.5; font-weight:550; flex:1; text-align:left }\n.mi-chat-scroll {\n  flex:1; position:relative; display:flex; flex-direction:column; min-height:0; min-width:0; overflow:auto;\n  overscroll-behavior:contain; scrollbar-width:thin; overflow-wrap:anywhere; padding:0 0 10px; isolation:isolate;\n  --dsh-composer-height:0px; --dsh-conversation-viewport-height:300px; --dsh-conversation-content-width:100%;\n}\n.mi-chat-scroll [data-slot="conversation.session"] > div { width:100%; min-width:0; padding:0 }\n/* DSH reserves side gutters for the full-size turn navigator. Inside the\n   compact transcript those gutters would clip tool and message actions. */\n.mi-chat-scroll :has(> [data-chat-flow]) { padding-inline:0!important }\n.mi-chat-scroll [data-turn-tail] [data-clock] {\n  flex-wrap:wrap!important; height:auto!important; row-gap:3px; min-width:0; max-width:100%;\n}\n.mi-chat-scroll [data-turn-tail] [data-clock] > span:has(button) {\n  min-width:0; flex:0 0 auto; max-width:100%;\n}\n.mi-chat-scroll [data-chat-flow] { box-sizing:border-box; padding-inline:14px!important; max-width:100%!important }\n.mi-chat-scroll [data-chat-flow] > * { min-width:0; max-width:100% }\n.mi-chat-scroll pre { max-width:100%; overflow:auto }\n[data-mi-narrow] .mi-chat-scroll [data-chat-flow] { padding-inline:12px!important }\n[data-mi-narrow] .mi-chat-scroll [data-message-bubble] { padding-inline:10px!important }\n[data-mi-narrow] .mi-chat-scroll [data-turn-tail] [data-clock] { column-gap:5px!important; margin-inline:0!important }\n[data-mi-narrow] .mi-chat-scroll [data-chat-flow-kind] { min-width:0; overflow-wrap:anywhere }\n[data-mi-narrow] .mi-mini { border-radius:min(var(--mi-radius,20px),18px) }\n[data-mi-narrow] .mi-chat-title { padding:4px 8px 3px 12px }\n[data-mi-narrow] .mi-toggle-input span { max-width:calc(var(--mi-w) - 150px) }\n.mi-plan { padding:9px 13px 12px; flex:0 1 auto; overflow:auto; max-height:67%; min-height:0; border-top:1px solid var(--mi-hi); font-size:12px }\n.mi-plan summary { font-weight:550; cursor:pointer; line-height:1.6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-plan summary .mi-icon { vertical-align:-2px; margin-inline:1px 3px; color:var(--mi-dim); display:inline }\n.mi-plan ol { margin:6px 0; padding:0 0 0 19px; max-height:115px; overflow:auto; scrollbar-width:thin; overscroll-behavior:contain; overflow-wrap:anywhere }\n.mi-plan li { margin:5px 0 }\n.mi-plan p,.mi-plan small { display:block; margin:3px 0; color:var(--mi-dim); white-space:pre-wrap; line-height:1.45 }\n.mi-plan-actions { display:flex; align-items:center; flex-wrap:wrap-reverse; justify-content:flex-end; gap:6px; margin-top:7px }\n.mi-plan-actions button { font-size:12px; padding:2px 9px; line-height:1.3; height:auto; min-height:27px }\n.mi-plan-actions button.mi-plan-apply { color:var(--mi-ink); background:color-mix(in srgb,var(--mi-accent) 24%,transparent) }\n.mi-plan-actions button.mi-plan-apply:hover { background:color-mix(in srgb,var(--mi-accent) 38%,transparent) }\n[data-mi-narrow] .mi-plan { padding:6px 9px 8px }\n@media (prefers-reduced-transparency:reduce) { .mi-mini { background:var(--mi-surface); backdrop-filter:none } }\n';

// src/index.jsx
var inject = ["slots", "locale"];
var NS = "mo-infcanvas";
function isDark() {
  const root = document.documentElement;
  const paint = getComputedStyle(root);
  const theme = root.dataset.theme || root.getAttribute("data-color-scheme");
  if (theme === "dark" || theme === "light") return theme === "dark";
  const css = paint.getPropertyValue("--dsw-alias-bg-base").trim();
  if (/^#[0-9a-f]{6}$/i.test(css)) return parseInt(css.slice(1, 3), 16) < 130;
  if (paint.colorScheme === "dark" || paint.colorScheme === "light") return paint.colorScheme === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
function useDark() {
  const [dark, set] = import_react15.default.useState(isDark);
  import_react15.default.useEffect(() => {
    const current = matchMedia("(prefers-color-scheme: dark)");
    const update = () => set(isDark());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true });
    current.addEventListener("change", update);
    return () => {
      observer.disconnect();
      current.removeEventListener("change", update);
    };
  }, []);
  return dark;
}
function apply(ctx) {
  const editors = /* @__PURE__ */ new Map();
  const attach = installTranscript(ctx);
  ctx.effect(() => ctx.locale.register(NS, messages), "infcanvas: translations");
  const translate = ctx.locale.bind(NS);
  ctx.effect(() => {
    const tag = document.createElement("style");
    tag.dataset.plugin = "dsh-mo-infcanvas";
    tag.textContent = style_default + "\n" + tools_default + "\n" + flows_default + "\n" + assistant_default + "\n" + agreement_default;
    document.head.appendChild(tag);
    return () => {
      tag.remove();
      for (const editor of editors.values()) editor.save();
      editors.clear();
    };
  }, "infcanvas: stylesheet and editors");
  function CanvasView({ canvasSession, t = translate, ...host }) {
    const dark = useDark();
    const editor = import_react15.default.useMemo(() => {
      if (!canvasSession) return null;
      let current = editors.get(canvasSession);
      if (!current) {
        current = new Editor(canvasSession);
        editors.set(canvasSession, current);
        for (const [id, other] of editors) {
          if (editors.size <= 12) break;
          if (id !== canvasSession && !other.listeners.size && !other.task && other.saved === other.project) editors.delete(id);
        }
      }
      return current;
    }, [canvasSession]);
    if (!editor) return /* @__PURE__ */ import_react15.default.createElement("div", null, t("noSession"));
    return /* @__PURE__ */ import_react15.default.createElement(AgreementGate, { api: editor.api, key: canvasSession, dark, t }, /* @__PURE__ */ import_react15.default.createElement(
      Workspace,
      {
        editor,
        t,
        dark,
        host: host.useSession && host.useSessionStatus ? host : null,
        attach
      }
    ));
  }
  ctx.slots.inject("conversation.view", () => ctx.slots.register({
    name: "conversation.view",
    id: "mo-infcanvas",
    order: 1,
    label: () => translate("tab"),
    locale: NS,
    inject: (sessionId) => ({ canvasSession: sessionId })
  }, CanvasView));
}
return module.exports;
}});

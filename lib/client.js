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
var import_react22 = __toESM(require("react"), 1);

// src/projects.jsx
var import_react21 = __toESM(require("react"), 1);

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
var mediaVariable = (kind) => variable(kind, (key, label) => ({ key, label, kind, initial: "", resource: true }));
var readers = new Map(["text", "number", "boolean", "enum", "image", "audio", "video"].map((kind) => [kind, { kind, reader: true, inputs: [] }]));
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
var MAX_ARMS = 12;
var integer = (key, label, value) => number(key, label, value, -1e12, 1e12);
var control = { group: "controlFlow", control: true, kind: "flow" };
var tools = {
  execBranch: { ...control, inputs: [bool("condition", "condition", true)] },
  sequence: { ...control, inputs: [choice("count", "armCount", Array.from({ length: MAX_ARMS - 1 }, (_, i) => String(i + 2)))] },
  forLoop: { ...control, kind: "number", inputs: [integer("first", "firstIndex", 0), integer("last", "lastIndex", 2), integer("step", "loopStep", 1)] },
  ...Object.fromEntries(Object.keys(operators).map((role) => [role, operation(role, 2)])),
  varText: variable("text", text),
  varNumber: variable("number", numeric),
  varBoolean: variable("boolean", bool),
  varEnum: variable("enum", enumField),
  varImage: mediaVariable("image"),
  varAudio: mediaVariable("audio"),
  varVideo: mediaVariable("video"),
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
var toolInput = (spec, kind, port) => spec.media && spec.media === kind && port === kind ? { local: true, allowUrl: false, max: spec.max || 1 } : spec.inputs.some((f) => wired(f) && f.kind === kind && f.key === port) ? { max: 1, ...spec.variable && { local: true, allowUrl: true } } : null;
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
  const result = invalid.length ? { error: "badOption" } : spec.control ? { text: node.indexValue ?? "" } : spec.run ? { text: node.results[0]?.text || "" } : spec.symbol ? calculate(node.role, Object.values(values)) : transform(node.role, values);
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
    if (model.inputs?.image?.modes) fields.push({ port: "imageMode", type: "string", choices: Object.keys(model.inputs.image.modes) });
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
function primeValues(index2, order) {
  if (!order) {
    const degree = /* @__PURE__ */ new Map();
    order = [];
    for (const [id, edges] of index2.incoming) {
      degree.set(id, edges.length);
      if (!edges.length) order.push(id);
    }
    for (const id of order) for (const { to } of index2.outgoing.get(id)) {
      const count = degree.get(to) - 1;
      degree.set(to, count);
      if (!count) order.push(to);
    }
    if (order.length !== index2.nodes.size) throw Object.assign(new Error("cycle"), { code: "cycle" });
  }
  for (const id of order) {
    const node = index2.nodes.get(id);
    if (!node.flowIssue && (combining(node) || specFor(node))) textOutput(index2, id);
  }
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
  if (node.role === "literal") return node.value ?? "";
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
function ignoredFields(node, fields) {
  const saved = ["size", "aspect", "tier", "quality", "imageMode", "negative"].filter((key) => node[key] && !(key === "negative" && node.presetId));
  for (const [key, value] of Object.entries(node.options || {})) if (value !== "") saved.push("option:" + key);
  if (!saved.length) return [];
  const active = new Set(fields.map((f) => f.port));
  return saved.filter((port) => !active.has(port)).map((port) => port.replace(/^option:/, ""));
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
var variableRole = {
  text: "varText",
  number: "varNumber",
  boolean: "varBoolean",
  enum: "varEnum",
  image: "varImage",
  audio: "varAudio",
  video: "varVideo"
};
var isSetter = (node) => !!specFor(node)?.variable;
var isReader = (node) => node?.role === "readVariable";
var isAccess = (node) => isReader(node) || isSetter(node);
var isMedia = (kind) => ["image", "audio", "video"].includes(kind);
var UNKNOWN = Symbol("unevaluated");
var MAX_VARIABLES = 500;
function canRead(variable2, target) {
  return !!variable2 && variable2.kind === target.kind && (target.kind !== "enum" || sameBinding(variable2.binding, target.binding));
}
var nameKey = (title) => title.trim().normalize("NFKC").toLowerCase();
function freeName(variables, base) {
  const names2 = new Set(variables.map((v) => nameKey(v.title)));
  const stem = base.trim().slice(0, 120);
  let candidate = stem;
  for (let i = 2; names2.has(nameKey(candidate)); i++) {
    const suffix = " " + i;
    candidate = stem.slice(0, 120 - suffix.length) + suffix;
  }
  return candidate;
}
function variableList(board, root) {
  const local = (board.variables || []).map((node) => ({ node, key: node.id }));
  return root ? [...local, ...(root.variables || []).map((node) => ({ node, key: "@" + node.id, global: true }))] : local;
}
function displayValue(kind, value, t) {
  if (value === UNKNOWN) return "";
  if (value === void 0) return t("undefinedValue");
  if (isMedia(kind)) return value.name || t(kind);
  return kind === "boolean" ? t(value) : value;
}
function literal(node, value, issue) {
  const { id, kind, title, binding } = node;
  const media = isMedia(kind);
  return {
    id,
    kind,
    title,
    binding,
    role: "literal",
    prompt: "",
    ...media ? { url: value?.url || "", asset: value?.asset || "" } : { value: value === UNKNOWN ? "" : String(value ?? "") },
    ...value === UNKNOWN && { pendingValue: true },
    ...issue && { flowIssue: issue }
  };
}
function separateDeclarations(raw) {
  if (raw.variables !== void 0 || raw.exec !== void 0 || !raw.nodes.some(isAccess) || raw.edges.some((e) => !e)) return raw;
  const linked = new Set(raw.edges.map((e) => e.to));
  const readers2 = new Map(raw.edges.filter((e) => e.port === "variable").map((e) => [e.to, e.from]));
  const variables = [];
  const key = (id) => "v_" + id;
  const nodes = raw.nodes.map((n) => {
    if (!isAccess(n)) return n;
    if (isReader(n)) return { ...n, variableId: n.globalId ? "@" + key(n.globalId) : readers2.has(n.id) ? key(readers2.get(n.id)) : "missing_" + n.id };
    const { id, title, kind, binding } = n;
    const variableId = key(id);
    const v = { id: variableId, title, kind, ...kind === "enum" && { binding } };
    if (!linked.has(id)) {
      const value = n.params?.[n.conditional && n.params?.condition === "false" ? "b" : "a"];
      if (validInitial(kind, value)) v.value = String(value);
    }
    if (kind !== "enum" || binding) variables.push(v);
    if (!linked.has(id) && !n.conditional && v.value !== void 0)
      return { ...n, role: "readVariable", variableId, params: {} };
    return { ...n, variableId };
  });
  return { ...raw, nodes, variables, edges: raw.edges.filter((e) => e.port !== "variable") };
}
function validInitial(kind, value) {
  if (value === void 0 || value === null || value === "") return false;
  if (kind === "number") return !!String(value).trim() && Number.isFinite(Number(value));
  if (kind === "boolean") return ["true", "false"].includes(String(value));
  if (kind === "enum") return !!String(value).trim();
  return true;
}

// lib/control.js
var EXEC = "exec";
var ENTRY = "$start";
var mainStart = (x = 86, y = 26) => ({ id: ENTRY, kind: "flow", role: "start", x, y, title: "", prompt: "", ports: [] });
var isControl = (n) => !!specFor(n)?.control;
var executable = (n) => !!n && (executes(n) || !!specFor(n)?.variable || n.role === "call" || isControl(n));
var execInput = (n) => executable(n) || n?.role === "return";
var execOutput = (n) => executable(n) || n?.role === "start";
var controlLink = (id, from, to, out = EXEC) => ({ id, from, to, kind: EXEC, port: EXEC, ...out !== EXEC && { out } });
var armKey = (i) => EXEC + ":" + i;
var execPort = (port) => port === EXEC || port?.startsWith("exec:");
function arms(node) {
  switch (node?.role) {
    case "execBranch":
      return ["exec:true", "exec:false"];
    case "sequence":
      return Array.from({ length: Number(node.params.count) }, (_, i) => armKey(i));
    case "forLoop":
      return ["exec:body"];
    default:
      return [];
  }
}
function execIssue(nodes, edges, from, to, out = EXEC) {
  const source = nodes.get(from);
  if (!execOutput(source) || !execInput(nodes.get(to)) || out !== EXEC && !arms(source).includes(out)) return "wrongType";
  const used = edges.find((e) => e.from === from && (e.out || EXEC) === out);
  if (used?.to === to) return "duplicateLink";
  if (used || edges.some((e) => e.to === to)) return "execOccupied";
  const parents = new Map(edges.map((e) => [e.to, e.from]));
  for (let id = from; id; id = parents.get(id)) if (id === to) return "cycle";
  return "";
}
function readControl(raw, local, nodes, ids, identifier2, coordinate2, assert2) {
  const entry = local ? null : mainStart(raw.entry?.x, raw.entry?.y);
  if (entry) {
    assert2(coordinate2(entry.x) && coordinate2(entry.y));
    nodes.set(entry.id, entry);
  }
  const list = raw.exec ?? [];
  assert2(Array.isArray(list) && list.length <= nodes.size);
  const exec = [];
  for (const e of list) {
    assert2(e && identifier2(e.id) && !ids.has(e.id) && e.kind === EXEC && (e.out === void 0 || typeof e.out === "string") && !execIssue(nodes, exec, e.from, e.to, e.out));
    ids.add(e.id);
    exec.push(controlLink(e.id, e.from, e.to, e.out));
  }
  return { exec, ...entry && { entry } };
}
function ordered(layer) {
  const next = /* @__PURE__ */ new Map(), nodes = new Map(layer.nodes.map((n) => [n.id, n]));
  for (const edge of layer.exec || []) {
    if (!next.has(edge.from)) next.set(edge.from, /* @__PURE__ */ new Map());
    next.get(edge.from).set(edge.out || EXEC, edge.to);
  }
  const first = layer.nodes.find((n) => n.role === "start") || layer.entry;
  const ids = [], seen = /* @__PURE__ */ new Set();
  function walk(id) {
    while (id) {
      if (seen.has(id)) throw Object.assign(new Error("cycle"), { code: "cycle" });
      seen.add(id);
      ids.push(id);
      for (const port of arms(nodes.get(id))) walk(next.get(id)?.get(port));
      id = next.get(id)?.get(EXEC);
    }
  }
  walk(next.get(first?.id)?.get(EXEC));
  return ids;
}

// lib/flows.js
var MAX_PORTS = 64;
var MAX_FLOWS = 64;
var MAX_EXPANDED = 2e3;
var scopeKey = Symbol("workspace");
var boundary = (n) => n?.role === "start" || n?.role === "return";
var isCall = (n) => n?.role === "call";
var flowNode = (n) => boundary(n) || isCall(n);
var startOf = (flow) => flow?.nodes.find((n) => n.role === "start") || flow?.entry;
var returnOf = (flow) => flow?.nodes.find((n) => n.role === "return");
var needsPlan = (board) => !!(board.exec?.length || board.variables?.length) || board.nodes.some((n) => flowNode(n) || isAccess(n));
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
  return (index2.runtime || index2).nodes.get(id || edge.from);
}
function sheet(project, id) {
  const flow = id && project.flows?.find((f) => f.id === id);
  return flow ? { ...flow, flows: project.flows, [scopeKey]: project } : project;
}
function replaceSheet(project, id, board) {
  if (!id) return board;
  const { nodes, edges, frames, view, variables, exec } = board;
  return { ...project, flows: project.flows.map((f) => f.id === id ? { ...f, nodes, edges, frames, view, variables, exec } : f) };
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
function expandGraph(board, session) {
  const flows = flowMap(board);
  const nodes = [], edges = [], owners = /* @__PURE__ */ new Map(), outputs = /* @__PURE__ */ new Map(), instances = /* @__PURE__ */ new Map();
  const root = board[scopeKey], entry = startOf(board)?.id;
  const declarations = /* @__PURE__ */ new Map(), reads = /* @__PURE__ */ new Map(), writes = /* @__PURE__ */ new Map(), programs = /* @__PURE__ */ new Map(), calls = /* @__PURE__ */ new Map(), inputs = /* @__PURE__ */ new Map();
  const wired2 = /* @__PURE__ */ new Set(), activeWrites = /* @__PURE__ */ new Set(), control2 = /* @__PURE__ */ new Map(), starts = /* @__PURE__ */ new Map();
  for (const v of root?.variables || []) declarations.set("@" + v.id, v);
  let size = 0;
  function limit(n = 1) {
    size += n;
    if (size > MAX_EXPANDED) flowError("flowLimit");
  }
  function constant(id, port, value, owner, issue) {
    limit();
    nodes.push(literal({ ...port, id, title: port.name || "" }, value, issue));
    owners.set(id, owner);
    return id;
  }
  function instantiate(layer, prefix = "", owner, ancestors = [], parent, call, cache) {
    limit(layer.nodes.length);
    const local = new Map(layer.nodes.map((n) => [n.id, n]));
    for (const v of layer.variables || []) declarations.set(prefix + v.id, v);
    const program = ordered(layer).filter((id) => local.get(id)?.role !== "return").map((id) => prefix + id);
    const key = call ? prefix.slice(0, -1) : entry;
    programs.set(key, program);
    starts.set(key, prefix + startOf(layer).id);
    for (const e of layer.exec || []) {
      const from = prefix + e.from, to = prefix + e.to;
      wired2.add(to);
      if (!control2.has(from)) control2.set(from, /* @__PURE__ */ new Map());
      if (local.get(e.to)?.role !== "return") control2.get(from).set(e.out || EXEC, to);
    }
    const wires = new Map(layer.edges.map((e) => [endpoint(e.to, portOf(e)), e]));
    const children = /* @__PURE__ */ new Map(), resolved = /* @__PURE__ */ new Map(), busy = /* @__PURE__ */ new Set();
    function origin(edge) {
      return edge.out ? resolve(edge.from, edge.out) : prefix + edge.from;
    }
    function resolve(id, key2) {
      const name = endpoint(id, key2);
      if (resolved.has(name)) return resolved.get(name);
      if (busy.has(name) || busy.size > MAX_EXPANDED) flowError("cycle");
      busy.add(name);
      const node = local.get(id), port = portFor(node, "out", key2, flows);
      if (!port) flowError("badGraph");
      let result;
      if (node.role === "start") {
        const input = parent?.wires.get(endpoint(call.id, key2));
        const callId = prefix.slice(0, -1);
        const value = session?.inputs?.get(endpoint(callId, key2));
        if (value !== void 0) {
          result = prefix + "$in" + key2;
          limit();
          nodes.push(literal({ ...port, id: result }, value));
          owners.set(result, owner || id);
        } else result = input ? parent.origin(input) : constant(prefix + "$in" + key2, port, call?.params[key2] ?? port.value, owner || id);
        if (input) inputs.get(callId).set(key2, result);
      } else {
        const child = children.get(id);
        const source = child.wires.get(endpoint(child.end.id, key2));
        const outputKey = endpoint(prefix + id, key2);
        const captured = session?.returned?.get(outputKey);
        if (captured !== void 0) {
          result = prefix + id + "/$" + key2;
          limit();
          nodes.push(literal({ ...port, id: result }, captured));
          owners.set(result, owner || id);
        } else result = source ? child.origin(source) : constant(prefix + id + "/$" + key2, port, "", owner || id, "missingOutput");
        calls.get(prefix + id).set(key2, result);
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
        calls.set(id, /* @__PURE__ */ new Map());
        inputs.set(id, /* @__PURE__ */ new Map());
        owners.set(id, owner || id);
      } else if (!boundary(node)) {
        let copy = prefix ? { ...node, id } : node;
        if (prefix && executes(node)) {
          const key2 = id.slice(owner.length + 1);
          const item = cache.get(key2);
          copy = { ...copy, results: item?.kind === node.kind ? item.results : [], dirty: item?.kind !== node.kind || item.dirty };
          instances.set(id, { owner, key: key2 });
        }
        if (isAccess(node)) {
          const key2 = node.variableId?.startsWith("@") ? root ? node.variableId : node.variableId.slice(1) : prefix + node.variableId;
          (isReader(node) ? reads : writes).set(id, key2);
          if (session?.assigned.has(id)) copy = literal(copy, session.assigned.get(id));
          else if (!declarations.has(key2)) copy = { ...copy, flowIssue: "missingVariable" };
        }
        if (node.role === "forLoop") {
          const indexValue = session?.indices?.get(id);
          copy = { ...copy, indexValue, pendingValue: indexValue === void 0 };
        }
        if (session?.pending?.has(id)) copy = { ...copy, pendingValue: true, dirty: true, results: [] };
        nodes.push(copy);
        owners.set(id, owner || id);
      }
    }
    context.link = () => {
      for (const child of children.values()) child.link();
      for (const edge of layer.edges) {
        if (flowNode(local.get(edge.to)) || session?.assigned.has(prefix + edge.to)) continue;
        const { out, ...rest } = edge;
        edges.push({ ...rest, id: prefix + edge.id, from: origin(edge), to: prefix + edge.to });
      }
      for (const n of layer.nodes) if (!prefix || isCall(n) && wired2.has(prefix + n.id)) {
        for (const p of ports(n, "out", flows)) resolve(n.id, p.id);
      }
    };
    return context;
  }
  instantiate(board).link();
  function visitProgram(key) {
    for (const id of programs.get(key) || []) {
      if (writes.has(id)) activeWrites.add(writes.get(id));
      if (calls.has(id)) visitProgram(id);
    }
  }
  visitProgram(entry);
  const values = /* @__PURE__ */ new Map();
  for (const [key, variable2] of declarations) {
    const value = session?.values.has(key) ? session.values.get(key) : !session && activeWrites.has(key) ? UNKNOWN : variable2.value;
    values.set(key, value);
  }
  for (const [i, n] of nodes.entries()) if (reads.has(n.id)) {
    const key = reads.get(n.id), value = values.get(key);
    nodes[i] = literal(n, value, !declarations.has(key) ? "missingVariable" : value === void 0 ? "undefinedValue" : "");
  }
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
  return { board: { nodes, edges }, topology: ready, owners, outputs, instances, flows, entry, programs, starts, control: control2, calls, inputs, wired: wired2, reads, writes, declarations, values, activeWrites };
}

// lib/results.js
function configurationFor(catalog, node) {
  if (node.kind === "text") return catalog.textStamp || "";
  const model = catalog.models.find((m) => m.kind === node.kind && m.providerId === node.providerId && m.model === node.model);
  if (!model?.stamp || model.unavailable) return "";
  if (!node.presetId) return model.stamp;
  const preset = catalog.presets?.[node.kind]?.find((p) => p.id === node.presetId);
  return preset?.stamp ? model.stamp + preset.stamp : "";
}
var resultKey = (scope, node, kind) => JSON.stringify([scope || "", node, kind]);
var versionId = (r) => r.rid || r.asset || JSON.stringify([r.time, r.model, r.text?.slice(0, 160)]);
var byCreation = (a, b) => (a.issued ?? a.time * 1e3) - (b.issued ?? b.time * 1e3) || a.time - b.time;
function versionsOf(node, archived) {
  const results = /* @__PURE__ */ new Map();
  for (const r of archived || []) results.set(versionId(r), r);
  for (const r of node.results || []) results.set(versionId(r), r);
  return [...results.values()].sort(byCreation);
}

// lib/capabilities.js
var features = /* @__PURE__ */ new Set(["generate", "edit", "multi_image", "first_frame", "last_frame", "first_last_frames", "reference", "video", "audio", "inpaint", "outpaint", "layout"]);
var regions = ["inpaint", "outpaint"];
function capabilitiesOf(model) {
  const cap = model?.capabilities;
  if (model?.unavailable || cap?.version !== 1 || !Array.isArray(cap.features)) return;
  return cap;
}
function modelFeatures(model) {
  return capabilitiesOf(model)?.features.filter((f) => features.has(f)) || [];
}
function supportsRegion(model, mode, format) {
  const cap = capabilitiesOf(model);
  return model?.kind === "image" && regions.includes(mode) && cap?.features.includes(mode) && ["alpha", "white", "black"].includes(cap.maskFormat) && (!format || cap.maskFormat === format) && !!model.inputs?.image?.local;
}
var imageName = /^(?:ref-[a-f0-9-]{36}|mo-\d+-[a-f0-9]{8})\.(?:png|webp|jpg|jpeg|gif)$/;
var png = /^ref-[a-f0-9-]{36}\.png$/;
function readRegion(value) {
  if (!value || !regions.includes(value.mode) || !["alpha", "white", "black"].includes(value.format) || typeof value.mask !== "string" || !png.test(value.mask) || typeof value.source !== "string" || value.source.length > 140 || !imageName.test(value.source)) return;
  const { mode, format, mask, source, base } = value;
  if (mode !== "outpaint") return { mode, format, mask, source };
  if (typeof base !== "string" || !png.test(base)) return;
  const result = { mode, format, mask, source, base };
  if (value.pads !== void 0) {
    const pads = {};
    for (const key of ["top", "right", "bottom", "left"]) {
      const n = value.pads?.[key];
      if (!Number.isInteger(n) || n < 0 || n > 8192) return;
      pads[key] = n;
    }
    result.pads = pads;
  }
  return result;
}
function modeFor(model, fields, images, videos, audios = 0) {
  const modes = model?.inputs?.image?.modes;
  if (fields.imageMode) return fields.imageMode;
  if (!images || !modes) return "";
  if (modes.reference && (audios || videos && model.inputs.video?.imageModes?.includes("reference"))) return "reference";
  if (images === 1 && (modes.first_frame || !capabilitiesOf(model))) return "first_frame";
  if (images === 1 && modes.last_frame && !modes.reference) return "last_frame";
  return modes.reference ? "reference" : "first_last_frames";
}
function videoIssue(model, mode, fields, videos, waiting, images = 0, audios = 0) {
  const limits = capabilitiesOf(model)?.limits;
  if (!limits || model.kind !== "video") return "";
  if (audios && limits.audioNeedsVisual && !videos && !images) return "canvasAudioVisual";
  if (audios && images && mode !== "reference") return "badMode";
  if (images + videos + audios > limits.maxReferences) return "badCount";
  const options = fields.options || {};
  if (!waiting("option:duration")) {
    const duration = Number(options.duration ?? limits.defaultDuration);
    if (duration > limits.duration || videos && duration + videos > limits.videoBudget) return "canvasDuration";
    if (mode === "first_last_frames" && duration > limits.frameDuration) return "canvasFrameDuration";
    if (videos > 1 && duration > limits.multiVideoDuration) return "canvasVideoDuration";
  }
  if (mode === "first_last_frames" && limits.frameResolution && !waiting("option:resolution") && (options.resolution ?? limits.defaultResolution) !== limits.frameResolution) return "canvasFrameResolution";
  return "";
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
    const { id, x, y, width, height, title, note = "", color: color2 } = frame;
    assert2([x, y].every((v) => Number.isFinite(v) && Math.abs(v) < 1e8) && [width, height].every((v) => Number.isFinite(v) && v <= FRAME_MAX) && width >= FRAME_MIN.width && height >= FRAME_MIN.height && typeof title === "string" && title.length <= 120 && typeof note === "string" && note.length <= 2e3 && Number.isInteger(color2) && color2 >= 0 && color2 < tints.length);
    ids.add(id);
    return { id, x, y, width, height, title, note, color: color2 };
  });
}

// lib/graph.js
var MEDIA = ["image", "audio", "video"];
var TYPES = ["text", ...MEDIA];
var SCALARS = ["text", "number", "boolean", "enum"];
var KINDS = [...SCALARS, ...MEDIA];
var INPUTS = { image: ["text", "image"], audio: ["text", "audio"], video: ["text", "image", "video", "audio"] };
var MAX_NODES = 500;
var MIN_ZOOM = 0.1;
var MAX_ZOOM = 3;
var MAX_PROMPT = 16e3;
var clamp = (n, min, max) => Math.max(min, Math.min(n, max));
var uid = () => globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
var makeCall = (flowId, point) => ({ id: uid(), kind: "flow", role: "call", flowId, ...point, prompt: "", title: "", params: {}, cache: [] });
var emptyBoard = () => ({ version: 1, nodes: [], edges: [], frames: [], variables: [], exec: [], entry: mainStart(), view: { x: 0, y: 0, z: 1 } });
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
  return preferredModel(catalog, kind, (m) => !sourceIssue(source, m.inputs?.[source.kind]));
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
  if (isSetter(node)) {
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
    const input2 = toolInput(spec, kind, port);
    return input2 && kind === "enum" ? { ...input2, binding: node.binding } : input2;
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
  const input = findModel(catalog, node)?.inputs?.[kind] ?? null;
  if (input && kind === "image" && node.region) return { ...input, max: 1, allowUrl: false };
  return input;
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
function withControl(index2, board) {
  index2.exec = board.exec || [];
  if (board.entry && !board.nodes.some((n) => n.role === "start")) {
    index2.nodes.set(board.entry.id, board.entry);
    index2.incoming.set(board.entry.id, []);
    index2.outgoing.set(board.entry.id, []);
  }
  return index2;
}
function inspect(board, catalog, session) {
  if (!needsPlan(board)) {
    const index3 = inspectFlat(board, catalog);
    index3.flows = flowMap(board);
    return withControl(index3, board);
  }
  const plan = expandGraph(board, session);
  const runtime = inspectFlat(plan.board, catalog, plan.topology);
  if (session) {
    const changed = plan.board.nodes.filter((n) => session.done?.has(n.id) || n.indexValue !== void 0 || plan.activeWrites.has(plan.reads.get(n.id)) || n.role === "literal" && n.id.includes("/$"));
    runtime.volatile = descendants(runtime.outgoing, changed.map((n) => n.id), (e) => runtime.inactive.has(e.id));
  }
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
  return withControl(index2, board);
}
function inspectFlat(board, catalog, topology) {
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
    videoAudio: /* @__PURE__ */ new Set(),
    enums: board.nodes.some((n) => n.kind === "enum") ? enumEntries(catalog) : [],
    tools: /* @__PURE__ */ new Map(),
    pending: /* @__PURE__ */ new Set(),
    inactive: /* @__PURE__ */ new Set()
  };
  for (const edge of board.edges) {
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  if (board.edges.length) primeValues(index2, topology);
  for (const edge of board.edges) {
    const node = nodes.get(edge.to);
    const value = specFor(node)?.conditional ? toolValue(index2, node).values.condition : void 0;
    if (!activeInput(node, portOf(edge), value)) index2.inactive.add(edge.id);
  }
  const stale = [];
  for (const node of board.nodes) {
    const result = node.results?.[0];
    if (result?.config && (result.acceptedFor || result.config) !== configurationFor(catalog, node)) stale.push(node.id);
  }
  index2.stale = descendants(outgoing, stale, (edge) => index2.inactive.has(edge.id));
  for (const n of board.nodes) {
    if (n.pendingValue || n.role === "forLoop" && n.indexValue === void 0 || n.kind === "text" && executes(n) && (n.dirty || index2.stale.has(n.id) || !output(n))) index2.pending.add(n.id);
  }
  for (const id of index2.pending) {
    for (const e of outgoing.get(id)) {
      const target = nodes.get(e.to);
      if (!index2.inactive.has(e.id) && (SCALARS.includes(target.kind) || isSetter(target))) index2.pending.add(e.to);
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
      if (spec.auto && !edges2.length) issue2 = "emptySource";
      if (node.kind === "enum" && !index2.pending.has(node.id)) {
        const field = index2.enums.find((entry) => sameBinding(entry.binding, node.binding))?.field;
        if (!field) issue2 = "missingEnum";
        else if (parseField(field, data.text) === void 0) issue2 = "badOption";
      }
      for (const e of edges2) {
        const port = portOf(e);
        const rule = inputFor(node, e.kind, catalog, port, index2);
        const problem = sourceIssue(nodes.get(e.from), rule) || (spec.media && MEDIA.includes(e.kind) && ++count > rule.max ? "badCount" : data.invalid.includes(port) && !waiting(node.id, port) ? "badOption" : "");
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
    if (node.kind === "video" && (model?.inputs?.audio || edges.some((edge) => edge.kind === "audio"))) index2.videoAudio.add(node.id);
    const counts = {};
    let issue = "";
    if (!model?.inputs || model.unavailable) issue = "modelMissing";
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
    const imageInput = model?.inputs?.image;
    const video = model?.inputs?.video;
    const modePending = waiting(node.id, "imageMode");
    const mode = modeFor(model, fields, images, counts.video, counts.audio);
    if (node.region) {
      const source = nodes.get(edges.find((e) => e.kind === "image")?.from);
      if (!supportsRegion(model, node.region.mode, node.region.format)) issue ||= "canvasModeChanged";
      else if (images !== 1 || !source || source.dirty || index2.stale.has(source.id) || output(source) !== node.region.source) issue ||= "regionSourceChanged";
    }
    if (capabilitiesOf(model) && !modePending && node.kind === "video") {
      if (node.imageMode && !imageInput?.modes) issue ||= "badMode";
      if (!images && mode) issue ||= "referenceRequired";
      issue ||= videoIssue(model, mode, fields, counts.video || 0, (port) => waiting(node.id, port), images, counts.audio);
    }
    let imageProblem = "";
    if (images && imageInput) {
      const { modes, exact } = imageInput;
      if (exact && images + (node.region ? 1 : 0) !== exact) issue ||= "badCount";
      if (modes && !modePending) {
        if (!modes[mode] || counts.video && !video?.imageModes?.includes(mode) || counts.audio && mode !== "reference") imageProblem = "badMode";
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
        if (MEDIA.includes(edge.kind)) invalid.set(edge.id, invalid.get(edge.id) || imageProblem);
      }
      issue ||= imageProblem;
    }
    if (!issue && !model?.canGenerate && !images && !counts.audio && !counts.video) issue = "referenceRequired";
    if (issue) issues.set(node.id, issue);
  }
  for (const node of board.nodes) if (node.flowIssue) {
    const issue = issues.get(node.id);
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
function connectionIssue(index2, catalog, from, to, kind, port = kind, convert2 = false, out) {
  if (kind === EXEC) return execIssue(index2.nodes, index2.exec, from, to, out);
  const source = sourceNode(index2, from, out);
  const target = index2.nodes.get(to);
  if (!source || !target || source.kind !== kind && !(convert2 && conversionFor(index2, from, to, kind, out))) return "wrongType";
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
    ...node.region && { region: node.region },
    imageMode: references.some((r) => r.kind === "image") ? fields.imageMode : "",
    prompt: index2.fixed.has(node.id) ? "" : textAt(index2, node.id, "text", node.prompt),
    references
  };
}
function planRun(board, catalog, targets, session) {
  const index2 = inspect(board, catalog, session);
  return planData(index2.runtime || index2, catalog, expandTargets(index2, targets));
}
function expandTargets(index2, targets) {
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
    return expanded;
  }
  return targets;
}
function planData(index2, catalog, targets, done = /* @__PURE__ */ new Set(), controlled) {
  const requested = new Set(targets);
  const seen = /* @__PURE__ */ new Set();
  const order = [];
  function visit(id) {
    if (seen.has(id) || done.has(id)) return;
    seen.add(id);
    const node = index2.nodes.get(id);
    function fail2(code) {
      throw Object.assign(new Error(code), { code, node: id });
    }
    if (!node) fail2("badGraph");
    if (node.role === "forLoop" && !requested.has(id) && node.indexValue === void 0) fail2("loopIndexUnavailable");
    if (controlled?.has(id) && !requested.has(id)) fail2("assignmentOrder");
    if (index2.issues.has(id)) fail2(index2.issues.get(id));
    if (node.role === "literal") return;
    const spec = specFor(node);
    const condition = spec?.conditional && wireAt(index2, id, "condition");
    const deciding = condition && index2.pending.has(condition.from);
    if (isSetter(node)) {
      if (!requested.has(id)) fail2("assignmentOrder");
      if (isMedia(node.kind)) {
        const keys = deciding ? ["a", "b"] : [toolValue(index2, node).values.condition === "false" ? "b" : "a"];
        if (keys.some((port) => !wireAt(index2, id, port))) fail2("emptySource");
      }
    }
    const reusable = !requested.has(id) && output(node) && !node.dirty && !index2.stale?.has(id) && !(controlled && index2.volatile?.has(id));
    if (spec || combining(node)) {
      if (spec?.run && reusable) return;
      if (!spec?.control && !spec?.run && !isSetter(node) && !index2.pending.has(id) && !textOutput(index2, id).trim()) fail2("emptySource");
      if (node.role === "writeText" && !index2.incoming.get(id).length && !node.params.text.trim() && !node.params.instruction.trim()) fail2("emptyPrompt");
      if (deciding) {
        visit(condition.from);
        const before = order.length;
        for (const edge of index2.incoming.get(id)) if (edge !== condition) visit(edge.from);
        if (order.length !== before) fail2("pendingCondition");
      } else for (const edge of index2.incoming.get(id)) if (!index2.inactive.has(edge.id)) visit(edge.from);
      if (spec?.run) order.push(id);
      return;
    }
    if (!generating(node)) {
      if (node.kind === "text" ? !node.prompt.trim() : !node.asset && !node.url.trim()) fail2("emptySource");
      return;
    }
    if (reusable) return;
    const prompt = requestFor(node, index2).prompt;
    if (!prompt.trim() && !fixed(presetOf(catalog, node)) && !index2.pending.has(wireAt(index2, id, "text")?.from)) fail2("emptyPrompt");
    if (prompt.length > MAX_PROMPT) fail2("tooLarge");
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
  const ids = /* @__PURE__ */ new Set(), names2 = /* @__PURE__ */ new Set();
  return list.map((p) => {
    assert(p && identifier(p.id) && p.id.startsWith("p_") && !ids.has(p.id) && KINDS.includes(p.kind) && bounded(p.name, 80) && p.name.trim() && !names2.has(nameKey(p.name)) && bounded(p.value, MAX_PROMPT));
    ids.add(p.id);
    names2.add(nameKey(p.name));
    const { id, name, kind, value } = p;
    assert(kind !== "boolean" || value === "true" || value === "false");
    const binding = kind === "enum" && readBinding(p.binding);
    assert(kind !== "enum" || binding);
    return { id, name, kind, value, ...binding && { binding } };
  });
}
function readDeclarations(list) {
  assert(Array.isArray(list) && list.length <= MAX_VARIABLES);
  const names2 = /* @__PURE__ */ new Set(), ids = /* @__PURE__ */ new Set();
  return list.map((v) => {
    assert(v && identifier(v.id) && !ids.has(v.id) && KINDS.includes(v.kind) && bounded(v.title, 120) && v.title.trim() && !names2.has(nameKey(v.title)));
    ids.add(v.id);
    names2.add(nameKey(v.title));
    const { id, kind, value } = v;
    const declaration = { id, kind, title: v.title.trim() };
    if (kind === "enum") {
      declaration.binding = readBinding(v.binding);
      assert(declaration.binding);
    }
    if (value === void 0) return declaration;
    if (isMedia(kind)) {
      assert(value && bounded(value.asset, 140) && bounded(value.url, 8192) && !!value.url !== !!value.asset && bounded(value.name || "", 120));
      assert(!value.url || remoteKind(value.url));
      declaration.value = { asset: value.asset, url: value.url, name: value.name || "" };
    } else {
      assert(bounded(value, MAX_PROMPT));
      if (kind === "number") assert(value.trim() && Number.isFinite(Number(value)));
      if (kind === "boolean") assert(value === "true" || value === "false");
      if (kind === "enum") assert(value.trim());
      declaration.value = value;
    }
    return declaration;
  });
}
function checkAccess(layer, globals) {
  const variables = new Map(layer.variables.map((v) => [v.id, v]));
  for (const n of layer.nodes) if (isAccess(n)) {
    const v = n.variableId.startsWith("@") ? globals?.get(n.variableId.slice(1)) : variables.get(n.variableId);
    if (v) {
      assert(canRead(v, n));
      n.title = v.title;
    }
  }
}
function readResult(kind, r) {
  assert(r && Number.isSafeInteger(r.time) && bounded(r.model, 512));
  const meta = { time: r.time, model: r.model };
  if (r.rid !== void 0) {
    assert(identifier(r.rid) && Number.isSafeInteger(r.issued) && r.issued >= 0);
    Object.assign(meta, { rid: r.rid, issued: r.issued });
    for (const key of ["config", "acceptedFor"]) if (r[key] !== void 0) {
      assert(typeof r[key] === "string" && /^(?:[a-f0-9]{32}){1,2}$/.test(r[key]));
      meta[key] = r[key];
    }
  }
  if (kind === "text") {
    assert(bounded(r.text, MAX_PROMPT));
    return { text: r.text, ...meta };
  }
  assert(bounded(r.asset, 140));
  return { asset: r.asset, ...meta };
}
function readBoard(raw) {
  if (raw?.[scopeKey]) {
    const doc = readBoard(replaceSheet(raw[scopeKey], raw.id, raw));
    return sheet(doc, raw.id);
  }
  const list = raw?.flows ?? [];
  assert(Array.isArray(list) && list.length <= MAX_FLOWS);
  const flows = /* @__PURE__ */ new Map(), names2 = /* @__PURE__ */ new Set();
  for (const f of list) {
    assert(f && identifier(f.id) && !flows.has(f.id) && bounded(f.title, 120) && f.title.trim() && !names2.has(nameKey(f.title)) && Array.isArray(f.nodes) && f.nodes.length <= MAX_NODES);
    const terminals = f.nodes.filter(boundary);
    assert(terminals.length === 2 && startOf(f) && returnOf(f));
    flows.set(f.id, { nodes: terminals.map((n) => ({ role: n.role, ports: readPorts(n.ports) })) });
    names2.add(nameKey(f.title));
  }
  const project = readLayer(raw, flows, false);
  checkAccess(project);
  if (!list.length) return project;
  project.flows = list.map((f) => ({ ...readLayer(f, flows, true), id: f.id, title: f.title }));
  const all = flowMap(project);
  const globals = new Map(project.variables.map((n) => [n.id, n]));
  for (const f of project.flows) {
    checkAccess(f, globals);
    for (const n of f.nodes) {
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
  raw = separateDeclarations(raw);
  const variables = readDeclarations(raw.variables ?? []);
  function resultsOf(node) {
    assert(Array.isArray(node.results) && node.results.length <= 12);
    return node.results.map((r) => readResult(node.kind, r));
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
    assert(node && typeof node.role === "string" && identifier(node.id) && !map.has(node.id) && (KINDS.includes(node.kind) || spec?.control) && (node.role === "source" && TYPES.includes(node.kind) || generating(node) && MEDIA.includes(node.kind) || combining(node) && node.kind === "text" || spec && spec.kind === node.kind) && coordinate(node.x) && coordinate(node.y) && bounded(node.title, 120) && bounded(node.prompt, MAX_PROMPT));
    const { id, kind, role, x, y, title, prompt } = node;
    const base = { id, kind, role, x, y, title, prompt };
    map.set(id, base);
    if (spec) {
      assert(node.params && typeof node.params === "object" && !Array.isArray(node.params));
      if (spec.symbol) {
        assert(Object.keys(node.params).length === spec.inputs.length && spec.inputs.every((f) => Object.hasOwn(node.params, f.key)));
      }
      if (spec.variable || spec.reader) {
        const key = node.variableId;
        assert(identifier(key) || local && typeof key === "string" && key.startsWith("@") && identifier(key.slice(1)));
        base.variableId = key;
        if (spec.variable) {
          assert(typeof node.conditional === "boolean");
          base.conditional = node.conditional;
        }
      }
      const full = spec.variable ? specFor({ role }) : spec;
      const params = parameters(full);
      for (const f of full.inputs) {
        const v = node.params[f.key] ?? params[f.key];
        assert(bounded(v, MAX_PROMPT) && (!f.choices || f.choices.includes(v)));
        params[f.key] = v;
      }
      if (kind === "enum") base.binding = readBinding(node.binding);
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
    const region = readRegion(node.region);
    if (node.region != null) assert(kind === "image" && region);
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
      ...region && { region },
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
    assert(flowNode(target) ? field && field.kind === e.kind && (e.kind !== "enum" || sameBinding(origin.binding, field.binding)) : isReader(target) ? false : tool ? toolInput(tool, e.kind, port) : combining(target) ? e.kind === "text" && target.parts.some((_, i) => port === partKey(i)) : generating(target) && (scalar ? port === "text" || parameter(port) : sockets(target).includes(e.kind) && port === e.kind));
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
  const control2 = readControl(raw, local, map, ids, identifier, coordinate, assert);
  return { version: 1, nodes, edges, frames, variables, ...control2, view: { x: view.x, y: view.y, z: view.z } };
}

// lib/execution.js
function runTargets(board, index2, scope) {
  const graph = index2.runtime || index2, plan = index2.plan;
  const ownerOf = (id) => plan?.owners.get(id) || id;
  const start = startOf(board)?.id;
  const program = plan?.programs.get(start) || [];
  const detached = board.exec?.length && !board.exec.some((edge) => edge.from === start);
  if ((program.length || detached) && (!scope || scope.some((n) => n.id === start))) return [start];
  let pool = scope || board.nodes;
  const actions = pool.filter((n) => program.includes(n.id) || isCall(n) && plan?.programs.get(n.id)?.length);
  if (scope && actions.length === scope.length) return actions.map((n) => n.id);
  if (plan) {
    const allowed = new Set(pool.map((n) => n.id));
    const exposed = plan.exposed;
    pool = plan.board.nodes.filter((n) => {
      const owner = ownerOf(n.id);
      if (!allowed.has(owner)) return false;
      if (owner === n.id || exposed.has(n.id)) return true;
      const call = index2.nodes.get(owner);
      return isCall(call) && !index2.flows.get(call.flowId).nodes.find((x) => x.role === "return").ports.length;
    });
  }
  const ids = new Set(pool.map((n) => n.id));
  const sinks = new Set(pool.filter((n) => !isSetter(n) && !graph.outgoing.get(n.id).some((e) => ids.has(e.to))).map((n) => n.id));
  const live = new Set(sinks);
  for (const id of live) for (const e of graph.incoming.get(id)) {
    if (ids.has(e.from) && !graph.inactive.has(e.id)) live.add(e.from);
  }
  const scheduled = pool.filter((n) => live.has(n.id) && (executes(n) || sinks.has(n.id) && graph.pending.has(n.id))).map((n) => n.id);
  return [.../* @__PURE__ */ new Set([...actions.map((n) => n.id), ...scheduled.filter((id) => !actions.some((n) => ownerOf(id) === n.id))])];
}
var freshRun = () => ({ values: /* @__PURE__ */ new Map(), assigned: /* @__PURE__ */ new Map(), returned: /* @__PURE__ */ new Map(), inputs: /* @__PURE__ */ new Map(), pending: /* @__PURE__ */ new Set(), indices: /* @__PURE__ */ new Map(), done: /* @__PURE__ */ new Set() });
function fail(code, node) {
  throw Object.assign(new Error(code), { code, node });
}
function valueAt(index2, id, preview) {
  const n = index2.nodes.get(id);
  if (!n) fail("badGraph", id);
  if (index2.issues.has(id)) fail(index2.issues.get(id), id);
  if (preview && (index2.pending.has(id) || n.pendingValue)) return UNKNOWN;
  if (isMedia(n.kind)) {
    if (isSetter(n)) {
      const branch = toolValue(index2, n).values.condition === "false" ? "b" : "a";
      const edge = wireAt(index2, id, branch);
      if (!edge) fail("emptySource", id);
      return valueAt(index2, edge.from, preview);
    }
    const asset = output(n) || "", url = n.url || "";
    if (!asset && !url) fail("emptySource", id);
    return { asset, url, name: (n.title || "").slice(0, 120) };
  }
  return textOutput(index2, id);
}
function advance(session, index2, step, preview = false) {
  const { plan, runtime } = index2;
  const { id, type } = step;
  if (type === "assign") {
    const key = plan.writes.get(id);
    if (!plan.declarations.has(key)) fail("missingVariable", id);
    const value = valueAt(runtime, id, preview);
    return {
      ...session,
      values: new Map(session.values).set(key, value),
      assigned: new Map(session.assigned).set(id, value)
    };
  }
  const field = type === "enter" ? "inputs" : "returned";
  const boundary2 = type === "enter" ? plan.inputs.get(id) : plan.calls.get(id);
  const copy = new Map(session[field]);
  for (const [key, source] of boundary2) {
    if (session.done.has(source) && executes(runtime.nodes.get(source))) continue;
    copy.set(endpoint(id, key), valueAt(runtime, source, preview));
  }
  return { ...session, [field]: copy };
}
var MAX_ITERATIONS = 100;
var MAX_STEPS = 2e3;
var snapshots = ["values", "assigned", "inputs", "returned", "indices"];
function fork(state) {
  const copy = { pending: new Set(state.pending), done: new Set(state.done) };
  for (const key of snapshots) copy[key] = new Map(state[key]);
  return copy;
}
function join(state, children) {
  const result = fork(state);
  for (const child of children) {
    for (const key of snapshots) for (const [k, v] of child[key])
      if (!state[key].has(k) || state[key].get(k) !== v) result[key].set(k, v);
    for (const id of child.done) result.done.add(id);
    for (const id of child.pending) result.pending.add(id);
  }
  return result;
}
function iteration(state, { id, value, reset }) {
  const next = fork(state);
  for (const key of reset) {
    next.done.delete(key);
    next.pending.delete(key);
    next.assigned.delete(key);
  }
  for (const field of ["values", "inputs", "returned"]) for (const key of next[field].keys()) {
    const pos = key.lastIndexOf("/");
    if (pos >= 0 && reset.has(key.slice(0, pos))) next[field].delete(key);
  }
  if (value === void 0) {
    next.indices.delete(id);
    next.done.delete(id);
  } else {
    next.indices.set(id, String(value));
    next.done.add(id);
  }
  return next;
}
function branchValue(runtime, id) {
  if (runtime.pending.has(wireAt(runtime, id, "condition")?.from)) return UNKNOWN;
  const value = toolValue(runtime, runtime.nodes.get(id)).values.condition;
  if (value !== "true" && value !== "false") fail("badOption", id);
  return value;
}
function range(runtime, id) {
  if (runtime.incoming.get(id).some((e) => runtime.pending.has(e.from))) fail("loopPending", id);
  const values = toolValue(runtime, runtime.nodes.get(id)).values;
  const [first, last, step] = [values.first, values.last, values.step].map(Number);
  if (![first, last, step].every(Number.isSafeInteger) || !step) fail("loopStepInvalid", id);
  const count = Math.max(0, Math.floor((last - first) / step) + 1);
  if (count > MAX_ITERATIONS) fail("iterationLimit", id);
  return Array.from({ length: count }, (_, i) => first + i * step);
}
function programBoard(board, targets) {
  const start = startOf(board)?.id;
  if (targets.length !== 1 || targets[0] !== start || !board.exec?.length) return board;
  const active = /* @__PURE__ */ new Set([start]);
  for (const link of board.exec) {
    active.add(link.from);
    active.add(link.to);
  }
  const incoming = /* @__PURE__ */ new Map();
  for (const edge of board.edges) {
    if (!incoming.has(edge.to)) incoming.set(edge.to, []);
    incoming.get(edge.to).push(edge.from);
  }
  for (const id of active) for (const parent of incoming.get(id) || []) active.add(parent);
  const nodes = board.nodes.filter((node) => active.has(node.id) || node.role === "return");
  if (nodes.length === board.nodes.length) return board;
  return { ...board, nodes, edges: board.edges.filter((edge) => active.has(edge.to)) };
}
function prepareRun(board, catalog, targets, live) {
  const start = startOf(board)?.id;
  const first = inspect(board, catalog, live);
  const plan = first.plan, main = plan?.programs.get(start) || [];
  for (const id of targets) if ((plan?.writes.has(id) || isControl(first.nodes.get(id))) && !main.includes(id)) fail("assignmentOrder", id);
  const selected = targets.filter((id) => main.includes(id));
  const through = targets.includes(start) ? main.length : Math.max(0, ...selected.map((id) => main.indexOf(id) + 1));
  const standalone = targets.filter((id) => plan?.programs.get(id)?.length && id !== start && !selected.includes(id));
  if (targets.includes(start) && board.exec?.length && !board.exec.some((e) => e.from === start)) fail("assignmentOrder", start);
  if (!through && !standalone.length) {
    const order2 = planRun(board, catalog, targets, live || freshRun());
    return { order: order2, steps: order2.map((id) => ({ type: "task", id })), program: false };
  }
  const order = [];
  let size = 0, uncertain = false;
  const next = (id, port = EXEC) => plan.control.get(id)?.get(port);
  const make = (session) => ({ session, steps: [], touched: /* @__PURE__ */ new Set(), writes: /* @__PURE__ */ new Set(), width: 0 });
  const root = make(freshRun());
  function push(scope, step) {
    if (++size > MAX_STEPS) fail("executionLimit", step.id);
    scope.steps.push(step);
    scope.touched.add(step.id);
    if (step.type === "task" || step.type === "assign") order.push(step.id);
    if (step.type === "task") scope.width = Math.max(scope.width, 1);
  }
  function absorb(scope, child) {
    for (const key of child.writes) scope.writes.add(key);
    for (const key of child.touched) scope.touched.add(key);
    scope.width = Math.max(scope.width, child.width);
  }
  const program = programBoard(board, targets);
  const graph = (scope) => inspect(program, catalog, scope.session);
  function inputs(scope, ids, explicit) {
    const { done, pending } = scope.session;
    for (const id of ids) if (id !== explicit && !done.has(id) && (plan.writes.has(id) || plan.wired.has(id)))
      fail("assignmentOrder", plan.owners.get(id));
    const index2 = graph(scope);
    const jobs = planData(index2.runtime, catalog, ids, done, plan.wired);
    for (const id of jobs) {
      if (plan.wired.has(id) && explicit !== id) fail("assignmentOrder", plan.owners.get(id));
      push(scope, { type: "task", id });
      done.add(id);
      pending.add(id);
    }
    if (!jobs.length) return index2;
  }
  function commit(scope, type, id, index2) {
    const step = { type, id };
    scope.session = advance(scope.session, index2 || graph(scope), step, true);
    push(scope, step);
    if (type === "assign") {
      scope.writes.add(plan.writes.get(id));
      scope.session.done.add(id);
    }
  }
  function forkChains(scope, node) {
    const id = node.id, parallel = node.role === "sequence";
    const choice2 = parallel ? void 0 : branchValue(graph(scope).runtime, id);
    const dynamic = choice2 === UNKNOWN;
    const paths2 = parallel || dynamic ? arms(node) : ["exec:" + choice2];
    const children = [], owners = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set();
    let width = 0;
    for (const port of paths2) {
      const child = make(fork(scope.session));
      walk(child, next(id, port));
      if (parallel) {
        for (const key of child.writes) {
          if (owners.has(key)) fail("parallelWrite", id);
          owners.add(key);
        }
        for (const key of child.touched) {
          if (seen.has(key)) fail("parallelDependency", id);
          seen.add(key);
        }
        width += child.width;
      }
      absorb(scope, child);
      children.push(child);
    }
    if (width > MAX_ARMS) fail("parallelLimit", id);
    scope.width = Math.max(scope.width, width);
    const branches = children.map((c) => c.steps);
    push(scope, { type: parallel ? "parallel" : "branch", id, branches, choice: choice2 });
    const states = children.map((c) => c.session);
    if (parallel) scope.session = join(scope.session, states);
    else if (!dynamic) scope.session = states[0];
    else {
      uncertain = true;
      const [a, b] = states;
      const before = scope.session;
      const merged = fork(before);
      for (const key of new Set(children.flatMap((c) => [...c.writes]))) {
        const value = (s) => s.values.has(key) ? s.values.get(key) : plan.declarations.get(key)?.value;
        if (value(a) !== void 0 && value(b) !== void 0)
          merged.values.set(key, value(a) === value(b) ? value(a) : UNKNOWN);
      }
      for (const key of a.done) if (b.done.has(key)) merged.done.add(key);
      for (const key of [...a.pending, ...b.pending]) merged.pending.add(key);
      scope.session = merged;
    }
  }
  function loop(scope, id) {
    const values = range(graph(scope).runtime, id);
    push(scope, { type: "range", id, values });
    const reset = /* @__PURE__ */ new Set();
    for (const value of values) {
      const step = { type: "index", id, value, reset: new Set(reset) };
      push(scope, step);
      const child = make(iteration(scope.session, step));
      walk(child, next(id, "exec:body"));
      for (const key of child.touched) reset.add(key);
      absorb(scope, child);
      scope.steps.push(...child.steps);
      scope.session = child.session;
    }
    const leave = { type: "index", id, reset: /* @__PURE__ */ new Set() };
    push(scope, leave);
    scope.session = iteration(scope.session, leave);
  }
  function schedule(scope, id) {
    if (plan.calls.has(id)) {
      scope.touched.add(id);
      const args = graph(scope).plan.inputs.get(id);
      if (args.size) {
        inputs(scope, [...args.values()]);
        commit(scope, "enter", id);
      }
      walk(scope, next(plan.starts.get(id)));
      const outputs = [...graph(scope).plan.calls.get(id).values()];
      if (outputs.length) {
        inputs(scope, outputs);
        commit(scope, "return", id);
      }
      return;
    }
    const node = first.runtime.nodes.get(id);
    if (!node) fail("badGraph", id);
    const ready = inputs(scope, [id], id);
    if (isControl(node)) {
      if (node.role === "forLoop") loop(scope, id);
      else forkChains(scope, node);
    } else if (plan.writes.has(id)) commit(scope, "assign", id, ready);
    else if (!executes(node)) fail("badGraph", id);
  }
  function walk(scope, id, limit) {
    for (; id && (!limit || limit.has(id)); id = next(id)) schedule(scope, id);
  }
  if (through) walk(root, next(start), new Set(main.slice(0, through)));
  for (const id of standalone) schedule(root, id);
  const remaining = targets.filter((id) => id !== start && !selected.includes(id) && !standalone.includes(id));
  if (remaining.length) inputs(root, expandTargets(graph(root), remaining));
  return { steps: root.steps, order, program: true, uncertain };
}
function dependencies(index2, step, latest, state) {
  const runtime = index2.runtime || index2;
  const { id, type } = step;
  const roots = type === "enter" ? index2.plan.inputs.get(id).values() : type === "return" ? index2.plan.calls.get(id).values() : [id];
  const seen = /* @__PURE__ */ new Set(), wait = /* @__PURE__ */ new Set();
  function visit(key, root = false) {
    if (seen.has(key)) return;
    seen.add(key);
    if (!root && state.done.has(key)) {
      const job = latest.get(key);
      if (job) wait.add(job);
      return;
    }
    const incoming = runtime.incoming.get(key) || [];
    const condition = incoming.find((e) => e.port === "condition");
    if (condition) {
      const before = wait.size;
      visit(condition.from);
      if (wait.size > before) return;
    }
    for (const edge of incoming) if (!runtime.inactive.has(edge.id)) visit(edge.from);
  }
  const boundary2 = type === "enter" || type === "return";
  for (const key of roots) {
    if (boundary2 && state.done.has(key) && executes(runtime.nodes.get(key))) continue;
    visit(key, !boundary2);
  }
  return wait;
}
async function playRun(run, hooks) {
  const { inspect: current, catalog, stopped, progress, publish, task } = hooks;
  const running = /* @__PURE__ */ new Set(), latest = /* @__PURE__ */ new Map();
  let failure2, lastYield = Date.now();
  const failed = (error2, id) => {
    error2.node ||= id;
    failure2 ||= error2;
    hooks.failed?.(failure2);
  };
  function launch(step, index2) {
    const { id } = step;
    progress(id, true);
    const job = task(step, index2).catch((error2) => failed(error2, id)).finally(() => {
      running.delete(job);
      if (latest.get(id) === job) latest.delete(id);
      progress(id, false);
    });
    latest.set(id, job);
    running.add(job);
    return job;
  }
  function skipped(steps, ids = []) {
    for (const step of steps) {
      if (step.type === "task" || step.type === "assign") ids.push(step.id);
      for (const branch of step.branches || []) skipped(branch, ids);
    }
    return ids;
  }
  async function play(steps, state, visible) {
    for (const step of steps) {
      if (hooks.yield && Date.now() - lastYield >= 12) {
        await hooks.yield();
        lastYield = Date.now();
      }
      if (stopped() || failure2) break;
      const { id, type } = step;
      try {
        if (type === "parallel") {
          const children = await Promise.all(step.branches.map((arm) => play(arm, fork(state), false)));
          if (stopped() || failure2) break;
          state = join(state, children);
        } else if (type === "index") state = iteration(state, step);
        else {
          let index2 = current(state);
          while (latest.size && !step.job) {
            const waits = dependencies(index2, step, latest, state);
            if (!waits.size) break;
            hooks.waiting?.(id, true);
            try {
              await Promise.all(waits);
            } finally {
              hooks.waiting?.(id, false);
            }
            if (stopped() || failure2) break;
            index2 = current(state);
          }
          if (stopped() || failure2) break;
          const runtime = index2.runtime || index2;
          if (type === "enter" || type === "return") state = advance(state, index2, step);
          else if (type === "branch") {
            const value = branchValue(runtime, id);
            if (value === UNKNOWN || step.choice !== UNKNOWN && step.choice !== value) fail("pendingCondition", id);
            const arm = step.choice === UNKNOWN && value === "false" ? 1 : 0;
            if (step.choice === UNKNOWN) hooks.skipped?.(skipped(step.branches[1 - arm]));
            state = await play(step.branches[arm], state, visible);
          } else if (type === "range") {
            const actual = range(runtime, id);
            if (actual.length !== step.values.length || actual.some((v, i) => v !== step.values[i])) fail("loopPending", id);
          } else {
            if (!step.job) {
              const jobs = planData(runtime, catalog, [id], state.done, index2.plan?.wired);
              if (jobs.some((job) => job !== id)) fail("assignmentOrder", id);
            }
            if (type === "assign") {
              progress(id, true);
              try {
                state = advance(state, index2, step);
              } finally {
                progress(id, false);
              }
            } else {
              while (running.size >= MAX_ARMS && !stopped() && !failure2) await Promise.race(running);
              if (stopped() || failure2) break;
              const job = launch(step, index2);
              if (specFor(runtime.nodes.get(id))?.run === "local") await job;
            }
            state.done.add(id);
          }
        }
        if (visible && run.program) publish(state);
      } catch (error2) {
        failed(error2, id);
        break;
      }
    }
    return state;
  }
  const initial = run.program || !hooks.live ? freshRun() : fork(hooks.live);
  initial.done.clear();
  const result = await play(run.steps, initial, true);
  await Promise.all(running);
  if (failure2) throw failure2;
  return result;
}

// src/wire-path.js
function wirePath(clip) {
  let path = "", endX, endY;
  function start(x, y) {
    if (x !== endX || y !== endY) path += "M" + x + "," + y;
  }
  function cubic(x, y, u, v, s, t, a, b, depth = 0) {
    if (clip) {
      const left = Math.min(x, u, s, a), right = Math.max(x, u, s, a);
      const top = Math.min(y, v, t, b), bottom = Math.max(y, v, t, b);
      if (right < clip.left || left > clip.right || bottom < clip.top || top > clip.bottom) return;
      if (depth < 20 && (right - left > clip.right - clip.left || bottom - top > clip.bottom - clip.top)) {
        const i = (x + u) / 2, j = (y + v) / 2, k = (u + s) / 2, l = (v + t) / 2, m = (s + a) / 2, n = (t + b) / 2;
        const p = (i + k) / 2, q = (j + l) / 2, r = (k + m) / 2, w = (l + n) / 2;
        const cx = (p + r) / 2, cy = (q + w) / 2;
        cubic(x, y, i, j, p, q, cx, cy, depth + 1);
        cubic(cx, cy, r, w, m, n, a, b, depth + 1);
        return;
      }
    }
    start(x, y);
    path += " C" + u + "," + v + " " + s + "," + t + " " + a + "," + b;
    endX = a;
    endY = b;
  }
  function horizontal(x, y, to) {
    if (clip) {
      if (y < clip.top || y > clip.bottom || to < clip.left || x > clip.right) return;
      x = Math.max(x, clip.left);
      to = Math.min(to, clip.right);
    }
    start(x, y);
    path += " H" + to;
    endX = to;
    endY = y;
  }
  return { cubic, horizontal, get path() {
    return path;
  } };
}

// src/layout.js
var WIDTH = 298;
var COMPACT_WIDTH = 52;
var COMPACT_HEIGHT = 28;
function widthOf(node) {
  const spec = specFor(node);
  if (node.id === ENTRY) return 164;
  if (node.width !== void 0) return node.width;
  if (spec?.control) return node.role === "forLoop" ? 296 : node.role === "sequence" ? 226 : 244;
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
  if (spec.control) {
    const top2 = 48, fields2 = spec.inputs.filter(wired), outputs = arms(node);
    const row = node.role === "sequence" ? 30 : 36;
    const at = (i) => top2 + 15 + i * row;
    fields2.forEach((field, i) => pins.set(field.key, at(i)));
    const arrows = new Map(outputs.map((key, i) => [key, at(i)]));
    const complete = at(Math.max(outputs.length, fields2.length)) + 3;
    arrows.set(EXEC, complete);
    return { pins, top: top2, fields: fields2, arrows, out: at(1), height: complete + 20 };
  }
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
    if (node.id === ENTRY) return { pins: pins2, outs, inputs, outputs, height: 42 };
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
  const refs = sockets(node).filter((k) => k !== "text" && (k !== "audio" || node.kind !== "video" || index2?.videoAudio?.has(node.id)));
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
  const ignored = index2?.fields.has(node.id) && !index2.issues.has(node.id) ? ignoredFields(node, fields) : [];
  const height = top + 200 + prompts.length * 112 + visible.length * 40 + (output(node) ? node.kind === "audio" ? 61 : 169 : 0) + (index2?.issues.has(node.id) || ignored.length ? 34 : 0);
  return { pins, height, top, fields: options, prompts, visible, ignored };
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
  const copy = (links) => new Map([...links].map(([id, edges]) => [id, [...edges]]));
  const incoming = copy(index2.incoming), outgoing = copy(index2.outgoing);
  const included = new Set(board.nodes.map((n) => n.id));
  for (const edge of board.exec || []) {
    if (!included.has(edge.from) || !included.has(edge.to)) continue;
    const seen = /* @__PURE__ */ new Set([edge.to]);
    for (const id of seen) for (const e of outgoing.get(id)) seen.add(e.to);
    if (seen.has(edge.from)) continue;
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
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
  if (execPort(port)) return {
    x: node.x + (side === "out" ? widthOf(node) : 0),
    y: node.y + (side === "out" ? layout.arrows?.get(port) ?? 20 : 20)
  };
  const y = (side === "out" ? layout.outs?.get(port) ?? layout.out : layout.pins.get(port)) ?? PIN_Y;
  return { x: node.x + (side === "out" ? widthOf(node) : 0), y: node.y + y };
}
function curve(a, b, clip) {
  const reach = clamp(Math.abs(a.x - b.x) * 0.46 + Math.abs(a.y - b.y) * 0.14, 52, 320);
  const dx = b.x > a.x ? Math.min(reach, (b.x - a.x) / 2) : reach;
  const pen = wirePath(clip);
  pen.cubic(a.x, a.y, a.x + dx, a.y, b.x - dx, b.y, b.x, b.y);
  return pen.path;
}
function wireRouter(nodes, index2, clip) {
  let boxes;
  const spans = /* @__PURE__ */ new Map();
  function corridor(from, to) {
    const key = from + ":" + to;
    if (spans.has(key)) return spans.get(key);
    boxes ||= nodes.map((n) => ({ left: n.x, right: n.x + widthOf(n), top: n.y - 18, bottom: n.y + heightOf(n, index2) + 18 })).sort((a, b) => a.top - b.top);
    let left = to, right = from;
    const lanes = [];
    for (const box of boxes) {
      if (box.left < from + 44 || box.right > to - 44) continue;
      left = Math.min(left, box.left);
      right = Math.max(right, box.right);
      const last = lanes.at(-1);
      if (last && box.top < last.bottom) last.bottom = Math.max(last.bottom, box.bottom);
      else lanes.push({ top: box.top, bottom: box.bottom });
    }
    const data = { left, right, lanes };
    if (spans.size < 64) spans.set(key, data);
    return data;
  }
  function firstAbove(lanes, y) {
    let low = 0, high = lanes.length;
    while (low < high) {
      const middle = low + high >>> 1;
      if (lanes[middle].bottom <= y) low = middle + 1;
      else high = middle;
    }
    return lanes[low];
  }
  return (a, b) => {
    let x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    const direct = () => ({ x, y, path: curve(a, b, clip) });
    if (b.x - a.x < WIDTH + 88) return direct();
    const { left, right, lanes } = corridor(a.x, b.x);
    const crossing = firstAbove(lanes, Math.min(a.y, b.y));
    if (!crossing || crossing.top >= Math.max(a.y, b.y)) return direct();
    const middle = firstAbove(lanes, y);
    if (middle && middle.top < y) y = y - middle.top <= middle.bottom - y ? middle.top : middle.bottom;
    const p = Math.min(a.x + 60, left - 12), q = Math.max(b.x - 60, right + 12);
    x = (p + q) / 2;
    const u = (a.x + p) / 2, v = (b.x + q) / 2;
    const pen = wirePath(clip);
    pen.cubic(a.x, a.y, u, a.y, u, y, p, y);
    pen.horizontal(p, y, q);
    pen.cubic(q, y, v, y, v, b.y, b.x, b.y);
    return { x, y, path: pen.path };
  };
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
  const exec = (board.exec || []).filter((e) => !lost(e));
  return { board: {
    ...board,
    nodes: board.nodes.filter((n) => !deleted.has(n.id)),
    edges: board.edges.filter((e) => !lost(e)),
    ...exec.length !== board.exec?.length && { exec }
  }, dropped };
}
function affected(board, ids, plan) {
  const links = new Map(board.nodes.map((n) => [n.id, []]));
  const nodes = new Map(board.nodes.map((n) => [n.id, n]));
  const index2 = { nodes, incoming: new Map(board.nodes.map((n) => [n.id, []])), tools: /* @__PURE__ */ new Map(), text: /* @__PURE__ */ new Map() };
  for (const e of board.edges) {
    links.get(e.from).push(e);
    index2.incoming.get(e.to).push(e);
  }
  if (board.edges.length && board.nodes.some((n) => specFor(n)?.conditional))
    primeValues({ ...index2, outgoing: links }, plan?.topology);
  if (plan) {
    const readers2 = /* @__PURE__ */ new Map();
    for (const [id, key] of plan.reads) {
      if (!readers2.has(key)) readers2.set(key, []);
      readers2.get(key).push({ to: id, variable: true });
    }
    for (const [key, list] of readers2) links.set("#" + key, list);
    for (const [id, key] of plan.writes) links.get(id).push({ to: "#" + key, variable: true });
    for (const key of ids.slice()) if (readers2.has(key)) ids.push("#" + key);
  }
  return descendants(links, ids, (e) => {
    if (e.variable) return false;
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
    if (globals) {
      for (const [reader, key] of plan.reads)
        if (key.startsWith("@") && (globals.has(key.slice(1)) || globals.has("#" + key.slice(1)))) ids.push(reader);
    }
    if (!ids.length) return board;
    for (const e of board.edges) if (initial.has(e.from) && e.out) ids.push(e.to);
  }
  const changed = affected(plan?.board || board, ids, plan);
  const nodes = board.nodes.map((n) => {
    if (isCall(n) && n.cache.length) {
      const cache = n.cache.filter((item) => plan.instances.has(n.id + "/" + item.key)).map((item) => changed.has(n.id + "/" + item.key) ? { ...item, dirty: true } : item);
      return { ...n, cache };
    }
    return changed.has(n.id) && output(n) && executes(n) ? { ...n, dirty: true } : n;
  });
  const updated = { ...board, nodes };
  if (board[scopeKey] || !board.flows?.some((f) => f.nodes.some((n) => n.variableId?.startsWith("@") && (changed.has(n.variableId.slice(1)) || changed.has("#" + n.variableId.slice(1)))))) return updated;
  return { ...updated, flows: board.flows.map((flow) => {
    const preview = dirtyFrom(sheet(updated, flow.id), [], changed);
    return preview.nodes === flow.nodes ? flow : { ...flow, nodes: preview.nodes };
  }) };
}
var content = ({ x, y, title, expanded, results, dirty, cache, ...n }) => JSON.stringify(n);
function changedContent(previous, next) {
  if (previous.edges !== next.edges || previous.exec !== next.exec || previous.variables !== next.variables || previous.nodes.length !== next.nodes.length) return true;
  return next.nodes.some((n, i) => n !== previous.nodes[i] && content(n) !== content(previous.nodes[i]));
}
function storeSheet(project, id, next, previous) {
  if (previous.exec !== next.exec) {
    const sources = new Set([...previous.exec || [], ...next.exec || []].map((e) => e.to));
    for (const n of previous.nodes) if (sources.has(n.id) && n.variableId) sources.add(n.variableId);
    next = dirtyFrom(next, [...sources]);
  }
  if (!id) return next;
  const updated = replaceSheet(project, id, next);
  if (!changedContent(previous, next)) return updated;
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

// src/bindings.js
function initialVariable(editor, kind, title, pin, global = false) {
  const variables = (global ? editor.project : editor.board).variables || [];
  if (variables.length >= MAX_VARIABLES) throw Object.assign(new Error(), { code: "tooLarge" });
  const v = { id: uid(), kind, title: freeName(variables, title) };
  let value;
  if (pin) {
    const n = editor.getNode(pin.id), index2 = editor.graph;
    if (pin.kind !== kind || !n) throw Object.assign(new Error(), { code: "wrongType" });
    if (pin.side === "in") {
      const rule = inputFor(n, kind, editor.catalog, pin.port, index2);
      if (!rule) throw Object.assign(new Error(), { code: "unsupported" });
      if (kind === "enum") v.binding = rule.binding;
      if (!isMedia(kind)) {
        const field = index2.fields.get(pin.id)?.find((f) => f.port === pin.port);
        const slot = portFor(n, "in", pin.port, index2.flows);
        value = slot ? n.params?.[pin.port] ?? slot.value : field ? fieldValue(n, field) : combining(n) ? n.parts.find((_, i) => partKey(i) === pin.port) : generating(n) ? n.prompt : n.params?.[pin.port];
      }
    } else {
      if (kind === "enum") v.binding = sourceNode(index2, pin.id, pin.port)?.binding;
      if (n.role === "source") {
        if (kind === "text") value = textOutput(index2, n.id);
        else if (n.asset || n.url) value = { asset: n.asset, url: n.url, name: n.title };
      }
    }
  }
  if (kind === "enum") {
    const options = enumEntries(editor.catalog);
    const entry = pin ? options.find((e) => sameBinding(e.binding, v.binding)) : options[0];
    if (!entry) throw Object.assign(new Error(), { code: "missingEnum" });
    v.binding = entry.binding;
    if (parseField(entry.field, value ?? "") === void 0) value = void 0;
  }
  if (validInitial(kind, value)) v.value = isMedia(kind) ? value : String(value);
  return v;
}
function placeAccess(editor, board, variable2, key, position, pin, write) {
  const { kind, title, binding, value } = variable2;
  const node = createNode(kind, write ? variableRole[kind] : "readVariable", position, editor.catalog);
  node.variableId = key;
  node.title = title;
  if (kind === "enum") {
    node.binding = binding;
    if (write) {
      const entry = enumEntries(editor.catalog).find((e) => sameBinding(e.binding, binding));
      if (entry) bindEnum(node, entry, value);
    }
  }
  if (write && value !== void 0 && kind !== "enum" && !isMedia(kind)) node.params.a = value;
  Object.assign(node, vacantSpot(editor.graph, node, position));
  let next = { ...board, nodes: [...board.nodes, node] };
  if (pin) {
    const from = pin.side === "out" ? pin.id : node.id;
    const to = pin.side === "in" ? pin.id : node.id;
    const nodes = new Map(editor.graph.nodes).set(node.id, node);
    const fail2 = (code) => {
      throw Object.assign(new Error(code), { code });
    };
    if (pin.kind === EXEC) {
      const issue = execIssue(nodes, next.exec, from, to, pin.side === "out" ? pin.port : EXEC);
      if (issue) fail2(issue);
      next.exec = [...next.exec, controlLink(uid(), from, to, pin.side === "out" ? pin.port : EXEC)];
    } else {
      if (pin.kind !== kind || pin.side === "out" && !write) fail2("wrongType");
      const port = pin.side === "in" ? pin.port || kind : "a";
      const out = pin.side === "out" && flowNode(editor.getNode(pin.id)) ? pin.port : void 0;
      const index2 = {
        ...editor.graph,
        nodes,
        incoming: new Map(editor.graph.incoming).set(node.id, []),
        outgoing: new Map(editor.graph.outgoing).set(node.id, [])
      };
      const issue = connectionIssue(index2, editor.catalog, from, to, kind, port, false, out);
      if (issue) fail2(issue);
      next.edges = [...next.edges, { id: uid(), from, to, kind, port, ...out && { out } }];
    }
    next = dirtyFrom(next, [to]);
  }
  return { node, board: next };
}
function retarget(node, key, variable2) {
  if (!isAccess(node) || !canRead(variable2, node)) return node;
  return { ...node, title: variable2.title, variableId: key };
}
function updateDeclaration(board, key, variable2) {
  const global = key.startsWith("@");
  const id = global ? key.slice(1) : key;
  const variables = board.variables.flatMap((v) => v.id !== id ? [v] : variable2 ? [variable2] : []);
  const rename = (n, ref) => variable2 && n.variableId === ref ? retarget(n, ref, variable2) : n;
  const next = { ...board, variables, nodes: board.nodes.map((n) => rename(n, id)) };
  if (!board.id && board.flows) {
    next.flows = board.flows.map((f) => ({ ...f, nodes: f.nodes.map((n) => rename(n, "@" + id)) }));
  }
  return dirtyFrom(next, [id]);
}

// src/flow-editor.js
function freshName(values, base) {
  const stem = base.trim().slice(0, 70);
  const names2 = new Set(values.map((v) => nameKey(v.name ?? v.title)));
  let name = stem;
  for (let i = 2; names2.has(nameKey(name)); i++) name = stem + " " + i;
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
  delete flow.entry;
  let next = project, call;
  if (!fold) {
    start.ports.push(makePort("text", t("input")));
    end.ports.push(makePort("text", t("output")));
  } else {
    const ids = editor.selectionIds();
    ids.delete(ENTRY);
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
    const locals = /* @__PURE__ */ new Set();
    for (const n of group) {
      if (executes(n) && n.results?.length) call.cache.push({ key: n.id, kind: n.kind, dirty: !!n.dirty, results: n.results });
      if (isCall(n)) for (const c of n.cache) call.cache.push({ ...c, key: n.id + "/" + c.key });
      if (!isAccess(n)) continue;
      if (!editor.scope) moved.set(n.id, { ...n, variableId: "@" + n.variableId });
      else if (!n.variableId.startsWith("@")) locals.add(n.variableId);
    }
    if (outer.some((n) => locals.has(n.variableId))) flowError("splitLocal");
    flow.variables = (board.variables || []).filter((v) => locals.has(v.id));
    const exec = [];
    const entered = [], left = [];
    for (const e of board.exec || []) {
      const from = ids.has(e.from), to = ids.has(e.to);
      if (from && to) flow.exec.push(e);
      else if (!from && !to) exec.push(e);
      else if (to) entered.push(e);
      else left.push(e);
    }
    if (entered.length > 1 || left.length > 1) flowError("splitSelection");
    let first = entered[0]?.to || left[0]?.from;
    if (first) {
      while (flow.exec.some((e) => e.to === first)) first = flow.exec.find((e) => e.to === first).from;
      let last = first;
      while (flow.exec.some((e) => e.from === last && !e.out)) last = flow.exec.find((e) => e.from === last && !e.out).to;
      if (left.length && (left[0].out || last !== left[0].from)) flowError("splitSelection");
      flow.exec.push(controlLink(uid(), start.id, first), controlLink(uid(), last, end.id));
    }
    if (entered.length) exec.push({ ...entered[0], to: call.id });
    if (left.length) exec.push({ ...left[0], from: call.id });
    for (const e of board.edges) {
      const from = ids.has(e.from), to = ids.has(e.to);
      if (from && to) inside.push(e);
      else if (!from && !to) outside.push(e);
      else if (from) {
        const port = expose(end, outputs, e.from, e.out);
        outside.push({ ...e, from: call.id, out: port.id });
      } else {
        const port = expose(start, inputs, e.from, e.out);
        inside.push({ ...e, from: start.id, out: port.id });
      }
    }
    const optional = new Set(flow.exec.filter((e) => e.out && moved.get(e.from)?.role !== "sequence").map((e) => e.to));
    for (const id of optional) {
      for (const e of flow.exec) if (e.from === id) optional.add(e.to);
      for (const e of index2.outgoing.get(id) || []) if (ids.has(e.to)) optional.add(e.to);
    }
    if (!end.ports.length) for (const n of group) {
      if (index2.outgoing.get(n.id).length || isControl(n) || optional.has(n.id)) continue;
      if (isCall(n)) for (const p of ports(n, "out", index2.flows)) expose(end, outputs, n.id, p.id);
      else expose(end, outputs, n.id);
    }
    flow.nodes = [start, ...moved.values(), end];
    flow.edges = inside;
    flow.frames = board.frames.filter((f) => ids.has(f.id));
    const replacement = { ...board, nodes: [...outer, call], edges: outside, exec, frames: board.frames.filter((f) => !ids.has(f.id)) };
    next = replaceSheet(project, editor.scope, replacement);
  }
  next = { ...next, flows: [...next.flows || [], flow] };
  let valid;
  try {
    valid = readBoard(next);
  } catch (error2) {
    if (fold && error2.code === "badGraph") flowError("splitSelection");
    throw error2;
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
  const update = (layer, definition = false) => {
    const calls = new Set(layer.nodes.filter((n) => n.flowId === id).map((n) => n.id));
    const { board, dropped } = disconnect(layer, (e) => calls.has(e.from) && removedOut.has(e.out) || calls.has(e.to) && removedIn.has(e.port) || definition && (e.from === startOf(layer).id && removedIn.has(e.out) || e.to === returnOf(layer).id && removedOut.has(e.port)));
    removed += dropped.length;
    if (dropped.length) affected2.set(layer.id || "", dropped.map((e) => e.to));
    const nodes = board.nodes.map((n) => {
      if (definition && boundary(n)) return { ...n, ports: n.role === "start" ? inputs : outputs };
      if (calls.has(n.id)) return { ...n, params: Object.fromEntries(Object.entries(n.params).filter(([k]) => !removedIn.has(k))) };
      return n;
    });
    return { ...board, nodes, ...definition && { title } };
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
function templateFlow(project, archive, group, title, rect, catalog) {
  const host = importedFlows(project, archive, group);
  const rootVariables = project.variables || [];
  const required = /* @__PURE__ */ new Set();
  for (const flow2 of host.flows.slice(project.flows?.length || 0)) for (const n of flow2.nodes)
    if (n.variableId?.startsWith("@")) required.add(n.variableId.slice(1));
  const locals = host.variables.slice(rootVariables.length).filter((v) => !required.has(v.id));
  const nodes = group.nodes.map((n) => required.has(n.variableId) ? { ...n, variableId: "@" + n.variableId } : n);
  const area = bounds([...archive.nodes, ...archive.frames], inspect(archive, catalog));
  const first = archive.exec.find((e) => e.from === ENTRY);
  const target = first && nodes[archive.nodes.findIndex((n) => n.id === first.to)];
  const start = terminal("start", area.x - 340, target?.y ?? area.y);
  const end = terminal("return", area.x + area.width + 96, area.y + area.height - 104);
  const exec = group.exec.filter((e) => e.from !== ENTRY);
  if (target) {
    exec.push(controlLink(uid(), start.id, target.id));
    let last = target.id;
    const next = new Map(exec.filter((e) => !e.out).map((e) => [e.from, e.to]));
    while (next.has(last)) last = next.get(last);
    exec.push(controlLink(uid(), last, end.id));
  }
  const flow = {
    ...emptyBoard(),
    id: uid(),
    title: freshName(host.flows, title),
    variables: locals,
    nodes: [start, ...nodes, end],
    edges: group.edges,
    frames: group.frames,
    exec
  };
  delete flow.entry;
  const doc = readBoard({ ...host, variables: host.variables.filter((v) => !locals.includes(v)), flows: [...host.flows, flow] });
  const local = sheet(doc, flow.id);
  local.view = fit([...local.nodes, ...local.frames], rect, inspect(local, catalog));
  return { project: replaceSheet(doc, flow.id, local), id: flow.id };
}
function portableSelection(editor) {
  const project = editor.project, scope = editor.scope;
  const ids = editor.selectionIds(), current = editor.board;
  const whole = scope && current.nodes.some((n) => boundary(n) && ids.has(n.id));
  const fragment = whole ? { nodes: [makeCall(scope, { x: 110, y: 70 })], edges: [], frames: [], exec: [] } : editor.selection("export") || { nodes: [], edges: [], frames: [], exec: [] };
  const required = /* @__PURE__ */ new Map(), globals = /* @__PURE__ */ new Set(), variables = [], locals = /* @__PURE__ */ new Map();
  const flows = flowMap(project);
  const visit = (nodes2) => {
    for (const n of nodes2) {
      if (n.variableId?.startsWith("@")) globals.add(n.variableId.slice(1));
      if (isCall(n) && !required.has(n.flowId)) {
        const f = flows.get(n.flowId);
        required.set(n.flowId, f);
        visit(f.nodes);
      }
    }
  };
  visit(fragment.nodes);
  for (const n of fragment.nodes) if (isAccess(n) && !scope) globals.add(n.variableId);
  for (const v of project.variables || []) if (globals.has(v.id)) variables.push(v);
  if (scope) {
    for (const v of current.variables || []) if (fragment.nodes.some((n) => n.variableId === v.id)) {
      const copy = { ...v, id: uid(), title: freeName(variables, v.title) };
      variables.push(copy);
      locals.set(v.id, copy);
    }
  }
  const nodes = fragment.nodes.map((n) => {
    if (!isAccess(n) || !scope) return n;
    if (n.variableId.startsWith("@")) return { ...n, variableId: n.variableId.slice(1) };
    const def = locals.get(n.variableId);
    return { ...n, variableId: def?.id || uid(), title: def?.title || n.title };
  });
  const exec = [...fragment.exec];
  if (whole && ordered(current).length) exec.push(controlLink(uid(), ENTRY, nodes[0].id));
  else {
    const start = startOf(current)?.id;
    const edge = current.exec?.find((e) => e.from === start);
    if (edge && ids.has(edge.to)) exec.push(controlLink(uid(), ENTRY, edge.to));
  }
  return readBoard({ ...emptyBoard(), ...fragment, nodes, exec, variables, flows: [...required.values()] });
}
function importedFlows(project, archive, group) {
  const ids = new Map((archive.flows || []).map((flow) => [flow.id, uid()]));
  const variables = [...project.variables || []], globals = /* @__PURE__ */ new Map();
  for (const v of archive.variables || []) {
    const id = uid();
    globals.set(v.id, id);
    variables.push({ ...v, id, title: freeName(variables, v.title) });
  }
  const flows = [...project.flows || []];
  const remap = (n, local = false) => {
    if (isCall(n)) return { ...n, flowId: ids.get(n.flowId), cache: [] };
    if (!isAccess(n) || local && !n.variableId.startsWith("@")) return n;
    const key = globals.get(n.variableId.replace(/^@/, "")) || uid();
    return { ...n, variableId: local ? "@" + key : key };
  };
  group.nodes = group.nodes.map((n) => remap(n));
  for (const flow of archive.flows || []) {
    flows.push({ ...flow, id: ids.get(flow.id), title: freshName(flows, flow.title), nodes: flow.nodes.map((n) => remap(n, true)) });
  }
  const start = archive.exec?.find((e) => e.from === ENTRY);
  if (start && !project.exec.some((e) => e.from === ENTRY)) {
    const dest = group.nodes[archive.nodes.findIndex((n) => n.id === start.to)];
    if (dest) group.exec.push(controlLink(uid(), ENTRY, dest.id));
  }
  return { ...project, variables, flows };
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
function png2(ctx) {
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
    const color2 = [r, g, b].map((c) => Math.round(c / n));
    if (picked.some((p) => p.reduce((d, v, i) => d + (color2[i] - v) ** 2, 0) < 26 ** 2)) continue;
    picked.push(color2);
    if (picked.length >= count) break;
  }
  if (!picked.length) throw failure("mediaFailed");
  return picked.map((rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()).join(" ");
}
function eventOnce(video, type, signal) {
  return new Promise((resolve, reject) => {
    function end(error2) {
      clearTimeout(timer);
      video.removeEventListener(type, ready);
      video.removeEventListener("error", failed);
      signal.removeEventListener("abort", failed);
      if (error2) reject(error2);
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
    return await png2(ctx);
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
  return save(await png2(ctx));
}
async function runLocal(editor, node, signal) {
  try {
    const result = await processMedia(editor, node, signal);
    signal.throwIfAborted();
    return { ...result, time: Date.now(), model: node.role };
  } catch (error2) {
    if (signal.aborted) throw failure("cancelled");
    throw error2.code && typeof error2.code === "string" ? error2 : failure("mediaFailed");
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
    const within = (e) => ids.has(e.from) && ids.has(e.to);
    const subset = { ...board, nodes: direct, edges: board.edges.filter(within), exec: board.exec?.filter(within) };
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
    exec: (fragment.exec || []).filter((e) => ids.has(e.from) && ids.has(e.to)).map((e) => controlLink(uid(), ids.get(e.from), ids.get(e.to), e.out)),
    frames: (fragment.frames || []).map((f) => ({ ...f, id: uid(), x: f.x + dx, y: f.y + dy }))
  };
}
function append(board, fragment) {
  return readBoard({
    ...board,
    exec: [...board.exec || [], ...fragment.exec || []],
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

// src/versions.js
var VersionIndex = class {
  constructor() {
    this.groups = /* @__PURE__ */ new Map();
    this.clock = 0;
  }
  issue() {
    return this.clock = Math.max(Date.now() * 1e3, this.clock + 1);
  }
  add({ scope, node, kind, result }) {
    if (!node) return;
    const key = resultKey(scope, node, kind);
    let group = this.groups.get(key);
    if (!group) this.groups.set(key, group = { byId: /* @__PURE__ */ new Map() });
    const id = versionId(result);
    if (result.issued) this.clock = Math.max(this.clock, result.issued);
    if (!group.byId.has(id) || result.detail && !group.byId.get(id).detail) {
      group.byId.set(id, result.detail ? { ...result, text: result.text.slice(0, 160) } : result);
      group.sorted = null;
    }
  }
  versions(scope, node) {
    const group = this.groups.get(resultKey(scope, node.id, node.kind));
    if (!group) return versionsOf(node);
    if (!group.sorted || group.cache !== node.results) {
      group.sorted = versionsOf(node, group.byId.values());
      group.cache = node.results;
    }
    return group.sorted;
  }
};
async function fullResult(api, result) {
  if (!result.detail) return result;
  const { detail, ...meta } = result;
  const { text: text2 } = await api.resourceText(detail);
  return { ...meta, text: text2 };
}

// src/api.js
function canvasApi(workflow) {
  const base = "/api/mo-infcanvas/";
  function url(route, params = {}) {
    if (route === "agreement" || route === "projects") return base + route;
    return base + route + "?" + new URLSearchParams({ workflow, ...params });
  }
  async function send(route, method = "GET", value, params, signal) {
    const binary = value instanceof Blob;
    const wait = route === "job" ? method === "DELETE" ? 4e3 : 1e4 : binary || method === "POST" && ["chat", "projects", "optimize"].includes(route) ? 2e5 : 3e4;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    else signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, wait);
    try {
      const response = await fetch(url(route, params), {
        signal: controller.signal,
        method,
        credentials: "same-origin",
        cache: "no-store",
        headers: { "X-Mo-InfCanvas": "1", ...!binary && value && { "Content-Type": "application/json" } },
        body: binary ? value : JSON.stringify(value)
      });
      if (method === "HEAD") {
        if (response.ok) return true;
        const code = response.status === 404 ? "fileMissing" : "requestFailed";
        throw Object.assign(new Error(code), { code });
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw Object.assign(new Error(data?.code || "requestFailed"), {
        code: data?.code || (response.status === 403 || response.status === 401 ? "forbidden" : "requestFailed")
      });
      return data;
    } catch (error2) {
      if (controller.signal.aborted && !signal?.aborted) throw Object.assign(new Error("requestFailed"), { code: "requestFailed" });
      throw error2;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }
  return {
    agreement: (signal) => send("agreement", "GET", void 0, {}, signal),
    accept: (body2) => send("agreement", "POST", body2),
    load: () => send("board"),
    templates: (language) => send("templates", "GET", void 0, { language }),
    loadTemplate: (language, id, revision) => send("templates", "POST", { id, revision }, { language }),
    saveTemplate: (language, value) => send("templates", "PUT", value, { language }),
    deleteTemplate: (language, id, revision) => send("templates", "DELETE", { id, revision }, { language }),
    save: (board, revision, run) => send("board", "PUT", { board, revision, run }),
    catalog: () => send("catalog"),
    projects: () => send("projects"),
    project: (body2) => send("projects", "POST", body2),
    resources: () => send("resources"),
    resourceText: (text2) => send("resources", "GET", void 0, { text: text2 }),
    chat: () => send("chat"),
    ask: (body2) => send("chat", "POST", body2),
    resetChat: (body2) => send("chat", "DELETE", body2),
    draft: () => send("assistant"),
    consume: (id) => send("assistant", "DELETE", void 0, { id }),
    optimize: (body2, signal) => send("optimize", "POST", body2, {}, signal),
    file: (kind, id) => url("file", { kind, id }),
    checkFile: (kind, id) => send("file", "HEAD", void 0, { kind, id }),
    upload: (kind, file, signal) => send("upload", "POST", file, { kind }, signal),
    start: (id, body2, signal) => send("job", "POST", body2, { id }, signal),
    poll: (id, signal) => send("job", "GET", void 0, { id }, signal),
    cancel: (id) => send("job", "DELETE", void 0, { id })
  };
}

// src/jobs.js
function jobTicket(workflow) {
  const key = "mo-infcanvas:job:" + workflow;
  let memory;
  return {
    get() {
      if (memory) return memory;
      try {
        const item = JSON.parse(sessionStorage.getItem(key));
        const jobs = item?.jobs ?? [item];
        if (Number.isSafeInteger(item?.revision) && Array.isArray(jobs) && jobs.length && jobs.length <= 12 && jobs.every((j) => typeof j?.id === "string" && typeof j.job === "string" && (j.rank === void 0 || Number.isInteger(j.rank) && j.rank >= 0 && j.rank <= 12)) && new Set(jobs.map((j) => j.job)).size === jobs.length) return item;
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
function pause(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
    if (signal?.aborted) done();
    else signal?.addEventListener("abort", done, { once: true });
  });
}
function unresolved() {
  return Object.assign(new Error("uncertain"), { code: "uncertain", pending: true, uncertain: true });
}
async function waitForResult(api, task, payload, delay = pause) {
  const { job, signal } = task;
  const stopping = () => task.cancel || signal?.aborted;
  const deadline = Date.now() + 17 * 60 * 1e3;
  let status, cancelling;
  function stop() {
    cancelling ||= api.cancel(job).catch((error2) => ({ error: error2 }));
  }
  signal?.addEventListener("abort", stop, { once: true });
  try {
    if (payload && !stopping()) {
      try {
        status = await api.start(job, payload, signal);
      } catch (error2) {
        if (!stopping() && typeof error2.code === "string" && error2.code !== "requestFailed") throw error2;
      }
    }
    let misses = 0, attempts = 0;
    while (!status || status.state === "running") {
      if (Date.now() >= deadline) throw unresolved();
      if (!stopping() && (status || misses || payload)) await delay(650 + misses * 450, signal);
      const cancellingNow = stopping();
      if (cancellingNow) {
        if (++attempts > 3) throw unresolved();
        if (attempts > 1) await delay(350);
        stop();
      }
      try {
        if (cancellingNow) {
          const reply = await cancelling;
          cancelling = null;
          if (reply?.error) throw reply.error;
          if (!reply) continue;
          status = reply;
        } else status = await api.poll(job, signal);
        misses = 0;
      } catch (error2) {
        if (stopping()) continue;
        if (error2.code === "jobMissing" && (status || !payload || misses >= 2)) throw error2;
        if (++misses > 4) throw unresolved();
      }
    }
    if (status.state !== "done") throw Object.assign(new Error(), status);
    return status.result;
  } finally {
    signal?.removeEventListener("abort", stop);
  }
}

// lib/workflows.js
function check(value, message) {
  if (!value) throw Object.assign(new Error(message), { workflow: true });
}
function validateAdditions(board, additions, catalog) {
  const targets = new Set(additions.nodes.map((n) => n.id));
  check(additions.edges.every((e) => targets.has(e.to)), "Connect only to new nodes");
  check((additions.exec || []).every((e) => targets.has(e.to)), "Only new steps can receive execution links");
  const combined = readBoard({
    ...board,
    variables: [...board.variables || [], ...additions.variables || []],
    exec: [...board.exec || [], ...additions.exec || []],
    nodes: [...board.nodes, ...additions.nodes],
    edges: [...board.edges, ...additions.edges]
  });
  if (additions.exec?.length) {
    const reachable = new Set(ordered(combined));
    check(additions.exec.every((e) => reachable.has(e.to)), "Connect every execution route to Start");
  }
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
  const declared = new Map((board.variables || []).map((v) => [v.id, v]));
  for (const v of board[scopeKey]?.variables || []) declared.set("@" + v.id, { ...v, id: "@" + v.id });
  check(Array.isArray(args.variables ?? []) && (args.variables?.length || 0) <= 40, "Provide up to 40 variables");
  const variables = (args.variables || []).map((v) => {
    check(v && typeof v.id === "string" && /^[\w-]{1,64}$/.test(v.id) && !declared.has(v.id) && KINDS.includes(v.kind) && typeof v.title === "string" && v.title.trim(), "Use unique variable IDs and names");
    check(v.value === void 0 || !isMedia(v.kind) && typeof v.value === "string", "Use a wire for media values");
    const variable2 = { id: uid(), title: v.title.trim(), kind: v.kind, ...v.value !== void 0 && { value: v.value } };
    if (v.kind === "enum") {
      const entry2 = enumEntries(catalog).find((e) => sameBinding(e.binding, v.binding));
      check(entry2 && (v.value === void 0 || parseField(entry2.field, v.value) !== void 0), "Invalid enum variable");
      variable2.binding = entry2.binding;
    }
    declared.set(v.id, variable2);
    return variable2;
  });
  const nodes = specs.map((spec) => {
    check(spec && typeof spec.id === "string" && /^[\w-]{1,64}$/.test(spec.id) && !sources.has(spec.id), "Supply unique local ids");
    const { kind, role = kind === "text" ? "source" : "generate" } = spec;
    if (role === "call") {
      check(kind === "flow" && flows.has(spec.flowId), "Use a subworkflow id from mo_canvas_inspect");
      check(!dependsOn(flows, spec.flowId, board.id), "Cannot call the current subworkflow recursively");
      check(!spec.model && !spec.providerId && !spec.presetId && !spec.prompt && !spec.binding, "Use input port IDs to configure a call");
      const call = makeCall(spec.flowId, { x: 0, y: 0 });
      sources.set(spec.id, call);
      return call;
    }
    const tool = specFor({ role, kind });
    check(
      typeof role === "string" && (KINDS.includes(kind) || tool?.control) && (tool ? !tool.auto && kind === tool.kind : TYPES.includes(kind) && (kind === "text" ? ["source", "join", "format"] : ["source", "generate"]).includes(role)),
      "Invalid node type " + spec.id
    );
    const n = createNode(kind, role, { x: 0, y: 0 }, catalog);
    if (spec.title !== void 0) n.title = spec.title;
    if (spec.prompt !== void 0) n.prompt = spec.prompt;
    check(typeof n.prompt === "string" && n.prompt.length <= MAX_PROMPT, "Invalid prompt " + spec.id);
    if (combining(n)) {
      if (spec.parts !== void 0) {
        check(Array.isArray(spec.parts), "Use an array for " + spec.id + ".parts");
        n.parts = [...spec.parts];
      }
      if (spec.separator !== void 0) n.separator = spec.separator;
    }
    if (tool) {
      if (tool.variable) {
        check(spec.variableId, "Choose a variable ID to assign");
        check(spec.conditional === void 0 || typeof spec.conditional === "boolean", "Use a boolean for conditional");
        n.conditional = spec.conditional ?? (n.conditional || [
          ...Array.isArray(spec.fields) ? spec.fields : [],
          ...links.filter((e) => e?.to === spec.id)
        ].some((f) => f?.port === "condition" || f?.port === "b"));
      }
      if (kind === "enum" && !tool.reader && !tool.variable) {
        const entry2 = enumEntries(catalog).find((e) => sameBinding(e.binding, spec.binding));
        check(entry2, "Choose an exact model parameter for this enum");
        bindEnum(n, entry2);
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
  for (const [i, n] of nodes.entries()) if (isAccess(n)) {
    const spec = specs[i], variable2 = declared.get(spec.variableId);
    check(variable2 && variable2.kind === n.kind, "Select a variable of the matching kind");
    if (isReader(n)) check(!spec.fields?.length && !links.some((link) => link?.to === spec.id), "Use only variableId for a read");
    n.title = variable2.title;
    n.variableId = variable2.id;
    if (n.kind === "enum") {
      check(!spec.binding || sameBinding(spec.binding, variable2.binding), "Wrong enum target");
      n.binding = variable2.binding;
      if (isSetter(n)) {
        const entry2 = enumEntries(catalog).find((e) => sameBinding(e.binding, variable2.binding));
        check(entry2, "Enum field not available");
        bindEnum(n, entry2, variable2.value);
      }
    }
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
  const partSlots = /* @__PURE__ */ new Map();
  const edges = links.map((link, i) => {
    const origin = sources.get(link?.from), target = sources.get(link?.to);
    check(origin, "edges[" + i + "].from must be an existing or proposed node ID");
    check(target && nodes.includes(target), "edges[" + i + "].to must be a proposed node ID");
    const outputs = ports(origin, "out", flows);
    const out = link.out || (outputs.length === 1 ? outputs[0].id : void 0);
    const source = outputs.length ? outputs.find((p) => p.id === out) : !out && !isCall(origin) && origin.role !== "return" && origin.role !== "start" && origin;
    check(source, "Select a valid subworkflow output ID with out");
    const tool = specFor(target);
    let part;
    if (combining(target)) {
      if (!partSlots.has(target)) {
        check(Array.isArray(target.parts) && target.parts.every((p) => typeof p === "string"), "Use a string array for " + link.to + ".parts");
        const slots = new Set(links.filter((e) => e?.to === link.to && e.port).map((e) => e.port));
        target.parts.forEach((p, j2) => {
          if (p) slots.add("part:" + j2);
        });
        partSlots.set(target, slots);
      }
      const used = partSlots.get(target);
      let j = 0;
      while (used.has("part:" + j)) j++;
      part = link.port || "part:" + j;
      const pos = Number(String(part).slice(5));
      check(part === "part:" + pos && Number.isInteger(pos) && pos >= 0 && pos < MAX_PARTS, "Use part:0 to part:31 on " + link.to);
      check(!target.parts[pos], "Conflicting inputs for " + link.to + "." + part);
      while (target.parts.length <= pos) target.parts.push("");
      used.add(part);
    }
    const port = link.port || part || tool?.symbol && nextOperand(target) || tool && firstPort(tool, source.kind) || generating(target) && source.kind === "enum" && source.binding?.port || source.kind;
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
      for (const entry2 of fields) {
        const field = tool.inputs.find((f) => f.key === entry2.port);
        check(
          field && !field.resource && !assigned2.has(entry2.port) && validValue(field, entry2.value),
          "Unknown, invalid or conflicting field " + spec.id + "." + entry2.port
        );
        assigned2.add(entry2.port);
        if (field.kind === "enum") {
          const target = enumEntries(catalog).find((item) => sameBinding(item.binding, n.binding));
          check(target && parseField(target.field, entry2.value) !== void 0, "Invalid enum field " + spec.id + "." + entry2.port);
        }
        n.params[entry2.port] = entry2.value;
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
    for (const entry2 of fields) {
      check(!assigned.has(entry2.port), "Conflicting inputs for " + spec.id + "." + entry2.port);
      assigned.add(entry2.port);
      const field = options.find((f) => f.port === entry2.port);
      Object.assign(n, fieldPatch(n, field, parseField(field, entry2.value)));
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
  const sequence = args.execution ?? [];
  check(Array.isArray(sequence) && new Set(sequence).size === sequence.length && sequence.length <= nodes.length, "Provide a list of steps in order");
  const entry = startOf(board);
  if (sequence.length) check(!board.exec?.some((e) => e.from === entry.id), "Start already has an execution link. Use routes from an available execution output.");
  let previous = entry.id;
  const exec = sequence.map((key) => {
    const n = sources.get(key);
    check(nodes.includes(n), "Use new steps only");
    check(execOutput(n), "Invalid execution step " + key + ". Use only setters, control nodes, subworkflow calls or tasks.");
    const link = controlLink(uid(), previous, n.id);
    previous = n.id;
    return link;
  });
  const routes = args.routes ?? [];
  check(Array.isArray(routes) && routes.length + exec.length <= nodes.length, "One execution link per new action");
  const byId = new Map([...board.nodes, ...nodes, entry].map((n) => [n.id, n]));
  for (const route of routes) {
    const from = route?.from === ENTRY ? entry.id : sources.get(route?.from)?.id, to = sources.get(route?.to)?.id;
    check(nodes.some((n) => n.id === to), "Route targets must be new actions");
    const out = route?.out ?? EXEC;
    check(
      typeof out === "string" && !execIssue(byId, [...board.exec || [], ...exec], from, to, out),
      "Invalid route " + route?.from + "." + out + " to " + route?.to + ". Use a free execution output from mo_canvas_inspect."
    );
    exec.push(controlLink(uid(), from, to, out));
  }
  const additions = { nodes, edges, ...variables.length && { variables }, ...exec.length && { exec } };
  validateAdditions(board, additions, catalog);
  return additions;
}

// src/editor.js
var blankCatalog = { models: [], presets: {}, active: {} };
var applyNodes = (board, fn) => ({ ...board, nodes: board.nodes.map(fn) });
var Editor = class {
  constructor(workflow, api = canvasApi(workflow)) {
    this.api = api;
    this.workflow = workflow;
    this.ticket = jobTicket(workflow);
    this.archive = new VersionIndex();
    this.listeners = /* @__PURE__ */ new Set();
    this.sessions = /* @__PURE__ */ new Map();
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
  get live() {
    return this.sessions.get(this.scope);
  }
  get declarations() {
    const board = this.board, root = this.scope && this.project;
    const local = board.variables, global = root?.variables;
    if (!this.varCache || this.varCache.local !== local || this.varCache.global !== global) {
      const list = variableList(board, root);
      this.varCache = { local, global, list, byId: new Map(list.map((v) => [v.key, v])) };
    }
    return this.varCache;
  }
  get variables() {
    return this.declarations.list;
  }
  variable(key) {
    return this.declarations.byId.get(key)?.node;
  }
  variableOf(node) {
    return this.variable(node.variableId);
  }
  variableValue(key) {
    if (this.graph.plan?.values.has(key)) return this.graph.plan.values.get(key);
    return this.variable(key)?.value;
  }
  accessCount(key) {
    if (this.scope && !key.startsWith("@")) return this.board.nodes.filter((n) => n.variableId === key).length;
    const id = key.replace(/^@/, "");
    return this.project.nodes.filter((n) => n.variableId === id).length + (this.project.flows || []).reduce((n, f) => n + f.nodes.filter((v) => v.variableId === "@" + id).length, 0);
  }
  declare(kind, title, pin, position, global = false, initial) {
    if (this.locked) return;
    const external = global && !!this.scope;
    try {
      const variable2 = { ...initialVariable(this, kind, title, pin, external), ...initial };
      const host = external ? this.project : this.board;
      let next = { ...host, variables: [...host.variables || [], variable2] };
      let read;
      if (pin) {
        const access = placeAccess(
          this,
          external ? this.board : next,
          variable2,
          (external ? "@" : "") + variable2.id,
          position,
          pin.side === "in" ? pin : null,
          false
        );
        next = external ? invalidateCalls(replaceSheet(next, this.scope, access.board), this.scope) : access.board;
        read = access.node;
      }
      if (external ? this.changeProject(next) : this.change(next)) {
        if (read) this.select([read.id]);
        return { variable: variable2, key: (external ? "@" : "") + variable2.id, read };
      }
    } catch (error2) {
      this.notify(error2.code || "badGraph", { error: true });
    }
  }
  editVariable(key, patch) {
    if (this.locked) return;
    const existing = this.variable(key);
    if (!existing) return;
    const external = key.startsWith("@"), host = external ? this.project : this.board;
    let variable2;
    if (patch) {
      variable2 = { ...patch, title: patch.title.trim(), id: existing.id };
      if (!variable2.title || host.variables.some((v) => v !== existing && nameKey(v.title) === nameKey(variable2.title)))
        return this.notify("duplicateVariable", { error: true });
      if (!canRead(existing, variable2) && this.accessCount(key)) return this.notify("variableInUse", { error: true });
    }
    try {
      const next = readBoard(updateDeclaration(host, key, variable2));
      return external ? this.changeProject(next) : this.change(next);
    } catch (error2) {
      this.notify(error2.code || "badGraph", { error: true });
    }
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
    this.sessions.clear();
    return this.commit(board, true, void 0, { tabs, scope, selected, wire: null, frame: null, selectedFrames: [] });
  }
  newFlow(rect, t, fold = false) {
    if (this.locked) return;
    try {
      const { project, flow, call } = createFlow(this, t("subflow"), rect, t, fold);
      if (this.changeProject(project, call ? this.scope : flow.id, call ? [call.id] : [])) return flow;
    } catch (error2) {
      this.notify(error2.code || "badGraph", { error: true });
    }
  }
  addCall(flowId, point, pin) {
    if (this.locked || !this.graph.flows.has(flowId)) return;
    if (dependsOn(this.graph.flows, flowId, this.scope)) return this.notify("recursiveFlow", { error: true });
    const call = makeCall(flowId, point);
    Object.assign(call, vacantSpot(this.graph, call, point));
    const board = { ...this.board, nodes: [...this.board.nodes, call] };
    if (pin?.kind === EXEC) {
      const from = pin.side === "out" ? pin.id : call.id, to = pin.side === "in" ? pin.id : call.id;
      const issue = execIssue(new Map(this.graph.nodes).set(call.id, call), this.graph.exec, from, to, pin.side === "out" ? pin.port : EXEC);
      if (issue) return this.notify(issue, { error: true });
      board.exec = [...this.graph.exec, controlLink(uid(), from, to, pin.side === "out" ? pin.port : EXEC)];
    }
    if (this.change(board)) {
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
    const { nodes, edges, flows, entry, exec, variables } = this.board;
    const live = this.live, c = this.cached;
    if (!c || c.nodes !== nodes || c.edges !== edges || c.flows !== flows || c.catalog !== this.catalog || c.live !== live || c.entry !== entry || c.exec !== exec || c.variables !== variables || c.globals !== this.project.variables) {
      this.cached = {
        nodes,
        edges,
        flows,
        entry,
        exec,
        variables,
        live,
        globals: this.project.variables,
        catalog: this.catalog,
        value: inspect(this.board, this.catalog, live)
      };
    }
    return this.cached.value;
  }
  get visibleNodes() {
    return this.board.entry ? [this.board.entry, ...this.board.nodes] : this.board.nodes;
  }
  get objects() {
    return [...this.visibleNodes, ...this.board.frames || []];
  }
  get hasContent() {
    return !!(this.board.nodes.length || this.board.frames?.length);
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
  async refresh(manual = false, entering = false) {
    if (this.state.progress) return;
    const seq = ++this.sequence;
    if (!this.ready) this.set({ gate: "loading" });
    try {
      const check2 = entering && !this.templateMeta && this.saved === this.project;
      const [availability, data] = await Promise.all([
        this.api.catalog().then((catalog2) => ({ catalog: catalog2 }), (error2) => ({ failure: error2.code || "requestFailed" })),
        !this.ready || check2 ? this.api.load() : null
      ]);
      if (seq !== this.sequence || this.task) return;
      if (data && (!this.ready || data.revision !== this.revision && this.saved === this.project)) {
        this.past = [];
        this.future = [];
        this.archive = new VersionIndex();
        this.revision = data.revision;
        this.saved = readBoard(data.board);
        if ([data.board, ...data.board.flows || []].some((layer) => layer.variables === void 0 && layer.nodes.some(isAccess)))
          this.notify("separatedVariables");
        this.sessions.clear();
        this.ready = true;
        if (this.api.resources) this.loadResources().catch(() => this.notify("historyFailed", { error: true }));
        this.set({ board: this.saved, scope: "", tabs: [], selected: [], wire: null, frame: null, selectedFrames: [], saving: "saved" });
      }
      if (availability.failure) {
        this.set({ gate: availability.failure });
        return;
      }
      const { catalog } = availability;
      if (!catalog.models.some((m) => !m.unavailable)) {
        this.set({ gate: "noModels", catalog });
        return;
      }
      this.set({ gate: "", catalog });
      if (this.resume()) return;
      if (manual) this.notify("refreshed");
    } catch (error2) {
      if (seq === this.sequence && !this.task) this.set({ gate: error2.code || "requestFailed" });
    }
  }
  change(board, history = true, group) {
    if (this.locked) return;
    if ((board.frames?.length || 0) > MAX_FRAMES || board.nodes.length > MAX_NODES || board.edges.length > 3e3) return this.notify("tooLarge", { error: true });
    try {
      const before = this.board;
      const topology = board.edges !== before.edges || board.exec !== before.exec || board.nodes.length !== before.nodes.length;
      if (topology && needsPlan(board)) expandGraph(board);
      board = accommodate(before, board, this.graph, this.catalog);
      const project = storeSheet(this.project, this.scope, board, before);
      if (this.scope && topology) {
        const flows = flowMap(project);
        for (const flow of flows.values()) if (flow.id !== this.scope && dependsOn(flows, flow.id, this.scope))
          expandGraph(sheet(project, flow.id));
        if (needsPlan(project)) expandGraph(project);
      }
      if (changedContent(before, board)) this.sessions.clear();
      return this.commit(project, history, group);
    } catch (error2) {
      this.notify(error2.code || "badGraph", { error: true });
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
        const { revision, historyFailed } = await this.api.save(board, this.revision, this.task?.run);
        if (historyFailed) this.notify("historyFailed", { error: true });
        this.revision = revision;
        this.saved = board;
        if (this.task?.jobs.size) this.rememberJob();
      } catch (error2) {
        this.set({ saving: error2.code === "conflict" ? "conflict" : "saveFailed" });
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
    this.sessions.clear();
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
    this.change({ ...this.board, ...this.board.entry && { entry: move(this.board.entry) }, frames: this.board.frames.map(move), nodes: this.board.nodes.map(move) }, true, group);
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
    } catch (error2) {
      this.notify(error2.message === "batchLimit" ? "batchLimit" : "tooLarge", { error: true });
    }
  }
  // Limit "run all" to active branches ending at a sink. An explicitly
  // selected task can still be run independently to inspect an alternative.
  targets(scope) {
    return runTargets(this.board, this.graph, scope);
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
    if (isAccess(node) && ("title" in patch || "binding" in patch || "variableId" in patch)) return;
    if (isSetter(node) && patch.conditional === false && this.modeLocked(id)) return this.notify("lockMode", { error: true });
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, ...patch } : n);
    return this.change(Object.keys(patch).every((k) => ["title", "expanded"].includes(k)) ? board : dirtyFrom(board, [id]), true, group);
  }
  changeArms(id, delta) {
    const node = this.getNode(id);
    if (this.locked || node?.role !== "sequence" || Math.abs(delta) !== 1) return;
    const count = Number(node.params.count) + delta;
    if (count < 2 || count > MAX_ARMS) return;
    if (delta < 0 && this.graph.exec.some((e) => e.from === id && e.out === armKey(count)))
      return this.notify("execOccupied", { error: true });
    this.patch(id, { params: { count: String(count) } });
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
      const scope = draft.scope ?? "";
      if (scope && !this.graph.flows.has(scope)) throw new Error("draftStale");
      const { combined, index: index2 } = validateAdditions(sheet(this.project, scope), draft, this.catalog);
      if (scope !== this.scope) this.switchTab(scope);
      const ids = new Set(draft.nodes.map((n) => n.id));
      const sub = {
        ...emptyBoard(),
        flows: this.project.flows,
        nodes: draft.nodes,
        variables: combined.variables,
        edges: draft.edges.filter((e) => ids.has(e.from)),
        exec: (draft.exec || []).filter((e) => ids.has(e.from))
      };
      const arranged = arrange(sub, inspect(sub, this.catalog));
      const old = this.hasContent && bounds(this.objects, this.graph);
      const x = old ? old.x + old.width + 125 : 0;
      const y = old ? old.y : 0;
      const added = arranged.nodes.map((n) => ({ ...n, x: n.x + x, y: n.y + y }));
      const frame = draft.frame && framed({ ...combined, nodes: added }, [...ids], index2, { x, y }, draft.title || "");
      const entry = !old && this.board.entry ? mainStart(x - 310, y) : null;
      const board = readBoard({
        ...combined,
        ...entry && { entry },
        nodes: [...this.board.nodes, ...added],
        ...frame && { frames: [...combined.frames, frame] },
        view: fit([...entry ? [entry] : [], ...frame ? [frame] : added], rect, index2)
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
  addAccess(key, position, pin, write = false) {
    const variable2 = this.variable(key);
    if (this.locked || !variable2) return;
    try {
      const { node, board } = placeAccess(this, this.board, variable2, key, position, pin, write);
      if (this.change(board)) {
        this.select([node.id]);
        return node;
      }
    } catch (error2) {
      this.notify(error2.code || "badGraph", { error: true });
    }
  }
  addReader(key, position, pin) {
    return this.addAccess(key, position, pin);
  }
  addSetter(key, position, pin) {
    return this.addAccess(key, position, pin, true);
  }
  bindReader(id, key) {
    const node = this.getNode(id), variable2 = this.variable(key);
    if (this.locked || !isAccess(node) || !canRead(variable2, node) || node.variableId === key) return;
    const board = applyNodes(this.board, (n) => n.id !== id ? n : retarget(n, key, variable2));
    return this.change(dirtyFrom(board, [id, node.variableId]));
  }
  add(kind, role, position, pin, values = {}) {
    const node = { ...createNode(kind, role, freeSpot(this.board.nodes, position), this.catalog), ...values };
    let board = { ...this.board, nodes: [...this.board.nodes, node] };
    if (isAccess(node)) return this.addAccess(values.variableId, position, pin, isSetter(node));
    if (pin?.kind === EXEC) {
      const from = pin.side === "out" ? pin.id : node.id, to = pin.side === "in" ? pin.id : node.id;
      const issue = execIssue(new Map(this.graph.nodes).set(node.id, node), this.graph.exec, from, to, pin.side === "out" ? pin.port : EXEC);
      if (issue) return this.notify(issue, { error: true });
      board.exec = [...this.graph.exec, controlLink(uid(), from, to, pin.side === "out" ? pin.port : EXEC)];
    } else if (pin) {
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
    if (this.change(board)) {
      this.select([node.id]);
      return node;
    }
  }
  link(first, last) {
    if (first.side === last.side) return this.notify("wrongType", { error: true });
    const [out, input] = first.side === "out" ? [first, last] : [last, first];
    const to = input.id, from = out.id;
    if (out.kind === EXEC || input.kind === EXEC) {
      if (input.kind !== out.kind) return this.notify("wrongType", { error: true });
      const issue2 = execIssue(this.graph.nodes, this.graph.exec, from, to, out.port);
      if (issue2) return this.notify(issue2, { error: true });
      if (this.change({ ...this.board, exec: [...this.graph.exec, controlLink(uid(), from, to, out.port)] })) this.select([to]);
      return;
    }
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
    if (kind === EXEC || port === EXEC) return this.graph.exec.filter((e) => side === "out" ? e.from === id && (!port || (e.out || EXEC) === port) : e.to === id);
    return side === "out" ? (this.graph.outgoing.get(id) || []).filter((e) => !e.out || !port || e.out === port) : (this.graph.incoming.get(id) || []).filter((edge) => portOf(edge) === (port || kind));
  }
  unlink(pin) {
    const wires = this.edgesFor(pin).map((e) => e.id);
    if (wires.length) this.remove([], wires);
  }
  remove(ids = this.state.selected, wire = this.state.wire) {
    ids = ids.filter((id) => !boundary(this.getNode(id)));
    const frames = wire ? this.board.frames : this.board.frames.filter((f) => !this.state.selectedFrames.includes(f.id));
    if (!ids.length && !wire && frames.length === this.board.frames.length) return;
    const removed = new Set(Array.isArray(wire) ? wire : [wire]);
    const { board, dropped } = disconnect({ ...this.board, frames }, (e) => removed.has(e.id), ids);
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
    selected.delete(ENTRY);
    if (mode) {
      for (const n of this.board.nodes) if (boundary(n)) selected.delete(n.id);
    }
    if (!selected.size) return;
    const internal = (e) => selected.has(e.from) && selected.has(e.to);
    return {
      nodes: this.board.nodes.filter((n) => selected.has(n.id)),
      edges: this.board.edges.filter(internal),
      exec: this.graph.exec.filter(internal),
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
    if (!fragment || this.locked || !(fragment.nodes.length || fragment.frames?.length || fragment.variables?.length || fragment.flows?.length)) return;
    const box = bounds([...fragment.nodes, ...fragment.frames || []], this.graph);
    const dx = point ? point.x - box.x : fragment.frames?.length ? box.width + 54 : 44;
    const dy = point ? point.y - box.y : fragment.frames?.length ? 0 : 48;
    const group = duplicateFragment(fragment, dx, dy);
    if (fragment.sourceScope !== void 0 && fragment.sourceScope !== this.scope) {
      for (const n of group.nodes) if (isAccess(n)) {
        if (!fragment.sourceScope) n.variableId = "@" + n.variableId;
        else if (!n.variableId.startsWith("@")) n.variableId = uid();
        else if (!this.scope) n.variableId = n.variableId.slice(1);
      }
    }
    try {
      const imported = !!(fragment.flows?.length || fragment.variables?.length || fragment.exec?.some((e) => e.from === ENTRY));
      const host = imported ? importedFlows(this.project, fragment, group) : this.board;
      const board = append(host, group);
      if (rect) board.view = fit([...group.nodes, ...group.frames], rect, inspect(board, this.catalog));
      if (imported ? this.changeProject(board, "") : this.change(board)) {
        if (group.frames.length) this.selectFrame(group.frames[0].id);
        else this.select(group.nodes.map((n) => n.id));
        if (fragment === this.clipboard) this.clipboard = { ...group, sourceScope: this.scope };
        return true;
      }
    } catch (error2) {
      this.notify(["cycle", "recursiveFlow", "flowLimit"].includes(error2.code) ? error2.code : "tooLarge", { error: true });
    }
  }
  move(ids, dx, dy, group) {
    if (ids.includes(ENTRY)) return this.moveSelection(dx, dy, group, new Set(ids));
    this.change(applyNodes(this.board, (n) => ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n), true, group);
  }
  tidy(rect) {
    const board = tidyBoard(this.board, this.graph, this.catalog);
    const content2 = [...board.nodes, ...board.frames || []];
    if (board.entry && content2.length) {
      const area = bounds(content2, this.graph);
      const first = board.nodes.find((n) => n.id === board.exec?.find((e) => e.from === ENTRY)?.to);
      board.entry = mainStart(area.x - 246, first?.y ?? area.y);
      content2.push(board.entry);
    }
    this.change({ ...board, view: fit(content2, rect, this.graph) });
  }
  templateSelection() {
    const doc = portableSelection(this);
    if (!doc.nodes.length) throw Object.assign(new Error("selectNodes"), { code: "selectNodes" });
    if (!doc.exec.some((e) => e.from === ENTRY)) {
      const ids = new Set(doc.nodes.map((n) => n.id));
      const incoming = this.graph.exec.filter((e) => !ids.has(e.from) && ids.has(e.to));
      if (incoming.length === 1) doc.exec.push(controlLink(uid(), ENTRY, incoming[0].to));
    }
    const first = doc.nodes.find((n) => doc.exec.some((e) => e.from === ENTRY && e.to === n.id));
    const area = bounds([...doc.nodes, ...doc.frames], inspect(doc, this.catalog));
    doc.entry = mainStart(area.x - 246, first?.y ?? area.y);
    return readBoard(doc);
  }
  insertTemplate(archive, title, rect) {
    if (this.locked) return false;
    const blank2 = !this.scope && !this.hasContent;
    const old = !blank2 && bounds(this.objects, this.graph);
    const area = bounds([...archive.nodes, ...archive.frames], inspect(archive, this.catalog));
    const isolated = this.scope || !blank2 && archive.exec.some((e) => e.from === ENTRY);
    const group = duplicateFragment(
      archive,
      isolated || !old ? 0 : old.x + old.width + 130 - area.x,
      isolated || !old ? 0 : old.y - area.y,
      true
    );
    if (isolated) {
      const { project, id } = templateFlow(this.project, archive, group, title, rect, this.catalog);
      if (this.changeProject(project, id)) {
        this.notify("templateInFlow");
        return true;
      }
      return false;
    }
    const host = importedFlows(this.project, archive, group);
    const board = append(host, group);
    if (blank2) board.entry = { ...archive.entry };
    board.view = fit([...blank2 ? [board.entry] : [], ...group.nodes, ...group.frames], rect, inspect(board, this.catalog));
    if (!this.changeProject(board, "")) return false;
    if (group.frames.length === 1) this.selectFrame(group.frames[0].id);
    else this.select(group.nodes.map((n) => n.id));
    return true;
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
    } catch (error2) {
      this.notify(error2.code || "requestFailed", { error: true });
    }
  }
  async loadResources() {
    const archive = this.archive;
    const { items, incomplete } = await this.api.resources();
    if (archive !== this.archive) return [];
    if (incomplete) this.notify("historyFailed", { error: true });
    for (const row of items) this.archive.add(row);
    this.set({ libraryVersion: (this.state.libraryVersion || 0) + 1 });
    return items;
  }
  versions(node) {
    return this.archive.versions(this.scope, node);
  }
  async chooseVersion(id, version) {
    const node = this.getNode(id);
    const scope = this.scope, original = this.graph;
    if (this.locked || !node?.results || !version) return false;
    const request = this.versionRequest = Symbol();
    try {
      if (version.asset) await this.api.checkFile?.(node.kind, version.asset);
      let selected = await fullResult(this.api, version);
      const config = configurationFor(this.catalog, node);
      if (selected.config && config) selected = { ...selected, acceptedFor: config };
      if (this.locked || this.scope !== scope || this.graph !== original || this.versionRequest !== request) return false;
      const results = [selected, ...node.results.filter((r) => versionId(r) !== versionId(selected))].slice(0, 12);
      const graph = this.runtime;
      const board = recordResult(this.board, this.graph.plan, id, results);
      const next = graph.outgoing.get(id).filter((e) => !graph.inactive.has(e.id)).map((e) => e.to);
      return this.change(dirtyFrom(board, next));
    } catch (error2) {
      this.notify(error2.code || "historyFailed", { error: true });
      return false;
    }
  }
  check(ids) {
    return this.prepare(ids)?.order || [];
  }
  prepare(ids) {
    try {
      return prepareRun(this.board, this.catalog, ids, this.live);
    } catch (error2) {
      const id = this.owner(error2.node);
      this.select(id ? [id] : []);
      const code = error2.code || "badGraph";
      this.set({ error: { id, code } });
      this.notify(code, { error: true });
    }
  }
  rememberJob() {
    const task = this.task;
    const jobs = [...task.jobs].map(([job, { id, slot, rank }]) => {
      if (slot) {
        const newer = /* @__PURE__ */ new Set();
        for (const item of task.histories.get(id)) {
          if (item === slot || newer.size === 12) break;
          if (item.value && !task.jobs.has(item.job)) newer.add(versionId(item.value));
        }
        rank = newer.size;
      }
      return { id, job, ...rank && { rank } };
    });
    this.ticket.set(jobs.length ? { jobs, revision: this.revision, ...this.scope && { scope: this.scope } } : null);
  }
  resume() {
    const ticket = this.ticket.get();
    if (!ticket || this.locked) return false;
    if (ticket.scope && ticket.scope !== this.scope && ticket.revision === this.revision) this.switchTab(ticket.scope);
    const jobs = ticket.jobs || [ticket];
    if (ticket.revision !== this.revision || (ticket.scope || "") !== this.scope || this.saved !== this.project || jobs.some(({ id }) => !executes(this.getNode(id)) || specFor(this.getNode(id))?.run === "local")) {
      this.ticket.set(null);
      this.notify("jobChanged", { error: true });
      return true;
    }
    void this.run(jobs.map((item) => item.id), jobs);
    return true;
  }
  async persistRun(pending = false) {
    if (this.saved === this.project) return;
    await this.save();
    if (this.saved !== this.project && this.state.saving === "saved") await this.save();
    if (this.saved !== this.project) throw Object.assign(new Error(this.state.saving), { code: this.state.saving, pending });
  }
  async perform(step, index2) {
    const { id } = step, task = this.task;
    const runtime = index2.runtime || index2;
    const node = runtime.nodes.get(id);
    const local = specFor(node)?.run === "local";
    if (!task.histories.has(id)) task.histories.set(id, node.results.map((value) => ({ value })));
    const history = task.histories.get(id);
    const job = local ? null : step.job || uid(), slot = { job };
    history.splice(step.rank || 0, 0, slot);
    if (job) {
      task.jobs.set(job, { id, slot });
      this.rememberJob();
    }
    try {
      const source = { node: id, scope: this.scope, title: node.title || "", issued: this.archive.issue() };
      let result;
      if (local) {
        result = await runLocal({ graph: runtime, api: this.api }, node, task.controller.signal);
        result = { ...result, rid: uid(), issued: source.issued };
      } else {
        const body2 = step.job ? void 0 : { ...requestFor(node, index2), source: {
          ...source,
          run: task.run,
          revision: this.revision,
          config: configurationFor(this.catalog, node)
        } };
        result = await waitForResult(this.api, { job, signal: task.controller.signal, get cancel() {
          return task.cancel;
        } }, body2);
      }
      this.archive.add({ ...source, kind: node.kind, result });
      if (task.cancel) {
        this.set({ libraryVersion: (this.state.libraryVersion || 0) + 1 });
        return;
      }
      if (result.detail) {
        const { detail, ...full } = result;
        result = full;
      }
      slot.value = result;
      const results = [], seen = /* @__PURE__ */ new Set();
      for (const { value } of history) {
        if (!value || seen.has(versionId(value))) continue;
        results.push(value);
        seen.add(versionId(value));
        if (results.length === 12) break;
      }
      if (history.length > 12) {
        let kept = 0;
        for (let i = 0; i < history.length; i++) {
          if (history[i].value && ++kept > 12 && !task.jobs.has(history[i].job)) history.splice(i--, 1);
        }
      }
      const board = recordResult(this.board, index2.plan, id, results);
      this.past.push(this.checkpoint());
      if (this.past.length > 80) this.past.shift();
      this.future.length = 0;
      this.group = void 0;
      const marked = results[0] !== result ? board : dirtyFrom(board, runtime.outgoing.get(id).filter((e) => !runtime.inactive.has(e.id)).map((e) => e.to));
      const updated = accommodate(this.board, marked, this.graph, this.catalog);
      this.set({ board: replaceSheet(this.project, this.scope, updated) });
      await this.persistRun(true);
    } catch (error2) {
      if (error2.pending) task.pending.add(job);
      throw error2;
    } finally {
      if (job && !task.pending.has(job)) {
        task.jobs.delete(job);
        this.rememberJob();
      }
    }
  }
  async run(ids, recover, prepared) {
    if (this.locked || !recover && this.resume()) return;
    const run = recover ? { order: ids, steps: [{ type: "parallel", branches: recover.map(({ id, job, rank }) => [{ type: "task", id, job, rank }]) }] } : prepared || this.prepare(ids);
    if (!run?.steps.length) return;
    const { order } = run;
    if (run.program) this.sessions.set(this.scope, freshRun());
    const task = { run: uid(), cancel: false, controller: new AbortController(), jobs: /* @__PURE__ */ new Map(), pending: /* @__PURE__ */ new Set(), histories: /* @__PURE__ */ new Map() };
    if (recover) for (const { job, id, rank } of recover) task.jobs.set(job, { id, rank });
    this.task = task;
    this.set({ error: null });
    const active = /* @__PURE__ */ new Map(), remaining = /* @__PURE__ */ new Map(), waiting = /* @__PURE__ */ new Set();
    for (const id of order) remaining.set(id, (remaining.get(id) || 0) + 1);
    const dequeue = (id) => {
      if (remaining.get(id) === 1) remaining.delete(id);
      else remaining.set(id, remaining.get(id) - 1);
    };
    let complete = 0, total = order.length;
    const update = () => this.set({ progress: {
      complete,
      total,
      active: new Set(active.keys()),
      waiting: new Set(waiting),
      queued: new Set(remaining.keys()),
      stopping: task.cancel
    } });
    update();
    try {
      const hasTasks = order.some((id) => executes(this.getNode(id)));
      if (!recover && hasTasks) await this.persistRun();
      const reduced = !hasTasks && programBoard(this.board, ids);
      await playRun(run, {
        live: this.live,
        catalog: this.catalog,
        inspect: (state) => inspect(reduced || this.board, this.catalog, state),
        yield: () => new Promise((resolve) => setTimeout(resolve, 0)),
        publish: (state) => this.sessions.set(this.scope, state),
        stopped: () => task.cancel || task.failed,
        failed: (error2) => {
          if (task.failed) return;
          task.failed = true;
          const id = this.owner(error2.node || ids[0]);
          this.set({ error: { id, code: error2.uncertain ? "uncertain" : error2.code || "requestFailed", http: error2.http } });
        },
        waiting: (id, pending) => {
          if (pending) waiting.add(id);
          else waiting.delete(id);
          update();
        },
        skipped: (ids2) => {
          for (const id of ids2) dequeue(id);
          total -= ids2.length;
          update();
        },
        progress: (id, started) => {
          if (started) active.set(id, (active.get(id) || 0) + 1);
          else {
            if (active.get(id) === 1) active.delete(id);
            else active.set(id, active.get(id) - 1);
            dequeue(id);
            complete++;
          }
          update();
        },
        task: (step, index2) => this.perform(step, index2)
      });
      this.notify(task.cancel ? "cancelled" : recover ? "recovered" : order.every((id) => !executes(this.getNode(id)) || specFor(this.getNode(id))?.run === "local") ? "processed" : "complete");
    } catch (error2) {
      const code = error2.uncertain ? "uncertain" : task.cancel ? "cancelled" : error2.code || "requestFailed";
      const id = this.owner(error2.node || ids[0]);
      if (code === "settingsChanged") this.refreshAfterRun = true;
      this.set({ error: { id, code, http: error2.http }, ...code === "conflict" && { saving: "conflict" } });
      this.notify(code, { error: true });
    } finally {
      this.task = null;
      this.set({ progress: null });
      if (this.refreshAfterRun) {
        this.refreshAfterRun = false;
        void this.refresh();
      }
    }
  }
  stop() {
    if (!this.task) return;
    this.task.cancel = true;
    this.task.controller.abort();
    this.set({ progress: { ...this.state.progress, stopping: true } });
  }
};

// src/workspace.jsx
var import_react20 = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");

// src/recipes.js
function imageToVideo(catalog, t, editing) {
  const text2 = createNode("text", "source", { x: 0, y: 0 }, catalog);
  const image = createNode("image", "generate", { x: 402, y: 0 }, catalog);
  const video = createNode("video", "generate", { x: 804, y: 0 }, catalog);
  const start = preferredModel(catalog, "image", (m) => m.canGenerate && m.inputs.text);
  const finish = modelForLink(catalog, "video", image);
  if ((!start || !finish) && !editing) throw Object.assign(new Error("noTemplate"), { code: "noTemplate" });
  Object.assign(image, modelPatch(start), { presetId: "" });
  Object.assign(video, modelPatch(finish), { presetId: "", prompt: t("sampleMotion") });
  text2.prompt = t("sampleDay");
  return { nodes: [text2, image, video], edges: [
    { id: uid(), from: text2.id, to: image.id, kind: "text", port: "text" },
    { id: uid(), from: image.id, to: video.id, kind: "image", port: "image" }
  ], exec: [controlLink(uid(), ENTRY, image.id), controlLink(uid(), image.id, video.id)] };
}
function makeRecipe(key, t, editor, editing) {
  const nodes = [], edges = [], execution = [], routes = [], variables = [], points = [];
  function add(id, role, x, y, fields = {}, kind = "text", variableId) {
    nodes.push({ id, kind, role, variableId, fields: Object.entries(fields).map(([port, value]) => ({ port, value: String(value) })) });
    points.push({ x, y });
  }
  const read = (id, v, x, y, kind) => add(id, "readVariable", x, y, {}, kind, v);
  const write = (id, v, x, y, fields = {}, kind) => add(id, kind === "number" ? "varNumber" : "varText", x, y, fields, kind, v);
  const variable2 = (id, name, value, kind = "text") => variables.push({ id, kind, title: t(name), value });
  const link = (from, to, port) => edges.push({ from, to, port });
  const arm = (from, key2, to) => routes.push({ from, to, out: "exec:" + key2 });
  switch (key) {
    case "recipeImageVideo":
      return imageToVideo(editor.catalog, t, editing);
    case "recipeBranch":
      variable2("scene", "sceneText");
      add("gate", "execBranch", 0, 84, {}, "flow");
      write("morning", "scene", 354, 0, { a: t("sampleDay") });
      write("evening", "scene", 354, 236, { a: t("sampleNight") });
      read("result", "scene", 16, 474);
      add("out", "document", 354, 472);
      link("result", "out", "text");
      execution.push("gate");
      arm("gate", true, "morning");
      arm("gate", false, "evening");
      break;
    case "recipeParallel":
      variable2("a", "inputA");
      variable2("b", "inputB");
      variable2("both", "document");
      add("pair", "sequence", 0, 113, {}, "flow");
      write("first", "a", 288, 0, { a: t("sampleDay") });
      write("second", "b", 288, 218, { a: t("sampleNight") });
      add("combine", "join", 620, 38);
      write("output", "both", 978, 304);
      link("first", "combine", "part:0");
      link("second", "combine", "part:1");
      link("combine", "output", "a");
      execution.push("pair", "output");
      arm("pair", 0, "first");
      arm("pair", 1, "second");
      break;
    case "recipeLoop":
      variable2("sum", "runningTotal", "0", "number");
      variable2("result", "finalTotal", void 0, "number");
      add("loop", "forLoop", 0, 0, { first: 1, last: 5 }, "number");
      read("total", "sum", 24, 280, "number");
      add("plus", "sum", 408, 114, {}, "number");
      write("save", "sum", 748, 0, {}, "number");
      write("finish", "result", 408, 346, {}, "number");
      link("loop", "plus", "a");
      link("total", "plus", "b");
      link("plus", "save", "a");
      link("total", "finish", "a");
      execution.push("loop", "finish");
      arm("loop", "body", "save");
      break;
    case "recipeTable": {
      const csv = [t("document"), t("sampleDay"), t("sampleNight")].map((s) => '"' + s.replaceAll('"', '""') + '"').join("\n");
      variable2("body", "document", "");
      add("loop", "forLoop", -114, 50, { first: 1, last: 2 }, "number");
      add("rows", "table", 286, 0, { text: csv });
      add("names", "replaceText", 646, 0, { find: t("sampleRiver"), sub: t("sampleLake") });
      read("prior", "body", 711, 494);
      add("combine", "join", 1e3, 150);
      write("save", "body", 1355, 385);
      read("result", "body", 0, 529);
      add("out", "document", 286, 445);
      link("loop", "rows", "row");
      link("rows", "names", "text");
      link("prior", "combine", "part:0");
      link("names", "combine", "part:1");
      link("combine", "save", "a");
      link("result", "out", "text");
      execution.push("loop");
      arm("loop", "body", "save");
      break;
    }
    case "recipeDraft":
      variable2("draft", "document");
      add("gate", "execBranch", 0, 0, { condition: false }, "flow");
      add("source", "document", 0, 226, { text: t("sampleDay") });
      add("rewrite", "writeText", 370, 0, { instruction: t("instructionExample") });
      write("edited", "draft", 764, 0);
      write("original", "draft", 764, 319);
      read("result", "draft", 28, 667);
      add("out", "document", 370, 538);
      link("source", "rewrite", "text");
      link("source", "original", "a");
      link("rewrite", "edited", "a");
      link("result", "out", "text");
      execution.push("gate");
      arm("gate", true, "rewrite");
      routes.push({ from: "rewrite", to: "edited" });
      arm("gate", false, "original");
      break;
    case "recipeCompare":
      add("pair", "sequence", 15, 0, {}, "flow");
      add("original", "source", 0, 215, {}, "image");
      add("square", "resize", 402, 0, {}, "image");
      add("colors", "palette", 402, 485);
      add("compare", "compare", 802, 178, { take: "b" }, "image");
      link("original", "square");
      link("original", "compare");
      link("square", "compare");
      link("original", "colors");
      execution.push("pair", "compare");
      arm("pair", 0, "square");
      arm("pair", 1, "colors");
      break;
    case "recipeVideo":
      add("parallel", "sequence", 22, 98, { count: 3 }, "flow");
      add("video", "source", 0, 389, {}, "video");
      add("spread", "collage", 817, 319, { columns: 3 }, "image");
      execution.push("parallel", "spread");
      for (let i = 0; i < 3; i++) {
        add("frame" + i, "still", 405, i * 386, { second: i }, "image");
        nodes.at(-1).title = t("still") + " · " + i + "s";
        link("video", "frame" + i);
        link("frame" + i, "spread");
        arm("parallel", i, "frame" + i);
      }
      break;
    case "recipeAudio":
      add("clip", "source", 0, 0, {}, "audio");
      add("edit", "trimAudio", 399, 0, { volume: 85, fade: 0.25 }, "audio");
      link("clip", "edit");
      execution.push("edit");
      break;
    default:
      throw new Error("badGraph");
  }
  const draft = compileWorkflow({ nodes, edges, variables, execution, routes }, emptyBoard(), { ...editor.catalog, ai: true });
  draft.nodes.forEach((n, i) => Object.assign(n, points[i]));
  return draft;
}
function recipeBoard(key, t, editor, editing = false) {
  const draft = makeRecipe(key, t, editor, editing);
  const board = readBoard({ ...emptyBoard(), ...draft });
  const graph = inspect(board, editor.catalog);
  const first = board.nodes.find((n) => n.id === board.exec.find((e) => e.from === ENTRY)?.to);
  const frame = framed(board, board.nodes.map((n) => n.id), graph, { x: 0, y: 0 }, t(key));
  if (key === "recipeImageVideo") board.entry = mainStart(64, -108);
  else {
    board.frames = [frame];
    board.entry = mainStart(frame.x - 236, first?.y || 0);
  }
  return board;
}
function fitTemplate(board, rect, catalog) {
  const graph = inspect(board, catalog);
  const objects = [...board.nodes, ...board.frames];
  const area = bounds(objects, graph);
  if (board.entry && !board.exec.length) board.entry = mainStart(area.x - 246, area.y);
  return { ...board, view: fit([board.entry, ...objects], rect, graph) };
}

// src/frame.jsx
var import_react2 = __toESM(require("react"), 1);

// src/icons.jsx
var import_react = __toESM(require("react"), 1);
var paths = {
  folder: "M3 6Q3 4 5 4H10L12 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18ZM3 10H21",
  assets: "M7 3H19Q21 3 21 5V15H7ZM4 7V19H17M8 13L12 9L15 12L17 10L20 13M17 6H17.2",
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
  start: "M5 21V4C11 1 13 7 20 4V14C13 17 11 11 5 14",
  return: "M20 5V12Q20 15 17 15H4M9 10L4 15L9 20",
  execBranch: "M3 12H7C12 12 10 5 15 5H21M17 1L21 5L17 9M7 12C12 12 10 19 15 19H21M17 15L21 19L17 23",
  sequence: "M2 12H8M8 5V19M8 5H21L18 2M21 5L18 8M8 12H21L18 9M21 12L18 15M8 19H21L18 16M21 19L18 22",
  forLoop: "M4 10V9A5 5 0 0 1 9 4H19L16 1M19 4L16 7M20 14V15A5 5 0 0 1 15 20H5L8 17M5 20L8 23M9 12H15",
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
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6V12L16 14",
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
  const [color2, setColor] = import_react2.default.useState(frame.color);
  return /* @__PURE__ */ import_react2.default.createElement("form", { className: "mi-frame-form", onSubmit: (e) => {
    e.preventDefault();
    editor.patchFrame(id, { title: title.trim() || t("frame"), note: note.trim(), color: color2 }, group);
    close();
  } }, /* @__PURE__ */ import_react2.default.createElement("input", { "aria-label": t("rename"), value: title, onChange: (e) => setTitle(e.target.value), maxLength: 120 }), /* @__PURE__ */ import_react2.default.createElement("textarea", { "aria-label": t("frameNote"), placeholder: t("frameNote"), value: note, maxLength: 2e3, onChange: (e) => setNote(e.target.value) }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-swatches" }, tints.map((c, i) => /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      key: c,
      type: "button",
      "aria-pressed": color2 === i,
      className: "mi-swatch",
      "aria-label": t("frameColor") + " " + (i + 1),
      style: { backgroundColor: c },
      onClick: () => setColor(i)
    },
    color2 === i && /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "check", size: 16 })
  ))), /* @__PURE__ */ import_react2.default.createElement("p", { className: "mi-detail" }, t("frameHint")), /* @__PURE__ */ import_react2.default.createElement("footer", null, /* @__PURE__ */ import_react2.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply"))));
}

// src/flow-library.jsx
var import_react5 = __toESM(require("react"), 1);

// src/flow-cards.jsx
var import_react4 = __toESM(require("react"), 1);

// src/checkbox.jsx
var import_react3 = __toESM(require("react"), 1);
function Checkbox({ t, label, value, disabled, onChange, param, inheritable = false, linked = false, compact = false, empty }) {
  const ref = import_react3.default.useRef(null);
  const unset = value === "";
  const checked = value === true || value === "true" || value === 1 || value === "1";
  import_react3.default.useLayoutEffect(() => {
    ref.current.indeterminate = unset;
  }, [unset]);
  const status = unset ? empty ?? (linked ? "…" : t("defaults")) : t(inheritable ? checked ? "on" : "off" : String(checked));
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-checkbox", title: status ? label + " · " + status : label }, /* @__PURE__ */ import_react3.default.createElement("label", null, /* @__PURE__ */ import_react3.default.createElement(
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
  const [choosing, choose] = import_react4.default.useState(false);
  const current = editor.declarations.byId.get(node.variableId);
  const variable2 = current?.node;
  const issue = editor.graph.issues.get(node.id);
  const value = displayValue(node.kind, editor.variableValue(node.variableId), t);
  const name = variable2?.title || node.title;
  const options = choosing ? editor.variables.filter((v) => canRead(v.node, node)) : current ? [current] : [];
  const available = !!current || editor.variables.some((v) => canRead(v.node, node));
  return /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement(
    Button,
    {
      icon: "readVariable",
      size: 16,
      label: t("locateVariable"),
      disabled: !variable2,
      onClick: () => ui.locate(node.variableId)
    }
  ), /* @__PURE__ */ import_react4.default.createElement("strong", { title: t("readNamed").replace("{name}", () => name) }, name), /* @__PURE__ */ import_react4.default.createElement(
    "select",
    {
      value: variable2 ? node.variableId : "",
      "aria-label": t("readVariable"),
      title: t("readVariable"),
      disabled: editor.locked || !available,
      onPointerDown: () => choose(true),
      onFocus: () => choose(true),
      onBlur: () => choose(false),
      onChange: (e) => editor.bindReader(node.id, e.target.value)
    },
    !variable2 && /* @__PURE__ */ import_react4.default.createElement("option", { value: "", disabled: true }, t("missingVariable")),
    options.map((v) => /* @__PURE__ */ import_react4.default.createElement("option", { key: v.key, value: v.key }, v.global ? t("mainCanvas") + " · " : "", v.node.title))
  ), /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "down", size: 13 }), /* @__PURE__ */ import_react4.default.createElement("output", { className: "mi-scalar-result", title: issue ? t(issue) : value }, value), /* @__PURE__ */ import_react4.default.createElement(Pin2, { ui, node, side: "out", kind: node.kind, y: 19 }));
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
function FlowCard({ ui, node, selected, moving, Pin: Pin2, ControlPins: ControlPins2 }) {
  const { editor, t } = ui;
  const graph = editor.graph, layout = layoutOf(node, graph);
  const call = isCall(node), main = node.id === ENTRY;
  const start = node.role === "start";
  const id = call ? node.flowId : editor.scope;
  const title = call ? graph.flows.get(id)?.title : t(node.role);
  const issue = graph.issues.get(node.id) || editor.state.error?.id === node.id && editor.state.error.code;
  const tasks = call ? editor.targets([node]) : start ? editor.targets() : [];
  const progress = editor.state.progress;
  const running = progress && (start || [...progress.active].some((id2) => editor.owner(id2) === node.id));
  const edit = () => {
    if (!main) ui.dialog("flowSettings", id);
  };
  function row(p, side) {
    const input = side === "in";
    const y = (input ? layout.pins : layout.outs).get(p.id);
    const linked = input && wireAt(graph, node.id, p.id);
    const source = input ? linked && (linked.out ? graph.plan.outputs.get(endpoint(linked.from, linked.out)) : linked.from) : graph.plan.outputs.get(endpoint(node.id, p.id));
    const media = MEDIA.includes(p.kind);
    const value = input ? textAt(graph, node.id, p.id, node.params?.[p.id] ?? p.value) : textOutput(graph, node.id, p.id);
    const pending = source && graph.pending.has(source);
    const asset = source && editor.runtime.nodes.has(source) && output(editor.runtime.nodes.get(source));
    const issue2 = source && editor.runtime.issues.get(source);
    const label = pending ? "" : issue2 === "undefinedValue" ? t(issue2) : media ? t(p.kind) : show(p.kind, value, t) || "—";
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
      className: "mi-node mi-flow mi-condition" + (main ? " mi-entry" : "") + (selected ? " is-selected" : "") + (moving ? " is-moving" : "") + (running ? " is-running" : ""),
      style: { width: widthOf(node), height: layout.height, transform: "translate(" + node.x + "px," + node.y + "px)" },
      onDoubleClick: (e) => {
        if (e.target.closest("button,select,input,label") || editor.locked) return;
        e.stopPropagation();
        if (call) ui.openFlow(id);
        else edit();
      }
    },
    /* @__PURE__ */ import_react4.default.createElement("header", { className: "mi-head" }, /* @__PURE__ */ import_react4.default.createElement("i", { className: "mi-chip" }, /* @__PURE__ */ import_react4.default.createElement(Icon, { name: call ? "subflow" : node.role })), /* @__PURE__ */ import_react4.default.createElement("strong", { title }, title), start && !main && /* @__PURE__ */ import_react4.default.createElement("small", null, t("flowDefault")), (start || tasks.length > 0) && /* @__PURE__ */ import_react4.default.createElement(
      Button,
      {
        icon: running ? "stop" : "play",
        size: 13,
        label: t(running ? "stop" : start ? "runStart" : "run"),
        disabled: !running && (editor.locked || !tasks.length),
        onClick: () => running ? editor.stop() : ui.run(tasks, true)
      }
    ), call && /* @__PURE__ */ import_react4.default.createElement(Button, { icon: "expand", size: 14, label: t("openFlow"), onClick: () => ui.openFlow(id) }), !main && /* @__PURE__ */ import_react4.default.createElement(Button, { icon: "options", size: 15, label: t("flowSettings"), disabled: editor.locked, onClick: edit }), call && /* @__PURE__ */ import_react4.default.createElement(Button, { className: "mi-more", icon: "more", label: t("more"), onClick: (e) => ui.openMenu("node", e.currentTarget, node.id) })),
    /* @__PURE__ */ import_react4.default.createElement(ControlPins2, { ui, node }),
    layout.inputs.map((p) => row(p, "in")),
    layout.outputs.map((p) => row(p, "out")),
    !main && !layout.inputs.length && !layout.outputs.length && /* @__PURE__ */ import_react4.default.createElement(Button, { className: "mi-empty-ports", icon: "add", label: t("addPort"), onClick: edit }, t("addPort")),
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
    return /* @__PURE__ */ import_react5.default.createElement("section", { "aria-label": label, title: t("newVarHint") }, /* @__PURE__ */ import_react5.default.createElement("header", null, /* @__PURE__ */ import_react5.default.createElement(Icon, { name: "variable", size: 15 }), /* @__PURE__ */ import_react5.default.createElement("strong", null, label), /* @__PURE__ */ import_react5.default.createElement("small", null, list.length), /* @__PURE__ */ import_react5.default.createElement(
      Button,
      {
        icon: "add",
        label: t("addVariable") + " · " + label,
        disabled: locked,
        onClick: (e) => ui.openMenu("addVariable", e.currentTarget, local ? "local" : "global")
      }
    )), /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-library-list" }, !list.length && /* @__PURE__ */ import_react5.default.createElement("p", null, t("emptyVariables")), list.map(({ node, key }) => {
      const display = displayValue(node.kind, editor.variableValue(key), t);
      const active = editor.state.selected.some((id) => editor.getNode(id)?.variableId === key);
      return /* @__PURE__ */ import_react5.default.createElement(
        "div",
        {
          className: "mi-library-item" + (active ? " is-active" : ""),
          "data-variable": key,
          key,
          "data-kind": node.kind,
          draggable: !locked,
          onDragStart: (e) => drag(e, "access", key),
          onDragEnd: () => {
            ui.dragItem.current = null;
          }
        },
        /* @__PURE__ */ import_react5.default.createElement(
          "button",
          {
            title: [node.title, t(node.kind), display, t("variableSettings")].filter(Boolean).join(" · "),
            "aria-label": t("variableSettings") + " · " + node.title,
            disabled: locked,
            onClick: () => ui.dialog("variableSettings", key)
          },
          /* @__PURE__ */ import_react5.default.createElement("i", null),
          /* @__PURE__ */ import_react5.default.createElement("span", null, node.title),
          display && /* @__PURE__ */ import_react5.default.createElement("small", null, display)
        ),
        /* @__PURE__ */ import_react5.default.createElement(
          Button,
          {
            size: 15,
            icon: "more",
            label: t("more") + " · " + node.title,
            disabled: locked,
            "aria-haspopup": "menu",
            onClick: (e) => ui.openMenu("access", e.currentTarget, key)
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
  const list = import_react5.default.useRef(null), count = import_react5.default.useRef(rows2.length);
  import_react5.default.useLayoutEffect(() => {
    if (rows2.length > count.current) list.current.scrollTop = list.current.scrollHeight;
    count.current = rows2.length;
  }, [rows2.length]);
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
  )), /* @__PURE__ */ import_react5.default.createElement("div", { className: "mi-port-rows", ref: list, role: "group", "aria-label": label }, rows2.map((p, i) => {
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
  })));
}
function FlowSettings({ ui, id, close }) {
  const { editor, t } = ui;
  const flow = editor.graph.flows.get(id);
  const [title, setTitle] = import_react5.default.useState(flow.title);
  const [inputs, setInputs] = import_react5.default.useState(startOf(flow).ports);
  const [outputs, setOutputs] = import_react5.default.useState(returnOf(flow).ports);
  const [error2, setError] = import_react5.default.useState("");
  const [pending, setPending] = import_react5.default.useState(0);
  function change(fn, value) {
    setPending(0);
    setError("");
    fn(value);
  }
  function apply2() {
    const names2 = (list) => new Set(list.map((p) => nameKey(p.name)));
    if (!title.trim() || editor.project.flows.some((f) => f !== flow && nameKey(f.title) === nameKey(title)) || [inputs, outputs].some((list) => names2(list).has("") || names2(list).size !== list.length)) return setError("duplicateVariable");
    if (title.trim() === flow.title && JSON.stringify([inputs, outputs]) === JSON.stringify([startOf(flow).ports, returnOf(flow).ports])) {
      close();
      return;
    }
    try {
      const { project, removed } = changeInterface(editor.project, id, title.trim(), inputs, outputs);
      if (removed && removed !== pending) return setPending(removed);
      if (editor.changeProject(project)) close();
    } catch (error3) {
      setError(error3.code || "badGraph");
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
  )), /* @__PURE__ */ import_react5.default.createElement("p", { className: "mi-detail" }, t("flowHint")), /* @__PURE__ */ import_react5.default.createElement(PortList, { ui, rows: inputs, set: (v) => change(setInputs, v), input: true }), /* @__PURE__ */ import_react5.default.createElement(PortList, { ui, rows: outputs, set: (v) => change(setOutputs, v) }), (error2 || !!pending) && /* @__PURE__ */ import_react5.default.createElement("p", { className: "mi-problem", role: "alert" }, error2 ? t(error2) : t("lostWires") + " · " + pending), /* @__PURE__ */ import_react5.default.createElement("footer", null, /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "trash", label: t("deleteFlow"), onClick: () => {
    close();
    ui.dialog("deleteFlow", id, { message: "deleteFlowHint", confirm: () => editor.deleteFlow(id) });
  } }, t("deleteFlow")), /* @__PURE__ */ import_react5.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react5.default.createElement(Button, { icon: "check", label: t("apply"), className: "mi-primary", onClick: apply2 }, t("apply"))));
}

// src/cards.jsx
var import_react10 = __toESM(require("react"), 1);

// src/version-selector.jsx
var import_react6 = __toESM(require("react"), 1);
function currentIndex(node, versions) {
  const current = node.results?.[0];
  return current ? versions.findIndex((result) => versionId(result) === versionId(current)) : -1;
}
function VersionSelector({ ui, node }) {
  const { editor, t } = ui;
  const versions = editor.versions(node);
  if (!versions.length) return null;
  const index2 = currentIndex(node, versions);
  return /* @__PURE__ */ import_react6.default.createElement("span", { className: "mi-versions" }, versions.length > 1 && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "left",
      size: 12,
      label: t("previousVersion"),
      disabled: editor.locked || index2 <= 0,
      onClick: () => editor.chooseVersion(node.id, versions[index2 - 1])
    }
  ), /* @__PURE__ */ import_react6.default.createElement(Button, { label: t("history"), onClick: () => ui.dialog("history", node.id) }, index2 < 0 ? "—" : "V" + (index2 + 1), " / ", versions.length), versions.length > 1 && /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      icon: "right",
      size: 12,
      label: t("nextVersion"),
      disabled: editor.locked || index2 + 1 >= versions.length,
      onClick: () => editor.chooseVersion(node.id, versions[index2 + 1])
    }
  ));
}

// src/model-features.jsx
var import_react8 = __toESM(require("react"), 1);

// src/layout-prompt.jsx
var import_react7 = __toESM(require("react"), 1);

// lib/layout-prompt.js
var maxLayoutItems = 32;
var clampUnit = (n) => Math.max(0, Math.min(1, n));
function dimensions(input) {
  const m = /^([1-9]\d{0,3})[x:]([1-9]\d{0,3})$/.exec(input);
  if (m) return { width: Number(m[1]), height: Number(m[2]) };
}
function layoutSizes(model, selected) {
  const sizes = new Set((model?.sizes || []).filter(dimensions));
  if (model?.customSize) {
    if (dimensions(selected)) sizes.add(selected);
    for (const size of ["1024x1024", "1280x768", "768x1280", "1152x896", "896x1152"]) sizes.add(size);
  }
  return [...sizes];
}
function boxCoords(start, end) {
  const [a, b] = start.map(clampUnit), [c, d] = end.map(clampUnit);
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
}
function translateBox([x1, y1, x2, y2], dx, dy) {
  dx = Math.max(-x1, Math.min(1 - x2, dx));
  dy = Math.max(-y1, Math.min(1 - y2, dy));
  return [x1 + dx, y1 + dy, x2 + dx, y2 + dy].map(clampUnit);
}
function suggestBox(items) {
  let best, score = Infinity;
  for (const [w, h] of [[0.68, 0.4], [0.4, 0.36], [0.28, 0.24], [0.18, 0.16]]) {
    for (const y of [0.06, (1 - h) / 2, 0.94 - h]) for (const x of [(1 - w) / 2, 0.06, 0.94 - w]) {
      let overlap = 0;
      for (const { rect: [l, t, r, b] } of items) {
        overlap += Math.max(0, Math.min(x + w, r) - Math.max(x, l)) * Math.max(0, Math.min(y + h, b) - Math.max(y, t));
      }
      const weight = overlap / (w * h);
      if (weight < score) {
        best = [x, y, x + w, y + h];
        score = weight;
      }
      if (!score) return best;
    }
  }
  return best;
}
function toBox(rect, { width, height }) {
  const [left, top, right, bottom] = rect;
  const x = (v) => Math.min(Math.floor(width / 2), Math.round((v - 0.5) * width));
  const y = (v) => Math.min(Math.floor(height / 2), Math.round((v - 0.5) * height));
  return [y(top), x(left), y(bottom), x(right)];
}
function readLayout(prompt, { width, height }) {
  if (!prompt.trim().startsWith("{")) return { extra: {}, summary: { caption: prompt, canvas: "single" }, items: [] };
  let parsed;
  try {
    parsed = JSON.parse(prompt);
  } catch {
    return;
  }
  if (parsed?.bbox_coord_space !== "abs_centralized" || parsed.bbox_format !== "yxyx" || typeof parsed.summary?.caption !== "string" || !Array.isArray(parsed.items) || parsed.items.length > maxLayoutItems) return;
  const { summary, items, ...extra } = parsed;
  delete extra.bbox_coord_space;
  delete extra.bbox_format;
  const rows2 = [];
  for (const row of items) {
    if (!Array.isArray(row?.bbox) || row.bbox.length !== 4 || !row.bbox.every(Number.isInteger) || !["text", "object"].includes(row.label) || typeof row.caption !== "string" || row.label === "text" && typeof row.text !== "string") return;
    const { bbox, label, caption, text: text2, ...meta } = row;
    const [t, l, b, r] = bbox;
    if (l >= r || t >= b || l < -width / 2 || t < -height / 2 || r > width / 2 || b > height / 2) return;
    rows2.push({
      label,
      caption,
      text: label === "text" ? text2 : "",
      meta,
      rect: [l / width + 0.5, t / height + 0.5, r / width + 0.5, b / height + 0.5]
    });
  }
  return { extra, summary, items: rows2 };
}
function writeLayout(layout, size) {
  if (!layout?.summary.caption.trim() || !layout.items.length || layout.items.length > maxLayoutItems) return;
  const items = [];
  for (const { rect, label, text: text2, caption, meta } of layout.items) {
    const bbox = toBox(rect, size);
    if (!caption.trim() || label === "text" && !text2?.trim() || bbox[0] >= bbox[2] || bbox[1] >= bbox[3] || !rect.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) return;
    items.push({ ...meta, label, caption, ...label === "text" && { text: text2 }, bbox });
  }
  return JSON.stringify({ ...layout.extra, summary: layout.summary, items, bbox_coord_space: "abs_centralized", bbox_format: "yxyx" });
}

// src/layout-prompt.jsx
function layoutReady(node, model, index2) {
  return !!model && modelFeatures(model).includes("layout") && !node.presetId && !["text", "size", "aspect", "tier", "negative"].some((key) => wireAt(index2, node.id, key)) && !node.negative && !index2.incoming.get(node.id)?.some((e) => e.kind === "image") && !!layoutSizes(model, node.size).length;
}
var itemAt = (rect) => ({ rect, label: "object", caption: "", text: "" });
var pct = (n) => n * 100 + "%";
function LayoutPrompt({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const choices = layoutSizes(model, node.size);
  const [value, setValue] = import_react7.default.useState(() => choices.includes(node.size) ? node.size : choices[0]);
  const size = dimensions(value);
  const [layout, setLayout] = import_react7.default.useState(() => size && readLayout(node.prompt, size));
  const [active, setActive] = import_react7.default.useState(0);
  const gesture = import_react7.default.useRef(null);
  const [draft, setDraft] = import_react7.default.useState(null);
  const [initial] = import_react7.default.useState(() => [node.providerId, node.model, node.prompt, node.size]);
  const ready = layoutReady(node, model, editor.graph) && choices.includes(value) && initial.every((v, i) => v === [node.providerId, node.model, node.prompt, node.size][i]);
  if (!layout || !ready) return /* @__PURE__ */ import_react7.default.createElement("p", { role: "alert", className: "mi-problem" }, t(!layout ? "layoutInvalid" : "layoutLocked"));
  const { width, height } = size;
  const selected = layout.items[active];
  const hasSpace = layout.items.length < maxLayoutItems;
  const result = writeLayout(layout, size);
  const large = result && result.length > MAX_PROMPT;
  const edit = (fields, index2 = active) => setLayout((prev) => ({
    ...prev,
    items: prev.items.map((item, i) => i === index2 ? { ...item, ...fields } : item)
  }));
  const add = (rect) => {
    if (!hasSpace) return;
    setActive(layout.items.length);
    setLayout((prev) => ({ ...prev, items: [...prev.items, itemAt(rect)] }));
  };
  function coords(e) {
    const bounds2 = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - bounds2.x) / bounds2.width, (e.clientY - bounds2.y) / bounds2.height];
  }
  function start(e) {
    if (e.button !== 0 || gesture.current || editor.locked) return;
    const box = e.target.closest("[data-layout-item]");
    const index2 = box ? Number(box.dataset.layoutItem) : -1;
    if (index2 < 0 && !hasSpace) return;
    if (index2 >= 0) setActive(index2);
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { pointer: e.pointerId, origin: coords(e), index: index2, rect: layout.items[index2]?.rect, resize: !!e.target.closest("[data-resize]") };
  }
  function drag(e, finish = false) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const point = coords(e);
    const rect = g.index < 0 ? boxCoords(g.origin, point) : g.resize ? boxCoords(g.rect.slice(0, 2), point) : translateBox(g.rect, point[0] - g.origin[0], point[1] - g.origin[1]);
    if (!finish) return setDraft({ index: g.index, rect });
    gesture.current = null;
    setDraft(null);
    if ((rect[2] - rect[0]) * width < 1 || (rect[3] - rect[1]) * height < 1) return;
    if (g.index < 0) add(rect);
    else edit({ rect }, g.index);
  }
  const boxes = draft?.index === -1 ? [...layout.items, itemAt(draft.rect)] : layout.items;
  return /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("p", { className: "mi-detail" }, t("layoutGuide")), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-compose-head" }, /* @__PURE__ */ import_react7.default.createElement("label", null, t("size"), " ", /* @__PURE__ */ import_react7.default.createElement("select", { value, onChange: (e) => setValue(e.target.value) }, choices.map((v) => /* @__PURE__ */ import_react7.default.createElement("option", { key: v }, v)))), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      label: t("layoutAdd"),
      icon: "add",
      disabled: !hasSpace,
      onClick: () => add(suggestBox(layout.items))
    },
    t("layoutAdd")
  )), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-compose-body" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-compose-preview" }, /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: "mi-compose-page",
      style: { aspectRatio: width + "/" + height, width: "min(100%, " + 40 * width / height + "vh)" },
      onPointerDown: start,
      onPointerMove: (e) => drag(e),
      onPointerUp: (e) => drag(e, true),
      onLostPointerCapture: () => {
        gesture.current = null;
        setDraft(null);
      }
    },
    boxes.map((row, i) => {
      const [l, top, r, b] = draft?.index === i ? draft.rect : row.rect;
      return /* @__PURE__ */ import_react7.default.createElement(
        "button",
        {
          key: i,
          "data-layout-item": i,
          type: "button",
          className: i === active ? "is-active" : "",
          "aria-pressed": i === active,
          onClick: () => setActive(i),
          onKeyDown: (e) => {
            const delta = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!delta) return;
            e.preventDefault();
            const [x, y] = delta.map((d) => d * (e.shiftKey ? 10 : 1));
            edit({ rect: translateBox(row.rect, x / width, y / height) }, i);
          },
          style: { left: pct(l), top: pct(top), width: pct(r - l), height: pct(b - top) }
        },
        /* @__PURE__ */ import_react7.default.createElement("span", null, i + 1, " · ", row.label === "text" ? row.text || t("text") : row.caption || t("layoutObject")),
        /* @__PURE__ */ import_react7.default.createElement("i", { "data-resize": "1" })
      );
    })
  )), /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-compose-fields" }, /* @__PURE__ */ import_react7.default.createElement("label", null, t("layoutSummary"), /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      rows: 3,
      value: layout.summary.caption,
      maxLength: MAX_PROMPT,
      onChange: (e) => setLayout({ ...layout, summary: { ...layout.summary, caption: e.target.value } })
    }
  )), selected && /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("div", { className: "mi-compose-head" }, /* @__PURE__ */ import_react7.default.createElement("select", { "aria-label": t("capRegion"), value: active, onChange: (e) => setActive(Number(e.target.value)) }, layout.items.map((_, i) => /* @__PURE__ */ import_react7.default.createElement("option", { key: i, value: i }, i + 1, " / ", layout.items.length))), /* @__PURE__ */ import_react7.default.createElement("select", { value: selected.label, "aria-label": t("layoutType"), onChange: (e) => edit({ label: e.target.value }) }, /* @__PURE__ */ import_react7.default.createElement("option", { value: "object" }, t("layoutObject")), /* @__PURE__ */ import_react7.default.createElement("option", { value: "text" }, t("text"))), /* @__PURE__ */ import_react7.default.createElement(Button, { icon: "trash", label: t("delete"), onClick: () => {
    setLayout({ ...layout, items: layout.items.filter((_, i) => i !== active) });
    setActive(Math.max(0, active - 1));
  } })), selected.label === "text" && /* @__PURE__ */ import_react7.default.createElement("label", null, t("text"), /* @__PURE__ */ import_react7.default.createElement("input", { value: selected.text, maxLength: MAX_PROMPT, onChange: (e) => edit({ text: e.target.value }) })), /* @__PURE__ */ import_react7.default.createElement("label", null, t("layoutDescription"), /* @__PURE__ */ import_react7.default.createElement(
    "textarea",
    {
      rows: 3,
      maxLength: MAX_PROMPT,
      value: selected.caption,
      onChange: (e) => edit({ caption: e.target.value })
    }
  )), /* @__PURE__ */ import_react7.default.createElement("small", null, "yxyx · ", toBox(draft?.index === active ? draft.rect : selected.rect, size).join(", "))))), /* @__PURE__ */ import_react7.default.createElement("footer", null, /* @__PURE__ */ import_react7.default.createElement("small", { role: "status" }, large ? t("tooLarge") : result ? result.length + " / " + MAX_PROMPT : t("layoutRequired")), /* @__PURE__ */ import_react7.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react7.default.createElement(
    Button,
    {
      label: t("apply"),
      className: "mi-primary",
      disabled: !result || large || editor.locked || !!draft,
      onClick: () => {
        if (editor.patch(node.id, { size: value, aspect: "", tier: "", prompt: result })) close();
      }
    },
    t("apply")
  )));
}

// src/model-features.jsx
var names = {
  generate: "capGenerate",
  edit: "capEdit",
  multi_image: "capMultiple",
  first_frame: "first_frame",
  last_frame: "last_frame",
  first_last_frames: "first_last_frames",
  reference: "reference",
  video: "capVideo",
  audio: "capAudio",
  inpaint: "inpaint",
  outpaint: "outpaint",
  layout: "capLayout"
};
function featureLabels(model, t) {
  const labels3 = modelFeatures(model).map((key) => key === "generate" && model.kind === "image" ? "capImageGen" : key === "generate" && model.kind === "video" ? "capVideoGen" : names[key]);
  if (labels3.length && model.kind === "video" && model.inputs?.image) {
    labels3.push("capImageVideo");
    if (model.inputs.image.modes?.reference > 1) labels3.push("capMultiple");
  }
  if (labels3.length && model.negative) labels3.push(model.capabilities?.negativeMode === "prompt" ? "capAvoid" : "negative");
  return labels3.map(t);
}
function featureText(model, t) {
  return featureLabels(model, t).join(" · ");
}
function CapButton({ ui, node, model }) {
  const { t, editor } = ui;
  if (!node.region && !capabilitiesOf(model)) return null;
  const label = node.region ? t(node.region.mode) : t("capShort");
  return /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      className: "mi-cap-button" + (node.region ? " is-active" : ""),
      label: t("modelFeatures"),
      title: featureText(model, t) || t("modelFeatures"),
      disabled: editor.locked,
      onClick: () => ui.dialog("modelFeatures", node.id)
    },
    label
  );
}
function regionSource(editor, node) {
  const index2 = editor.graph;
  const images = index2.incoming.get(node.id)?.filter((e) => e.kind === "image") || [];
  if (images.length !== 1 || index2.invalid.has(images[0].id)) return "";
  const source = index2.nodes.get(images[0].from);
  if (!source || source.dirty || index2.stale.has(source.id) || source.url) return "";
  return output(source) || "";
}
function LimitNotes({ model, t }) {
  const limits = capabilitiesOf(model)?.limits;
  if (!limits) return null;
  const modes = model.inputs?.image?.modes;
  const values = [
    limits.duration && t("capSeconds").replace("{n}", limits.duration),
    limits.maxReferences && t("capTotal").replace("{n}", limits.maxReferences),
    limits.audioNeedsVisual && t("canvasAudioVisual"),
    modes?.first_last_frames && limits.frameDuration && t("capFrameSeconds").replace("{n}", limits.frameDuration),
    modes?.first_last_frames && limits.frameResolution && t("first_last_frames") + " · " + limits.frameResolution,
    model.inputs?.video?.max > 1 && limits.multiVideoDuration && t("capVideoSeconds").replace("{n}", limits.multiVideoDuration),
    model.inputs?.video && limits.videoBudget && t("capBudget").replace("{n}", limits.videoBudget)
  ].filter(Boolean);
  return values.length ? /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail mi-cap-limits" }, values.join(" · ")) : null;
}
function ModelFeatures({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const cap = capabilitiesOf(model);
  const inputs = model?.inputs || {};
  const links = editor.graph.incoming.get(node.id) || [];
  const count = (kind) => links.filter((e) => e.kind === kind).length;
  const fields = resolvedFields(node, editor.graph);
  const mode = modeFor(model, fields, count("image"), count("video"), count("audio"));
  const asset = regionSource(editor, node);
  const issue = editor.graph.issues.get(node.id);
  const hasMask = cap?.maskFormat;
  const hasLayout = cap?.features.includes("layout");
  const canLayout = hasLayout && layoutReady(node, model, editor.graph);
  const locked = editor.locked;
  const modes = Object.keys(inputs.image?.modes || {});
  const wired2 = wireAt(editor.graph, node.id, "imageMode");
  const media = ["image", "video", "audio"].filter((k) => inputs[k]);
  const incompatible = (kind) => model?.kind === "video" && fields.imageMode && (kind === "audio" && mode !== "reference" || kind === "video" && !inputs.video?.imageModes?.includes(mode));
  const full = links.filter((e) => media.includes(e.kind)).length >= cap?.limits?.maxReferences;
  return /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail" }, model?.name || node.model, cap?.profile && cap.profile !== model.name ? " · " + cap.profile : ""), cap ? /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-cap-tags", "data-kind": node.kind }, featureLabels(model, t).map((label) => /* @__PURE__ */ import_react8.default.createElement("span", { key: label }, label))), /* @__PURE__ */ import_react8.default.createElement(LimitNotes, { model, t }), modes.length > 0 && /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("h4", null, t("mode")), /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-cap-actions" }, ["", ...modes].map((key) => /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      key,
      label: t(key || "capAuto"),
      disabled: locked || !!wired2,
      "aria-pressed": (fields.imageMode || "") === key,
      className: (fields.imageMode || "") === key ? "is-active" : "",
      "data-mode": key,
      onClick: () => editor.patch(node.id, { imageMode: key })
    },
    t(key || "capAuto"),
    key === "reference" ? " × " + inputs.image.modes.reference : ""
  ))), wired2 && /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail" }, t("linked"))), media.length > 0 && /* @__PURE__ */ import_react8.default.createElement("h4", null, t("input")), media.map((kind) => {
    const port = inputs[kind];
    const limit = kind === "image" && node.region ? 1 : kind === "image" && fields.imageMode && port.modes?.[mode] || port.max;
    const total = count(kind);
    const label = kind === "image" && mode === "first_last_frames" ? t(total === 0 ? "capFirst" : total === 1 ? "capLast" : "first_last_frames") : kind === "image" && mode === "last_frame" ? t("capLast") : t(kind);
    return /* @__PURE__ */ import_react8.default.createElement("div", { key: kind, className: "mi-cap-input", "data-kind": kind }, /* @__PURE__ */ import_react8.default.createElement(Icon, { name: kind }), /* @__PURE__ */ import_react8.default.createElement("span", null, label), /* @__PURE__ */ import_react8.default.createElement("small", null, total, " / ", limit), /* @__PURE__ */ import_react8.default.createElement(
      Button,
      {
        icon: "add",
        label: port.local ? t("upload") : t("capLink"),
        disabled: locked || total >= limit || full || !!incompatible(kind),
        onClick: (e) => {
          close();
          ui.addInput(e.currentTarget, node, kind, port);
        }
      },
      port.local ? t("upload") : t("capLink")
    ));
  }), media.some(incompatible) && /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail" }, t("capNoMix")), hasLayout && /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-cap-actions" }, /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      label: t("capLayout"),
      icon: "frame",
      disabled: locked || !canLayout,
      onClick: () => ui.dialog("capLayout", node.id)
    },
    t("capLayout")
  )), /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail" }, t(canLayout ? "layoutGuide" : "layoutLocked"))), hasMask && /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("h4", null, t("capRegion")), /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-cap-actions" }, ["inpaint", "outpaint"].filter((key) => supportsRegion(model, key)).map((key) => /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      key,
      label: t(key),
      icon: key === "inpaint" ? "edit" : "resize",
      disabled: locked || !asset,
      onClick: () => ui.dialog(key, node.id, { source: asset, format: cap.maskFormat })
    },
    t(key)
  ))), !asset && /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-detail" }, t("capLocal")))) : /* @__PURE__ */ import_react8.default.createElement("p", { className: "mi-problem" }, t("canvasModeChanged")), node.region && /* @__PURE__ */ import_react8.default.createElement("div", { className: "mi-cap-input" }, /* @__PURE__ */ import_react8.default.createElement("span", null, t(node.region.mode)), /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      icon: "close",
      label: t("capRemove"),
      disabled: locked,
      onClick: () => {
        editor.patch(node.id, { region: void 0 });
        if (!cap) close();
      }
    },
    t("capRemove")
  )), issue && /* @__PURE__ */ import_react8.default.createElement("p", { role: "status", className: "mi-problem" }, t(issue)), /* @__PURE__ */ import_react8.default.createElement("footer", null, cap && model.canGenerate && !media.some(count) && /* @__PURE__ */ import_react8.default.createElement(
    Button,
    {
      icon: "edit",
      label: t("openPrompt"),
      onClick: () => ui.dialog("openPrompt", node.id)
    },
    t("openPrompt")
  ), model && /* @__PURE__ */ import_react8.default.createElement(Button, { icon: "options", label: t("settings"), onClick: () => ui.dialog("settings", node.id) }, t("settings")), /* @__PURE__ */ import_react8.default.createElement(Button, { label: t("close"), className: "mi-primary", onClick: close }, t("close"))));
}

// src/tool-card.jsx
var import_react9 = __toESM(require("react"), 1);
var optionLabel = (v, t) => ["cover", "contain", "stretch"].includes(v) ? t(v) : v.toUpperCase();
function ArmButtons({ ui, node }) {
  const { editor, t } = ui;
  const count = Number(node.params.count);
  const used = editor.graph.exec.some((e) => e.from === node.id && e.out === armKey(count - 1));
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, count > 2 && /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      className: "mi-remove-arm",
      icon: "minus",
      label: t(used ? "execOccupied" : "removeArm"),
      size: 14,
      disabled: editor.locked || used,
      onClick: () => editor.changeArms(node.id, -1)
    }
  ), /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      className: "mi-add-arm",
      icon: "add",
      label: t("addArm"),
      size: 15,
      disabled: editor.locked || count >= MAX_ARMS,
      onClick: () => editor.changeArms(node.id, 1)
    }
  ));
}
function arrowName(port, t) {
  if (port === EXEC) return t("onCompleted");
  const key = port.slice(5);
  return key === "body" ? t("loopBody") : key === "true" || key === "false" ? t(key) : t("arm") + " " + (Number(key) + 1);
}
function OperandButtons({ ui, node, spec }) {
  if (!spec.variadic) return null;
  const { t, editor } = ui;
  const count = spec.inputs.length;
  const connected = !!wireAt(editor.graph, node.id, spec.inputs.at(-1).key);
  const append2 = ui.link?.pin.side === "out";
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, count > 2 && /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      icon: "minus",
      className: "mi-remove-operand",
      label: t("removePart"),
      size: 14,
      disabled: editor.locked || connected,
      onClick: () => editor.changeOperands(node.id, -1)
    }
  ), /* @__PURE__ */ import_react9.default.createElement(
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
  const linked = specFor(node)?.variable || editor.graph.outgoing.get(node.id).length || editor.graph.incoming.get(node.id).some((e) => e.kind === "enum");
  const name = entry ? label(entry) : node.binding ? [node.binding.providerId, node.binding.model, node.binding.port].join(" / ") : t("missingEnum");
  const picker = !linked && /* @__PURE__ */ import_react9.default.createElement(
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
    !entry && /* @__PURE__ */ import_react9.default.createElement("option", { value: "-1", disabled: true }, name),
    entries2.map((item, i) => /* @__PURE__ */ import_react9.default.createElement("option", { key: i, value: i }, label(item)))
  );
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-enum-target mi-field-line", title: name }, picker || /* @__PURE__ */ import_react9.default.createElement("div", null, name));
}
var examples = { list: "listExample", table: "tableExample", pickJson: "jsonExample", writeText: "instructionExample" };
function ToolField({ ui, node, data, field, entry }) {
  const { editor, t } = ui;
  const { key, label, height, multiline, min, max, step, choices } = field;
  const edge = wireAt(editor.graph, node.id, key), linked = !!edge;
  const empty = linked ? editor.graph.invalid.get(edge.id) === "undefinedValue" ? t("undefinedValue") : "" : t("defaults");
  const inactive = !activeInput(node, key, data.values.condition);
  const disabled = editor.locked || linked;
  const invalid = data.invalid.includes(key) && !(linked && editor.graph.pending.has(edge.from));
  const value = data.values[key];
  const set = (v) => editor.patch(node.id, { params: { ...node.params, [key]: v } }, node.id + ":" + key);
  const name = field.letter ? t(label) + " " + field.letter : t(label);
  const props = { "aria-label": name, "data-param": key, disabled, value, ...linked && !value && editor.graph.pending.has(edge.from) && { placeholder: "…" }, onChange: (e) => set(e.target.value) };
  if (multiline) return /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-tool-area", style: { height } }, /* @__PURE__ */ import_react9.default.createElement("div", null, /* @__PURE__ */ import_react9.default.createElement("span", null, t(label)), linked && /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "link", size: 12 }), /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "expand", size: 13, label: t("editText"), onClick: () => ui.dialog("editText", node.id, { field: key }) })), /* @__PURE__ */ import_react9.default.createElement(
    "textarea",
    {
      className: "mi-text-source",
      ...props,
      maxLength: MAX_PROMPT,
      placeholder: linked ? t("linked") : node.role === "writeText" && key === "text" ? t("input") : examples[node.role] ? t(examples[node.role]) : t("write")
    }
  ));
  function input() {
    if (field.resource) {
      return /* @__PURE__ */ import_react9.default.createElement("output", { className: "mi-media-input" }, !edge ? t("variableInput") : empty || t(field.kind));
    }
    if (field.kind === "boolean") return /* @__PURE__ */ import_react9.default.createElement(
      Checkbox,
      {
        t,
        param: key,
        label: name,
        value,
        disabled,
        compact: !!field.letter,
        linked,
        empty,
        onChange: (v) => set(String(v))
      }
    );
    if (field.kind === "enum") {
      const target = entry?.field;
      if (target?.custom && !target.choices?.length) return /* @__PURE__ */ import_react9.default.createElement("input", { ...props, maxLength: 24, placeholder: "1024x1024" });
      const list = target?.choices || [];
      return /* @__PURE__ */ import_react9.default.createElement("select", { ...props, disabled: disabled || !list.length }, !list.some((x) => String(x) === value) && /* @__PURE__ */ import_react9.default.createElement("option", { value, disabled: true }, value || empty), list.map((x) => /* @__PURE__ */ import_react9.default.createElement("option", { key: String(x), value: String(x) }, target.port === "imageMode" ? t(x) : String(target.labels?.[x] ?? x))));
    }
    if (choices) return /* @__PURE__ */ import_react9.default.createElement("select", { ...props }, choices.map((c) => /* @__PURE__ */ import_react9.default.createElement("option", { key: c, value: c }, optionLabel(c, t))));
    if (key === "column" && data.headers?.length && !linked) return /* @__PURE__ */ import_react9.default.createElement("select", { ...props }, Number(value) > data.headers.length && /* @__PURE__ */ import_react9.default.createElement("option", { value }, value), data.headers.map((c, i) => /* @__PURE__ */ import_react9.default.createElement("option", { key: i, value: i + 1 }, i + 1, " · ", c.slice(0, 90))));
    if (key === "row" && data.items?.length && !linked) return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "left", size: 12, label: t("earlier"), disabled: disabled || +value <= 1, onClick: () => set(String(+value - 1)) }), /* @__PURE__ */ import_react9.default.createElement("input", { ...props, type: "number", min: 1, max: data.items.length }), /* @__PURE__ */ import_react9.default.createElement("small", null, "/ ", data.items.length), /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "right", size: 12, label: t("later"), disabled: disabled || +value >= data.items.length, onClick: () => set(String(+value + 1)) }));
    return /* @__PURE__ */ import_react9.default.createElement("input", { ...props, ...min === void 0 || linked ? { maxLength: MAX_PROMPT, placeholder: key === "path" ? "shots[0].title" : "" } : { type: "number", min, max, step } });
  }
  return /* @__PURE__ */ import_react9.default.createElement("div", { "data-param-row": key, className: "mi-field-line mi-tool-line" + (inactive ? " is-inactive" : "") + (invalid ? " is-broken" : "") }, /* @__PURE__ */ import_react9.default.createElement("span", { title: name }, field.letter || name), input(), specFor(node).variable && field.kind === "text" && /* @__PURE__ */ import_react9.default.createElement(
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
  const [split, move] = import_react9.default.useState(50);
  const { editor, t } = ui;
  const assets = mediaInputs(editor.graph, node);
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-wipe" }, assets[0] && assets[1] ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, [1, 0].map((i) => /* @__PURE__ */ import_react9.default.createElement(
    "img",
    {
      key: i,
      draggable: false,
      alt: i ? "B" : "A",
      src: editor.api.file("image", assets[i]),
      style: { clipPath: i ? "inset(0 0 0 " + split + "%)" : "inset(0 " + (100 - split) + "% 0 0)" }
    }
  )), /* @__PURE__ */ import_react9.default.createElement("span", { style: { left: split + "%" } }), /* @__PURE__ */ import_react9.default.createElement("b", null, "A"), /* @__PURE__ */ import_react9.default.createElement("b", null, "B"), /* @__PURE__ */ import_react9.default.createElement("input", { type: "range", min: "0", max: "100", value: split, "aria-label": t("compare"), onChange: (e) => move(Number(e.target.value)) }), /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "expand", size: 14, label: t("preview"), onClick: () => ui.dialog("compare", node.id) })) : /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "compare", size: 36 }));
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
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-text-result" }, node.role === "palette" && text2 && /* @__PURE__ */ import_react9.default.createElement("div", null, text2.split(" ").filter((s) => /^#[a-f\d]{6}$/i.test(s)).slice(0, 12).map((color2, i) => /* @__PURE__ */ import_react9.default.createElement("i", { key: i, title: color2, style: { backgroundColor: color2 } }))), /* @__PURE__ */ import_react9.default.createElement("textarea", { "aria-label": t("output"), value: text2, readOnly: true, placeholder: t("output") }), /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "expand", size: 13, label: t("preview"), onClick: () => ui.dialog("textResult", node.id) }));
}
function ToolCard({ ui, node, layout, Preview: Preview3 }) {
  const { t, editor } = ui;
  const { graph, state } = editor;
  const data = toolValue(graph, node);
  const spec = specFor(node);
  const issue = state.error?.id === node.id ? state.error.code : graph.issues.get(node.id);
  const progress = state.progress;
  const running = progress?.active.has(node.id);
  const waiting = progress?.waiting.has(node.id);
  const queued = !running && progress?.queued.has(node.id);
  const result = output(node);
  const pending = !spec.run && graph.pending.has(node.id);
  const hasText = node.kind === "text" && !!data.text;
  const entry = node.kind === "enum" && graph.enums.find((e) => sameBinding(e.binding, node.binding));
  const resultLabel = node.kind === "boolean" && data.text ? t(data.text) : data.text;
  const assigned = spec.variable && editor.live?.assigned.get(node.id);
  const connected = spec.variable && graph.plan?.programs.get(graph.plan.entry)?.includes(node.id);
  if (spec.control) return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, layout.fields.map((field) => /* @__PURE__ */ import_react9.default.createElement(ToolField, { key: field.key, ui, node, data, field })), node.role === "forLoop" && /* @__PURE__ */ import_react9.default.createElement("span", { className: "mi-control-label mi-index", "data-kind": "number", style: { top: layout.out } }, t("loopIndex"), editor.live?.indices.has(node.id) ? " · " + editor.live.indices.get(node.id) : ""), [...layout.arrows].map(([port, y]) => /* @__PURE__ */ import_react9.default.createElement(
    "span",
    {
      key: port,
      "data-arm": port,
      style: { top: y },
      className: "mi-control-label" + (port === EXEC ? " mi-completed" : ""),
      title: arrowName(port, t)
    },
    arrowName(port, t)
  )));
  if (spec.variable) return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-var-mode" }, [false, true].map((conditional) => {
    const key = conditional ? "conditionalValue" : "directValue";
    const locked = !conditional && editor.modeLocked(node.id);
    return /* @__PURE__ */ import_react9.default.createElement(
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
  })), node.kind === "enum" && /* @__PURE__ */ import_react9.default.createElement(EnumTarget, { ui, node, entry }), layout.fields.map((field) => /* @__PURE__ */ import_react9.default.createElement(ToolField, { key: field.key, entry, ui, node, data, field })), issue && /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react9.default.createElement("span", null, t(issue))), /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-run-row mi-tool-footer" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "mi-meta", title: t("execHint") }, t(connected ? "assignValue" : "detachedWrite")), /* @__PURE__ */ import_react9.default.createElement("output", { className: "mi-scalar-result", "aria-label": t("output") }, pending ? "" : assigned !== void 0 ? displayValue(node.kind, assigned, t) : resultLabel)));
  if (spec.symbol) return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, layout.fields.map((field) => /* @__PURE__ */ import_react9.default.createElement(ToolField, { key: field.key, ui, node, data, field })), /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-op-output", style: { top: layout.out } }, pending && /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      icon: "play",
      label: t("process"),
      disabled: editor.locked || !!issue,
      size: 13,
      onClick: () => ui.run([node.id])
    }
  ), /* @__PURE__ */ import_react9.default.createElement("output", { className: "mi-scalar-result", "aria-label": t("output"), title: resultLabel }, pending ? "…" : resultLabel || "—")), issue && /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react9.default.createElement("span", null, t(issue))));
  const info = node.kind !== "text" && !spec.run ? resultLabel : graph.stale.has(node.id) && result ? t("staleBadge") : node.dirty && result ? t("dirty") : spec.run ? t(spec.run === "llm" ? "defaultAI" : "localOnlyTask") : data.text.length + " / " + MAX_PROMPT;
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, !spec.media && !spec.conditional && /* @__PURE__ */ import_react9.default.createElement("span", { className: "mi-tool-hint" }, t(spec.group)), node.kind === "enum" && /* @__PURE__ */ import_react9.default.createElement(EnumTarget, { ui, node, entry }), layout.fields.map((field) => /* @__PURE__ */ import_react9.default.createElement(ToolField, { key: field.key, entry, ui, node, data, field })), node.role === "compare" ? /* @__PURE__ */ import_react9.default.createElement(Wipe, { ui, node }) : node.kind === "text" ? node.role !== "document" && /* @__PURE__ */ import_react9.default.createElement(TextResult, { ui, node, text: data.text }) : result && /* @__PURE__ */ import_react9.default.createElement(Preview3, { ui, node, asset: result }), issue && /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-issue", role: "status", title: t(issue) }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react9.default.createElement("span", null, t(issue))), /* @__PURE__ */ import_react9.default.createElement("div", { className: "mi-run-row mi-tool-footer" }, spec.run && /* @__PURE__ */ import_react9.default.createElement(VersionSelector, { ui, node }), hasText && /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "copy", size: 14, label: t("copyText"), onClick: async () => {
    try {
      await navigator.clipboard.writeText(data.text);
      editor.notify("copied");
    } catch {
      ui.dialog("textResult", node.id);
    }
  } }), /* @__PURE__ */ import_react9.default.createElement(Button, { icon: "download", size: 14, label: t("download"), onClick: () => downloadText(node, data.text) })), node.kind !== "text" && !spec.run ? /* @__PURE__ */ import_react9.default.createElement("output", { className: "mi-scalar-result", title: info }, t("output"), " · ", pending ? "…" : info || "—") : /* @__PURE__ */ import_react9.default.createElement("span", { className: "mi-meta", title: info }, info), multiple(node) && !pending && /* @__PURE__ */ import_react9.default.createElement(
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
  ), (spec.run || pending) && /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      icon: running ? "stop" : waiting ? "clock" : "play",
      size: 13,
      label: t(running ? "stop" : waiting ? "waitingInput" : "process"),
      className: "mi-generate" + (running ? " is-running" : waiting ? " is-waiting" : ""),
      disabled: !running && (editor.locked || graph.issues.has(node.id)),
      onClick: () => running ? editor.stop() : ui.run([node.id])
    },
    t(running ? "processing" : waiting ? "waitingInput" : queued ? "queued" : "process")
  )));
}

// src/cards.jsx
var labelOf = (node, t) => node.title || t(flowNode(node) ? node.role === "call" ? "subflow" : node.role : combining(node) || specFor(node) ? node.role : node.kind + (generating(node) ? "Node" : "Source"));
function pinData(element) {
  const port = element?.closest?.("[data-port],[data-exec]");
  if (port) return { id: port.dataset.node, side: port.dataset.port || port.dataset.exec, kind: port.dataset.kind, port: port.dataset.field };
}
function ControlPins({ ui, node }) {
  const { editor, t } = ui;
  const layout = specFor(node)?.control && layoutOf(node, editor.graph);
  function control2(side, port = EXEC, top = 20) {
    const pin = { id: node.id, kind: EXEC, side, port };
    const connected = editor.edgesFor(pin).length > 0;
    const active = ui.link?.pin;
    const related = active?.kind === EXEC && active.side !== side && !execIssue(editor.graph.nodes, editor.graph.exec, side === "in" ? active.id : node.id, side === "in" ? node.id : active.id, side === "in" ? active.port : port);
    const label = t("exec") + " · " + (layout && side === "out" ? arrowName(port, t) : t(side === "in" ? "input" : "output"));
    return /* @__PURE__ */ import_react10.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-exec-pin mi-exec-" + side + (connected ? " is-connected" : "") + (related ? " is-target" : ""),
        key: side + port,
        style: { top: top - 1 },
        "data-kind": EXEC,
        "data-node": node.id,
        "data-exec": side,
        "data-field": port,
        "aria-label": label,
        title: label + " · " + t("execHint"),
        disabled: editor.locked,
        onClick: (e) => {
          if (e.detail === 0) ui.keyboardLink(pin);
        }
      },
      /* @__PURE__ */ import_react10.default.createElement("svg", { viewBox: "0 0 18 18", width: "17", height: "17", "aria-hidden": "true" }, /* @__PURE__ */ import_react10.default.createElement("path", { d: "M3 3 H9.4 L15 9 L9.4 15 H3 Z", stroke: "currentColor", strokeWidth: "1.7", strokeLinejoin: "round" }))
    );
  }
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, execInput(node) && control2("in"), layout ? [...layout.arrows].map(([port, y]) => control2("out", port, y)) : execOutput(node) && control2("out"));
}
function Pin({ ui, node, kind, side, port = kind, y = PIN_Y }) {
  const { editor, t, link } = ui;
  const input = side === "in" ? inputFor(node, kind, editor.catalog, port, editor.graph) : null;
  const enabled = side === "out" || !!input;
  const active = link?.pin;
  const related = active && active.kind !== EXEC && active.side !== side && active.id !== node.id && !connectionIssue(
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
  const compact = flowNode(node) || spec?.control || spec?.reader || spec?.variable || spec?.auto || spec?.symbol || spec?.conditional || side === "in" && SCALARS.includes(kind);
  const field = spec?.inputs.find((f) => f.key === port);
  const option = editor.graph.fields.get(node.id)?.find((f) => f.port === port);
  const slot = portFor(node, side, port, editor.graph.flows);
  const type = node.role === "forLoop" && side === "out" ? t("loopIndex") + " · " + t(kind) : slot ? slot.name + " · " + t(kind) : side === "out" || spec?.auto ? t(kind) : field ? t(field.label) + (field.letter ? " " + field.letter : "") : option ? fieldLabel(option, ui) : compact ? port === "text" ? t("prompt") : port.replace(/^(part|option):/, "") : t(kind);
  const hint = !enabled ? t(port === "text" && fixed(presetOf(editor.catalog, node)) ? "fixedPreset" : "unsupported") : input ? compact ? t(kind) : [!input.local && t("urlOnly"), (input.exact ? t("required") : t("limit")) + " " + input.max].filter(Boolean).join(" · ") : t("linkHint");
  const label = type + " · " + t(side === "in" ? "input" : "output");
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-pin mi-" + side + (!enabled ? " is-disabled" : "") + (related && enabled ? " is-target" : "") + (broken && !connected ? " is-broken" : "") + (connected ? " is-connected" : ""), "data-kind": kind, style: { top: y }, title: label + (hint ? " · " + hint : "") }, /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement("span", null)
  ), !compact && /* @__PURE__ */ import_react10.default.createElement("span", { className: "mi-pin-label" }, type), input && !compact && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, edges.length > 0 && /* @__PURE__ */ import_react10.default.createElement(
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
  ), edges.length < input.max && /* @__PURE__ */ import_react10.default.createElement(
    "button",
    {
      type: "button",
      disabled: editor.locked,
      className: "mi-plus",
      "aria-label": t("add") + " · " + type,
      title: input.local ? t("upload") : t("urlOnly"),
      onClick: (e) => ui.addInput(e.currentTarget, node, kind, input)
    },
    /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "add", size: 12 })
  )));
}
function Player({ ui, kind, asset, large = false }) {
  const src = ui.editor.api.file(kind, asset);
  const [failed, setFailed] = import_react10.default.useState(false);
  import_react10.default.useEffect(() => setFailed(false), [src]);
  if (failed) return /* @__PURE__ */ import_react10.default.createElement("span", { className: "mi-file-error" }, ui.t("fileMissing"));
  const props = { src, onError: () => setFailed(true), draggable: false };
  if (kind === "image") return /* @__PURE__ */ import_react10.default.createElement("img", { ...props, alt: ui.t("preview") });
  if (kind === "video") return /* @__PURE__ */ import_react10.default.createElement("video", { ...props, playsInline: true, controls: true, preload: large ? "auto" : "metadata" });
  return /* @__PURE__ */ import_react10.default.createElement("audio", { ...props, controls: true, preload: "metadata" });
}
function Preview({ ui, node, asset }) {
  const { editor, t } = ui;
  const src = editor.api.file(node.kind, asset);
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-preview mi-" + node.kind + "-preview", onDoubleClick: (e) => e.stopPropagation() }, node.kind === "image" ? /* @__PURE__ */ import_react10.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-thumb",
      onClick: () => ui.dialog("preview", node.id),
      "aria-label": t("preview")
    },
    /* @__PURE__ */ import_react10.default.createElement(Player, { ui, kind: node.kind, asset })
  ) : /* @__PURE__ */ import_react10.default.createElement(Player, { ui, kind: node.kind, asset }), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-preview-tools" }, node.kind !== "audio" && /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "expand", label: t("preview"), size: 14, onClick: () => ui.dialog("preview", node.id) }), /* @__PURE__ */ import_react10.default.createElement("a", { className: "mi-btn mi-square", href: src, download: asset, title: t("download"), "aria-label": t("download") }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "download", size: 14 }))));
}
function Source({ ui, node }) {
  const { t, editor } = ui;
  const busy = editor.locked;
  if (node.kind === "text") return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      className: "mi-text-open",
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      onClick: () => ui.dialog("openPrompt", node.id)
    },
    t("prompt")
  ), /* @__PURE__ */ import_react10.default.createElement(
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
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-source" }, node.asset ? /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(Preview, { ui, node, asset: node.asset }), /* @__PURE__ */ import_react10.default.createElement(Button, { icon: "refresh", label: t("replace"), size: 13, disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, t("replace"))) : /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("button", { className: "mi-upload", type: "button", disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "upload", size: 22 }), t("choose")), /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-url" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "link", size: 15 }), /* @__PURE__ */ import_react10.default.createElement(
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
function SizePicker({ props, choices, custom, t, option, example, empty }) {
  const [editing, setEditing] = import_react10.default.useState(false);
  const customValue = props.value && !choices.some((choice2) => String(choice2) === props.value);
  const manual = custom && (editing || customValue);
  const input = import_react10.default.useRef(null);
  import_react10.default.useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-size-picker" + (manual ? " is-custom" : "") }, manual && /* @__PURE__ */ import_react10.default.createElement("input", { ...props, ref: input, type: "text", maxLength: 24, placeholder: example }), /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement("option", { value: "" }, empty),
    !custom && customValue && /* @__PURE__ */ import_react10.default.createElement("option", { value: props.value, disabled: true }, props.value),
    choices.map(option),
    custom && /* @__PURE__ */ import_react10.default.createElement("option", { value: "@custom" }, t("customSize"))
  ), manual && /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "down", size: 14 }));
}
function Field({ field, ui, node, setDraft }) {
  const { editor, t } = ui;
  const { port, key, type, unsupported } = field;
  const wire = wireAt(editor.graph, node.id, port);
  const linked = !!wire;
  const empty = linked ? editor.graph.invalid.get(wire.id) === "undefinedValue" ? t("undefinedValue") : "" : t("defaults");
  const disabled = editor.locked || linked || unsupported;
  const value = textAt(editor.graph, node.id, port, fieldValue(node, field));
  const id = import_react10.default.useId();
  const choices = field.choices;
  const label = fieldLabel(field, ui);
  const option = (choice2) => {
    const text2 = typeof choice2 === "boolean" ? t(choice2 ? "on" : "off") : port === "imageMode" ? t(choice2) : field.labels?.[choice2] || String(choice2);
    return /* @__PURE__ */ import_react10.default.createElement("option", { key: String(choice2), value: String(choice2) }, typeof text2 === "string" ? text2 : String(choice2));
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
  if (field.multiline) return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-prompt mi-negative" + (linked ? " mi-fixed" : ""), "data-input": port }, /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      ...props,
      maxLength: Math.min(MAX_PROMPT, field.maxLength || MAX_PROMPT),
      placeholder: label,
      title: linked ? t("linked") : label
    }
  ), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-prompt-tools" }, /* @__PURE__ */ import_react10.default.createElement("span", { title: key || label }, label), !setDraft && /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      icon: "expand",
      size: 13,
      label: t("openPrompt") + " · " + label,
      className: "mi-prompt-open",
      onClick: () => ui.dialog("negative", node.id, { field })
    }
  )));
  if (field.kind === "boolean") return /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-field-line", "data-input": port, title: field.description || key || label }, /* @__PURE__ */ import_react10.default.createElement("span", null, label), /* @__PURE__ */ import_react10.default.createElement(Checkbox, { t, label, disabled, value, linked, empty, inheritable: true, onChange: update }));
  const invalid = unsupported || value !== "" && parseField(field, value) === void 0;
  const limits = [field.min, field.max].filter((x) => x !== void 0).join(" – ");
  return /* @__PURE__ */ import_react10.default.createElement(
    "label",
    {
      className: "mi-field-line" + (invalid ? " is-broken" : ""),
      "data-input": port,
      title: [label, key && label !== key && key, limits, field.description].filter(Boolean).join(" · ")
    },
    /* @__PURE__ */ import_react10.default.createElement("span", null, label),
    type === "size" && choices?.length && (!linked || !field.custom) ? /* @__PURE__ */ import_react10.default.createElement(SizePicker, { key: node.providerId + "/" + node.model, ...{ props, choices, custom: field.custom === true, t, option, example, empty } }) : (field.kind === "enum" || choices?.length) && !field.custom ? /* @__PURE__ */ import_react10.default.createElement("select", { ...props, disabled: disabled || !choices?.length }, /* @__PURE__ */ import_react10.default.createElement("option", { value: "" }, empty), value !== "" && !choices?.some((x) => String(x) === String(value)) && /* @__PURE__ */ import_react10.default.createElement("option", { value: String(value), disabled: true }, String(value)), choices?.map(option)) : /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(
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
        placeholder: unsupported ? t("unsupported") : linked ? empty : example || limits || empty
      }
    ), suggestions.length > 0 && /* @__PURE__ */ import_react10.default.createElement("datalist", { id }, suggestions.map(option)))
  );
}
function Combine({ ui, node }) {
  const { editor, t } = ui;
  const count = node.parts.length;
  const output2 = textOutput(editor.graph, node.id);
  const busy = editor.locked;
  const format = node.role === "format";
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-part-controls" }, /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      icon: "minus",
      label: t("removePart"),
      size: 13,
      disabled: busy || count <= 2 || !!wireAt(editor.graph, node.id, partKey(count - 1)),
      onClick: () => editor.patch(node.id, { parts: node.parts.slice(0, -1) })
    }
  ), /* @__PURE__ */ import_react10.default.createElement("span", null, count), /* @__PURE__ */ import_react10.default.createElement(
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
    return /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-field-line mi-part", "data-input": port, key: port }, /* @__PURE__ */ import_react10.default.createElement("span", null, "{" + (i + 1) + "}"), /* @__PURE__ */ import_react10.default.createElement(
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
  }), format ? /* @__PURE__ */ import_react10.default.createElement(
    "textarea",
    {
      className: "mi-format",
      "aria-label": t("format"),
      maxLength: MAX_PROMPT,
      readOnly: busy,
      value: node.prompt,
      onChange: (e) => editor.patch(node.id, { prompt: e.target.value }, node.id + "prompt")
    }
  ) : /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-field-line" }, /* @__PURE__ */ import_react10.default.createElement("span", null, t("separator")), /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      value: node.separator.replaceAll("\n", "\\n"),
      "aria-label": t("separator"),
      placeholder: t("direct"),
      maxLength: 256,
      disabled: busy,
      onChange: (e) => editor.patch(node.id, { separator: e.target.value.replaceAll("\\n", "\n") }, node.id + "separator")
    }
  )), /* @__PURE__ */ import_react10.default.createElement(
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
  const running = state.progress?.active.has(node.id);
  const waiting = state.progress?.waiting.has(node.id);
  const queued = !running && state.progress?.queued.has(node.id);
  const hiddenModel = !model || model.unavailable;
  const blocked = editor.locked;
  const asset = output(node);
  const presets = catalog.presets[node.kind] || [];
  const aiHint = locked ? "fixedPreset" : linked ? "linked" : !catalog.ai ? "noAI" : !node.prompt.trim() ? "emptyPrompt" : "aiTitle";
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-model-row" }, /* @__PURE__ */ import_react10.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-model" + (hiddenModel ? " mi-muted" : ""),
      "aria-label": t("model"),
      disabled: blocked,
      onClick: (e) => ui.openMenu("models", e.currentTarget, node.id),
      title: model ? model.providerName + " / " + model.model : t("modelMissing")
    },
    /* @__PURE__ */ import_react10.default.createElement("span", { className: "mi-provider" }, model?.providerName || "—"),
    /* @__PURE__ */ import_react10.default.createElement("strong", null, model?.name || node.model || t("modelMissing")),
    /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "down", size: 14 })
  ), /* @__PURE__ */ import_react10.default.createElement(CapButton, { ui, node, model }), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "mi-params", icon: "options", label: t("settings"), disabled: blocked || !model, onClick: () => ui.dialog("settings", node.id) })), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-prompt" + (locked || linked ? " mi-fixed" : ""), "data-input": "text" }, /* @__PURE__ */ import_react10.default.createElement(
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
  ), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-prompt-tools" }, /* @__PURE__ */ import_react10.default.createElement("label", { className: "mi-preset" + (preset ? " is-active" : ""), title: preset?.content || t("preset") }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "presets", size: 13 }), /* @__PURE__ */ import_react10.default.createElement("span", null, preset?.name || t("preset")), /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "down", size: 12 }), /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement("option", { value: "" }, t("none")),
    node.presetId && !preset && /* @__PURE__ */ import_react10.default.createElement("option", { disabled: true, value: node.presetId }, t("presetMissing")),
    presets.map((p) => /* @__PURE__ */ import_react10.default.createElement("option", { key: p.id, value: p.id }, p.name)),
    /* @__PURE__ */ import_react10.default.createElement("option", { "data-action": "edit", value: "@edit-presets" }, "✎  ", t("editPresets"), "…")
  )), /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      className: "mi-prompt-open",
      onClick: () => ui.dialog("openPrompt", node.id)
    }
  ), /* @__PURE__ */ import_react10.default.createElement(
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
  ))), layout.prompts.map((field) => /* @__PURE__ */ import_react10.default.createElement(Field, { key: field.port, field, ui, node })), layout.visible.map((field) => /* @__PURE__ */ import_react10.default.createElement(Field, { key: field.port, field, ui, node })), asset && /* @__PURE__ */ import_react10.default.createElement(Preview, { ui, node, asset }), !issue && layout.ignored.length > 0 && /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-issue mi-ignored", role: "status" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", { title: layout.ignored.join(", ") }, t("ignoredFields"), " · ", layout.ignored.join(", "))), issue && /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-issue", role: "status" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", null, t(issue), state.error?.id === node.id && state.error.http ? " · HTTP " + state.error.http : "")), /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-run-row" }, layout.fields.length > 0 && /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement("span", null, t(node.expanded ? "collapse" : "expandFields")),
    layout.fields.length
  ), /* @__PURE__ */ import_react10.default.createElement(VersionSelector, { ui, node }), /* @__PURE__ */ import_react10.default.createElement("span", { className: "mi-meta", title: graph.stale.has(node.id) ? t("staleOutput") : void 0 }, graph.stale.has(node.id) && asset ? t("staleBadge") : node.dirty && asset ? t("dirty") : node.size || [node.aspect, node.tier].filter(Boolean).join(" · ") || node.imageMode && t(node.imageMode) || ""), /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      icon: running ? "stop" : waiting ? "clock" : "play",
      size: 13,
      label: t(running ? "stop" : waiting ? "waitingInput" : "run"),
      className: "mi-generate" + (running ? " is-running" : waiting ? " is-waiting" : ""),
      disabled: !running && (blocked || graph.issues.has(node.id)),
      onClick: () => running ? editor.stop() : ui.run([node.id])
    },
    t(running ? "running" : waiting ? "waitingInput" : queued ? "queued" : "run")
  )));
}
function Card({ ui, node, selected, moving, number: number2 }) {
  const { t, editor } = ui;
  const spec = specFor(node);
  if (flowNode(node)) return /* @__PURE__ */ import_react10.default.createElement(FlowCard, { ...{ ui, node, selected, moving, Pin, ControlPins } });
  if (spec?.reader) {
    const problem = editor.graph.issues.get(node.id);
    return /* @__PURE__ */ import_react10.default.createElement(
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
      /* @__PURE__ */ import_react10.default.createElement(Reader, { ui, node, Pin })
    );
  }
  if (spec?.auto) {
    const input = spec.inputs[0];
    const issue2 = editor.graph.issues.get(node.id);
    const hint = t(input.kind) + " → " + t(node.kind) + (issue2 ? " · " + t(issue2) : "");
    return /* @__PURE__ */ import_react10.default.createElement(
      "article",
      {
        "data-id": node.id,
        "data-kind": node.kind,
        "data-role": node.role,
        "aria-label": hint,
        title: hint,
        "aria-selected": selected,
        className: "mi-node mi-convert" + (selected ? " is-selected" : "") + (issue2 ? " is-broken" : ""),
        style: { width: widthOf(node), height: COMPACT_HEIGHT, transform: "translate(" + node.x + "px," + node.y + "px)" }
      },
      /* @__PURE__ */ import_react10.default.createElement(Pin, { ui, node, side: "in", kind: input.kind, port: input.key, y: COMPACT_HEIGHT / 2 }),
      /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "convert", className: "mi-conversion-mark", size: 17 }),
      /* @__PURE__ */ import_react10.default.createElement(Pin, { ui, node, side: "out", kind: node.kind, y: COMPACT_HEIGHT / 2 })
    );
  }
  const operation2 = spec?.symbol;
  const title = spec?.variable ? t("writeNamed").replace("{name}", () => node.title) : labelOf(node, t);
  const layout = layoutOf(node, editor.graph);
  const progress = editor.state.progress;
  const active = progress?.active.has(node.id);
  const issue = spec?.control && (editor.state.error?.id === node.id ? editor.state.error.code : editor.graph.issues.get(node.id));
  return /* @__PURE__ */ import_react10.default.createElement(
    "article",
    {
      className: "mi-node" + (spec?.control ? " mi-control" + (issue ? " is-broken" : "") : operation2 ? " mi-operation" : spec?.variable ? " mi-condition mi-variable" : spec?.conditional ? " mi-condition" : "") + (selected ? " is-selected" : "") + (moving ? " is-moving" : "") + (active ? " is-running" : ""),
      "data-id": node.id,
      "data-kind": node.kind,
      "data-role": node.role,
      "aria-label": title,
      "aria-selected": selected,
      title: spec?.control ? t(issue || node.role + "Hint") : void 0,
      style: { width: widthOf(node), height: spec?.control ? layout.height : void 0, transform: "translate(" + node.x + "px," + node.y + "px)" }
    },
    /* @__PURE__ */ import_react10.default.createElement("header", { className: "mi-head", onDoubleClick: (e) => {
      e.stopPropagation();
      if (!spec?.variable && !editor.locked && !e.target.closest("button")) ui.dialog("rename", node.id);
    } }, operation2 ? /* @__PURE__ */ import_react10.default.createElement("i", { className: "mi-op-symbol", "aria-hidden": "true" }, operation2) : /* @__PURE__ */ import_react10.default.createElement("i", { className: "mi-chip" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: spec?.variable ? "variable" : combining(node) || spec ? node.role : node.kind })), /* @__PURE__ */ import_react10.default.createElement("strong", { title }, title), node.role === "sequence" ? /* @__PURE__ */ import_react10.default.createElement(ArmButtons, { ui, node }) : operation2 ? /* @__PURE__ */ import_react10.default.createElement(OperandButtons, { ui, node, spec }) : !spec?.variable && /* @__PURE__ */ import_react10.default.createElement("small", null, String(number2).padStart(2, "0")), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "mi-more", icon: "more", label: t("more"), onClick: (e) => ui.openMenu("node", e.currentTarget, node.id) })),
    /* @__PURE__ */ import_react10.default.createElement(ControlPins, { ui, node }),
    /* @__PURE__ */ import_react10.default.createElement("div", { className: "mi-content", style: { paddingTop: layout.top ?? PIN_Y + 16 } }, spec ? /* @__PURE__ */ import_react10.default.createElement(ToolCard, { ui, node, layout, Preview }) : generating(node) ? /* @__PURE__ */ import_react10.default.createElement(Generator, { ui, node, layout }) : combining(node) ? /* @__PURE__ */ import_react10.default.createElement(Combine, { ui, node }) : /* @__PURE__ */ import_react10.default.createElement(Source, { ui, node })),
    [...layout.pins].map(([port, y]) => /* @__PURE__ */ import_react10.default.createElement(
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
    node.kind !== "flow" && /* @__PURE__ */ import_react10.default.createElement(Pin, { ui, node, side: "out", kind: node.kind, y: layout.out })
  );
}

// src/overlays.jsx
var import_react16 = __toESM(require("react"), 1);

// src/resources.jsx
var import_react11 = __toESM(require("react"), 1);
function useResult(api, summary) {
  const [loaded, set] = import_react11.default.useState({});
  const detail = summary?.detail;
  import_react11.default.useEffect(() => {
    if (!detail) return;
    let live = true;
    fullResult(api, summary).then((value) => {
      if (live) set({ detail, value });
    }).catch(() => {
      if (live) set({ detail, failed: true });
    });
    return () => {
      live = false;
    };
  }, [api, detail]);
  return !detail ? { value: summary } : loaded.detail === detail ? loaded : {};
}
function Preview2({ ui, kind, loaded }) {
  const { value, failed } = loaded;
  if (!value) return /* @__PURE__ */ import_react11.default.createElement("p", null, ui.t(failed ? "fileMissing" : "loading"));
  return value.asset ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-large" }, /* @__PURE__ */ import_react11.default.createElement(Player, { ui, kind, asset: value.asset, large: true })) : /* @__PURE__ */ import_react11.default.createElement("textarea", { readOnly: true, className: "mi-long-prompt", "aria-label": ui.t("output"), value: value.text || "" });
}
function Download({ ui, kind, title, value }) {
  const { editor, t } = ui;
  if (!value) return null;
  return value.asset ? /* @__PURE__ */ import_react11.default.createElement("a", { className: "mi-btn mi-primary", download: value.asset, href: editor.api.file(kind, value.asset) }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "download" }), t("download")) : /* @__PURE__ */ import_react11.default.createElement(
    Button,
    {
      icon: "download",
      label: t("download"),
      className: "mi-primary",
      onClick: () => downloadText({ title, role: "InfCanvas" }, value.text)
    },
    t("download")
  );
}
function ResultDialog({ ui, node, kind, close }) {
  const { editor, t } = ui;
  const history = kind === "history";
  const versions = history ? editor.versions(node) : [];
  const selected = currentIndex(node, versions);
  const [index2, go] = import_react11.default.useState(() => selected >= 0 ? selected : Math.max(0, versions.length - 1));
  const summary = history ? versions[index2] : node.results?.[0] || { asset: node.asset };
  const loaded = useResult(editor.api, summary);
  function jump(input) {
    const n = Number(input.value);
    if (Number.isInteger(n) && n > 0 && n <= versions.length) go(n - 1);
    else input.value = String(index2 + 1);
  }
  return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement(Preview2, { ui, kind: node.kind, loaded }), editor.graph.stale.has(node.id) && /* @__PURE__ */ import_react11.default.createElement("p", { className: "mi-problem" }, t("staleOutput")), summary?.time && /* @__PURE__ */ import_react11.default.createElement("p", { className: "mi-detail" }, specFor(node)?.run === "local" ? t(node.role) : summary.model, " · ", new Date(summary.time).toLocaleString()), /* @__PURE__ */ import_react11.default.createElement("footer", null, history && /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: !index2, onClick: () => go(index2 - 1) }), /* @__PURE__ */ import_react11.default.createElement("label", { className: "mi-version-number" }, "V", /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      key: index2,
      type: "number",
      min: 1,
      max: versions.length,
      defaultValue: index2 + 1,
      "aria-label": t("version"),
      onFocus: (e) => e.target.select(),
      onBlur: (e) => jump(e.target),
      onKeyDown: (e) => {
        if (e.key === "Enter") jump(e.target);
      }
    }
  ), " / ", versions.length), /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "right", label: t("later"), disabled: index2 + 1 >= versions.length, onClick: () => go(index2 + 1) }), /* @__PURE__ */ import_react11.default.createElement(
    Button,
    {
      icon: "check",
      label: t("useResult"),
      disabled: editor.locked || !loaded.value || index2 === selected && !node.dirty && !editor.graph.stale.has(node.id),
      onClick: async () => {
        if (await editor.chooseVersion(node.id, loaded.value)) close();
      }
    },
    t("useResult")
  )), /* @__PURE__ */ import_react11.default.createElement(Download, { ...{ ui, kind: node.kind, title: node.title, value: loaded.value } })));
}
var pageSize = 32;
function numbered(rows2) {
  const counts = /* @__PURE__ */ new Map();
  return [...rows2].sort((a, b) => byCreation(a.result, b.result)).map((row) => {
    const key = resultKey(row.scope, row.node, row.kind);
    const version = (counts.get(key) || 0) + 1;
    counts.set(key, version);
    return { ...row, version: row.node ? version : null };
  }).reverse();
}
function sourceOf(editor, row) {
  if (!row.node) return;
  const flows = editor.graph.flows;
  let layer = row.scope ? flows.get(row.scope) : editor.project;
  let node, owner;
  for (const id of row.node.split("/")) {
    node = layer?.nodes.find((n) => n.id === id);
    if (!node) return;
    owner ||= node;
    layer = flows.get(node.flowId);
  }
  return node?.kind === row.kind && node.results ? { owner, node } : null;
}
function ResourceDetail({ ui, row, close }) {
  const { editor, t } = ui;
  const source = sourceOf(editor, row);
  const loaded = useResult(editor.api, row.result);
  const { value } = loaded;
  const title = source?.node.title || row.title || t(row.kind);
  async function locate(use) {
    if (!source || editor.locked) return;
    if (row.scope !== editor.scope) editor.switchTab(row.scope);
    if (use && !await editor.chooseVersion(row.node, value)) return;
    editor.select([source.owner.id]);
    close();
    ui.fit(true);
  }
  function insert() {
    const fields = row.kind === "text" ? { prompt: value.text } : { asset: value.asset, url: "" };
    const created = ui.create(row.kind, "source", void 0, null, { ...fields, title: title.slice(0, 120) });
    if (created) {
      close();
      ui.reveal(created);
    }
  }
  return /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-resource-detail" }, /* @__PURE__ */ import_react11.default.createElement("strong", null, title, row.version && " · V" + row.version), /* @__PURE__ */ import_react11.default.createElement(Preview2, { ...{ ui, kind: row.kind, loaded } }), /* @__PURE__ */ import_react11.default.createElement("p", { className: "mi-detail" }, row.result.model && row.result.model + " · ", new Date(row.result.time).toLocaleString(), row.result.asset && /* @__PURE__ */ import_react11.default.createElement("span", null, row.result.asset)), /* @__PURE__ */ import_react11.default.createElement("footer", null, source && /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement(Button, { label: t("locateSource"), icon: "fit", disabled: editor.locked, onClick: () => locate(false) }, t("locateSource")), /* @__PURE__ */ import_react11.default.createElement(Button, { label: t("useResult"), icon: "history", disabled: !value || editor.locked, onClick: () => locate(true) }, t("useResult"))), /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "add", label: t("addSource"), disabled: !value || editor.locked, onClick: insert }, t("addSource")), /* @__PURE__ */ import_react11.default.createElement(Download, { ...{ ui, kind: row.kind, title, value } })));
}
function ResourceLibrary({ ui, close }) {
  const { editor, t } = ui;
  const [rows2, setRows] = import_react11.default.useState(null);
  const [error2, fail2] = import_react11.default.useState("");
  const [query, filter] = import_react11.default.useState("");
  const [kind, type] = import_react11.default.useState("");
  const [id, select2] = import_react11.default.useState("");
  const [page, go] = import_react11.default.useState(0);
  const [refresh, reload] = import_react11.default.useState(0);
  import_react11.default.useEffect(() => {
    let live = true;
    fail2("");
    editor.loadResources().then((items) => {
      if (live) setRows(numbered(items));
    }).catch((e) => {
      if (live) fail2(e.code || "historyFailed");
    });
    return () => {
      live = false;
    };
  }, [editor, refresh]);
  const hits = import_react11.default.useMemo(() => {
    const search = query.trim().toLowerCase();
    return (rows2 || []).filter((row) => (!kind || row.kind === kind) && (!search || [row.title, row.result.text, row.result.model, row.result.asset, row.node, row.version && "V" + row.version].some((text2) => text2 && text2.toLowerCase().includes(search))));
  }, [rows2, query, kind]);
  const pages = Math.max(1, Math.ceil(hits.length / pageSize));
  const start = Math.min(page, pages - 1) * pageSize;
  const shown = hits.slice(start, start + pageSize);
  const current = shown.find((row) => row.id === id) || shown[0];
  return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-resource-filter" }, /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      type: "search",
      placeholder: t("findResources"),
      "aria-label": t("findResources"),
      value: query,
      onChange: (e) => {
        filter(e.target.value);
        go(0);
      }
    }
  ), /* @__PURE__ */ import_react11.default.createElement("select", { "aria-label": t("resourceType"), value: kind, onChange: (e) => {
    type(e.target.value);
    go(0);
  } }, /* @__PURE__ */ import_react11.default.createElement("option", { value: "" }, t("allResources")), TYPES.map((k) => /* @__PURE__ */ import_react11.default.createElement("option", { key: k, value: k }, t(k)))), /* @__PURE__ */ import_react11.default.createElement("small", null, hits.length), /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "refresh", label: t("retry"), onClick: () => reload((v) => v + 1) })), error2 && /* @__PURE__ */ import_react11.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)), !current ? !error2 && /* @__PURE__ */ import_react11.default.createElement("p", null, t(!rows2 ? "loading" : rows2.length ? "nothing" : "noResources")) : /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-resource-body" }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-resource-results" }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-resource-list", key: start }, shown.map((row) => /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      type: "button",
      key: row.id,
      "aria-pressed": current.id === row.id,
      "data-kind": row.kind,
      onClick: () => select2(row.id),
      className: "mi-resource-row"
    },
    row.kind === "image" ? /* @__PURE__ */ import_react11.default.createElement("img", { loading: "lazy", alt: "", src: editor.api.file("image", row.result.asset) }) : /* @__PURE__ */ import_react11.default.createElement(Icon, { name: row.kind, size: 18 }),
    /* @__PURE__ */ import_react11.default.createElement("span", null, /* @__PURE__ */ import_react11.default.createElement("strong", null, row.version && "V" + row.version + " · ", row.title || row.result.model || t(row.kind)), /* @__PURE__ */ import_react11.default.createElement("small", null, row.result.text || (row.result.model ? row.result.model + " · " : "") + new Date(row.result.time).toLocaleString()))
  ))), pages > 1 && /* @__PURE__ */ import_react11.default.createElement("div", { className: "mi-pages" }, /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: !page, onClick: () => go(page - 1) }), page + 1, " / ", pages, /* @__PURE__ */ import_react11.default.createElement(Button, { icon: "right", label: t("later"), disabled: page + 1 >= pages, onClick: () => go(page + 1) }))), /* @__PURE__ */ import_react11.default.createElement(ResourceDetail, { ui, key: current.id, row: current, close })));
}

// src/region.jsx
var import_react12 = __toESM(require("react"), 1);
var maxPixels = 4096 * 4096;
var maxSide = 8192;
var fits = (w, h) => w > 0 && h > 0 && w <= maxSide && h <= maxSide && w * h <= maxPixels;
var error = (code) => Object.assign(new Error(code), { code });
var color = "#ff536f";
var sides = ["top", "right", "bottom", "left"];
var maxStrokes = 64;
var maxPoints = 1024;
function surface2(width, height) {
  if (!fits(width, height)) throw error("regionTooLarge");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function png3(canvas, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob || blob.size > maxBytes) reject(error(blob ? "tooLarge" : "badMask"));
    else resolve(blob);
  }, "image/png"));
}
async function convert(canvas, format, reading, signal) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let empty = true, full = true, last = performance.now();
  for (let y = 0; y < canvas.height; y += 128) {
    signal.throwIfAborted();
    const image = ctx.getImageData(0, y, canvas.width, Math.min(128, canvas.height - y));
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      const on = reading ? format === "alpha" ? data[i + 3] < 128 : data[i] > 127 === (format === "white") : data[i + 3] > 127;
      if (on) empty = false;
      else full = false;
      if (reading) {
        data[i] = 255;
        data[i + 1] = 83;
        data[i + 2] = 111;
        data[i + 3] = on ? 255 : 0;
      } else {
        data[i] = data[i + 1] = data[i + 2] = format === "alpha" ? 0 : on === (format === "white") ? 255 : 0;
        data[i + 3] = format === "alpha" && on ? 0 : 255;
      }
    }
    ctx.putImageData(image, 0, y);
    if (performance.now() - last > 12) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  if (!reading && (empty || full)) throw error("badMask");
}
function paint(canvas, stroke, from = 0) {
  const ctx = canvas.getContext("2d");
  ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = stroke.size;
  ctx.strokeStyle = color;
  const pts = stroke.points;
  const [x, y] = pts[from];
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (pts.length === 1) ctx.lineTo(x + 0.01, y);
  for (let i = from + 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}
function RegionDialog({ ui, node, modal, close }) {
  const { editor, t } = ui;
  const { source, format, kind } = modal;
  const expand = kind === "outpaint";
  const canvas = import_react12.default.useRef(null);
  const original = import_react12.default.useRef(null);
  const seed = import_react12.default.useRef(null);
  const strokes = import_react12.default.useRef([]);
  const drag = import_react12.default.useRef(null);
  const abort = import_react12.default.useRef(null);
  const [size, setSize] = import_react12.default.useState(null);
  const [pads, setPads] = import_react12.default.useState({ top: 0, right: 0, bottom: 0, left: 0 });
  const [brush, setBrush] = import_react12.default.useState(32);
  const [erase, setErase] = import_react12.default.useState(false);
  const [revision, setRevision] = import_react12.default.useState(0);
  const [busy, setBusy] = import_react12.default.useState(false);
  const [issue, setIssue] = import_react12.default.useState("");
  const model = findModel(editor.catalog, node);
  const ready = supportsRegion(model, kind, format) && regionSource(editor, node) === source;
  const w = (size?.w || 0) + pads.left + pads.right;
  const h = (size?.h || 0) + pads.top + pads.bottom;
  const warning = !ready ? "canvasModeChanged" : issue || (size && !fits(w, h) ? "regionTooLarge" : "");
  import_react12.default.useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    abort.current = controller;
    const load = async (asset) => {
      const image = new Image();
      image.src = editor.api.file("image", asset);
      await image.decode();
      signal.throwIfAborted();
      return image;
    };
    (async () => {
      const image = await load(source);
      const w2 = image.naturalWidth, h2 = image.naturalHeight;
      if (!fits(w2, h2)) throw error("regionTooLarge");
      original.current = image;
      if (expand) {
        const x = Math.max(1, Math.round(w2 / 8)), y = Math.max(1, Math.round(h2 / 8));
        const old = node.region;
        const previous = old?.mode === kind && old.source === source && old.pads;
        setPads(previous || { left: x, right: x, top: y, bottom: y });
      } else {
        const layer = canvas.current;
        layer.width = w2;
        layer.height = h2;
        const old = node.region;
        if (old?.mode === kind && old.source === source) {
          const previous = await load(old.mask);
          if (previous.naturalWidth !== w2 || previous.naturalHeight !== h2) throw error("badMask");
          const base = surface2(w2, h2);
          base.getContext("2d", { willReadFrequently: true }).drawImage(previous, 0, 0);
          await convert(base, old.format, true, signal);
          signal.throwIfAborted();
          seed.current = base;
          layer.getContext("2d").drawImage(base, 0, 0);
        }
        setBrush(Math.max(2, Math.round(Math.min(w2, h2) / 16)));
      }
      setSize({ w: w2, h: h2 });
    })().catch((e) => {
      if (!signal.aborted) setIssue(typeof e.code === "string" ? e.code : "fileMissing");
    });
    return () => {
      controller.abort();
      original.current = null;
      seed.current = null;
    };
  }, [source, kind, editor]);
  function redraw() {
    drag.current = null;
    const layer = canvas.current;
    const ctx = layer.getContext("2d");
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (seed.current) ctx.drawImage(seed.current, 0, 0);
    for (const stroke of strokes.current) paint(layer, stroke);
    setRevision(strokes.current.length);
    setIssue("");
  }
  function startStroke(layer, stroke) {
    if (strokes.current.length >= maxStrokes) {
      seed.current ||= surface2(layer.width, layer.height);
      for (const old of strokes.current.splice(0, maxStrokes / 2)) paint(seed.current, old);
    }
    drag.current = stroke;
    strokes.current.push(stroke);
    setRevision(strokes.current.length);
    return stroke;
  }
  function draw(e, begin) {
    if (!size || busy || !ready || e.button > 0 || begin && drag.current) return;
    const layer = canvas.current;
    if (begin) {
      layer.setPointerCapture(e.pointerId);
      startStroke(layer, { pointer: e.pointerId, size: brush, erase, points: [] });
      setIssue("");
    }
    let stroke = drag.current;
    if (!stroke || stroke.pointer !== e.pointerId) return;
    const rect = layer.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (stroke.points.length >= maxPoints) stroke = startStroke(layer, { ...stroke, points: [stroke.points.at(-1)] });
    stroke.points.push([(e.clientX - rect.left) * layer.width / rect.width, (e.clientY - rect.top) * layer.height / rect.height]);
    paint(layer, stroke, Math.max(0, stroke.points.length - 2));
  }
  async function apply2() {
    if (busy || !ready || !size || !fits(w, h) || editor.locked) return;
    const signal = abort.current.signal;
    const upload = async (blob) => {
      signal.throwIfAborted();
      return (await editor.api.upload("image", blob, signal)).asset;
    };
    setBusy(true);
    setIssue("");
    try {
      const layer = surface2(w, h);
      const ctx = layer.getContext("2d", { willReadFrequently: true });
      let base;
      if (expand) {
        if (w === size.w && h === size.h) throw error("badMask");
        ctx.drawImage(original.current, pads.left, pads.top);
        base = await png3(layer);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, h);
        ctx.clearRect(pads.left, pads.top, size.w, size.h);
      } else ctx.drawImage(canvas.current, 0, 0);
      await convert(layer, format, false, signal);
      const mask = await png3(layer, format === "alpha" ? 4 * 1024 * 1024 - 1 : void 0);
      const region = { mode: kind, source, format, mask: await upload(mask) };
      if (base) {
        region.base = await upload(base);
        region.pads = pads;
      }
      signal.throwIfAborted();
      const current = editor.getNode(node.id);
      if (!current || editor.locked || regionSource(editor, current) !== source) throw error("regionSourceChanged");
      if (!supportsRegion(findModel(editor.catalog, current), kind, format)) throw error("canvasModeChanged");
      if (editor.patch(node.id, { region })) close();
    } catch (e) {
      if (!signal.aborted) setIssue(typeof e.code === "string" ? e.code : "badMask");
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  return /* @__PURE__ */ import_react12.default.createElement(import_react12.default.Fragment, null, /* @__PURE__ */ import_react12.default.createElement("p", { className: "mi-detail" }, t(expand ? "extendGuide" : "paintGuide")), !size && !issue && /* @__PURE__ */ import_react12.default.createElement("p", { role: "status" }, t("loading")), /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-paint-stage", hidden: !size }, /* @__PURE__ */ import_react12.default.createElement("div", { style: { aspectRatio: w + "/" + h, width: "min(100%, " + (h ? 44 * w / h : 0) + "vh)" } }, size && /* @__PURE__ */ import_react12.default.createElement(
    "img",
    {
      alt: t("image"),
      draggable: "false",
      src: editor.api.file("image", source),
      style: { left: pads.left / w * 100 + "%", top: pads.top / h * 100 + "%", width: size.w / w * 100 + "%", height: size.h / h * 100 + "%" }
    }
  ), !expand && /* @__PURE__ */ import_react12.default.createElement(
    "canvas",
    {
      ref: canvas,
      "aria-label": t("inpaint"),
      onPointerDown: (e) => draw(e, true),
      onPointerMove: (e) => draw(e, false),
      onLostPointerCapture: () => {
        drag.current = null;
      }
    }
  ))), size && (expand ? /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-pad-grid" }, sides.map((side) => /* @__PURE__ */ import_react12.default.createElement("label", { key: side }, t("pad" + side), /* @__PURE__ */ import_react12.default.createElement(
    "input",
    {
      type: "number",
      inputMode: "numeric",
      min: 0,
      max: maxSide,
      value: pads[side] || "",
      placeholder: "0",
      disabled: busy,
      onChange: (e) => {
        setIssue("");
        setPads({ ...pads, [side]: Math.min(maxSide, Math.max(0, Math.round(Number(e.target.value)))) });
      }
    }
  )))) : /* @__PURE__ */ import_react12.default.createElement("div", { className: "mi-cap-actions mi-brushes" }, /* @__PURE__ */ import_react12.default.createElement(Button, { icon: "edit", label: t("brush"), disabled: busy, "aria-pressed": !erase, onClick: () => setErase(false) }, t("brush")), /* @__PURE__ */ import_react12.default.createElement(Button, { label: t("eraser"), disabled: busy, "aria-pressed": erase, onClick: () => setErase(true) }, t("eraser")), /* @__PURE__ */ import_react12.default.createElement(
    "input",
    {
      type: "range",
      "aria-label": t("brushSize"),
      min: 1,
      max: Math.max(8, Math.ceil(Math.min(w, h) / 2)),
      value: brush,
      disabled: busy,
      onChange: (e) => setBrush(Number(e.target.value))
    }
  ), /* @__PURE__ */ import_react12.default.createElement("small", null, brush, " px"), /* @__PURE__ */ import_react12.default.createElement(Button, { icon: "undo", label: t("undo"), disabled: busy || !revision, onClick: () => {
    strokes.current.pop();
    redraw();
  } }), /* @__PURE__ */ import_react12.default.createElement(Button, { label: t("clearMask"), disabled: busy, onClick: () => {
    seed.current = null;
    strokes.current = [];
    redraw();
  } }, t("clearMask")))), /* @__PURE__ */ import_react12.default.createElement(
    "p",
    {
      className: "mi-problem mi-paint-notice",
      role: warning ? "alert" : void 0,
      style: { visibility: warning ? "visible" : "hidden" }
    },
    t(warning || "badMask")
  ), /* @__PURE__ */ import_react12.default.createElement("footer", null, size && /* @__PURE__ */ import_react12.default.createElement("small", null, w, " × ", h, " px"), /* @__PURE__ */ import_react12.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react12.default.createElement(
    Button,
    {
      label: t("apply"),
      className: "mi-primary",
      disabled: !size || busy || !ready || !fits(w, h) || editor.locked,
      onClick: apply2
    },
    t(busy ? "saving" : "apply")
  )));
}

// src/variable-settings.jsx
var import_react13 = __toESM(require("react"), 1);
var blank = (kind) => kind === "boolean" ? "false" : kind === "number" ? "0" : "";
function VariableSettings({ ui, id, close }) {
  const { editor, t } = ui;
  const existing = editor.variable(id), global = id?.startsWith("@");
  const entries2 = import_react13.default.useMemo(() => enumEntries(editor.catalog), [editor.catalog]);
  const [title, setTitle] = import_react13.default.useState(existing?.title || "");
  const [kind, setKind] = import_react13.default.useState(existing?.kind || "text");
  const [binding, setBinding] = import_react13.default.useState(existing?.binding);
  const [enabled, enable] = import_react13.default.useState(existing?.value !== void 0);
  const [value, setValue] = import_react13.default.useState(existing?.value ?? blank(kind));
  const [file, setFile] = import_react13.default.useState(null);
  const [busy, setBusy] = import_react13.default.useState(false);
  const [problem, setProblem] = import_react13.default.useState("");
  const inUse = !!id && !!editor.accessCount(id);
  const selected = entries2.findIndex((e) => sameBinding(e.binding, binding));
  const media = isMedia(kind);
  const control2 = { kind, id: "initial", binding, name: t("flowDefault") };
  const picker = import_react13.default.useRef(null);
  const active = import_react13.default.useRef(true);
  import_react13.default.useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  function choose(next, entry) {
    setProblem("");
    setFile(null);
    setKind(next);
    setBinding(next === "enum" ? entry.binding : void 0);
    setValue(next === "enum" ? enumPatch(entry).value : blank(next));
  }
  const variables = (global ? editor.project : editor.board).variables || [];
  const duplicate = variables.some((v) => v !== existing && nameKey(v.title) === nameKey(title));
  async function apply2(e) {
    e.preventDefault();
    if (busy || editor.locked) return;
    const def = { title: title.trim(), kind, ...kind === "enum" && { binding } };
    if (!def.title || duplicate) return setProblem("duplicateVariable");
    if (enabled) {
      if (kind === "number" && (!value.trim() || !Number.isFinite(Number(value)))) return setProblem("badOption");
      if (kind === "enum" && (selected < 0 || parseField(entries2[selected].field, value) === void 0)) return setProblem("badOption");
      if (media && file) {
        setBusy(true);
        try {
          const { asset } = await editor.api.upload(kind, file);
          if (!active.current) return;
          def.value = { asset, url: "", name: file.name.slice(0, 120) };
        } catch (error2) {
          return setProblem(error2.code || "badReference");
        } finally {
          if (active.current) setBusy(false);
        }
      } else if (media) {
        if (!value?.asset && !remoteKind(value?.url || "")) return setProblem("badUrl");
        def.value = value;
      } else def.value = value;
    }
    if (id ? editor.editVariable(id, def) : ui.declare(kind, null, null, false, def)) close();
  }
  return /* @__PURE__ */ import_react13.default.createElement("form", { className: "mi-variable-settings", "data-kind": kind, onSubmit: apply2 }, /* @__PURE__ */ import_react13.default.createElement("label", null, t("variableName"), /* @__PURE__ */ import_react13.default.createElement(
    "input",
    {
      autoFocus: true,
      "aria-label": t("variableName"),
      value: title,
      maxLength: 120,
      disabled: busy,
      onFocus: (e) => e.target.select(),
      onChange: (e) => {
        setTitle(e.target.value);
        setProblem("");
      },
      placeholder: t(variableRole[kind])
    }
  )), /* @__PURE__ */ import_react13.default.createElement("label", null, t("variableType"), /* @__PURE__ */ import_react13.default.createElement("select", { "aria-label": t("variableType"), value: kind, disabled: busy || inUse, onChange: (e) => choose(e.target.value, entries2[0]) }, KINDS.map((k) => /* @__PURE__ */ import_react13.default.createElement("option", { key: k, value: k, disabled: k === "enum" && !entries2.length }, t(k))))), kind === "enum" && /* @__PURE__ */ import_react13.default.createElement("label", null, t("enumTarget"), /* @__PURE__ */ import_react13.default.createElement("select", { value: selected, disabled: busy || inUse, "aria-label": t("enumTarget"), onChange: (e) => choose(kind, entries2[Number(e.target.value)]) }, selected < 0 && /* @__PURE__ */ import_react13.default.createElement("option", { disabled: true, value: "-1" }, t("missingEnum")), entries2.map(({ model, field }, i) => /* @__PURE__ */ import_react13.default.createElement("option", { key: i, value: i }, [
    model.providerName || model.providerId,
    model.name || model.model,
    ui.language === "zh" && field.labelZh || field.label || field.key || t(field.port)
  ].join(" / "))))), inUse && /* @__PURE__ */ import_react13.default.createElement("p", { className: "mi-detail" }, t("variableInUse")), /* @__PURE__ */ import_react13.default.createElement("label", { className: "mi-default-toggle" }, /* @__PURE__ */ import_react13.default.createElement(
    "input",
    {
      type: "checkbox",
      checked: enabled,
      disabled: busy,
      onChange: (e) => {
        if (e.target.checked && kind === "enum" && selected >= 0 && !value) setValue(enumPatch(entries2[selected]).value);
        enable(e.target.checked);
        setProblem("");
      }
    }
  ), t("useInitial")), enabled && (media ? /* @__PURE__ */ import_react13.default.createElement("div", { className: "mi-asset-default" }, /* @__PURE__ */ import_react13.default.createElement("input", { hidden: true, type: "file", ref: picker, accept: kind + "/*", onChange: (e) => {
    const next = e.target.files[0];
    e.target.value = "";
    if (!next) return;
    if (!next.type.startsWith(kind + "/")) return setProblem("badReference");
    setFile(next);
    setValue("");
    setProblem("");
  } }), /* @__PURE__ */ import_react13.default.createElement(Button, { label: t("upload"), icon: "upload", disabled: busy, onClick: () => picker.current.click() }, t("upload")), (file || value?.asset) && /* @__PURE__ */ import_react13.default.createElement("span", null, file?.name || value.name || t(kind)), /* @__PURE__ */ import_react13.default.createElement(
    "input",
    {
      type: "text",
      "aria-label": t("url"),
      value: value?.url || "",
      placeholder: t("url"),
      disabled: busy,
      maxLength: 8192,
      onChange: (e) => {
        setFile(null);
        setValue({ asset: "", url: e.target.value.trim(), name: "" });
        setProblem("");
      }
    }
  )) : kind === "text" ? /* @__PURE__ */ import_react13.default.createElement("textarea", { rows: 4, "aria-label": t("flowDefault"), value, maxLength: MAX_PROMPT, onChange: (e) => setValue(e.target.value) }) : /* @__PURE__ */ import_react13.default.createElement("div", { className: "mi-field-line" }, /* @__PURE__ */ import_react13.default.createElement(FlowValue, { ui, port: control2, value, set: (v) => {
    setValue(v);
    setProblem("");
  } }))), (problem || duplicate) && /* @__PURE__ */ import_react13.default.createElement("p", { role: "alert", className: "mi-problem" }, t(duplicate ? "duplicateVariable" : problem)), /* @__PURE__ */ import_react13.default.createElement("footer", null, id && /* @__PURE__ */ import_react13.default.createElement(Button, { icon: "trash", label: t("deleteVariable"), disabled: busy, onClick: () => {
    close();
    ui.dialog("deleteVariable", id, { message: "deleteVariableHint", confirm: () => editor.editVariable(id, null) });
  } }, t("deleteVariable")), /* @__PURE__ */ import_react13.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react13.default.createElement(Button, { type: "submit", className: "mi-primary", icon: "check", label: t("apply"), disabled: busy || duplicate }, t("apply"))));
}

// src/viewport.js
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
function edgeVelocity(point, rect) {
  const axis = (p, start, length) => {
    const band = Math.min(48, length / 4);
    if (band <= 0) return 0;
    const ratio = (p - start - length / 2) / (length / 2);
    const depth = 1 - (1 - Math.abs(ratio)) * length / (2 * band);
    return Math.sign(ratio) * 330 * Math.max(0, Math.min(1, depth)) ** 2;
  };
  return { x: axis(point.x, rect.left, rect.width), y: axis(point.y, rect.top, rect.height) };
}
function viewportCells(view, size) {
  const step = 2 ** Math.floor(Math.log2(256 / view.z));
  const x = (px) => Math.floor((px - view.x) / (step * view.z));
  const y = (px) => Math.floor((px - view.y) / (step * view.z));
  return { left: (x(0) - 1) * step, right: (x(size.width) + 2) * step, top: (y(0) - 1) * step, bottom: (y(size.height) + 2) * step };
}
function cardInView(box, node, index2) {
  return !box || node.x <= box.right && node.x + widthOf(node) >= box.left && node.y <= box.bottom && node.y + heightOf(node, index2) >= box.top;
}
function pointInView(box, point) {
  return !box || point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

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
  ["controlFlow", "sequence"],
  ["variables", "variable"],
  ["subflows", "subflow"],
  ["localMedia", "resize"]
];
var entries = [
  ...MEDIA.map((kind) => ({ key: kind + "Node", group: "nodes", kind, role: "generate", icon: kind })),
  ...TYPES.map((kind) => ({ key: kind + "Source", group: "sources", kind, role: "source", icon: kind })),
  ...["join", "format", ...roles.filter((role) => !specFor({ role }).variable)].map((role) => {
    const spec = specFor({ role });
    return { key: role, group: spec?.group || "processors", kind: spec?.kind || "text", role, icon: role, symbol: spec?.symbol };
  })
];
function accepts(editor, pin) {
  if (!pin) return () => true;
  if (pin.kind === EXEC) return (row) => executable(row) && !editor.edgesFor(pin).length;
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
    if (spec) {
      const input = toolInput(spec, pin.kind, firstPort(spec, pin.kind));
      return pin.kind === "enum" ? !!input && !!node.binding : !sourceIssue(node, input);
    }
    if (role === "join" || role === "format") return pin.kind === "text";
    return role === "generate" && !!modelForLink(editor.catalog, kind, node);
  };
}
function variableShortcut(editor, pin) {
  if (!pin) return "addVariable";
  if (!variableRole[pin.kind]) return;
  const target = editor.getNode(pin.id);
  if (!target || specFor(target)?.auto) return;
  if (pin.side === "in") {
    const input = inputFor(target, pin.kind, editor.catalog, pin.port, editor.graph);
    if (!input || editor.edgesFor(pin).length >= input.max) return;
  }
  return variableRole[pin.kind];
}
function accessLabel(row, t) {
  const name = t(row.write ? "writeNamed" : "readNamed").replace("{name}", () => row.name);
  return row.global ? t("mainCanvas") + " · " + name : name;
}
function nodeGroups(editor, pin) {
  const accept = accepts(editor, pin);
  const allowed = entries.filter(accept);
  const exec = pin?.kind === EXEC;
  if (exec && editor.edgesFor(pin).length) return [];
  const target = pin && !exec && editor.getNode(pin.id);
  const input = target && pin.side === "in" && inputFor(target, pin.kind, editor.catalog, pin.port, editor.graph);
  const source = target && pin.side === "out" && (flowNode(target) ? sourceNode(editor.graph, pin.id, pin.port) : target);
  for (const { node, key, global } of editor.variables || []) {
    if (pin && !exec && (!canRead(node, { kind: pin.kind, binding: input?.binding || source?.binding }) || pin.side === "in" && (!input || editor.edgesFor(pin).length >= input.max))) continue;
    const row = { group: "variables", variable: key, name: node.title, kind: node.kind, global };
    if (!pin || !exec && pin.side === "in")
      allowed.push({ ...row, key: "readVariable", role: "readVariable", icon: "readVariable" });
    if (!pin || exec || pin.side === "out")
      allowed.push({ ...row, key: "writeNamed", role: variableRole[node.kind], icon: "edit", write: true });
  }
  if (!pin || exec) for (const flow of editor.project?.flows || []) {
    if (!dependsOn(editor.graph.flows, flow.id, editor.scope))
      allowed.push({ group: "subflows", key: "callFlow", flow: flow.id, role: "call", name: flow.title, kind: "flow", icon: "subflow" });
  }
  return groups.map(([key, icon]) => ({ key, icon, rows: allowed.filter((row) => row.group === key) })).filter((group) => group.rows.length);
}
var aliases = {
  execBranch: ["if", "else", "branch", "分支", "判断"],
  sequence: ["seq", "sequence", "parallel", "同步", "并行", "序列"],
  forLoop: ["for", "for loop", "循环", "迭代"],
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
  const exact = rows2.filter((row) => (row.symbol || specFor(row)?.control) && [
    row.symbol?.toLowerCase(),
    row.role?.toLowerCase(),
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
var import_react14 = __toESM(require("react"), 1);
function AddMenu({ ui, menu }) {
  const { editor, t } = ui;
  const { at, pin } = menu;
  const ref = import_react14.default.useRef(null);
  const list = import_react14.default.useRef(null);
  const child = import_react14.default.useRef(null);
  const timer = import_react14.default.useRef();
  const focus = import_react14.default.useRef(null);
  const openedAt = import_react14.default.useRef(0);
  const [query, setQuery] = import_react14.default.useState("");
  const [active, setActive] = import_react14.default.useState(null);
  const [layout, setLayout] = import_react14.default.useState({ width: 240 });
  const [offset, setOffset] = import_react14.default.useState(0);
  const { compact, flip, panelHeight, ...position } = layout;
  const groups2 = nodeGroups(editor, pin);
  const commands = [];
  const actions = [];
  const command = (key, icon, run, hint, alias, available = false) => ({ key, icon, run, hint, alias, disabled: !available && editor.locked });
  const shortcut = variableShortcut(editor, pin);
  const create = shortcut && {
    ...command(shortcut, "variable", () => pin ? ui.declare(pin.kind, pin, at, true) : ui.dialog("addVariable")),
    shortcut: true,
    kind: pin?.kind,
    alias: t("addVariable")
  };
  const shortcuts = create ? [create] : [];
  if (create && pin && editor.scope) shortcuts.push({
    ...create,
    local: true,
    alias: t("newTypedLocalVariable").replace("{type}", t(pin.kind)),
    run: () => ui.declare(pin.kind, pin, at, false)
  });
  if (!pin) {
    commands.push(
      command("examples", "grid", () => ui.dialog("examples"), null, "templates"),
      command("addFrame", "frame", () => ui.comment(at), "C", "frame comment"),
      command("upload", "upload", () => ui.pickFile({ position: at }))
    );
    if (ui.canSaveSelection()) commands.push(command("saveSelection", "save", ui.saveSelection));
    if (editor.clipboard) commands.push(command("paste", "copy", () => editor.paste(at), "Ctrl V"));
    if (editor.hasContent) {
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
  import_react14.default.useLayoutEffect(() => {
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
  import_react14.default.useLayoutEffect(() => {
    if (!group || compact) return;
    const row = parentItem(active)?.getBoundingClientRect();
    if (!row || !child.current) return;
    const origin = ref.current.getBoundingClientRect();
    const area = visibleArea(ref.current.parentElement);
    const min = area.top + 6 - layout.top;
    setOffset(Math.max(min, Math.min(row.top - origin.top - 7, min + layout.maxHeight - child.current.offsetHeight)));
  }, [active, compact, layout, group?.rows.length]);
  import_react14.default.useLayoutEffect(() => {
    const target = focus.current;
    focus.current = null;
    if (target === "first") (child.current || list.current).querySelector("button:enabled")?.focus();
    else if (target) parentItem(target)?.focus();
  });
  import_react14.default.useLayoutEffect(() => {
    list.current.scrollTop = 0;
  }, [query, inline?.key]);
  function open(key, keyboard = false) {
    stopHover();
    if (keyboard && active === key && child.current) {
      child.current.querySelector("button:enabled")?.focus();
      return;
    }
    openedAt.current = list.current.scrollTop;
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
      const rows2 = [...(sub ? child.current : list.current.parentElement).querySelectorAll("button:enabled:not(.mi-add-back)")];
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
    const label = row.local ? row.alias : row.variable ? accessLabel(row, t) : row.flow ? t("callFlow") + " · " + row.name : row.shortcut && pin ? t("newTypedVariable").replace("{type}", t(row.key)) : t(row.key);
    const disabled = row.run ? row.disabled : editor.locked;
    return /* @__PURE__ */ import_react14.default.createElement(
      "button",
      {
        key: row.local ? "local" : row.flow || (row.variable ? row.role + row.variable : row.key),
        type: "button",
        className: "mi-menu-row" + (row.shortcut ? " mi-create-variable" : ""),
        role: "menuitem",
        title: label,
        "data-kind": row.kind,
        "data-node-role": row.role,
        disabled,
        onPointerEnter: (e) => child.current?.contains(e.currentTarget) ? stopHover() : hover(e, null),
        onClick: () => {
          ui.closeMenu();
          if (row.run) row.run();
          else if (row.variable) ui.access(row.variable, row.write, at, pin);
          else if (row.flow) ui.callFlow(row.flow, at, pin);
          else ui.create(row.kind, row.role, at, pin);
        }
      },
      row.symbol ? /* @__PURE__ */ import_react14.default.createElement("i", { className: "mi-op-symbol", "aria-hidden": "true" }, row.symbol) : /* @__PURE__ */ import_react14.default.createElement(Icon, { name: row.icon, size: 16 }),
      /* @__PURE__ */ import_react14.default.createElement("span", null, label),
      row.hint && /* @__PURE__ */ import_react14.default.createElement("kbd", null, row.hint)
    );
  }
  function category({ key, icon, rows: rows2 }) {
    const label = t(key);
    return /* @__PURE__ */ import_react14.default.createElement(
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
      /* @__PURE__ */ import_react14.default.createElement(Icon, { name: icon, size: 16 }),
      /* @__PURE__ */ import_react14.default.createElement("span", null, label),
      /* @__PURE__ */ import_react14.default.createElement("span", { className: "mi-add-count", "aria-hidden": "true" }, rows2.length),
      /* @__PURE__ */ import_react14.default.createElement(Icon, { name: flip ? "left" : "right", size: 14 })
    );
  }
  const matches = searching && searchRows([...shortcuts, ...groups2.flatMap((g) => g.rows), ...commands, ...actions], query, t);
  return /* @__PURE__ */ import_react14.default.createElement(
    "div",
    {
      ref,
      className: "mi-menu mi-menu-add",
      style: position,
      onKeyDown: keyDown,
      onContextMenu: (e) => e.preventDefault(),
      onPointerLeave: stopHover
    },
    /* @__PURE__ */ import_react14.default.createElement("div", { className: "mi-popover mi-add-main", style: { maxHeight: panelHeight } }, /* @__PURE__ */ import_react14.default.createElement("label", { className: "mi-search", onPointerEnter: (e) => hover(e, null) }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react14.default.createElement(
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
    )), !inline && !searching && shortcuts.map(item), inline && /* @__PURE__ */ import_react14.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-menu-row mi-add-back",
        title: t("backToCategories"),
        "aria-label": t("backToCategories"),
        onClick: back
      },
      /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "left", size: 15 }),
      /* @__PURE__ */ import_react14.default.createElement("span", null, t(active))
    ), /* @__PURE__ */ import_react14.default.createElement(
      "div",
      {
        ref: list,
        className: "mi-add-list",
        role: "menu",
        "aria-label": t(inline ? active : "add"),
        onScroll: (e) => {
          if (group && !compact && e.currentTarget.scrollTop !== openedAt.current) open(null);
        }
      },
      searching ? matches.map(item) : inline ? group.rows.map(item) : /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, groups2.map(category), !!commands.length && /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement("hr", null), commands.map(item)), !!actions.length && category(categories.at(-1))),
      !(searching ? matches.length : create || groups2.length) && /* @__PURE__ */ import_react14.default.createElement("small", null, t("nothing"))
    )),
    group && !compact && /* @__PURE__ */ import_react14.default.createElement(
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
var import_react15 = __toESM(require("react"), 1);
var labelKey = (name) => name === "variable" ? "variables" : name;
function useTemplates({ editor, language }) {
  const [library, setLibrary] = import_react15.default.useState();
  const [error2, setError] = import_react15.default.useState("");
  const [busy, setBusy] = import_react15.default.useState(false);
  const active = import_react15.default.useRef(false);
  const refresh = import_react15.default.useCallback(async () => {
    try {
      const value = await editor.api.templates(language);
      if (active.current) setLibrary(value);
    } catch (err) {
      if (active.current) setError(err.code || "loadFailed");
    }
  }, [editor, language]);
  import_react15.default.useEffect(() => {
    active.current = true;
    refresh();
    return () => {
      active.current = false;
    };
  }, [refresh]);
  async function perform(fn) {
    if (busy || !library || editor.locked) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      if (!active.current) return;
      if (err.code === "templatesChanged" || err.code === "templateExists") await refresh();
      setError(err.code || "requestFailed");
    } finally {
      if (active.current) setBusy(false);
    }
  }
  return { library, setLibrary, perform, active, busy, error: error2, setError };
}
function ConfirmTemplate({ t, title, action, message, cancel, confirm, busy }) {
  const ref = import_react15.default.useRef(null);
  import_react15.default.useLayoutEffect(() => {
    ref.current?.querySelector("button")?.focus();
  }, []);
  return /* @__PURE__ */ import_react15.default.createElement(
    "section",
    {
      ref,
      className: "mi-template-confirm",
      role: "alertdialog",
      "aria-label": t(message),
      onKeyDown: (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          e.preventDefault();
          cancel();
        }
      }
    },
    /* @__PURE__ */ import_react15.default.createElement("strong", null, title),
    /* @__PURE__ */ import_react15.default.createElement("p", null, t(message)),
    /* @__PURE__ */ import_react15.default.createElement("footer", null, /* @__PURE__ */ import_react15.default.createElement(Button, { disabled: busy, label: t("cancel"), onClick: cancel }, t("cancel")), /* @__PURE__ */ import_react15.default.createElement(Button, { disabled: busy, className: "mi-primary", label: t(action), onClick: confirm }, t(action)))
  );
}
function RecipeList({ ui, close }) {
  const { t, editor, language } = ui;
  const { library, setLibrary, perform, active, busy, error: error2, setError } = useTemplates(ui);
  const [query, search] = import_react15.default.useState("");
  const [removing, remove] = import_react15.default.useState(null);
  const rows2 = library?.items.filter((item) => nameKey([item.title, item.description, ...item.icons.map((k) => t(labelKey(k))), ...item.icons].join(" ")).includes(nameKey(query))) || [];
  const selected = ui.canSaveSelection();
  function open(item, edit) {
    perform(async () => {
      const archive = item.version ? readBoard((await editor.api.loadTemplate(language, item.id, library.revision)).board) : recipeBoard(item.id, t, editor, edit);
      if (!active.current || editor.locked) return;
      if (edit) {
        close();
        ui.editTemplate(archive, item);
      } else if (ui.insertTemplate(archive, item.title)) close();
    });
  }
  if (removing) return /* @__PURE__ */ import_react15.default.createElement(import_react15.default.Fragment, null, /* @__PURE__ */ import_react15.default.createElement(
    ConfirmTemplate,
    {
      t,
      action: "delete",
      title: removing.title,
      message: "deleteTemplateConfirm",
      busy,
      cancel: () => remove(null),
      confirm: () => perform(async () => {
        const data = await editor.api.deleteTemplate(language, removing.id, library.revision);
        if (active.current) {
          remove(null);
          setLibrary(data);
        }
      })
    }
  ), error2 && /* @__PURE__ */ import_react15.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)));
  return /* @__PURE__ */ import_react15.default.createElement(import_react15.default.Fragment, null, /* @__PURE__ */ import_react15.default.createElement("div", { className: "mi-template-filter" }, /* @__PURE__ */ import_react15.default.createElement("label", { className: "mi-search" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react15.default.createElement(
    "input",
    {
      type: "search",
      autoFocus: true,
      placeholder: t("findTemplate"),
      "aria-label": t("findTemplate"),
      value: query,
      onChange: (e) => {
        search(e.target.value);
        setError("");
      }
    }
  ), /* @__PURE__ */ import_react15.default.createElement("small", null, rows2.length)), /* @__PURE__ */ import_react15.default.createElement(
    Button,
    {
      icon: "add",
      className: "mi-primary mi-from-selection",
      label: t("saveSelection"),
      disabled: busy || !selected,
      onClick: () => ui.saveSelection()
    },
    t("saveSelection")
  )), /* @__PURE__ */ import_react15.default.createElement("p", { className: "mi-detail" }, t("recipeHint")), error2 && /* @__PURE__ */ import_react15.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)), /* @__PURE__ */ import_react15.default.createElement("div", { className: "mi-examples", "aria-busy": busy }, rows2.map((item) => /* @__PURE__ */ import_react15.default.createElement("article", { key: item.id, className: "mi-template-tile" }, /* @__PURE__ */ import_react15.default.createElement(
    "button",
    {
      type: "button",
      "data-recipe": item.id,
      disabled: busy || editor.locked,
      onClick: () => open(item, false),
      title: item.description || item.title
    },
    /* @__PURE__ */ import_react15.default.createElement("span", null, item.icons.map((name, i) => /* @__PURE__ */ import_react15.default.createElement(import_react15.default.Fragment, { key: i }, i > 0 && /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "right", size: 11 }), /* @__PURE__ */ import_react15.default.createElement("i", { "data-kind": specFor({ role: name })?.kind || name, title: t(labelKey(name)) }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name, size: 16 }))))),
    /* @__PURE__ */ import_react15.default.createElement("strong", null, item.title),
    /* @__PURE__ */ import_react15.default.createElement("small", null, item.description || t("templateSize").replace("{n}", String(item.count)))
  ), /* @__PURE__ */ import_react15.default.createElement("div", { className: "mi-template-tools" }, !editor.templateMeta && /* @__PURE__ */ import_react15.default.createElement(
    Button,
    {
      className: "mi-template-edit",
      size: 14,
      icon: "edit",
      label: t("editTemplate") + " · " + item.title,
      disabled: busy || editor.locked,
      onClick: () => open(item, true)
    }
  ), !editor.templateMeta && /* @__PURE__ */ import_react15.default.createElement(
    Button,
    {
      className: "mi-template-delete",
      size: 14,
      icon: "trash",
      label: t("delete") + " · " + item.title,
      disabled: busy || editor.locked,
      onClick: () => remove(item)
    }
  ))))), !rows2.length && !error2 && /* @__PURE__ */ import_react15.default.createElement("p", { className: "mi-template-empty" }, t(!library ? "loading" : query ? "nothing" : "noTemplates")));
}
function TemplateForm({ ui, modal, close }) {
  const { t, editor, language } = ui;
  const { library, perform, active, busy, error: error2, setError } = useTemplates(ui);
  const { archive, editing } = modal;
  const [title, setTitle] = import_react15.default.useState(editing?.title || archive.frames[0]?.title || "");
  const [description, setDescription] = import_react15.default.useState(editing?.description || archive.frames[0]?.note || "");
  const [duplicate, confirm] = import_react15.default.useState(null);
  function save(overwrite) {
    if (!library || !title.trim() || busy) return;
    const existing = editing && library.items.find((item) => item.id === editing.id);
    const stale = editing && (!existing || existing.version !== editing.version);
    const id = stale ? void 0 : editing?.id;
    const same = library.items.find((item) => item.id !== id && nameKey(item.title) === nameKey(title));
    if (same && same.id !== overwrite) return confirm(same);
    if (stale && !same && nameKey(title) === nameKey(editing.title)) return setError("templatesChanged");
    perform(async () => {
      const data = await editor.api.saveTemplate(language, {
        id,
        overwrite,
        revision: library.revision,
        title: title.trim(),
        description: description.trim(),
        board: archive
      });
      if (!active.current) return;
      close();
      if (editing) ui.exitTemplate(true);
      else editor.notify("templateSaved");
      return data;
    });
  }
  import_react15.default.useEffect(() => {
    if (error2) confirm(null);
  }, [error2]);
  if (duplicate) return /* @__PURE__ */ import_react15.default.createElement(
    ConfirmTemplate,
    {
      t,
      title: duplicate.title,
      action: "overwriteTemplate",
      message: "templateExists",
      busy,
      cancel: () => confirm(null),
      confirm: () => save(duplicate.id)
    }
  );
  return /* @__PURE__ */ import_react15.default.createElement("form", { className: "mi-template-form", onSubmit: (e) => {
    e.preventDefault();
    save();
  } }, /* @__PURE__ */ import_react15.default.createElement("label", null, t("templateTitle"), /* @__PURE__ */ import_react15.default.createElement(
    "input",
    {
      autoFocus: true,
      value: title,
      onFocus: (e) => e.target.select(),
      onChange: (e) => {
        setTitle(e.target.value);
        setError("");
      },
      "aria-label": t("templateTitle"),
      maxLength: 96,
      required: true,
      disabled: busy
    }
  )), /* @__PURE__ */ import_react15.default.createElement("label", null, t("templateNote"), /* @__PURE__ */ import_react15.default.createElement(
    "textarea",
    {
      value: description,
      onChange: (e) => setDescription(e.target.value),
      "aria-label": t("templateNote"),
      maxLength: 240,
      rows: 3,
      disabled: busy
    }
  )), /* @__PURE__ */ import_react15.default.createElement("p", { className: "mi-detail" }, t("templateSize").replace("{n}", String(archive.nodes.length)), " · ", t("templatePrivacy")), error2 && /* @__PURE__ */ import_react15.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)), /* @__PURE__ */ import_react15.default.createElement("footer", null, /* @__PURE__ */ import_react15.default.createElement(Button, { label: t("cancel"), disabled: busy, onClick: close }, t("cancel")), /* @__PURE__ */ import_react15.default.createElement(
    Button,
    {
      type: "submit",
      icon: "save",
      className: "mi-primary",
      label: t("saveTemplate"),
      disabled: busy || !library || !title.trim()
    },
    t("saveTemplate")
  )));
}

// src/overlays.jsx
function MenuRow({ icon, label, hint, kind, children, active, danger, disabled, onClick }) {
  return /* @__PURE__ */ import_react16.default.createElement(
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
    /* @__PURE__ */ import_react16.default.createElement(Icon, { name: icon, size: 16 }),
    /* @__PURE__ */ import_react16.default.createElement("span", null, label, children),
    hint && /* @__PURE__ */ import_react16.default.createElement("kbd", null, hint),
    active && /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "check", size: 14 })
  );
}
function Menu(props) {
  const { menu } = props;
  return menu.kind === "add" ? /* @__PURE__ */ import_react16.default.createElement(AddMenu, { key: menu.x + "," + menu.y, ...props }) : /* @__PURE__ */ import_react16.default.createElement(OtherMenu, { ...props });
}
function OtherMenu({ ui, menu }) {
  const { editor, t } = ui;
  const { kind, id, pin } = menu;
  const variable2 = kind === "access" ? editor.variable(id) : null;
  const shortcut = kind === "pin" ? variableShortcut(editor, pin) : null;
  const node = editor.getNode(id);
  const [query, setQuery] = import_react16.default.useState("");
  const ref = import_react16.default.useRef(null);
  const [provider, setProvider] = import_react16.default.useState(null);
  const openProvider = (value) => {
    setProvider(value);
    ref.current.querySelector(".mi-search input")?.focus({ preventScroll: true });
  };
  import_react16.default.useLayoutEffect(() => {
    const panel = ref.current.querySelector(".mi-model-list");
    if (panel) panel.scrollTop = 0;
  }, [provider, query]);
  const [position, setPosition] = import_react16.default.useState({ left: menu.x, top: menu.y });
  import_react16.default.useLayoutEffect(() => {
    const el = ref.current, root = el.parentElement, page = viewport(root);
    const update = () => {
      const { width, height, left, top } = visibleArea(root);
      const box = el.getBoundingClientRect();
      const h = kind === "models" ? Math.min(366, height - 12) : box.height;
      setPosition({
        left: Math.max(left + 6, Math.min(menu.x, left + width - box.width - 6)),
        top: Math.max(top + 6, Math.min(menu.y, top + height - h - 6)),
        maxWidth: Math.max(1, width - 12),
        maxHeight: Math.max(1, kind === "models" ? h : height - 12)
      });
    };
    update();
    if (kind === "access" || kind === "addVariable") el.querySelector("button:enabled")?.focus({ preventScroll: true });
    const observer = new ResizeObserver(update);
    observer.observe(page);
    page.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      page.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [menu]);
  const action = (fn) => () => {
    ui.closeMenu();
    fn();
  };
  const match = (text2) => text2.toLowerCase().includes(query.trim().toLowerCase());
  const item = (icon, key, fn, hint, disabled, danger) => /* @__PURE__ */ import_react16.default.createElement(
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
  const previews = /* @__PURE__ */ new Map();
  if (kind === "models") for (const m of editor.catalog.models) {
    if (m.kind !== node?.kind) continue;
    const preview = featureText(m, t);
    if (!match([m.providerName, m.providerId, m.name, m.model, m.capabilities?.profile, preview].join(" "))) continue;
    if (preview) previews.set(m, preview);
    if (!providers.has(m.providerId)) providers.set(m.providerId, []);
    providers.get(m.providerId).push(m);
  }
  const models = providers.get(provider?.id) || [];
  const selected = editor.state.selected;
  const generators = editor.selectedTargets();
  return /* @__PURE__ */ import_react16.default.createElement(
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
    kind === "addVariable" && Object.entries(variableRole).map(([type, role]) => /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        key: role,
        kind: type,
        icon: "variable",
        label: t(role),
        disabled: locked || type === "enum" && !enumEntries(editor.catalog).length,
        onClick: action(() => ui.declare(type, null, null, id === "global"))
      }
    )),
    variable2 && [false, true].map((write) => /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        key: String(write),
        kind: variable2.kind,
        icon: write ? "edit" : "readVariable",
        label: accessLabel({ write, name: variable2.title }, t),
        disabled: locked,
        onClick: action(() => ui.access(id, write, menu.at, pin))
      }
    )),
    kind === "models" && /* @__PURE__ */ import_react16.default.createElement("label", { className: "mi-search" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react16.default.createElement(
      "input",
      {
        autoFocus: true,
        type: "search",
        placeholder: t("searchModels"),
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    )),
    kind === "models" && node && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, provider && /* @__PURE__ */ import_react16.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-menu-row mi-model-back",
        onClick: () => openProvider(null),
        title: t("allProviders"),
        "aria-label": t("allProviders")
      },
      /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "left", size: 15 }),
      /* @__PURE__ */ import_react16.default.createElement("span", null, provider.name)
    ), /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-model-list" }, !provider && [...providers].map(([id2, list]) => {
      const name = list[0].providerName || id2;
      return /* @__PURE__ */ import_react16.default.createElement(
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
        /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "plugin", size: 16 }),
        /* @__PURE__ */ import_react16.default.createElement("span", null, name),
        /* @__PURE__ */ import_react16.default.createElement("kbd", null, list.length),
        /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "right", size: 14 })
      );
    }), models.map((m) => /* @__PURE__ */ import_react16.default.createElement(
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
      /* @__PURE__ */ import_react16.default.createElement("em", null, m.providerName, m.name !== m.model ? " · " + m.model : ""),
      previews.has(m) && /* @__PURE__ */ import_react16.default.createElement("em", { className: "mi-cap-preview", title: previews.get(m) }, previews.get(m)),
      /* @__PURE__ */ import_react16.default.createElement("span", { className: "mi-model-inputs" }, TYPES.map((k) => m.inputs[k] && /* @__PURE__ */ import_react16.default.createElement("i", { key: k, "data-kind": k, title: t(k) })))
    )), !(provider ? models.length : providers.size) && /* @__PURE__ */ import_react16.default.createElement("small", null, t("nothing"))), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("refresh", "models", () => editor.refresh(true))),
    kind === "frame" && editor.getFrame(id) && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, item("subflow", "foldFlow", ui.fold, "Ctrl G", locked), item("edit", "editFrame", () => ui.dialog("editFrame", id), "F2", locked), item("play", "runFrame", () => ui.run(editor.targets(editor.contents(id).nodes), true), "Ctrl ↵", locked || !editor.targets(editor.contents(id).nodes).length), item("fit", "focus", () => ui.fit(true), "F"), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("copy", "copy", () => editor.copy(), "Ctrl C"), item("copy", "duplicate", ui.duplicate, "Ctrl D", locked), item("save", "saveSelection", ui.saveSelection, null, locked || !ui.canSaveSelection()), item("download", "exportSelection", () => ui.exportBoard(true)), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("trash", "removeFrame", () => editor.remove(), "Del", locked, true)),
    kind === "node" && boundary(node) && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, id !== ENTRY && item("options", "flowSettings", () => ui.rename(id), "F2", locked), node.role === "start" && item("play", "runStart", () => ui.run(editor.targets(), true), null, locked || !editor.targets().length), item("fit", "focus", () => ui.fit(true), "F")),
    kind === "node" && node && !boundary(node) && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, isCall(node) && item("subflow", "openFlow", () => ui.openFlow(node.flowId), null, locked), isAccess(node) && item("variable", "locateVariable", () => ui.locate(node.variableId), "F2", locked || !editor.variableOf(node)), isAccess(node) && !editor.variableOf(node) && editor.variables.filter((v) => canRead(v.node, node)).map((v) => /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        key: v.key,
        kind: node.kind,
        icon: "variable",
        label: v.node.title,
        disabled: locked,
        onClick: action(() => editor.bindReader(node.id, v.key))
      }
    )), item("subflow", "foldFlow", ui.fold, "Ctrl G", locked), item("frame", "addFrame", () => ui.comment(), "C", locked), item("save", "saveSelection", ui.saveSelection, null, locked || !ui.canSaveSelection()), item("download", "exportSelection", () => ui.exportBoard(true)), specFor(node)?.media && item("options", "order", () => ui.dialog("order", id), null, locked), generators.length > 0 && item("play", "runSelected", () => ui.run(generators), "Ctrl ↵", locked), generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), !isAccess(node) && item("edit", flowNode(node) ? "flowSettings" : "rename", () => ui.rename(id), "F2", locked), item("fit", "focus", () => ui.fit(true), "F"), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("copy", "copy", () => editor.copy(), "Ctrl C"), item("copy", "duplicate", ui.duplicate, "Ctrl D", locked), item("cut", "cut", ui.cut, "Ctrl X", locked), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("trash", "delete", () => editor.remove(), "Del", locked, true)),
    kind === "pin" && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, shortcut && /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        kind: pin.kind,
        icon: "variable",
        label: t("newTypedVariable").replace("{type}", t(shortcut)),
        disabled: locked,
        onClick: action(() => ui.declare(pin.kind, pin, null, true))
      }
    ), shortcut && editor.scope && /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        kind: pin.kind,
        icon: "variable",
        label: t("newTypedLocalVariable").replace("{type}", t(pin.kind)),
        disabled: locked,
        onClick: action(() => ui.declare(pin.kind, pin, null, false))
      }
    ), pin.kind !== EXEC && nodeGroups(editor, pin).find((g) => g.key === "variables")?.rows.map((row) => /* @__PURE__ */ import_react16.default.createElement(
      MenuRow,
      {
        key: row.variable,
        kind: row.kind,
        icon: row.icon,
        label: accessLabel(row, t),
        disabled: locked,
        onClick: action(() => ui.access(row.variable, row.write, null, pin))
      }
    )), generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), editor.edgesFor(pin).length > 0 && item("cut", "unlink", () => editor.unlink(pin), "Alt + " + t("click"), locked, true)),
    kind === "edge" && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, editor.graph.invalid.has(id) && /* @__PURE__ */ import_react16.default.createElement("small", { className: "mi-problem" }, t(editor.graph.invalid.get(id))), item("cut", "unlink", () => editor.remove([], id), "Del", locked, true)),
    kind === "more" && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, item("grid", "examples", () => ui.dialog("examples"), null, locked), ui.canSaveSelection() && item("save", "saveSelection", ui.saveSelection, null, locked), item("refresh", "models", () => editor.refresh(true), null, locked), item("save", "save", () => editor.save(), "Ctrl S"), item("download", "export", ui.exportBoard), (editor.state.frame || selected.length > 0) && item("download", "exportSelection", () => ui.exportBoard(true)), item("add", "appendBoard", () => ui.importBoard(true), null, locked), item("upload", "import", ui.importBoard, "Ctrl O", locked), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("arrange", "arrange", ui.arrange, null, locked), item("map", "map", ui.toggleMap), item("grid", ui.grid ? "hideGrid" : "showGrid", ui.toggleGrid, "G"), item("help", "shortcuts", () => ui.dialog("shortcuts"), "?"), item("document", "termsRead", () => ui.dialog("termsTitle")), /* @__PURE__ */ import_react16.default.createElement("hr", null), item("trash", "clear", () => ui.dialog("clear"), null, locked || !editor.hasContent, true))
  );
}
function InputOrder({ ui, node, model, incoming }) {
  const { t, editor } = ui;
  const counts = /* @__PURE__ */ new Map(), positions = /* @__PURE__ */ new Map();
  for (const edge of incoming) {
    const port = portOf(edge), n = counts.get(port) || 0;
    positions.set(edge, n);
    counts.set(port, n + 1);
  }
  const paired = model?.kind === "video" && modeFor(
    model,
    resolvedFields(node, editor.graph),
    counts.get("image"),
    counts.get("video"),
    counts.get("audio")
  ) === "first_last_frames";
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, incoming.length > 0 && /* @__PURE__ */ import_react16.default.createElement("h4", null, t("order")), incoming.map((e) => {
    const total = counts.get(portOf(e));
    const index2 = positions.get(e);
    const pair = e.kind === "image" && paired;
    const slot = pair && index2 < 2 ? t(index2 === 0 ? "capFirst" : "capLast") : model?.inputs?.[e.kind]?.slots?.[index2];
    const role = node.role === "compare" && e.kind === "image" ? index2 ? "B" : "A" : !MEDIA.includes(e.kind) ? portOf(e) === "text" ? t("prompt") : portOf(e).replace(/^option:/, "") : index2 + 1;
    const label = [role, slot, labelOf(editor.getNode(e.from), t)].filter(Boolean).join(" · ");
    return /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-ref-row" + (editor.graph.invalid.has(e.id) ? " is-broken" : ""), key: e.id, "data-kind": e.kind }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: e.kind }), /* @__PURE__ */ import_react16.default.createElement("span", { title: label }, label), total > 1 && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: editor.locked || index2 === 0, onClick: () => editor.reorder(e.id, -1) }), /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "right", label: t("later"), disabled: editor.locked || index2 === total - 1, onClick: () => editor.reorder(e.id, 1) })), /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "close", label: t("unlink"), disabled: editor.locked, onClick: () => editor.remove([], e.id) }));
  }));
}
function Settings({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const [draft, setDraft] = import_react16.default.useState({});
  const [bad, setBad] = import_react16.default.useState(false);
  const [query, setQuery] = import_react16.default.useState("");
  const fields = editor.graph.fields.get(node.id) || [];
  const filter = query.trim().toLowerCase();
  const visible = filter ? fields.filter((f) => [fieldLabel(f, ui), f.port, f.description].join(" ").toLowerCase().includes(filter)) : fields;
  const update = (patch) => {
    setBad(false);
    setDraft((current) => ({ ...current, ...patch }));
  };
  const candidate = { ...node, ...draft };
  const ignored = ignoredFields(candidate, fields);
  const incoming = editor.graph.incoming.get(node.id);
  const preset = presetOf(editor.catalog, node);
  return /* @__PURE__ */ import_react16.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (resolvedFields(candidate, editor.graph).bad) {
      setQuery("");
      setBad(true);
      return;
    }
    if (Object.keys(draft).length) editor.patch(node.id, draft);
    close();
  } }, /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, model ? model.providerName + " / " + model.model : t("modelMissing")), model?.capabilities && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, featureText(model, t)), /* @__PURE__ */ import_react16.default.createElement(LimitNotes, { model, t }), model && !!ignored.length && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-issue" }, t("ignoredFields"), " · ", ignored.join(", ")), fields.length >= 6 && /* @__PURE__ */ import_react16.default.createElement("label", { className: "mi-search mi-search-fields" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react16.default.createElement(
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
  ), /* @__PURE__ */ import_react16.default.createElement("small", null, visible.length, "/", fields.length)), /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-fields" }, !!filter && !visible.length && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t("nothing")), visible.map((field) => /* @__PURE__ */ import_react16.default.createElement(Field, { key: field.port, field, ui, node: candidate, setDraft: update }))), preset && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-recipe" }, preset.content), /* @__PURE__ */ import_react16.default.createElement("h4", null, t("input")), MEDIA.filter((k) => model?.inputs?.[k]).map((k) => {
    const port = model.inputs[k];
    return /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-support", key: k, "data-kind": k }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: k }), t(k), /* @__PURE__ */ import_react16.default.createElement("span", null, port.local ? t("upload") : t("urlOnly"), " · ", t(port.exact ? "required" : "limit"), " ", port.max));
  }), !MEDIA.some((k) => model?.inputs?.[k]) && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-support", "data-kind": "text" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "text" }), t("text")), /* @__PURE__ */ import_react16.default.createElement(InputOrder, { ui, node: candidate, model, incoming }), bad && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-problem" }, t("badOption")), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { label: t("defaults"), onClick: () => update({ options: {}, size: "", aspect: "", tier: "", quality: "", imageMode: "", negative: "" }) }, t("defaults")), /* @__PURE__ */ import_react16.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply"))));
}
function PromptEditor({ ui, node, close }) {
  const { editor, t } = ui;
  const preset = generating(node) && presetOf(editor.catalog, node);
  const linked = !!wireAt(editor.graph, node.id, "text");
  const locked = fixed(preset);
  const readOnly = locked || linked || editor.locked;
  const [draft, setDraft] = import_react16.default.useState(node.prompt);
  const text2 = locked ? preset.content : textAt(editor.graph, node.id, "text", draft);
  const formatted = preset && !locked && preset.content.replaceAll("{prompt}", () => text2);
  return /* @__PURE__ */ import_react16.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (!readOnly && draft !== node.prompt) editor.patch(node.id, { prompt: draft });
    close();
  } }, /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, labelOf(node, t), preset && " · " + preset.name), readOnly ? /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, (locked || linked) && /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t(locked ? "fixedPreset" : "linked")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-recipe" }, text2)) : /* @__PURE__ */ import_react16.default.createElement(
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
  ), formatted && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement("h4", null, t("fullPrompt")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-recipe" }, formatted)), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement("small", null, text2.length, !readOnly && " / " + MAX_PROMPT), /* @__PURE__ */ import_react16.default.createElement(Button, { label: t(readOnly ? "close" : "cancel"), onClick: close }, t(readOnly ? "close" : "cancel")), !readOnly && /* @__PURE__ */ import_react16.default.createElement(Button, { type: "submit", className: "mi-primary", icon: "check", label: t("apply") }, t("apply"))));
}
function Refine({ ui, node, close }) {
  const { editor, t } = ui;
  const [suggestion, setSuggestion] = import_react16.default.useState("");
  const [error2, setError] = import_react16.default.useState("");
  import_react16.default.useEffect(() => {
    const controller = new AbortController();
    const { kind, providerId, model, presetId, prompt } = node;
    editor.api.optimize({ kind, providerId, model, presetId, prompt }, controller.signal).then((result) => setSuggestion(result.suggestion)).catch((e) => {
      if (!controller.signal.aborted) setError(e.code || "aiFailed");
    });
    return () => controller.abort();
  }, []);
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t("aiHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-recipe" }, node.prompt), error2 ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-problem" }, t(error2)) : /* @__PURE__ */ import_react16.default.createElement(
    "textarea",
    {
      className: "mi-suggestion",
      maxLength: MAX_PROMPT,
      "aria-label": t("suggestion"),
      value: suggestion,
      onChange: (e) => setSuggestion(e.target.value),
      placeholder: "…"
    }
  ), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react16.default.createElement(
    Button,
    {
      className: "mi-primary",
      icon: "check",
      label: t("apply"),
      disabled: !suggestion.trim() || !!error2,
      onClick: () => {
        editor.patch(node.id, { prompt: suggestion });
        close();
      }
    },
    t("apply")
  )));
}
function Help({ t }) {
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-legend" }, KINDS.map((k) => /* @__PURE__ */ import_react16.default.createElement("span", { key: k, "data-kind": k }, /* @__PURE__ */ import_react16.default.createElement("i", null), t(k)))), /* @__PURE__ */ import_react16.default.createElement("p", null, t("linkHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t("execHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t("newVarHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-problem" }, t("redHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail" }, t("categoryHint")), /* @__PURE__ */ import_react16.default.createElement("p", { className: "mi-detail mi-use-hint" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "warning", size: 15 }), t("useHint")), /* @__PURE__ */ import_react16.default.createElement("div", { className: "mi-shortcuts" }, [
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
  ].map(([key, value]) => /* @__PURE__ */ import_react16.default.createElement("span", { key }, t(key), /* @__PURE__ */ import_react16.default.createElement("kbd", null, value)))));
}
function TextDialog({ ui, node, field, close }) {
  const { editor, t } = ui;
  const data = toolValue(editor.graph, node);
  const [draft, setDraft] = import_react16.default.useState(field ? data.values[field] : data.text);
  const readOnly = !field || editor.locked || !!wireAt(editor.graph, node.id, field);
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement(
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
  ), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "download", label: t("download"), onClick: () => downloadText(node, draft) }, ".txt"), /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "download", label: "Markdown", onClick: () => downloadText(node, draft, "md") }, ".md"), !readOnly && /* @__PURE__ */ import_react16.default.createElement(Button, { className: "mi-primary", label: t("apply"), onClick: () => {
    editor.patch(node.id, { params: { ...node.params, [field]: draft } });
    close();
  } }, t("apply"))));
}
function NegativeEditor({ ui, node, field, close }) {
  const { editor, t } = ui;
  const [draft, setDraft] = import_react16.default.useState(() => textAt(editor.graph, node.id, field.port, fieldValue(node, field)));
  const locked = editor.locked || !!wireAt(editor.graph, node.id, field.port);
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement(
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
  ), !locked && /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { className: "mi-primary", label: t("apply"), onClick: () => {
    editor.patch(node.id, fieldPatch(node, field, draft));
    close();
  } }, t("apply"))));
}
function Dialog({ ui, modal, close }) {
  const { t, editor } = ui;
  const { kind, id, confirm, items } = modal;
  const node = editor.getNode(id);
  const ref = import_react16.default.useRef(null);
  const [name, setName] = import_react16.default.useState(node?.title || "");
  import_react16.default.useLayoutEffect(() => {
    const original = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    if (kind === "rename" || kind === "editFrame") dialog.querySelector("input").select();
    return () => {
      dialog.close();
      original?.focus?.({ preventScroll: true });
    };
  }, []);
  return /* @__PURE__ */ import_react16.default.createElement(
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
    /* @__PURE__ */ import_react16.default.createElement("div", null, /* @__PURE__ */ import_react16.default.createElement("header", null, /* @__PURE__ */ import_react16.default.createElement("strong", null, t(kind === "ai" ? "aiTitle" : kind)), /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "close", label: t("close"), onClick: close })), kind === "flowSettings" && /* @__PURE__ */ import_react16.default.createElement(FlowSettings, { ui, id, close }), (kind === "variableSettings" || kind === "addVariable") && /* @__PURE__ */ import_react16.default.createElement(VariableSettings, { ui, id, close }), kind === "shortcuts" && /* @__PURE__ */ import_react16.default.createElement(Help, { t }), kind === "ai" && /* @__PURE__ */ import_react16.default.createElement(Refine, { ui, node, close }), kind === "negative" && /* @__PURE__ */ import_react16.default.createElement(NegativeEditor, { ui, node, field: modal.field, close }), kind === "openPrompt" && /* @__PURE__ */ import_react16.default.createElement(PromptEditor, { ui, node, close }), kind === "saveTemplate" && /* @__PURE__ */ import_react16.default.createElement(TemplateForm, { ui, modal, close }), kind === "examples" && /* @__PURE__ */ import_react16.default.createElement(RecipeList, { ui, close }), kind === "editFrame" && /* @__PURE__ */ import_react16.default.createElement(FrameForm, { ui, id, close, group: modal.group }), kind === "compare" && /* @__PURE__ */ import_react16.default.createElement(Wipe, { ui, node }), kind === "order" && /* @__PURE__ */ import_react16.default.createElement(InputOrder, { ui, node, incoming: editor.graph.incoming.get(id).filter((e) => MEDIA.includes(e.kind)) }), ["editText", "textResult"].includes(kind) && /* @__PURE__ */ import_react16.default.createElement(TextDialog, { ui, node, field: modal.field, close }), kind === "settings" && /* @__PURE__ */ import_react16.default.createElement(Settings, { ui, node, close }), kind === "modelFeatures" && node && /* @__PURE__ */ import_react16.default.createElement(ModelFeatures, { ui, node, close }), kind === "capLayout" && node && /* @__PURE__ */ import_react16.default.createElement(LayoutPrompt, { ui, node, close }), ["inpaint", "outpaint"].includes(kind) && node && /* @__PURE__ */ import_react16.default.createElement(RegionDialog, { ...{ ui, node, modal, close } }), kind === "rename" && /* @__PURE__ */ import_react16.default.createElement("form", { onSubmit: (e) => {
      e.preventDefault();
      if (editor.patch(id, { title: name.trim() })) close();
    } }, /* @__PURE__ */ import_react16.default.createElement("input", { value: name, maxLength: 120, "aria-label": t("rename"), placeholder: labelOf(node, t), onChange: (e) => setName(e.target.value) }), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply")))), kind === "resources" && /* @__PURE__ */ import_react16.default.createElement(ResourceLibrary, { ...{ ui, close } }), ["history", "preview"].includes(kind) && node && /* @__PURE__ */ import_react16.default.createElement(ResultDialog, { ...{ ui, node, kind, close } }), confirm && /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, /* @__PURE__ */ import_react16.default.createElement("p", null, t(modal.message)), modal.rows && /* @__PURE__ */ import_react16.default.createElement("ol", { className: "mi-batch-preview" }, modal.rows.map((s, i) => /* @__PURE__ */ import_react16.default.createElement("li", { key: i }, s.slice(0, 160)))), items && /* @__PURE__ */ import_react16.default.createElement("ol", null, [...new Set(items)].map((i) => {
      const count = items.filter((item) => item === i).length;
      const node2 = editor.getNode(i), call = editor.getNode(editor.owner(i));
      const flow = isCall(call) && editor.graph.flows.get(call.flowId);
      return /* @__PURE__ */ import_react16.default.createElement("li", { key: i }, flow && flow.title + " · ", labelOf(node2, t), " · ", node2.model || t("defaultAI"), count > 1 && " × " + count);
    })), /* @__PURE__ */ import_react16.default.createElement("footer", null, /* @__PURE__ */ import_react16.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), kind === "leaveProject" && /* @__PURE__ */ import_react16.default.createElement(Button, { icon: "download", label: t("export"), onClick: () => ui.exportBoard() }, t("export")), /* @__PURE__ */ import_react16.default.createElement(Button, { className: "mi-primary", label: t(kind), onClick: () => {
      close();
      confirm();
    } }, t(kind), items && " · " + items.length))))
  );
}

// src/assistant.jsx
var import_react17 = __toESM(require("react"), 1);
function WorkflowPreview({ editor, draft, t, onAccept, onDismiss, busy }) {
  const flows = editor.graph.flows;
  const targetFlow = flows.get(draft.scope);
  const nodes = new Map([...(targetFlow || editor.project).nodes, ...draft.nodes].map((n) => [n.id, n]));
  const destination = targetFlow?.title || t("mainCanvas");
  const label = (n) => flows.get(n?.flowId)?.title || n && labelOf(n, t);
  const link = (e) => {
    const source = nodes.get(e.from), target = nodes.get(e.to);
    if (e.kind === EXEC) return (e.from === ENTRY ? t("start") : label(source)) + (isControl(source) ? " · " + arrowName(e.out || EXEC, t) : "") + " → " + t("exec");
    const output2 = portFor(source, "out", e.out, flows);
    const input = portFor(target, "in", e.port, flows);
    return [label(source), output2?.name].filter(Boolean).join(" · ") + " → " + (input?.name || e.port);
  };
  return /* @__PURE__ */ import_react17.default.createElement("section", { className: "mi-plan", "aria-label": t("proposal") }, /* @__PURE__ */ import_react17.default.createElement("details", null, /* @__PURE__ */ import_react17.default.createElement("summary", { title: t("preview") }, destination, " · ", draft.title || t("proposal"), " · ", draft.nodes.length, " ", /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "grid", size: 13 }), " ", draft.edges.length + (draft.exec?.length || 0), " ", /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "link", size: 13 })), /* @__PURE__ */ import_react17.default.createElement("ol", null, draft.variables?.map((v) => /* @__PURE__ */ import_react17.default.createElement("li", { key: v.id }, t("variables"), " · ", v.title, " · ", t(v.kind))), draft.nodes.map((n) => /* @__PURE__ */ import_react17.default.createElement("li", { key: n.id }, /* @__PURE__ */ import_react17.default.createElement("strong", null, label(n)), n.model && " · " + n.model, n.prompt && /* @__PURE__ */ import_react17.default.createElement("p", null, n.prompt), n.params && /* @__PURE__ */ import_react17.default.createElement("p", null, (n.conditional === false ? [n.params.a] : Object.values(n.params)).filter(Boolean).join(" · ").slice(0, 240)), n.parts && /* @__PURE__ */ import_react17.default.createElement("p", null, n.parts.filter(Boolean).join(n.separator)), [...draft.edges, ...draft.exec || []].filter((e) => e.to === n.id).map((e) => /* @__PURE__ */ import_react17.default.createElement("small", { key: e.id }, link(e))))))), /* @__PURE__ */ import_react17.default.createElement("div", { className: "mi-plan-actions" }, /* @__PURE__ */ import_react17.default.createElement("button", { type: "button", disabled: busy, onClick: onDismiss }, t("dismissDraft")), /* @__PURE__ */ import_react17.default.createElement("button", { type: "button", className: "mi-plan-apply", onClick: onAccept, disabled: editor.locked || busy }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "add", size: 14 }), t("addDraft"))));
}
function Assistant({ editor, t, stage, hidden }) {
  const [open, show2] = import_react17.default.useState(false);
  const [thread, setThread] = import_react17.default.useState(null);
  const [input, setInput] = import_react17.default.useState(editor.chatInput || "");
  const [draft, setDraft] = import_react17.default.useState(null);
  const [confirm, askClear] = import_react17.default.useState(false);
  const [error2, fail2] = import_react17.default.useState("");
  const [sending, pending] = import_react17.default.useState("");
  const [busy, wait] = import_react17.default.useState(false);
  const [count, limit] = import_react17.default.useState(24);
  const scroll = import_react17.default.useRef(null);
  const seq = import_react17.default.useRef(0);
  const cancelled = import_react17.default.useRef(null);
  const api = editor.api;
  const progress = thread?.running;
  const running = !!(progress || sending);
  const refresh = import_react17.default.useCallback(async () => {
    const order = ++seq.current;
    try {
      const [state, review] = await Promise.all([api.chat(), api.draft()]);
      if (order !== seq.current) return;
      setThread(state);
      setDraft(review.draft);
    } catch (e) {
      if (order === seq.current) fail2(e.code || "requestFailed");
    }
  }, [api]);
  import_react17.default.useEffect(() => {
    if (!open) return;
    let live = true, timer;
    async function poll() {
      await refresh();
      if (live && running) timer = setTimeout(poll, 1100);
    }
    poll();
    return () => {
      live = false;
      ++seq.current;
      clearTimeout(timer);
    };
  }, [refresh, open, running]);
  const turns = thread?.turns || [];
  import_react17.default.useLayoutEffect(() => {
    const area = scroll.current;
    if (area) area.scrollTop = area.scrollHeight;
  }, [open, turns.length, progress?.text, draft?.id]);
  function type(value) {
    editor.chatInput = value;
    setInput(value);
  }
  async function send() {
    if (!thread || busy || running || !input.trim() || editor.locked) return;
    const turn = uid();
    const question = input.trim();
    fail2("");
    pending(turn);
    try {
      await editor.persistRun();
      if (cancelled.current === turn) return;
      const next = await api.ask({
        turn,
        question,
        thread: thread.id,
        count: turns.length,
        revision: editor.revision,
        scope: editor.scope,
        selected: [...editor.selectionIds()].slice(0, 60)
      });
      setThread(next);
      if (editor.chatInput === input) type("");
    } catch (e) {
      fail2(e.code || "requestFailed");
    } finally {
      pending("");
      await refresh();
    }
  }
  async function reset(body2) {
    if (body2.turn) cancelled.current = body2.turn;
    wait(true);
    fail2("");
    try {
      await api.resetChat(body2);
      askClear(false);
    } catch (e) {
      fail2(e.code || "requestFailed");
    } finally {
      wait(false);
      await refresh();
    }
  }
  async function resolve(apply2) {
    if (busy || !draft || running) return;
    wait(true);
    fail2("");
    try {
      if (apply2) {
        await editor.persistRun();
        const current = await api.draft();
        if (current.draft?.id !== draft.id || current.draft.revision !== editor.revision)
          return fail2("draftStale");
        if (!stage.current || !editor.addDraft(current.draft, stage.current.getBoundingClientRect())) return;
        await editor.persistRun();
        show2(false);
        stage.current?.focus({ preventScroll: true });
      }
      await api.consume(draft.id);
    } catch (e) {
      fail2(e.code || "requestFailed");
    } finally {
      wait(false);
      await refresh();
    }
  }
  const close = () => {
    show2(false);
    askClear(false);
    stage.current?.focus({ preventScroll: true });
  };
  if (hidden) return null;
  if (!open) return /* @__PURE__ */ import_react17.default.createElement(
    Button,
    {
      icon: "ai",
      className: "mi-toggle-input mi-float",
      label: t("assistant"),
      "aria-expanded": false,
      onClick: () => show2(true)
    },
    t("assistant"),
    (running || draft) && /* @__PURE__ */ import_react17.default.createElement("i", null)
  );
  return /* @__PURE__ */ import_react17.default.createElement("aside", { className: "mi-mini mi-float", "aria-label": t("assistant"), onKeyDown: (e) => {
    e.stopPropagation();
    if (e.key === "Escape" && !e.nativeEvent.isComposing) close();
  } }, /* @__PURE__ */ import_react17.default.createElement("header", { className: "mi-chat-title" }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "ai", size: 18 }), /* @__PURE__ */ import_react17.default.createElement("strong", null, t("assistant")), /* @__PURE__ */ import_react17.default.createElement(Button, { icon: "trash", label: t("clearChat"), onClick: () => askClear(true), disabled: !thread || busy || running || !turns.length && !draft }), /* @__PURE__ */ import_react17.default.createElement(Button, { icon: "minus", label: t("hideChat"), onClick: close })), /* @__PURE__ */ import_react17.default.createElement("p", { className: "mi-isolated" }, t("privateChat")), /* @__PURE__ */ import_react17.default.createElement("div", { className: "mi-chat-scroll", ref: scroll, "aria-live": "polite" }, !thread && !error2 && /* @__PURE__ */ import_react17.default.createElement("p", null, t("loading")), thread && !turns.length && !running && /* @__PURE__ */ import_react17.default.createElement("p", null, t("chatHint")), turns.length > count && /* @__PURE__ */ import_react17.default.createElement(Button, { label: t("earlier"), onClick: () => limit(count + 24) }, t("earlier")), turns.slice(-count).map((turn) => /* @__PURE__ */ import_react17.default.createElement("article", { key: turn.id }, /* @__PURE__ */ import_react17.default.createElement("p", { className: "mi-question" }, turn.question), /* @__PURE__ */ import_react17.default.createElement("small", null, turn.model, " · ", new Date(turn.time).toLocaleString()), /* @__PURE__ */ import_react17.default.createElement("p", { className: "mi-answer" }, turn.answer))), running && /* @__PURE__ */ import_react17.default.createElement("article", { role: "status" }, /* @__PURE__ */ import_react17.default.createElement("p", { className: "mi-question" }, progress?.question || input), /* @__PURE__ */ import_react17.default.createElement("small", null, t("processing"), " ", progress?.tools.at(-1)), /* @__PURE__ */ import_react17.default.createElement("p", { className: "mi-answer" }, progress?.text))), error2 && /* @__PURE__ */ import_react17.default.createElement("div", { role: "alert", className: "mi-chat-note mi-problem" }, t(error2), /* @__PURE__ */ import_react17.default.createElement(Button, { icon: "refresh", size: 14, label: t("retry"), onClick: () => {
    fail2("");
    refresh();
  } })), confirm && /* @__PURE__ */ import_react17.default.createElement("div", { className: "mi-chat-note" }, /* @__PURE__ */ import_react17.default.createElement("span", null, t("clearChatHint")), /* @__PURE__ */ import_react17.default.createElement(Button, { disabled: busy, label: t("cancel"), onClick: () => askClear(false) }, t("cancel")), /* @__PURE__ */ import_react17.default.createElement(Button, { disabled: busy || running, className: "mi-stop", label: t("delete"), onClick: () => reset({ thread: thread.id }) }, t("delete"))), draft && /* @__PURE__ */ import_react17.default.createElement(
    WorkflowPreview,
    {
      key: draft.id,
      ...{ editor, draft, t },
      busy: running || busy || confirm,
      onAccept: () => resolve(true),
      onDismiss: () => resolve(false)
    }
  ), /* @__PURE__ */ import_react17.default.createElement("div", { className: "mi-chat-input" }, /* @__PURE__ */ import_react17.default.createElement(
    "textarea",
    {
      value: input,
      onChange: (e) => type(e.target.value),
      maxLength: 8e3,
      disabled: busy || running || confirm,
      autoFocus: true,
      rows: 2,
      placeholder: t("chatHint"),
      "aria-label": t("assistant"),
      onKeyDown: (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          send();
        }
      }
    }
  ), running ? /* @__PURE__ */ import_react17.default.createElement(Button, { label: t("stop"), disabled: busy, icon: "stop", className: "mi-stop", onClick: () => reset({ turn: progress?.id || sending }) }) : /* @__PURE__ */ import_react17.default.createElement(Button, { label: t("sendChat"), icon: "right", className: "mi-primary", disabled: !thread || busy || confirm || !input.trim() || editor.locked, onClick: send })));
}

// src/agreement.jsx
var import_react18 = __toESM(require("react"), 1);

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
  return /* @__PURE__ */ import_react18.default.createElement("div", { className: "mi-gate" }, /* @__PURE__ */ import_react18.default.createElement("div", { className: "mi-ghost", "aria-hidden": "true" }, /* @__PURE__ */ import_react18.default.createElement(WelcomeArt, null)), /* @__PURE__ */ import_react18.default.createElement("div", { className: "mi-gate-message" }, /* @__PURE__ */ import_react18.default.createElement(Icon, { name: code === "loading" || agreement ? "canvas" : "plugin", size: 35 }), /* @__PURE__ */ import_react18.default.createElement("strong", null, t(code)), ["missing", "upgrade", "noModels"].includes(code) && /* @__PURE__ */ import_react18.default.createElement("p", null, t("missingHint")), code !== "loading" && /* @__PURE__ */ import_react18.default.createElement(Button, { icon: agreement ? "document" : "refresh", label, onClick: retry }, label)));
}
function useReadingTime(enabled) {
  const [seconds, setSeconds] = import_react18.default.useState(enabled ? READING_SECONDS : 0);
  import_react18.default.useEffect(() => {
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
  const ref = import_react18.default.useRef(null);
  const busy = import_react18.default.useRef(false);
  const [checked, setChecked] = import_react18.default.useState(false);
  const [saving, setSaving] = import_react18.default.useState(false);
  const [error2, setError] = import_react18.default.useState("");
  const seconds = useReadingTime(!!accept);
  const ready = !seconds && checked && !saving;
  const retry = error2 === "termsExpired" || error2 === "termsMismatch";
  const heading = import_react18.default.useId();
  import_react18.default.useLayoutEffect(() => {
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
  return /* @__PURE__ */ import_react18.default.createElement(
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
    /* @__PURE__ */ import_react18.default.createElement("header", null, /* @__PURE__ */ import_react18.default.createElement("h2", { id: heading }, t("termsTitle")), !accept && /* @__PURE__ */ import_react18.default.createElement(Button, { icon: "close", label: t("close"), onClick: close })),
    /* @__PURE__ */ import_react18.default.createElement("article", { tabIndex: 0, "aria-label": t("termsTitle") }, /* @__PURE__ */ import_react18.default.createElement("p", { className: "mi-terms-intro" }, t("termsIntro")), clauses.map(([title, key, detail, example], i) => /* @__PURE__ */ import_react18.default.createElement("section", { key: title }, /* @__PURE__ */ import_react18.default.createElement("h3", null, i + 1, ". ", t(title)), /* @__PURE__ */ import_react18.default.createElement("p", null, /* @__PURE__ */ import_react18.default.createElement("strong", null, t(key)), " ", t(detail)), example && /* @__PURE__ */ import_react18.default.createElement("p", { className: "mi-terms-example" }, t(example)))), /* @__PURE__ */ import_react18.default.createElement("p", { className: "mi-terms-contact" }, t("termsQuestions"), " ", /* @__PURE__ */ import_react18.default.createElement("a", { href: questionsUrl, target: "_blank", rel: "noopener noreferrer" }, "GitHub ↗"))),
    /* @__PURE__ */ import_react18.default.createElement("footer", null, error2 && /* @__PURE__ */ import_react18.default.createElement("p", { role: "alert" }, t(error2)), accept && /* @__PURE__ */ import_react18.default.createElement("label", { className: "mi-terms-check" }, /* @__PURE__ */ import_react18.default.createElement("input", { type: "checkbox", checked, disabled: saving, onChange: (e) => setChecked(e.target.checked) }), /* @__PURE__ */ import_react18.default.createElement("span", null, t("termsCheck"))), /* @__PURE__ */ import_react18.default.createElement("div", null, accept ? /* @__PURE__ */ import_react18.default.createElement(import_react18.default.Fragment, null, /* @__PURE__ */ import_react18.default.createElement(Button, { className: "mi-terms-decline", label: t("termsDecline"), disabled: saving, onClick: close }, t("termsDecline")), retry ? /* @__PURE__ */ import_react18.default.createElement(Button, { className: "mi-primary", label: t("termsRead"), onClick: reload }, t("termsRead")) : /* @__PURE__ */ import_react18.default.createElement(Button, { className: "mi-primary mi-terms-accept", disabled: !ready, label: t("termsAccept"), onClick: confirm }, t("termsAccept"), seconds > 0 && /* @__PURE__ */ import_react18.default.createElement("span", { role: "timer" }, seconds, "s"), saving && "…")) : /* @__PURE__ */ import_react18.default.createElement(Button, { className: "mi-primary", label: t("close"), onClick: close }, t("close"))))
  );
}
function AgreementGate({ api, dark, t, children }) {
  const [state, set] = import_react18.default.useState({ code: "loading" });
  const [attempt, recheck] = import_react18.default.useReducer((n) => n + 1, 0);
  const language = t("language");
  const retry = () => {
    set({ code: "loading" });
    recheck();
  };
  import_react18.default.useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.agreement(signal).then((value) => {
      if (signal.aborted) return;
      if (value.version !== TERMS_VERSION || !LANGUAGES.includes(language)) set({ code: "termsMismatch" });
      else if (value.accepted === true) set({ accepted: true });
      else if (value.ticket) set({ code: "termsRequired", ticket: value.ticket });
      else set({ code: "requestFailed" });
    }).catch((error2) => {
      if (signal.aborted) return;
      const known = ["missing", "upgrade", "noModels", "forbidden"];
      set({ code: known.includes(error2.code) ? error2.code : "requestFailed" });
    });
    return () => controller.abort();
  }, [api, attempt]);
  import_react18.default.useEffect(() => {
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
  return /* @__PURE__ */ import_react18.default.createElement("section", { className: "mi-root mi-locked", "data-mi-reading": reading || void 0, "data-theme": dark ? "dark" : "light", "aria-label": t("tab") }, /* @__PURE__ */ import_react18.default.createElement(Gate, { code: state.code, retry, t }), state.ticket && /* @__PURE__ */ import_react18.default.createElement(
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
var import_react19 = __toESM(require("react"), 1);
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
  const gesture = import_react19.default.useRef(null);
  const space = import_react19.default.useRef(false);
  const last = import_react19.default.useRef(null);
  const noMenu = import_react19.default.useRef(0);
  const [box, setBox] = import_react19.default.useState(null);
  const [moving, setMoving] = import_react19.default.useState(null);
  const [link, setLink] = import_react19.default.useState(null);
  const [panning, setPanning] = import_react19.default.useState(false);
  const [drop, setDrop] = import_react19.default.useState(false);
  const current = import_react19.default.useRef(null);
  current.current = { ui, menu, modal, expanded };
  const stagePoint = (e) => relative(e, stage.current);
  const point = (e) => world(stagePoint(e), editor.board.view);
  const stopPan = () => {
    const g = gesture.current;
    if (g?.autoFrame != null) {
      cancelAnimationFrame(g.autoFrame);
      g.autoFrame = null;
    }
  };
  const cancel = () => {
    stopPan();
    gesture.current = null;
    setMoving(null);
    setBox(null);
    setLink(null);
    setPanning(false);
  };
  const startLink = (pin) => {
    if (pin.kind !== EXEC && pin.side === "in" && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port, editor.graph)) {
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
  import_react19.default.useEffect(() => {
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
      stopPan();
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
    else if (mod && key === "s") fn = () => editor.templateMeta ? ui.saveTemplate() : editor.save();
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
  function translate(g, dx, dy) {
    const z = editor.board.view.z;
    if (g.resize) editor.dragFrame(g.id, dx / z, dy / z, g.group, null, true);
    else if (g.members) editor.moveSelection(dx / z, dy / z, g.group, g.members);
    else editor.move(g.ids, dx / z, dy / z, g.group);
  }
  function followEdge(g, now) {
    g.velocity = edgeVelocity(now, visibleArea(stage.current));
    if (!g.velocity.x && !g.velocity.y) return stopPan();
    if (g.autoFrame != null) return;
    let lastTime = performance.now();
    const tick = (time) => {
      g.autoFrame = null;
      if (gesture.current !== g || !stage.current || editor.locked || current.current.modal || current.current.menu) return;
      const elapsed = Math.max(0, Math.min(time - lastTime, 40)) / 1e3;
      lastTime = time;
      const dx = g.velocity.x * elapsed, dy = g.velocity.y * elapsed;
      if (dx || dy) {
        const view = editor.board.view;
        translate(g, dx, dy);
        editor.view({ ...view, x: view.x - dx, y: view.y - dy });
      }
      g.autoFrame = requestAnimationFrame(tick);
    };
    g.autoFrame = requestAnimationFrame(tick);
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
    if (g.type === "move" || g.type === "frame") {
      if (g.ids) setMoving(g.ids);
      translate(g, now.x - g.previous.x, now.y - g.previous.y);
      g.previous = now;
      followEdge(g, now);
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
    stopPan();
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
      if (g.pin.kind === EXEC) return editor.link(g.pin, { id, side: g.pin.side === "in" ? "out" : "in", kind: EXEC, port: EXEC });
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
    if (pin && (editor.edgesFor(pin).length || !e.target.closest("[aria-disabled=true]") && pin.kind !== EXEC)) return ui.openMenu("pin", e, id, pin);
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
      onLostPointerCapture: (e) => {
        if (gesture.current?.pointer === e.pointerId) cancel();
      },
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
        else ui.openMenu("access", e, item.id, pin, pin ? null : { x: p.x - 107, y: p.y - 20 });
      }
    }
  };
}

// src/workspace.jsx
var Wire = import_react20.default.memo(function Wire2({ id, kind, style, label, error: error2, x, y, path, point }) {
  return /* @__PURE__ */ import_react20.default.createElement("g", { "data-kind": kind, "data-wire": id, className: style }, /* @__PURE__ */ import_react20.default.createElement("title", null, label), /* @__PURE__ */ import_react20.default.createElement("path", { className: "mi-wire-hit", d: path }), /* @__PURE__ */ import_react20.default.createElement("path", { className: "mi-wire-main", d: path }), point && /* @__PURE__ */ import_react20.default.createElement("g", { transform: "translate(" + x + " " + y + ")", className: "mi-wire-point" }, /* @__PURE__ */ import_react20.default.createElement("circle", { r: "9" }), /* @__PURE__ */ import_react20.default.createElement("path", { d: error2 ? "M0 -4V1M0 4V4.1" : "M-2 -3L2 0L-2 3" })));
});
var CanvasCard = import_react20.default.memo(Card, (prev, next) => !!next.drag && prev.drag === next.drag && prev.node === next.node && prev.selected === next.selected && prev.number === next.number);
function Edges({ ui, clip }) {
  const { editor, t } = ui;
  const link = ui.link || ui.draftWire;
  const { wire } = editor.state;
  const board = editor.board;
  const { nodes, invalid } = editor.graph;
  const route = wireRouter(editor.visibleNodes, editor.graph, clip);
  const pin = link?.pin;
  const origin = pin && nodes.has(pin.id) && socketPoint(nodes.get(pin.id), pin.side, pin.port, editor.graph);
  return /* @__PURE__ */ import_react20.default.createElement("svg", { className: "mi-wires", width: "1", height: "1", overflow: "visible" }, [...board.edges, ...editor.graph.exec].map((e) => {
    const a = socketPoint(nodes.get(e.from), "out", e.out || e.kind, editor.graph);
    const b = socketPoint(nodes.get(e.to), "in", portOf(e), editor.graph);
    const lane = route(a, b);
    const point = pointInView(clip, lane);
    if (!lane.path && !point) return null;
    const error2 = invalid.get(e.id);
    const style = "mi-wire" + (editor.graph.inactive.has(e.id) ? " is-inactive" : "") + (error2 ? " is-broken" : "") + (wire === e.id ? " is-selected" : "");
    return /* @__PURE__ */ import_react20.default.createElement(
      Wire,
      {
        key: e.id,
        id: e.id,
        kind: e.kind,
        style,
        label: t(error2 || e.kind),
        error: !!error2,
        point,
        ...lane
      }
    );
  }), origin && /* @__PURE__ */ import_react20.default.createElement(
    "path",
    {
      className: "mi-wire-draft",
      "data-kind": pin.kind,
      d: pin.side === "out" ? curve(origin, link.point, clip) : curve(link.point, origin, clip)
    }
  ));
}
function MiniMap({ ui, size }) {
  const { editor, t } = ui;
  const { view } = editor.board, nodes = editor.visibleNodes;
  const scene = bounds(editor.objects, editor.graph);
  const viewport2 = { x: -view.x / view.z, y: -view.y / view.z, width: size.width / view.z, height: size.height / view.z };
  const x = Math.min(scene.x, viewport2.x), y = Math.min(scene.y, viewport2.y);
  const width = Math.max(scene.x + scene.width, viewport2.x + viewport2.width) - x;
  const height = Math.max(scene.y + scene.height, viewport2.y + viewport2.height) - y;
  const s = Math.min(136 / width, 80 / height);
  const left = x + width / 2 - 76 / s, top = y + height / 2 - 48 / s;
  const drag = import_react20.default.useRef(null);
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
  return /* @__PURE__ */ import_react20.default.createElement(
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
    editor.board.frames?.map((f) => /* @__PURE__ */ import_react20.default.createElement(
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
    nodes.map((node) => /* @__PURE__ */ import_react20.default.createElement(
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
    /* @__PURE__ */ import_react20.default.createElement(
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
  const runKey = generators.includes(startOf(editor.board)?.id) ? "runStart" : editor.state.frame ? "runFrame" : generators.some((id) => selected.includes(editor.owner(id))) ? "runSelected" : "runAll";
  return /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-toolbar", role: "toolbar", "aria-label": t("toolbar") }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-group" }, editor.templateMeta ? /* @__PURE__ */ import_react20.default.createElement(Brand, { dark: ui.dark }) : /* @__PURE__ */ import_react20.default.createElement(Button, { className: "mi-project-switch", label: t("projects"), icon: "folder", onClick: ui.showProjects, disabled: editor.locked }, /* @__PURE__ */ import_react20.default.createElement("span", { title: ui.projectInfo.dir }, ui.projectInfo.title), /* @__PURE__ */ import_react20.default.createElement(Icon, { name: "down", size: 13 })), !editor.templateMeta && /* @__PURE__ */ import_react20.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-save " + saving,
      title: t(saving || "save"),
      onClick: () => saving === "conflict" ? ui.dialog("reload", null, { message: "conflict", confirm: () => editor.reload() }) : editor.save()
    },
    /* @__PURE__ */ import_react20.default.createElement("i", null),
    t(saving || "save")
  ), !editor.templateMeta && /* @__PURE__ */ import_react20.default.createElement(
    Button,
    {
      label: t("resources"),
      className: "mi-show-resources",
      icon: "assets",
      onClick: () => ui.dialog("resources")
    }
  ), /* @__PURE__ */ import_react20.default.createElement(
    Button,
    {
      icon: "grid",
      className: "mi-template-library",
      label: t("examples"),
      disabled: editor.locked,
      onClick: () => ui.dialog("examples")
    }
  )), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-group mi-edit-tools" }, /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "select", label: t("select") + " (V)", "aria-pressed": tool === "select", onClick: () => setTool("select") }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "hand", label: t("pan") + " (H)", "aria-pressed": tool === "pan", onClick: () => setTool("pan") }), /* @__PURE__ */ import_react20.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "undo", label: t("undo") + " (Ctrl Z)", disabled: !editor.past.length || editor.locked, onClick: () => editor.history() }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "redo", label: t("redo") + " (Ctrl Y)", disabled: !editor.future.length || editor.locked, onClick: () => editor.history(true) }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "arrange", className: "mi-wide", label: t("arrange"), disabled: !editor.hasContent || editor.locked, onClick: ui.arrange })), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-group mi-actions" }, progress ? /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "stop", className: "mi-stop", size: 13, label: t("stop"), disabled: progress.stopping, onClick: () => editor.stop() }, t(progress.stopping ? "stopping" : "stop"), " ", progress.total > 0 && progress.complete + "/" + progress.total) : /* @__PURE__ */ import_react20.default.createElement(
    Button,
    {
      className: "mi-primary",
      icon: "play",
      size: 13,
      label: t(runKey),
      disabled: !generators.length,
      onClick: () => ui.run(generators, !!editor.state.frame)
    },
    /* @__PURE__ */ import_react20.default.createElement("span", null, t(runKey))
  ), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: expanded ? "shrink" : "expand", label: t(expanded ? "shrink" : "expand"), onClick: ui.toggleExpand }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "more", label: t("more"), onClick: (e) => ui.openMenu("more", e.currentTarget) })));
}
function Palette({ ui }) {
  const { editor, t } = ui;
  return /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-palette mi-float" }, /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "add", className: "mi-add", size: 20, label: t("add"), disabled: editor.locked, onClick: (e) => ui.openMenu("add", e.currentTarget) }), /* @__PURE__ */ import_react20.default.createElement("hr", null), TYPES.map((k) => /* @__PURE__ */ import_react20.default.createElement(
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
  )), /* @__PURE__ */ import_react20.default.createElement("hr", null), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "frame", size: 18, label: t("addFrame") + " (C)", disabled: editor.locked, onClick: () => ui.comment() }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "upload", size: 17, label: t("upload"), disabled: editor.locked, onClick: () => ui.pickFile({}) }));
}
var GRID_KEY = "dsh-mo-infcanvas.grid";
function Workspace({ editor: base, ...props }) {
  const [draft, setDraft] = import_react20.default.useState(base.templateDraft);
  function edit(board, item) {
    const api = { ...base.api, save: async (_, revision) => ({ revision: revision + 1 }) };
    const editor = new Editor(base.workflow + ":template:" + item.id, api);
    editor.templateMeta = item;
    editor.saved = board;
    editor.ready = true;
    editor.set({ board, catalog: base.catalog, gate: "" });
    base.templateDraft = editor;
    setDraft(editor);
  }
  function exit(saved) {
    if (draft?.task) return;
    base.templateDraft = void 0;
    setDraft(void 0);
    if (saved) base.notify("templateSaved");
  }
  return /* @__PURE__ */ import_react20.default.createElement(WorkspaceStage, { ...props, key: draft ? "template" : "project", editor: draft || base, edit, exit });
}
function WorkspaceStage({ editor, t, dark, projectInfo, showProjects, edit, exit }) {
  const state = import_react20.default.useSyncExternalStore(editor.subscribe, editor.snapshot);
  const { selected, gate: gate2, toast } = state;
  const board = editor.board;
  const dragItem = import_react20.default.useRef(null);
  const [libraryChoice, setLibrary] = import_react20.default.useState(() => {
    try {
      const v = localStorage.getItem("mi-library");
      return v === null ? null : v === "open";
    } catch {
      return null;
    }
  });
  const { nodes, view } = board;
  const root = import_react20.default.useRef(null), stage = import_react20.default.useRef(null);
  const [size, setSize] = import_react20.default.useState({ width: 900, height: 560 });
  const library = libraryChoice ?? (size.width >= 1060 && size.height >= 525);
  const [modal, setModal] = import_react20.default.useState(null);
  const [editingFrame, editFrame] = import_react20.default.useState(null);
  const [menu, setMenu] = import_react20.default.useState(null);
  const [tool, setTool] = import_react20.default.useState("select");
  const [expanded, setExpanded] = import_react20.default.useState(false);
  const [map, setMap] = import_react20.default.useState(true);
  const [grid, setGrid] = import_react20.default.useState(() => {
    try {
      return localStorage.getItem(GRID_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const appendFile = import_react20.default.useRef(false);
  const pick = import_react20.default.useRef(null), files = import_react20.default.useRef(null), workflow = import_react20.default.useRef(null);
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
      if (editor.scope) editor.change({ ...board, nodes: board.nodes.filter(boundary), edges: [], exec: [], frames: [] });
      else editor.change({ ...emptyBoard(), flows: editor.project.flows, variables: board.variables });
      editor.select([]);
    } };
    setModal({ kind, id, ...extra });
  };
  const createSpot = () => {
    const at = world(center(usable()), editor.board.view);
    return { x: at.x - WIDTH / 2, y: at.y - 140 };
  };
  const generators = import_react20.default.useMemo(() => {
    if (state.frame) return editor.targets(editor.selection().nodes);
    const scoped = selected.some((id) => {
      const n = editor.getNode(id);
      return executes(n) || isCall(n) || (isSetter(n) || isControl(n)) && editor.graph.plan?.programs.get(startOf(board)?.id)?.includes(id) || n?.role === "branch" || !isAccess(n) && editor.graph.pending.has(id);
    });
    return scoped ? editor.selectedTargets() : editor.targets();
  }, [editor.graph, board.frames, state.frame, selected]);
  const ui = {
    t,
    dark,
    projectInfo,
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
    async showProjects() {
      if (await showProjects() === false) dialog("leaveProject", null, {
        message: "discardUnsaved",
        confirm: () => showProjects(true)
      });
    },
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
    callFlow(id, at = createSpot(), pin) {
      if (pin?.side === "in") at = { ...at, x: at.x + WIDTH - widthOf({ kind: "flow", role: "call" }) };
      ui.reveal(editor.addCall(id, at, pin));
    },
    rename(id) {
      const node = editor.getNode(id);
      if (!node || id === ENTRY) return;
      if (flowNode(node)) return dialog("flowSettings", node.flowId || editor.scope);
      if (isAccess(node)) return ui.locate(node.variableId);
      dialog("rename", id);
    },
    locate(key) {
      if (!editor.variable(key)) return editor.notify("missingVariable", { error: true });
      setLibrary(true);
      requestAnimationFrame(() => {
        const row = [...root.current?.querySelectorAll("[data-variable]") || []].find((el) => el.dataset.variable === key);
        row?.scrollIntoView({ block: "nearest", inline: "nearest" });
        row?.querySelector("button")?.focus({ preventScroll: true });
      });
    },
    atPin(pin, offset) {
      const node = editor.getNode(pin.id);
      const p = socketPoint(node, pin.side, pin.port, editor.graph);
      return { x: p.x + (pin.side === "in" ? -WIDTH - 82 : 82), y: p.y - offset };
    },
    declare(kind, pin, at, global = false, initial) {
      const field = pin?.side === "in" && editor.graph.fields.get(pin.id)?.find((f) => f.port === pin.port);
      const title = initial?.title || (field ? fieldLabel(field, ui) : t(variableRole[kind]));
      if (pin) {
        at = at || ui.atPin(pin, 20);
        if (pin.side === "in") at = { ...at, x: at.x + WIDTH - 214 };
      }
      const result = editor.declare(kind, title, pin, at, global, initial);
      if (result) {
        if (result.read) ui.reveal(result.read);
        ui.locate(result.key);
      }
      return result;
    },
    access(key, write, at, pin) {
      if (pin && !write && (pin.side === "out" || pin.kind === EXEC)) pin = null;
      if (!at) {
        if (pin) at = ui.atPin(pin, 20);
        else {
          at = createSpot();
          at.x += (WIDTH - (write ? 268 : 214)) / 2;
          at.y += 120;
        }
      }
      if (pin?.side === "in") at = { ...at, x: at.x + WIDTH - (write ? 268 : 214) };
      ui.reveal(editor.addAccess(key, at, pin, write));
    },
    openMenu(kind, anchor, id, pin, at) {
      const r = root.current.getBoundingClientRect();
      const a = anchor.getBoundingClientRect?.();
      const x = a ? a.left : anchor.clientX;
      const y = a ? a.bottom + 5 : anchor.clientY;
      if (id && kind === "frame") editor.selectFrame(id);
      if (id && kind === "node" && !selected.includes(id)) editor.select([id]);
      setMenu({ kind, id, pin, x: x - r.left, y: y - r.top, at: at || (kind === "access" ? null : createSpot()) });
    },
    addAt(local, pin) {
      const r = root.current.getBoundingClientRect();
      const s = rect();
      const point = world(local, editor.board.view);
      const at = { ...point, x: point.x - (pin?.side === "in" ? WIDTH : 0) };
      setMenu({ kind: "add", x: s.left - r.left + local.x, y: s.top - r.top + local.y, at, pin, draftWire: pin && { pin, point } });
    },
    create(kind, role, at = createSpot(), pin, values) {
      const width = widthOf({ kind, role });
      if (width !== WIDTH) {
        if (pin?.side === "in") at = { ...at, x: at.x + WIDTH - width };
        else if (!pin) at = { ...at, x: at.x + (WIDTH - width) / 2 };
      }
      const created = editor.add(kind, role, at, pin, values);
      if (created) {
        setTool("select");
        focus();
      }
      return created;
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
    canSaveSelection() {
      if (!state.selected.length && !state.selectedFrames.length) return false;
      const ids = editor.selectionIds();
      return board.nodes.some((n) => ids.has(n.id) && !boundary(n));
    },
    saveSelection() {
      if (editor.locked || !ui.canSaveSelection()) return;
      try {
        dialog("saveTemplate", null, { archive: editor.templateSelection() });
      } catch (error2) {
        editor.notify(error2.code || "badGraph", { error: true });
      }
    },
    saveTemplate() {
      if (!editor.templateMeta || editor.locked) return;
      if (!editor.project.nodes.length) return editor.notify("selectNodes", { error: true });
      dialog("saveTemplate", null, { archive: editor.project, editing: editor.templateMeta });
    },
    editTemplate(archive, item) {
      edit(fitTemplate(archive, usable(), editor.catalog), item);
    },
    exitTemplate: exit,
    insertTemplate(archive, title) {
      if (!editor.insertTemplate(archive, title, usable())) return false;
      setTool("select");
      return true;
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
      const prepared = editor.prepare(ids);
      if (!prepared?.steps.length) {
        if (editor.state.error) ui.fit(true);
        return;
      }
      const { order } = prepared;
      const paid = order.filter((id) => executes(editor.getNode(id)) && specFor(editor.getNode(id))?.run !== "local");
      if (paid.length && (group || order.length > 1 || editor.owner(paid[0]) !== paid[0] || !ids.includes(paid[0]) || editor.getNode(paid[0])?.role === "writeText"))
        dialog("run", null, { message: prepared.uncertain ? "runMaximum" : "runCount", items: paid, confirm: () => editor.run(ids) });
      else editor.run(ids, void 0, prepared);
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
      } catch (error2) {
        return editor.notify(error2.code || "badGraph", { error: true });
      }
      const blob = new Blob([JSON.stringify(board2)], { type: "application/json" });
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
  Object.assign(ui, { link: gestures.link, draftWire: menu?.draftWire, keyboardLink: gestures.keyboardLink });
  const interacting = import_react20.default.useRef(false);
  interacting.current = !!(editingFrame || modal || menu || gestures.link || gestures.moving);
  import_react20.default.useEffect(() => {
    if (gate2) {
      setExpanded(false);
      setMenu(null);
      setModal(null);
    }
  }, [gate2]);
  import_react20.default.useLayoutEffect(() => {
    if (!stage.current) return;
    const resize = () => setSize({ width: rect().width, height: rect().height });
    const observer = new ResizeObserver(resize);
    observer.observe(stage.current);
    resize();
    focus();
    return () => observer.disconnect();
  }, [editor, expanded, !!gate2]);
  import_react20.default.useEffect(() => {
    editor.refresh(false, true);
    const refresh = () => {
      if (editor.state.progress) editor.refreshAfterRun = true;
      else if (!document.hidden && !interacting.current) editor.refresh();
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
  import_react20.default.useEffect(() => {
    if (!menu) return;
    function close(e) {
      if (!root.current?.querySelector(".mi-menu")?.contains(e.target)) setMenu(null);
    }
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu]);
  const { box, moving, link, panning, drop } = gestures;
  const { left, right, top, bottom } = viewportCells(view, size);
  const large = nodes.length > 100 || board.edges.length > 240;
  const clip = import_react20.default.useMemo(() => large ? { left, right, top, bottom } : null, [large, left, right, top, bottom]);
  const playing = import_react20.default.useRef(/* @__PURE__ */ new Set());
  const playback = (e) => {
    const id = e.target.closest(".mi-node")?.dataset.id;
    if (id) e.type === "play" ? playing.current.add(id) : playing.current.delete(id);
  };
  const cards = import_react20.default.useMemo(() => {
    const focused = document.activeElement?.closest(".mi-node")?.dataset.id;
    const marked = new Set(selected), held = new Set(moving);
    return editor.visibleNodes.map((node, i) => {
      if (!cardInView(clip, node, editor.graph) && !held.has(node.id) && node.id !== focused && !playing.current.has(node.id)) return null;
      return /* @__PURE__ */ import_react20.default.createElement(
        CanvasCard,
        {
          key: node.id,
          drag: moving,
          ui,
          node,
          selected: marked.has(node.id),
          moving: held.has(node.id),
          number: board.entry ? i : i + 1
        }
      );
    });
  }, [editor.graph, state.progress, state.error, selected, moving, link?.pin, state.libraryVersion, ui.language, gate2, clip]);
  const frames = import_react20.default.useMemo(
    () => [...board.frames || []].sort((a, b) => b.width * b.height - a.width * a.height).map((f) => /* @__PURE__ */ import_react20.default.createElement(Frame, { key: f.id, ui, frame: f, selected: state.selectedFrames.includes(f.id) })),
    [editor.graph, board.frames, state.selectedFrames, state.progress, gate2, ui.language, editingFrame]
  );
  const wires = import_react20.default.useMemo(() => /* @__PURE__ */ import_react20.default.createElement(Edges, { ui, clip }), [clip, editor.graph, state.wire, link, menu?.draftWire, ui.language]);
  const reading = modal?.kind === "termsTitle";
  const body2 = /* @__PURE__ */ import_react20.default.createElement(
    "section",
    {
      className: "mi-root" + (expanded ? " mi-expanded" : ""),
      "data-theme": dark ? "dark" : "light",
      ref: root,
      "data-mi-reading": reading || void 0,
      "aria-label": t("tab"),
      ...gestures.rootEvents
    },
    gate2 ? /* @__PURE__ */ import_react20.default.createElement(import_react20.default.Fragment, null, /* @__PURE__ */ import_react20.default.createElement(Gate, { code: gate2, retry: () => editor.refresh(), t }), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-project-gate mi-group" }, /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "folder", label: t("projects"), onClick: ui.showProjects }, t("projects")), editor.ready && !editor.templateMeta && gate2 !== "termsRequired" && /* @__PURE__ */ import_react20.default.createElement(import_react20.default.Fragment, null, /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "assets", label: t("resources"), onClick: () => dialog("resources") }, t("resources")), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "download", label: t("export"), onClick: () => ui.exportBoard() }, t("export"))))) : /* @__PURE__ */ import_react20.default.createElement(import_react20.default.Fragment, null, /* @__PURE__ */ import_react20.default.createElement(Toolbar, { ui, tool, setTool, expanded }), editor.templateMeta && /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-template-strip" }, /* @__PURE__ */ import_react20.default.createElement(Icon, { name: "edit", size: 15 }), /* @__PURE__ */ import_react20.default.createElement("strong", null, t("editTemplate"), " · ", editor.templateMeta.title), /* @__PURE__ */ import_react20.default.createElement(Button, { label: t("cancel"), disabled: editor.locked, onClick: () => editor.past.length ? dialog("discardTemplate", null, { message: "discardTemplateHint", confirm: () => exit(false) }) : exit(false) }, t("cancel")), /* @__PURE__ */ import_react20.default.createElement(
      Button,
      {
        icon: "save",
        label: t("saveTemplate"),
        className: "mi-primary",
        disabled: editor.locked,
        onClick: ui.saveTemplate
      },
      t("saveTemplate")
    )), /* @__PURE__ */ import_react20.default.createElement(Tabs, { ui }), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-content-area" }, /* @__PURE__ */ import_react20.default.createElement(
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
      /* @__PURE__ */ import_react20.default.createElement(
        "div",
        {
          className: "mi-world",
          onPlayCapture: playback,
          onPauseCapture: playback,
          onEndedCapture: playback,
          "data-overview": view.z < 0.7 || void 0,
          style: { "--mi-caption": Math.min(44, Math.round(12 / view.z)) + "px", transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")" }
        },
        frames,
        wires,
        cards
      ),
      box && /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-box", style: { left: box.x, top: box.y, width: box.width, height: box.height } }),
      !editor.hasContent && /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-welcome" }, /* @__PURE__ */ import_react20.default.createElement(WelcomeArt, null), /* @__PURE__ */ import_react20.default.createElement("strong", null, t("welcome")), /* @__PURE__ */ import_react20.default.createElement("p", null, t("welcomeHint")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-group" }, /* @__PURE__ */ import_react20.default.createElement(
        Button,
        {
          icon: "add",
          label: t("add"),
          className: "mi-primary",
          onClick: (e) => ui.openMenu("add", e.currentTarget)
        },
        t("add")
      ), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "grid", className: "mi-examples-open", label: t("examples"), onClick: () => dialog("examples") }, t("examples"))))
    ), /* @__PURE__ */ import_react20.default.createElement(Palette, { ui }), library && /* @__PURE__ */ import_react20.default.createElement(Library, { ui }), /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-zoom mi-float" }, /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "minus", size: 15, label: t("zoomOut"), disabled: view.z <= MIN_ZOOM, onClick: () => ui.zoomBy(-1) }), /* @__PURE__ */ import_react20.default.createElement(Button, { className: "mi-percent", label: t("reset"), onClick: () => ui.zoom(1) }, Math.round(view.z * 100), "%"), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "add", size: 15, label: t("zoomIn"), disabled: view.z >= MAX_ZOOM, onClick: () => ui.zoomBy(1) }), /* @__PURE__ */ import_react20.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "fit", label: t("fit") + " (Home)", onClick: () => ui.fit() }), /* @__PURE__ */ import_react20.default.createElement(Button, { className: "mi-wide", icon: "map", label: t("map"), "aria-pressed": map, onClick: ui.toggleMap }), /* @__PURE__ */ import_react20.default.createElement(Button, { icon: "help", label: t("shortcuts"), onClick: () => dialog("shortcuts") })), !editor.templateMeta && /* @__PURE__ */ import_react20.default.createElement(Assistant, { ...{ editor, t, stage }, hidden: !!modal }), map && editor.hasContent && size.width >= 580 && size.height >= 380 && (!library || size.height >= 470) && /* @__PURE__ */ import_react20.default.createElement(MiniMap, { ui, size }), link && /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-tip mi-float" }, t("linkHint")), drop && /* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-drop" }, t("drop")), toast && /* @__PURE__ */ import_react20.default.createElement("div", { role: "status", className: "mi-toast mi-float" + (toast.error ? " mi-problem" : "") }, /* @__PURE__ */ import_react20.default.createElement(Icon, { name: toast.error ? "warning" : "check" }), t(toast.code))), /* @__PURE__ */ import_react20.default.createElement("input", { hidden: true, type: "file", ref: files, onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      const { position, pin, replace } = pick.current;
      await editor.upload(file, position || createSpot(), pin, replace);
      if (pin) ui.fit();
    } }), /* @__PURE__ */ import_react20.default.createElement("input", { hidden: true, ref: workflow, type: "file", accept: ".json,application/json", onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) return editor.notify("tooLarge", { error: true });
      try {
        const imported = readBoard(JSON.parse(await file.text()));
        if (appendFile.current) {
          if (!imported.nodes.length && !imported.frames.length && !imported.variables.length && !imported.flows?.length) return editor.notify("badGraph", { error: true });
          const scene = editor.hasContent && bounds(editor.objects, editor.graph);
          editor.paste(scene ? { x: scene.x + scene.width + 124, y: scene.y } : { x: 0, y: 0 }, imported, rect());
          return;
        }
        dialog("import", null, { message: "importHint", confirm: () => {
          editor.changeProject(imported, "");
        } });
      } catch {
        editor.notify("badGraph", { error: true });
      }
    } }), menu && /* @__PURE__ */ import_react20.default.createElement(Menu, { key: menu.kind + (menu.id || ""), ui, menu })),
    reading ? /* @__PURE__ */ import_react20.default.createElement(TermsDialog, { t, close: () => {
      setModal(null);
      focus();
    } }) : modal && /* @__PURE__ */ import_react20.default.createElement(Dialog, { key: modal.kind, ui, modal, close: () => {
      setModal(null);
      focus();
    } })
  );
  return expanded ? (0, import_react_dom.createPortal)(/* @__PURE__ */ import_react20.default.createElement("div", { className: "mi-page" }, body2), document.body) : body2;
}

// src/projects.jsx
var activeKey = "mo-infcanvas.active";
var trashed = (item) => item.trashedAt !== void 0;
var date = (time) => new Date(time).toLocaleString();
function remember(id) {
  try {
    if (id) localStorage.setItem(activeKey, id);
    else localStorage.removeItem(activeKey);
  } catch {
  }
}
function cachedEditor(editors, item) {
  let editor = editors.get(item.id);
  if (!editor) editor = new Editor(item.id);
  editors.delete(item.id);
  editors.set(item.id, editor);
  for (const [id, other] of editors) {
    if (editors.size <= 12) break;
    if (id !== item.id && !other.listeners.size && !other.task && !other.templateDraft && !other.chatInput && other.saved === other.project) editors.delete(id);
  }
  return editor;
}
function Directory({ navigation, t, value, set, disabled, opening }) {
  const [listing, list] = import_react21.default.useState(null);
  const [loading, wait] = import_react21.default.useState(false);
  const [error2, fail2] = import_react21.default.useState("");
  async function browse(path) {
    if (loading) return;
    wait(true);
    fail2("");
    try {
      const manager = navigation();
      const desktop = globalThis.__DSH_DIRECTORY_PICKER__;
      if (path === void 0 && (desktop?.pick || manager?.pickDirectory)) {
        try {
          const chosen = desktop?.pick ? await desktop.pick() : await manager.pickDirectory();
          if (chosen) set(chosen);
          return;
        } catch {
        }
      }
      list(await manager.listDirectory(path ?? (value.trim() || void 0)));
    } catch {
      fail2("badDirectory");
    } finally {
      wait(false);
    }
  }
  const label = t(opening ? "projectDirectory" : "parentDirectory");
  return /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("label", null, label, /* @__PURE__ */ import_react21.default.createElement("span", { className: "mi-location" }, /* @__PURE__ */ import_react21.default.createElement(
    "input",
    {
      value,
      required: true,
      placeholder: t("absolutePath"),
      disabled: disabled || loading,
      onChange: (e) => {
        set(e.target.value);
        list(null);
        fail2("");
      },
      "aria-label": label
    }
  ), /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "folder", label: t("browseFolder"), disabled: disabled || loading, onClick: () => browse() }, t("browseFolder")))), error2 && /* @__PURE__ */ import_react21.default.createElement("p", { className: "mi-problem" }, t(error2)), listing && /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-browser" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-crumbs" }, listing.crumbs.map((crumb) => /* @__PURE__ */ import_react21.default.createElement(Button, { key: crumb.path, disabled: loading, label: crumb.path, onClick: () => browse(crumb.path) }, crumb.name))), /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-folders" }, listing.entries.map((entry) => /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "folder", key: entry.path, label: entry.path, disabled: loading, onClick: () => browse(entry.path) }, entry.name))), listing.truncated && /* @__PURE__ */ import_react21.default.createElement("p", null, t("absolutePath")), /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-project-actions" }, /* @__PURE__ */ import_react21.default.createElement(Button, { label: t("cancel"), onClick: () => list(null), disabled: loading }, t("cancel")), /* @__PURE__ */ import_react21.default.createElement(Button, { className: "mi-primary", label: t("selectFolder"), disabled: loading, onClick: () => {
    set(listing.path);
    list(null);
  } }, t("selectFolder")))));
}
var labels = { create: "newProject", open: "openProject", rename: "rename", trash: "toTrash", purge: "purgeProject", forget: "forgetProject" };
function ProjectForm({ form, close, send, navigation, t, busy, error: error2 }) {
  const { action, item, legacy } = form;
  const [name, rename] = import_react21.default.useState(action === "rename" ? item.title : "");
  const [path, choose] = import_react21.default.useState("");
  const destination = path.trim().replace(/[\\/]+$/, "") + (path.includes("\\") ? "\\" : "/") + name.trim();
  const destructive = action === "trash" || action === "purge" || action === "forget";
  const title = t(legacy ? "importLegacy" : labels[action]);
  const valid = destructive || (action === "rename" || path.trim()) && (action === "open" || name.trim());
  return /* @__PURE__ */ import_react21.default.createElement("form", { className: "mi-project-form", onSubmit: (e) => {
    e.preventDefault();
    if (valid && !busy) send({ action, id: item?.id, trashedAt: item?.trashedAt, title: name.trim(), path: action === "forget" ? item.dir : path.trim(), legacy: legacy?.id });
  }, onKeyDown: (e) => {
    if (e.key === "Escape" && !busy) close();
  } }, /* @__PURE__ */ import_react21.default.createElement("h3", null, title), legacy && /* @__PURE__ */ import_react21.default.createElement("p", null, date(legacy.updated), " · ", legacy.id.slice(0, 12), " · ", t("keepLegacy")), (action === "create" || action === "rename") && /* @__PURE__ */ import_react21.default.createElement("label", null, t("projectName"), /* @__PURE__ */ import_react21.default.createElement("input", { required: true, autoFocus: true, value: name, maxLength: 90, disabled: busy, onChange: (e) => rename(e.target.value) })), (action === "create" || action === "open") && /* @__PURE__ */ import_react21.default.createElement(Directory, { ...{ navigation, t }, value: path, set: choose, disabled: busy, opening: action === "open" }), action === "create" && /* @__PURE__ */ import_react21.default.createElement("p", null, t("folderHint")), action === "open" && /* @__PURE__ */ import_react21.default.createElement("p", null, t("openFolderHint")), action === "rename" && /* @__PURE__ */ import_react21.default.createElement("p", null, t("samePath")), destructive && /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("strong", null, item.title), /* @__PURE__ */ import_react21.default.createElement("p", { className: "mi-problem" }, t(action === "trash" ? "trashWarning" : action === "forget" ? "forgetHint" : "purgeWarning"))), (item || action === "create" && valid) && /* @__PURE__ */ import_react21.default.createElement("code", null, item?.dir || destination), error2 && /* @__PURE__ */ import_react21.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)), /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-project-actions" }, /* @__PURE__ */ import_react21.default.createElement(Button, { label: t("cancel"), disabled: busy, onClick: close }, t("cancel")), /* @__PURE__ */ import_react21.default.createElement("button", { type: "submit", className: "mi-btn " + (destructive ? "mi-stop" : "mi-primary"), disabled: !valid || busy }, busy ? t("loading") : t(labels[action]))));
}
function Projects({ api, editors, t, dark, navigation }) {
  const [data, setData] = import_react21.default.useState(null);
  const [active, activate] = import_react21.default.useState(null);
  const [tab, view] = import_react21.default.useState("projects");
  const [form, edit] = import_react21.default.useState(null);
  const [search, filter] = import_react21.default.useState("");
  const [busy, wait] = import_react21.default.useState(false);
  const [error2, fail2] = import_react21.default.useState("");
  const sequence = import_react21.default.useRef(0);
  function enter(item) {
    if (item.unavailable) return fail2("projectMoved");
    remember(item.id);
    activate({ editor: cachedEditor(editors, item), item });
  }
  async function refresh(resume = false) {
    const seq = ++sequence.current;
    fail2("");
    try {
      const list = await api.projects();
      if (seq !== sequence.current) return;
      setData(list);
      if (resume) {
        let id;
        try {
          id = localStorage.getItem(activeKey);
        } catch {
          return;
        }
        const item = list.items.find((e) => e.id === id && !trashed(e));
        if (item) enter(item);
      }
    } catch (e) {
      if (seq === sequence.current) fail2(e.code || "requestFailed");
    }
  }
  import_react21.default.useEffect(() => {
    refresh(true);
    return () => {
      ++sequence.current;
    };
  }, [api]);
  async function leave(discard = false) {
    const { editor } = active;
    if (editor.task) return;
    if (!discard) {
      await editor.save();
      if (editor.saved !== editor.project) return false;
    } else {
      clearTimeout(editor.timer);
      editors.delete(editor.workflow);
    }
    remember(null);
    activate(null);
    setData(null);
    view("projects");
    filter("");
    refresh();
  }
  async function send(body2) {
    if (busy) return;
    wait(true);
    fail2("");
    try {
      const result = await api.project(body2);
      edit(null);
      if (body2.action === "open" && editors.get(result.id)?.saved === editors.get(result.id)?.project)
        editors.delete(result.id);
      if (body2.action === "create" || body2.action === "open") return enter(result);
      if (result.removed || body2.action === "trash") editors.delete(result.id);
      await refresh();
      if (body2.action === "restore") {
        view("projects");
        filter("");
      }
    } catch (e) {
      fail2(e.code || "requestFailed");
    } finally {
      wait(false);
    }
  }
  if (active) return /* @__PURE__ */ import_react21.default.createElement(Workspace, { editor: active.editor, projectInfo: active.item, showProjects: leave, key: active.item.id, ...{ t, dark } });
  const recycled = tab === "recycleBin";
  const items = data?.items || [];
  const legacy = data?.legacy || [];
  const tabs = { projects: items.filter((e) => !trashed(e)), recycleBin: items.filter(trashed) };
  if (legacy.length) tabs.legacyBoards = legacy;
  const matching = (tabs[tab] || []).filter((item) => [item.title, item.dir, item.id].some((v) => v?.toLowerCase().includes(search.trim().toLowerCase())));
  function show2(next) {
    fail2("");
    edit(next);
  }
  return /* @__PURE__ */ import_react21.default.createElement("section", { className: "mi-root mi-projects", "data-theme": dark ? "dark" : "light", "aria-label": t("projects") }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-project-wrap" }, /* @__PURE__ */ import_react21.default.createElement("header", null, /* @__PURE__ */ import_react21.default.createElement(Brand, { dark }), /* @__PURE__ */ import_react21.default.createElement("strong", null, "InfCanvas"), !form && /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement(Button, { label: t("openProject"), icon: "folder", disabled: busy, onClick: () => show2({ action: "open" }) }, t("openProject")), /* @__PURE__ */ import_react21.default.createElement(Button, { label: t("newProject"), icon: "add", className: "mi-primary", disabled: busy, onClick: () => show2({ action: "create" }) }, t("newProject")))), form ? /* @__PURE__ */ import_react21.default.createElement(ProjectForm, { ...{ form, navigation, t, busy, error: error2, send }, close: () => show2(null) }) : /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("nav", { className: "mi-project-tabs" }, Object.entries(tabs).map(([name, rows2]) => /* @__PURE__ */ import_react21.default.createElement(
    Button,
    {
      key: name,
      label: t(name),
      "aria-pressed": tab === name,
      onClick: () => {
        view(name);
        filter("");
        fail2("");
      }
    },
    t(name),
    " ",
    /* @__PURE__ */ import_react21.default.createElement("small", null, rows2.length)
  )), /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "refresh", label: t("retry"), disabled: busy, onClick: () => refresh() })), recycled && /* @__PURE__ */ import_react21.default.createElement("p", null, t("trashWarning")), tab === "legacyBoards" && /* @__PURE__ */ import_react21.default.createElement("p", null, t("keepLegacy")), error2 && /* @__PURE__ */ import_react21.default.createElement("p", { role: "alert", className: "mi-problem" }, t(error2)), tabs[tab]?.length > 0 && /* @__PURE__ */ import_react21.default.createElement(
    "input",
    {
      type: "search",
      className: "mi-project-search",
      "aria-label": t("searchProjects"),
      value: search,
      placeholder: t("searchProjects"),
      onChange: (e) => filter(e.target.value)
    }
  ), /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-project-list" }, matching.map((item) => tab === "legacyBoards" ? /* @__PURE__ */ import_react21.default.createElement("div", { key: item.id, className: "mi-project-row" }, /* @__PURE__ */ import_react21.default.createElement("span", null, date(item.updated), " · ", item.id.slice(0, 12)), /* @__PURE__ */ import_react21.default.createElement(Button, { label: t("importLegacy"), icon: "copy", onClick: () => show2({ action: "create", legacy: item }) }, t("importLegacy"))) : /* @__PURE__ */ import_react21.default.createElement("div", { key: item.id, className: "mi-project-row" }, /* @__PURE__ */ import_react21.default.createElement(Icon, { name: item.unavailable ? "warning" : "folder", size: 21 }), /* @__PURE__ */ import_react21.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-project-path",
      disabled: busy || recycled || item.unavailable,
      title: item.dir,
      onClick: () => enter(item)
    },
    /* @__PURE__ */ import_react21.default.createElement("strong", null, item.title),
    /* @__PURE__ */ import_react21.default.createElement("span", null, item.dir),
    item.unavailable && /* @__PURE__ */ import_react21.default.createElement("span", { className: "mi-problem" }, t("projectMoved")),
    recycled ? /* @__PURE__ */ import_react21.default.createElement("span", { className: Date.now() >= item.expires ? "mi-problem" : "" }, t(Date.now() >= item.expires ? "expiryDelayed" : "expiresOn"), " · ", date(item.expires)) : item.updated && /* @__PURE__ */ import_react21.default.createElement("span", null, date(item.updated))
  ), /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-group" }, item.unavailable && /* @__PURE__ */ import_react21.default.createElement(
    Button,
    {
      icon: "close",
      label: t("forgetProject"),
      disabled: busy,
      onClick: () => show2({ action: "forget", item })
    },
    t("forgetProject")
  ), recycled ? /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "undo", label: t("restoreProject"), disabled: busy, onClick: () => send({ action: "restore", id: item.id }) }, t("restoreProject")), /* @__PURE__ */ import_react21.default.createElement(
    Button,
    {
      icon: "trash",
      className: "mi-problem",
      label: t("purgeProject"),
      disabled: busy || item.unavailable,
      onClick: () => show2({ action: "purge", item })
    }
  )) : /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "edit", label: t("rename"), disabled: busy || item.unavailable, onClick: () => show2({ action: "rename", item }) }), /* @__PURE__ */ import_react21.default.createElement(Button, { icon: "trash", label: t("toTrash"), disabled: busy || item.unavailable, onClick: () => show2({ action: "trash", item }) }))))), !matching.length && !error2 && /* @__PURE__ */ import_react21.default.createElement("div", { className: "mi-project-empty" }, /* @__PURE__ */ import_react21.default.createElement(Icon, { size: 32, name: recycled ? "trash" : "folder" }), /* @__PURE__ */ import_react21.default.createElement("strong", null, t(!data ? "loading" : search ? "nothing" : recycled ? "emptyBin" : "newProject")), data && !search && !recycled && /* @__PURE__ */ import_react21.default.createElement("p", null, t("folderHint")))))));
}

// src/agreement.css
var agreement_default = "/* The host owns the composer even before the canvas mounts. Hide only\n   this conversation's seat, keeping the editor and its draft alive. */\n[data-conversation-scroll]:has(.mi-root[data-mi-reading]) > [data-composer-seat] {\n  display:none!important;\n}\n\n/* The native modal is in the top layer. Keep the decision controls in\n   reach even when the DSH conversation itself has a horizontal scrollbar. */\n.mi-root dialog.mi-terms {\n  --terms-red:#b51d30;\n  position:fixed; inset:0; margin:auto; width:min(704px,100vw - 28px);\n  max-width:none; max-height:calc(100dvh - 40px); padding:0; border-radius:17px;\n  color:var(--ink); background:var(--card); outline:none; font:inherit;\n  user-select:text; overflow:hidden; line-height:1.65; text-align:start;\n}\n.mi-root[data-theme=dark] dialog.mi-terms { --terms-red:#ff919e }\n.mi-root dialog.mi-terms[open] { display:flex; flex-direction:column }\n.mi-root dialog.mi-terms::backdrop { background:#0307128a; backdrop-filter:blur(3px) }\n.mi-root .mi-terms > header { display:flex; align-items:center; gap:12px; border-bottom:1px solid var(--edge); padding:16px 22px; flex:none }\n.mi-root .mi-terms h2 { flex:1; font-size:18px; font-weight:650; line-height:1.35; margin:0 0 2px }\n.mi-root .mi-terms article { min-height:0; overflow:auto; overscroll-behavior:contain; padding:15px 22px; scrollbar-width:thin; overflow-wrap:anywhere }\n.mi-root .mi-terms article:focus-visible { outline:2px solid var(--primary); outline-offset:-2px }\n.mi-root .mi-terms h3 { font-size:14px; font-weight:600; margin:14px 0 4px }\n.mi-root .mi-terms strong { display:block; text-wrap:pretty; margin-bottom:2px }\n.mi-root .mi-terms strong, .mi-root .mi-terms [role=alert] { color:var(--terms-red); font-weight:650 }\n.mi-root .mi-terms .mi-terms-example { margin-top:5px }\n.mi-root .mi-terms .mi-terms-contact { border-top:1px solid var(--edge); margin-top:14px; padding-top:10px }\n.mi-root .mi-terms a { cursor:pointer; color:var(--primary); font-weight:500 }\n.mi-root .mi-terms a { text-decoration:underline; white-space:nowrap }\n.mi-root .mi-terms > footer { display:flex; flex:none; flex-direction:column; gap:12px; padding:14px 22px 18px; border-top:1px solid var(--edge) }\n.mi-root .mi-terms footer > div { display:flex; align-items:center; justify-content:flex-end; gap:10px }\n.mi-root .mi-terms .mi-terms-check { display:flex; align-items:flex-start; line-height:1.45; gap:8px; cursor:pointer; font-weight:500 }\n.mi-root .mi-terms-check input[type=checkbox] { appearance:auto; width:16px; height:16px; margin-top:1px; flex:none; cursor:pointer; accent-color:var(--accent) }\n.mi-root .mi-terms input[type=checkbox]:focus-visible { outline:2px solid var(--primary); outline-offset:2px }\n.mi-root .mi-terms footer .mi-btn { height:34px; min-width:min(110px,35%); max-width:100%; border-radius:8px; font-size:13px; font-weight:500 }\n.mi-root .mi-terms-decline { background:var(--inside); color:var(--ink); border:1px solid var(--edge) }\n.mi-root .mi-terms [role=timer] { font-variant-numeric:tabular-nums }\n.mi-root .mi-terms .mi-terms-accept:disabled { opacity:1; background:var(--ghost); color:var(--muted) }\n@media (max-width:520px), (max-height:540px) {\n  .mi-root dialog.mi-terms { width:min(610px,100vw - 16px); max-height:calc(100dvh - 16px); border-radius:12px }\n  .mi-root .mi-terms > header, .mi-root .mi-terms > footer, .mi-root .mi-terms article { padding:10px 13px; gap:8px }\n  .mi-root .mi-terms h2 { font-size:15px }\n  .mi-root .mi-terms footer .mi-btn { min-width:min(90px,30%); white-space:normal; height:auto; min-height:32px }\n}\n@media (max-height:315px) {\n  .mi-root dialog.mi-terms { overflow:auto }\n  .mi-root .mi-terms article { min-height:95px }\n}\n";

// lib/template-list.js
var templateRows = `recipeBranch|按条件切换场景|Choose a scene|場面を切り替える|Elegir escena|Choisir une scène|Szene auswählen|Выбор сцены|Escolher cena
recipeBranchHint|切换条件后从 Start 运行，查看清晨和傍晚两种文案。|Toggle the condition and run from Start to choose morning or dusk.|条件を切り替えて Start から実行し、朝と夕方の文章を選びます。|Cambia la condición y ejecuta para elegir mañana o tarde.|Basculer la condition et lancer pour choisir le matin ou le soir.|Bedingung ändern und ab Start Morgen oder Abend auswählen.|Переключите условие и запустите от Start для выбора утра или вечера.|Alterne a condição e execute para escolher manhã ou entardecer.
recipeParallel|并行编排两段文案|Combine parallel drafts|2 つの文章を並列に作成|Unir textos en paralelo|Assembler deux textes en parallèle|Texte parallel vorbereiten|Параллельные тексты|Textos em paralelo
recipeParallelHint|同时准备两段文字，等两路都完成后拼成一篇文稿。|Prepare two passages together and join them after both finish.|2 つの文章を同時に準備し、両方の完了後に結合します。|Prepara dos textos a la vez y únelos al terminar.|Préparer deux textes en parallèle puis les réunir.|Zwei Texte gleichzeitig erstellen und danach verbinden.|Подготовьте два текста одновременно и объедините их после завершения.|Prepare dois textos ao mesmo tempo e una-os ao concluir.
recipeLoop|循环累加 1 到 5|Sum 1 to 5 in a loop|1 から 5 まで加算|Sumar de 1 a 5|Somme de 1 à 5|Summe von 1 bis 5|Сумма от 1 до 5|Somar de 1 a 5
recipeLoopHint|把每轮索引加到总数中。试着修改结束值或步长。|Add the index to a running total. Try changing the end or step.|各回の値を合計します。終了値や増分を変えてみてください。|Suma cada índice al total. Prueba a cambiar el fin o el paso.|Ajouter chaque indice au total. Essayer une autre fin ou un autre pas.|Index zur Summe addieren. Endwert oder Schritt ändern.|Добавляйте индекс к сумме. Измените конец или шаг.|Some o índice ao total. Experimente mudar o fim ou o passo.
recipeImageVideo|图生视频|Image to video|画像から動画へ|Imagen a vídeo|Image en vidéo|Bild zu Video|Из фото в видео|Imagem para vídeo
recipeImageVideoHint|先根据文字生成首帧，再把生成的图交给视频模型。|Generate the first frame from text, then pass it to a video model.|文章から最初の画像を生成し、動画モデルに渡します。|Genera el primer fotograma y pásalo al modelo de vídeo.|Générer une première image à partir du texte, puis créer la vidéo.|Erstes Bild aus Text erzeugen und ans Videomodell übergeben.|Создайте первый кадр по тексту и передайте видеомодели.|Gere o primeiro quadro a partir do texto e envie ao modelo de vídeo.
recipeAudio|音频剪辑与淡入淡出|Trim and fade audio|音声のカットとフェード|Recorte y fundido de audio|Couper et fondre un son|Audio schneiden und ausblenden|Обрезка и затухание звука|Cortar e suavizar áudio
recipeAudioHint|导入音频，在本地调整音量，为首尾加上渐变。|Load audio, adjust the level and fade both ends locally.|音声を読み込み、音量を調整して前後をフェードします。|Importa audio, ajusta el volumen y suaviza los extremos localmente.|Importer un son, ajuster le volume et appliquer des fondus en local.|Audio laden, Lautstärke ändern und lokal ein- und ausblenden.|Загрузите звук, настройте громкость и плавное начало и конец.|Importe áudio, ajuste o volume e aplique fades localmente.
recipeTable|批量整理文案|Clean up a column|表の文章を一括整理|Editar una columna|Nettoyer une colonne|Spalte bearbeiten|Обработать столбец|Editar uma coluna
recipeCompare|裁图与配色|Crop and pick colors|切り抜きと配色|Recorte y colores|Recadrage et couleurs|Zuschnitt und Farben|Обрезка и палитра|Recorte e cores
recipeVideo|三帧分镜拼版|Three-frame storyboard|3 コマの絵コンテ|Guion de tres cuadros|Storyboard en trois images|Storyboard mit drei Bildern|Три кадра в ряд|Storyboard de três quadros
recipeDraft|原稿与 AI 改写|Original or AI rewrite|原文と AI リライト|Original o versión de IA|Original ou réécriture IA|Original oder KI-Text|Исходник или текст ИИ|Original ou versão da IA
recipeTableHint|循环读取表格里的两行文字，统一用词后合成文稿。|Loop over two table rows, replace words and combine the text.|表の 2 行を順に読み、語句を置換して文章にまとめます。|Recorre dos filas, sustituye palabras y combina el texto.|Parcourir deux lignes, remplacer des mots et réunir le texte.|Zwei Zeilen durchlaufen, Wörter ersetzen und Texte verbinden.|Обойдите две строки таблицы, замените слова и объедините текст.|Percorra duas linhas, substitua palavras e una os textos.
recipeCompareHint|并行裁图和提取配色，再滑动对比原图和方图。|Crop and extract colors together, then compare both images.|切り抜きと色の抽出を並列実行して画像を比較します。|Recorta y extrae colores a la vez, luego compara las imágenes.|Recadrer et extraire les couleurs en parallèle, puis comparer.|Parallel zuschneiden und Farben ermitteln, dann vergleichen.|Параллельно обрежьте и извлеките цвета, затем сравните.|Corte e extraia cores em paralelo, depois compare as imagens.
recipeVideoHint|同时截取第 0、1、2 秒的画面，等三路完成后拼成一排。|Capture frames at 0, 1 and 2 seconds in parallel, then stitch them together.|0、1、2 秒のフレームを同時に抽出し、揃ってから並べます。|Captura en paralelo los segundos 0, 1 y 2 y une los fotogramas.|Extraire en parallèle les images à 0, 1 et 2 s, puis les assembler.|Bilder bei 0, 1 und 2 s parallel erfassen und verbinden.|Параллельно извлеките кадры на 0, 1 и 2 с и объедините их.|Capture em paralelo os quadros de 0, 1 e 2 s e una-os.
recipeDraftHint|默认保留原稿。勾选条件后才调用对话模型改写。|Keep the original by default. Enable the condition for an AI rewrite.|通常は原文を保持します。条件をオンにすると AI で書き換えます。|Conserva el original. Activa la condición para reescribir con IA.|Conserver l’original. Cocher la condition pour lancer la réécriture IA.|Original behalten. Bedingung für KI-Überarbeitung aktivieren.|Сохраняет оригинал. Включите условие для правки с ИИ.|Mantém o original. Ative a condição para reescrever com IA.`;
var labels2 = new Map(templateRows.split("\n").map((line) => {
  const [key, ...values] = line.split("|");
  return [key, values];
}));

// src/project-strings.js
var projectRows = `settingsChanged|模型或预设已更改，本次调用已暂停，请核对后重新运行。|Model or preset changed. Review settings before running again.|モデルまたはプリセットが変更されました。確認してから再実行してください。|Cambió el modelo o el ajuste. Revisa antes de ejecutar.|Le modèle ou le préréglage a changé. Vérifiez avant de relancer.|Modell oder Vorgabe geändert. Vor dem Neustart prüfen.|Модель или пресет изменились. Проверьте перед запуском.|Modelo ou predefinição alterados. Verifique antes de executar novamente.
ignoredFields|以下参数已停用，本次不发送|Inactive settings omitted|無効な設定は送信しません|Se omiten los parámetros inactivos|Paramètres inactifs ignorés|Inaktive Einstellungen ausgelassen|Отключённые параметры не отправляются|Parâmetros inativos omitidos
frameDuration|此模型的首尾帧模式最长支持 10 秒|First and last frame mode supports up to 10 seconds|開始・終了フレームは最大10秒です|El modo de fotogramas inicial y final admite hasta 10 s|Mode première et dernière images limité à 10 s|Start- und Endbildmodus unterstützt höchstens 10 s|Первый и последний кадр поддерживаются до 10 с|Modo de quadros inicial e final limitado a 10 s
referenceDuration|超过 10 秒时只能使用 1 段参考视频|Only one reference video above 10 seconds|10秒を超える場合は参照動画1本まで|Más de 10 s admite solo un vídeo de referencia|Une seule vidéo de référence au-delà de 10 s|Über 10 s nur ein Referenzvideo|Свыше 10 с допускается одно видео для примера|Acima de 10 s use só um vídeo de referência
referenceSize|参考图和视频合计上限 70 MiB，可改用 HTTPS 视频链接|Inline references exceed 70 MiB. Try HTTPS video links.|参照素材の合計は70 MiBまで。HTTPSの動画リンクをお試しください|Referencias de más de 70 MiB. Usa enlaces de vídeo HTTPS.|Références de plus de 70 Mio. Essayez des liens vidéo HTTPS.|Referenzen über 70 MiB. HTTPS-Videolinks versuchen.|Больше 70 МиБ. Попробуйте HTTPS-ссылки на видео.|Referências acima de 70 MiB. Tente links de vídeo HTTPS.
staleBadge|设置已变|Settings changed|設定変更|Cambios|Modifié|Geändert|Изменено|Alterado
staleOutput|此结果或上游结果的模型设置已变。继续使用旧结果时，请在来源节点确认「设为输出」。|The model or preset changed here or upstream. Choose Use output on the source node to keep an older result.|モデル設定が変更されました。元のノードで以前の出力を選択して続行できます。|La configuración cambió. Confirma el resultado anterior en el nodo de origen.|Les réglages ont changé. Confirmez l’ancien résultat dans le nœud source.|Einstellungen geändert. Altes Ergebnis am Quellknoten bestätigen.|Настройки изменились. Подтвердите прежний результат в исходном узле.|Configurações alteradas. Confirme o resultado anterior no nó de origem.
projects|工作流列表|Workflows|ワークフロー一覧|Flujos|Flux de travail|Workflows|Проекты|Fluxos de trabalho
newProject|新建工作流|New workflow|新規ワークフロー|Nuevo flujo|Nouveau flux|Neuer Workflow|Новый проект|Novo fluxo
openProject|打开已有目录|Open folder|既存フォルダーを開く|Abrir carpeta|Ouvrir un dossier|Ordner öffnen|Открыть папку|Abrir pasta
projectName|工作流名称|Workflow name|ワークフロー名|Nombre del flujo|Nom du flux|Workflow-Name|Название проекта|Nome do fluxo
projectDirectory|项目目录|Project folder|プロジェクトフォルダー|Carpeta del proyecto|Dossier du projet|Projektordner|Папка проекта|Pasta do projeto
parentDirectory|存放位置|Save location|保存先|Ubicación|Emplacement|Speicherort|Расположение|Local de gravação
browseFolder|浏览目录|Browse|参照|Explorar|Parcourir|Durchsuchen|Обзор|Procurar
selectFolder|选择此目录|Select this folder|このフォルダーを選択|Elegir esta carpeta|Sélectionner ce dossier|Ordner auswählen|Выбрать эту папку|Escolher esta pasta
absolutePath|输入 DSH 所在电脑的绝对路径|Enter an absolute path on the DSH host|DSH ホストの絶対パスを入力|Ruta absoluta en el equipo de DSH|Chemin absolu sur la machine DSH|Absoluter Pfad auf dem DSH-Host|Абсолютный путь на хосте DSH|Caminho absoluto no computador com DSH
folderHint|选择存放位置后，将新建同名项目目录，保存画布、助手对话和生成资源。|Choose a location. A new folder named after the workflow will hold the canvas, chat and outputs.|保存先に同名フォルダーが作成され、キャンバス、会話、生成物が保存されます。|Una carpeta nueva con el nombre del flujo guardará el lienzo, el chat y los resultados.|Un dossier au nom du flux contiendra le canevas, les échanges et les résultats.|Ein neuer Ordner mit dem Workflow-Namen enthält Leinwand, Chat und Ergebnisse.|В новой папке с именем проекта будут храниться холст, чат и результаты.|Uma nova pasta com o nome do fluxo guardará a tela, a conversa e os resultados.
openFolderHint|选择包含 infcanvas.project.json 的目录。项目移动后也可以在这里重新关联。|Choose the folder containing infcanvas.project.json to open or reconnect a moved project.|infcanvas.project.json を含むフォルダーを選びます。移動後も再接続できます。|Elige la carpeta con infcanvas.project.json para abrir o volver a vincular el proyecto.|Choisissez le dossier contenant infcanvas.project.json pour ouvrir ou relier le projet déplacé.|Zum Öffnen oder erneuten Verknüpfen Ordner mit infcanvas.project.json wählen.|Для открытия или повторного подключения выберите папку с infcanvas.project.json.|Para abrir ou reconectar o projeto, escolha a pasta com infcanvas.project.json.
samePath|仅更改显示名称，目录路径保持不变。|Only the display name changes. The path stays the same.|表示名のみ変更され、パスは変わりません。|Solo cambia el nombre mostrado. La ruta se conserva.|Seul le nom affiché change. Le chemin reste identique.|Nur der Anzeigename ändert sich. Der Pfad bleibt gleich.|Изменится только название. Путь сохранится.|Só o nome exibido muda. O caminho permanece igual.
searchProjects|搜索工作流名称或路径|Search name or path|名前またはパスで検索|Buscar nombre o ruta|Rechercher un nom ou un chemin|Name oder Pfad suchen|Поиск по имени или пути|Buscar nome ou caminho
legacyBoards|旧版画布|Legacy canvases|旧キャンバス|Lienzos anteriores|Anciens canevas|Alte Leinwände|Старые холсты|Telas antigas
importLegacy|导入为工作流|Import as workflow|ワークフローとして読み込む|Importar como flujo|Importer comme flux|Als Workflow importieren|Импортировать как проект|Importar como fluxo
keepLegacy|按修改时间和旧目录编号选择画布。导入会复制画布和素材，保留原文件。|Identify old canvases by date and folder ID. The canvas and media are copied. Original files are kept.|更新日時とフォルダー ID で選択します。元データを残し、キャンバスと素材をコピーします。|Elige por fecha e ID. Se copian el lienzo y sus archivos conservando los originales.|Choisissez par date et identifiant. Le canevas et les médias sont copiés. Les originaux sont conservés.|Nach Datum und Ordner-ID wählen. Leinwand und Medien werden kopiert. Originale bleiben erhalten.|Выберите по дате и коду папки. Холст и материалы копируются с сохранением оригиналов.|Escolha por data e ID. A tela e os arquivos são copiados e os originais são preservados.
recycleBin|回收站|Recycle bin|ごみ箱|Papelera|Corbeille|Papierkorb|Корзина|Lixeira
emptyBin|回收站为空|Recycle bin is empty|ごみ箱は空です|Papelera vacía|La corbeille est vide|Papierkorb ist leer|Корзина пуста|A lixeira está vazia
toTrash|移入回收站|Move to trash|ごみ箱に移動|Mover a la papelera|Mettre à la corbeille|In den Papierkorb|В корзину|Mover para a lixeira
restoreProject|恢复|Restore|復元|Restaurar|Restaurer|Wiederherstellen|Восстановить|Restaurar
purgeProject|永久删除项目目录|Permanently delete folder|フォルダーを完全に削除|Eliminar carpeta definitivamente|Supprimer le dossier définitivement|Ordner endgültig löschen|Удалить папку навсегда|Excluir pasta permanentemente
trashWarning|项目在原位置保留 30 天，可随时恢复。到期后插件会自动删除整个项目目录。插件关闭期间到期的项目将在下次启动时清理。|The folder stays in place for 30 days and can be restored. After that the plugin deletes the entire folder, on next startup if closed.|元の場所で30日間復元できます。期限後はフォルダー全体を自動削除します。停止中の場合は次の起動時に削除します。|Se puede restaurar durante 30 días. Después se eliminará la carpeta completa, al reiniciar si el complemento estaba cerrado.|Le dossier reste récupérable sur place 30 jours. Il sera ensuite supprimé en entier, au prochain démarrage si l’extension était fermée.|Der Ordner ist 30 Tage am selben Ort wiederherstellbar. Danach wird er vollständig gelöscht, bei inaktivem Plugin beim nächsten Start.|В течение 30 дней проект можно восстановить. Затем папка будет удалена целиком. Если плагин закрыт, удаление произойдёт при следующем запуске.|A pasta pode ser restaurada no local por 30 dias. Depois será excluída por inteiro, na próxima inicialização se o plugin estiver fechado.
purgeWarning|立即删除以下目录及其中的画布、对话和全部文件？此操作无法撤销。|Delete this folder, its canvas, chat and all files now? This cannot be undone.|このフォルダー、キャンバス、会話、全ファイルを今すぐ削除しますか？元に戻せません。|¿Eliminar la carpeta, el lienzo, el chat y todos los archivos? No se puede deshacer.|Supprimer le dossier, le canevas, la discussion et tous les fichiers ? Action irréversible.|Ordner samt Leinwand, Chat und allen Dateien jetzt löschen? Nicht rückgängig zu machen.|Удалить эту папку, холст, чат и все файлы сейчас? Действие необратимо.|Excluir esta pasta, tela, conversa e todos os arquivos agora? A ação é irreversível.
expiresOn|自动删除时间|Scheduled deletion|自動削除日時|Eliminación prevista|Suppression prévue|Automatische Löschung|Дата удаления|Exclusão agendada
expiryDelayed|到期未清理，请检查路径及目录内容|Cleanup delayed. Check the path and contents.|削除保留中。パスと内容を確認してください|Eliminación pendiente. Revisa la ruta y los archivos.|Suppression en attente. Vérifiez le chemin et les fichiers.|Löschung ausstehend. Pfad und Inhalt prüfen.|Удаление отложено. Проверьте путь и содержимое.|Exclusão pendente. Confira caminho e conteúdo.
badProjectName|名称无效，请去掉路径分隔符或特殊字符。|Invalid name. Remove special characters and path separators.|無効な名前です。区切りや特殊文字を削除してください。|Nombre no válido. Quita caracteres especiales.|Nom invalide. Retirez les caractères spéciaux.|Ungültiger Name. Sonderzeichen entfernen.|Недопустимое имя. Удалите спецсимволы.|Nome inválido. Remova caracteres especiais.
badDirectory|请检查目录是否存在、可访问，且路径正确。|Check the folder path, access and project files.|パス、アクセス権、プロジェクトを確認してください。|Revisa la ruta, los permisos y el proyecto.|Vérifiez le chemin, les droits et le projet.|Pfad, Zugriff und Projektdateien prüfen.|Проверьте путь, доступ и файлы проекта.|Verifique caminho, acesso e arquivos do projeto.
projectExists|目录已存在或已关联，请换个名称或打开已有目录。|Folder exists or is linked. Choose a new name or open the existing folder.|フォルダーが存在するか関連付け済みです。名前を変更するか既存フォルダーを開いてください。|La carpeta ya existe. Cambia el nombre o abre la existente.|Ce dossier existe déjà. Renommez-le ou ouvrez le dossier existant.|Ordner vorhanden oder verknüpft. Anderen Namen wählen oder vorhandenen Ordner öffnen.|Папка уже существует. Выберите другое имя или откройте папку.|A pasta já existe. Use outro nome ou abra a pasta existente.
projectMoved|目录不可用或身份已变化，请检查路径后重新关联。|Folder unavailable or replaced. Check the path and reconnect it.|フォルダーが見つからないか変更されています。パスを確認して再接続してください。|Carpeta no disponible o reemplazada. Verifica la ruta y vuelve a vincular.|Dossier indisponible ou remplacé. Vérifiez le chemin puis reconnectez-le.|Ordner fehlt oder wurde ersetzt. Pfad prüfen und neu verknüpfen.|Папка недоступна или заменена. Проверьте путь и подключите снова.|Pasta indisponível ou substituída. Confira o caminho e reconecte.
projectTrashed|请先从回收站恢复工作流。|Restore the workflow from the recycle bin first.|ごみ箱から復元してください。|Restaura el flujo desde la papelera.|Restaurez le flux depuis la corbeille.|Workflow zuerst aus dem Papierkorb wiederherstellen.|Сначала восстановите проект из корзины.|Restaure primeiro o fluxo da lixeira.
projectBusy|工作流正在使用，请待当前任务完成后重试。|Workflow in use. Wait for the current task to finish.|使用中です。処理が終わってから再試行してください。|Flujo en uso. Espera a que termine la tarea.|Flux en cours. Attendez la fin de la tâche.|Workflow belegt. Ende des Auftrags abwarten.|Проект занят. Дождитесь завершения задачи.|Fluxo em uso. Aguarde a conclusão da tarefa.
forgetProject|移除失效路径|Forget unavailable path|無効なパスを一覧から外す|Quitar ruta no disponible|Retirer le chemin indisponible|Fehlenden Pfad entfernen|Убрать недоступный путь|Esquecer caminho indisponível
forgetHint|仅从列表移除这条路径。保留磁盘上的所有文件，并停止此目录的自动清理。|Remove this path from the list. All files remain on disk and automatic cleanup stops.|一覧からパスを外します。ファイルはすべて残り、自動削除も停止します。|Quita la ruta de la lista. Se conservan los archivos y se detiene la limpieza automática.|Retire le chemin de la liste. Les fichiers sont conservés et la suppression automatique est désactivée.|Der Pfad wird aus der Liste entfernt. Dateien bleiben erhalten und die automatische Bereinigung endet.|Путь будет убран из списка. Все файлы сохранятся, автоматическая очистка прекратится.|Remove o caminho da lista. Os arquivos são mantidos e a limpeza automática termina.
leaveProject|放弃修改并返回|Discard edits and leave|変更を破棄して戻る|Descartar cambios y salir|Ignorer les modifications et quitter|Änderungen verwerfen und verlassen|Отклонить изменения и выйти|Descartar alterações e sair
discardUnsaved|有未保存的修改。建议先导出工作流。返回列表将丢失这些修改。|Some edits are unsaved. Export the workflow first to keep a copy. Returning to the list will discard these edits.|変更が未保存です。一覧に戻ると失われます。先にワークフローをエクスポートしてください。|Hay cambios sin guardar. Exporta el flujo antes de volver a la lista para conservarlos.|Modifications non enregistrées. Exportez le flux avant de revenir à la liste pour les conserver.|Ungespeicherte Änderungen gehen beim Zurückkehren verloren. Exportieren Sie zuerst den Workflow.|При возврате к списку несохранённые изменения пропадут. Сначала экспортируйте процесс.|As alterações não salvas serão perdidas ao voltar. Exporte o fluxo para guardar uma cópia.
projectMissing|工作流已移除，请返回列表。|Workflow removed. Return to the list.|ワークフローが削除されました。一覧に戻ってください。|Flujo eliminado. Vuelve a la lista.|Flux supprimé. Revenez à la liste.|Workflow entfernt. Zur Liste zurückkehren.|Проект удалён. Вернитесь к списку.|Fluxo removido. Volte à lista.
projectUnsafe|目录含有未识别的文件、子目录或链接，已停止删除。|Unknown files, subfolders or links found. Deletion stopped.|不明なファイル、フォルダー、リンクがあるため削除を中止しました。|Hay archivos, carpetas o enlaces desconocidos. Eliminación detenida.|Éléments non reconnus dans le dossier. Suppression annulée.|Unbekannte Dateien, Ordner oder Links. Löschung gestoppt.|Обнаружены посторонние файлы, папки или ссылки. Удаление остановлено.|Há arquivos, pastas ou links desconhecidos. Exclusão interrompida.
privateChat|本工作流独立对话 · 使用 DSH 默认文字模型|Separate chat for this workflow · DSH default text model|このワークフロー専用の会話 · DSH 既定のテキストモデル|Chat de este flujo · Modelo de texto predeterminado de DSH|Discussion du flux · Modèle de texte par défaut de DSH|Eigener Workflow-Chat · DSH-Standardtextmodell|Чат проекта · Текстовая модель DSH по умолчанию|Conversa exclusiva do fluxo · Modelo de texto padrão do DSH
clearChat|清空助手对话|Clear assistant chat|会話を消去|Borrar chat|Effacer la discussion|Chat leeren|Очистить чат|Limpar conversa
clearChatHint|删除本工作流的助手对话和待确认的草案？|Delete this workflow’s chat and pending draft?|この会話と保留中の提案を削除しますか？|¿Borrar el chat y el borrador pendiente?|Supprimer la discussion et la proposition en attente ?|Chat und ausstehenden Entwurf löschen?|Удалить чат и ожидающий черновик?|Excluir a conversa e a proposta pendente?
sendChat|发送|Send|送信|Enviar|Envoyer|Senden|Отправить|Enviar
staleContext|工作流或助手对话已更新，请核对后重试。|Workflow or chat changed. Review before retrying.|ワークフローまたは会話が変更されました。確認後、再試行してください。|El flujo o el chat cambió. Revisa y reintenta.|Le flux ou la discussion a changé. Vérifiez puis réessayez.|Workflow oder Chat geändert. Prüfen und erneut versuchen.|Проект или чат изменился. Проверьте и повторите.|O fluxo ou a conversa mudou. Verifique e tente de novo.
resources|生成资源|Generated assets|生成素材|Resultados|Créations|Ergebnisse|Результаты|Resultados
resourceType|资源类型|Resource type|種類|Tipo de recurso|Type de ressource|Typ|Тип ресурса|Tipo de recurso
allResources|全部类型|All types|すべて|Todos los tipos|Tous les types|Alle Typen|Все типы|Todos os tipos
findResources|搜索节点、模型、文件或文本摘要|Search nodes, models, files or text previews|ノード、モデル、ファイル、テキストを検索|Buscar nodos, modelos, archivos o texto|Chercher un nœud, modèle, fichier ou texte|Knoten, Modelle, Dateien oder Text suchen|Поиск узлов, моделей, файлов и текста|Buscar nós, modelos, arquivos ou texto
noResources|此工作流还没有生成结果|No outputs yet in this workflow|まだ生成結果がありません|Aún no hay resultados|Aucun résultat pour ce flux|Noch keine Ergebnisse|Результатов пока нет|Ainda não há resultados
locateSource|定位节点|Locate node|ノードを表示|Ver nodo|Voir le nœud|Knoten anzeigen|Найти узел|Localizar nó
addSource|添加为素材|Add as source|素材として追加|Añadir como entrada|Ajouter comme source|Als Quelle hinzufügen|Добавить как источник|Adicionar como fonte
version|版本|Version|バージョン|Versión|Version|Version|Версия|Versão
nextVersion|下一版|Next version|次の版|Versión siguiente|Version suivante|Nächste Version|Следующая версия|Próxima versão
previousVersion|上一版|Previous version|前の版|Versión anterior|Version précédente|Vorige Version|Предыдущая версия|Versão anterior
historyFailed|部分历史结果无法保存或读取，请检查项目目录并刷新生成资源。|Some results could not be saved or read. Check the project folder and refresh Generated assets.|履歴を取得できません。生成素材で再試行してください。|No se pudo leer el historial. Reintenta en Resultados.|Historique indisponible. Réessayez dans Créations.|Verlauf fehlt. Unter Ergebnisse erneut versuchen.|Не удалось загрузить историю. Повторите в разделе результатов.|Não foi possível ler o histórico. Tente em Resultados.`;

// src/capability-strings.js
var capabilityRows = `modelFeatures|模型能力|Model features|モデルの機能|Funciones del modelo|Fonctions du modèle|Modellfunktionen|Возможности модели|Recursos do modelo
last_frame|仅尾帧|Last frame only|最終フレームのみ|Solo fotograma final|Image finale seule|Nur Endbild|Только последний кадр|Apenas quadro final
capTotal|合计最多 {n} 个参考素材|Up to {n} references in total|参照素材は合計 {n} 個まで|Hasta {n} referencias en total|{n} références au total|Max. {n} Referenzen insgesamt|Всего до {n} материалов|Até {n} referências no total
canvasAudioVisual|参考音频需搭配参考图或视频|Add a reference image or video with the audio|音声には参照画像か動画が必要です|El audio requiere imagen o vídeo|Associez une image ou vidéo à l’audio|Audio benötigt ein Referenzbild oder -video|К аудио нужно изображение или видео|O áudio exige uma imagem ou vídeo
capNoMix|当前帧模式不能搭配此素材。切换到参考模式或自动。|This media cannot be used with these keyframes. Choose reference or auto.|この素材はこのフレーム指定と併用できません。参照か自動に変更してください。|Cambia al modo de referencia o automático para este medio.|Sélectionnez le mode référence ou automatique pour ce média.|Referenzmodus oder Automatik für dieses Medium wählen.|Выберите режим образца или автоматический.|Use o modo de referência ou automático para esta mídia.
capLayout|区域构图|Layout prompt|領域配置|Diseño por zonas|Disposition|Bildaufteilung|Композиция|Composição
layoutAdd|添加区域|Add region|領域を追加|Añadir zona|Ajouter une zone|Bereich hinzufügen|Добавить область|Adicionar área
layoutObject|对象|Object|オブジェクト|Objeto|Objet|Objekt|Объект|Objeto
layoutType|区域类型|Region type|領域の種類|Tipo de zona|Type de zone|Bereichstyp|Тип области|Tipo de área
layoutDescription|区域描述|Region description|領域の説明|Descripción de la zona|Description de la zone|Bereichsbeschreibung|Описание области|Descrição da área
layoutSummary|整体画面|Scene description|シーン全体|Escena completa|Scène globale|Gesamtszene|Общая сцена|Cena geral
layoutGuide|MOSS 实验功能。拖动空白处画框，拖右下角缩放。采用会写入 JSON 提示词和出图尺寸，位置供模型参考。|Experimental MOSS feature. Drag on empty space to draw. Resize at the bottom right. Apply sets a JSON prompt and image size. Positions are approximate.|MOSS 実験機能。空白をドラッグして描画し、右下でサイズ調整。適用すると JSON プロンプトと寸法を設定します。位置は目安です。|Función experimental MOSS. Arrastra para dibujar y ajusta desde la esquina inferior derecha. Aplicar establece el texto JSON y el tamaño. Las posiciones son orientativas.|Fonction expérimentale MOSS. Tracez une zone et ajustez le coin inférieur droit. Appliquer définit le prompt JSON et les dimensions. Les positions sont indicatives.|Experimentell für MOSS. Zum Zeichnen auf leerer Fläche ziehen, unten rechts skalieren. Übernehmen setzt JSON-Prompt und Bildgröße. Positionen sind Richtwerte.|Экспериментальная функция MOSS. Нарисуйте рамку и измените размер за правый нижний угол. Применение задаёт JSON-подсказку и размер. Позиции приблизительны.|Recurso experimental MOSS. Arraste para desenhar e redimensione no canto inferior direito. Aplicar define o prompt JSON e o tamanho. As posições são aproximadas.
layoutLocked|需要可用的构图模型和尺寸。请先移除预设、参考图、负向提示及提示词或尺寸连线。|Choose a layout model and size. Remove presets, references, negative prompts and prompt or size connections first.|対応モデルとサイズが必要です。プリセット、参照画像、ネガティブ指定、プロンプトやサイズの接続を外してください。|Elige un modelo compatible y tamaño. Quita preajustes, referencias, indicaciones negativas y conexiones de texto o tamaño.|Choisissez un modèle et des dimensions compatibles. Retirez préréglages, images, prompts négatifs et liens de prompt ou de taille.|Passendes Modell und Größe wählen. Presets, Referenzen, Negativ-Prompts und Verbindungen für Prompt und Größe entfernen.|Выберите модель и размер. Уберите пресеты, образцы, негативные подсказки и связи текста или размера.|Escolha modelo e tamanho compatíveis. Remova predefinições, referências, instruções negativas e conexões de texto ou tamanho.
layoutInvalid|已有 JSON 无法按当前尺寸安全编辑。请检查提示词和尺寸。|Cannot edit this JSON at the current size. Check the prompt and dimensions.|現在のサイズではこの JSON を編集できません。内容と寸法を確認してください。|No se puede editar el JSON con este tamaño. Revisa el texto y las dimensiones.|JSON incompatible avec cette taille. Vérifiez le prompt et les dimensions.|JSON mit dieser Größe nicht bearbeitbar. Prompt und Maße prüfen.|Этот JSON нельзя изменить при текущем размере. Проверьте подсказку и размер.|Não é possível editar o JSON neste tamanho. Verifique o texto e as dimensões.
layoutRequired|请填写整体画面和至少一个区域的内容。|Describe the scene and at least one region.|シーン全体と 1 つ以上の領域を記入してください。|Describe la escena y al menos una zona.|Décrivez la scène et au moins une zone.|Szene und mindestens einen Bereich beschreiben.|Опишите сцену и хотя бы одну область.|Descreva a cena e pelo menos uma área.
providerKeyMissing|提供商缺少凭据，请到 Anything 的对应模型设置补全|Add the missing credentials in Anything’s provider settings.|Anything のプロバイダー設定で認証情報を追加してください|Añade las credenciales del proveedor en Anything.|Ajoutez les identifiants du fournisseur dans Anything.|Zugangsdaten des Anbieters in Anything ergänzen.|Укажите данные доступа провайдера в Anything.|Adicione as credenciais do provedor no Anything.
providerAccess|服务拒绝访问，请检查密钥、模型权限和账号状态|Access denied. Check the API key, model permissions and account status.|キー、モデルの権限とアカウントをご確認ください|Acceso denegado. Revisa la clave, los permisos y la cuenta.|Accès refusé. Vérifiez la clé, les droits et le compte.|Zugriff verweigert. Schlüssel, Modellrechte und Konto prüfen.|Доступ запрещён. Проверьте ключ, разрешения модели и аккаунт.|Acesso negado. Confira a chave, as permissões do modelo e a conta.
providerRateLimit|请求受限，请核对额度和请求频率，稍后再试|Request limited. Check quota and request rate. Try later.|利用枠とリクエスト頻度を確認し、後でお試しください|Revisa la cuota y la frecuencia de solicitudes. Inténtalo más tarde.|Vérifiez le quota et la fréquence des requêtes. Réessayez plus tard.|Kontingent und Anfragerate prüfen. Später erneut versuchen.|Проверьте квоту и частоту запросов. Повторите позже.|Confira a cota e a frequência das solicitações. Tente mais tarde.
providerUnavailable|上游服务异常，请先查看服务端的任务状态|Service error. Check the job status with the provider first.|サービスでエラーが発生しました。先にジョブ状況をご確認ください|Error del servicio. Consulta primero el estado de la tarea.|Erreur du service. Vérifiez d’abord le statut de la tâche.|Dienstfehler. Zuerst den Auftragsstatus beim Anbieter prüfen.|Ошибка сервиса. Сначала проверьте статус задачи у провайдера.|Erro no serviço. Confira primeiro o status da tarefa no provedor.
capAvoid|负向词并入主提示词|Negative terms added to the prompt|除外語をメインプロンプトに追加|Exclusiones en el prompt principal|Exclusions dans le prompt principal|Ausschlüsse im Hauptprompt|Исключения в основном промпте|Exclusões no prompt principal
capShort|能力|Tools|機能|Usos|Outils|Tools|Режимы|Modos
capImageGen|文生图|Text to image|テキストから画像|Texto a imagen|Texte en image|Text zu Bild|Текст в изображение|Texto em imagem
capVideoGen|文生视频|Text to video|テキストから動画|Texto a vídeo|Texte en vidéo|Text zu Video|Текст в видео|Texto em vídeo
capImageVideo|图生视频|Image to video|画像から動画|Imagen a vídeo|Image en vidéo|Bild zu Video|Изображение в видео|Imagem em vídeo
capGenerate|文字生成|Text input only|テキストから生成|Solo texto|Texte seul|Nur Text|По тексту|Só texto
capEdit|图生图|Image to image|画像から画像|Imagen a imagen|Image en image|Bild zu Bild|Изображение из изображения|Imagem em imagem
capMultiple|多图参考|Multiple references|複数画像参照|Varias imágenes|Plusieurs images|Mehrere Bilder|Несколько изображений|Várias imagens
capVideo|参考视频|Video reference|参照動画|Vídeo de referencia|Vidéo de référence|Referenzvideo|Видеореференс|Vídeo de referência
capAudio|参考音频|Audio reference|参照音声|Audio de referencia|Audio de référence|Audioreferenz|Аудиореференс|Áudio de referência
capSeconds|最长 {n} 秒|Up to {n} s|最大 {n} 秒|Hasta {n} s|Jusqu’à {n} s|Bis {n} s|До {n} с|Até {n} s
capFrameSeconds|首尾帧最长 {n} 秒|First and last frames up to {n} s|開始・終了時は最大 {n} 秒|Inicio y fin hasta {n} s|Début et fin jusqu’à {n} s|Start und Ende bis {n} s|С двумя кадрами до {n} с|Início e fim até {n} s
capVideoSeconds|多视频参考最长 {n} 秒|Multiple video inputs up to {n} s|複数動画参照は最大 {n} 秒|Varios vídeos hasta {n} s|Plusieurs vidéos jusqu’à {n} s|Mehrere Videos bis {n} s|С несколькими видео до {n} с|Vários vídeos até {n} s
capBudget|时长秒数加参考视频数量不超过 {n}|Seconds plus video count ≤ {n}|秒数と動画本数の合計は {n} 以下|Segundos más vídeos ≤ {n}|Secondes plus vidéos ≤ {n}|Sekunden plus Videoanzahl ≤ {n}|Секунды плюс число видео ≤ {n}|Segundos mais vídeos ≤ {n}
capFirst|首帧图片|First frame|最初の画像|Imagen inicial|Image de départ|Erstes Bild|Первый кадр|Imagem inicial
capLast|尾帧图片|Last frame|最後の画像|Imagen final|Image de fin|Letztes Bild|Последний кадр|Imagem final
capAuto|自动|Auto|自動|Auto|Auto|Auto|Авто|Auto
capLink|添加网址|Add URL|URL を追加|Añadir URL|Ajouter une URL|URL hinzufügen|Добавить URL|Adicionar URL
capRegion|区域编辑|Region editing|範囲編集|Editar área|Éditer une zone|Bereich bearbeiten|Изменение области|Editar área
capLocal|请连接一张已有结果的本地图片。|Connect one local image with an available result.|利用可能なローカル画像を 1 枚接続してください。|Conecta una imagen local disponible.|Reliez une image locale disponible.|Ein verfügbares lokales Bild verbinden.|Подключите одно доступное локальное изображение.|Conecte uma imagem local disponível.
capRemove|移除选区|Remove region|選択範囲を削除|Quitar selección|Retirer la sélection|Auswahl entfernen|Снять выделение|Remover seleção
inpaint|局部重绘|Inpaint|部分再描画|Retocar|Retouche|Retusche|Ретушь|Repintar
outpaint|扩图|Outpaint|画像拡張|Ampliar|Étendre|Erweitern|Расширить|Expandir
brush|画笔|Brush|ブラシ|Pincel|Pinceau|Pinsel|Кисть|Pincel
brushSize|画笔大小|Brush size|ブラシの太さ|Tamaño de pincel|Taille du pinceau|Pinselgröße|Размер кисти|Tamanho do pincel
eraser|橡皮|Eraser|消しゴム|Borrador|Gomme|Radierer|Ластик|Borracha
clearMask|清除蒙版|Clear mask|マスクを消去|Borrar máscara|Effacer le masque|Maske löschen|Очистить маску|Limpar máscara
padtop|上方（像素）|Top (px)|上 (px)|Arriba (px)|Haut (px)|Oben (px)|Сверху (пикс.)|Acima (px)
padbottom|下方（像素）|Bottom (px)|下 (px)|Abajo (px)|Bas (px)|Unten (px)|Снизу (пикс.)|Abaixo (px)
padleft|左侧（像素）|Left (px)|左 (px)|Izquierda (px)|Gauche (px)|Links (px)|Слева (пикс.)|Esquerda (px)
padright|右侧（像素）|Right (px)|右 (px)|Derecha (px)|Droite (px)|Rechts (px)|Справа (пикс.)|Direita (px)
paintGuide|涂红要重绘的部分。采用后填写提示词，再运行节点。|Paint the area to edit in red. Apply, enter a prompt and run the node.|描き直す部分を赤く塗り、適用後に指示を入力して実行します。|Pinta en rojo la zona que quieres cambiar. Aplica, escribe y ejecuta el nodo.|Peignez la zone à modifier en rouge. Appliquez, décrivez le changement et lancez le nœud.|Bereich rot markieren, anwenden, Prompt eingeben und Knoten starten.|Закрасьте область красным. Примените, введите запрос и запустите узел.|Pinte a área a editar de vermelho. Aplique, descreva a mudança e execute o nó.
extendGuide|设置四边要补画的像素数。采用后描述要补画的内容，再运行节点。|Set pixels to add on each side. Apply, describe the new area and run the node.|各辺の拡張幅を設定し、適用後に新しい部分を説明して実行します。|Indica los píxeles que se añadirán. Aplica, describe la zona y ejecuta el nodo.|Réglez les marges en pixels. Appliquez, décrivez la zone et lancez le nœud.|Rand in Pixeln festlegen, anwenden, Bereich beschreiben und Knoten starten.|Задайте поля в пикселях. Примените, опишите новую область и запустите узел.|Defina as margens em pixels. Aplique, descreva a nova área e execute o nó.
canvasModeChanged|模型或接口不再支持这个选区，请重新绘制或移除|The model or API no longer accepts this region. Redraw or remove it.|この範囲は非対応です。再描画するか削除してください|Este modelo ya no admite la selección. Redibújala o quítala.|Cette sélection est incompatible. Redessinez-la ou retirez-la.|Auswahl nicht mehr unterstützt. Neu zeichnen oder entfernen.|Область больше не поддерживается. Выделите заново или удалите.|Seleção incompatível. Redesenhe ou remova.
regionSourceChanged|参考图已变化，请重新绘制或移除选区|Input changed. Redraw or remove the region.|元画像が変わりました。範囲を再指定するか削除してください|Cambió la imagen. Redibuja o quita la selección.|Image modifiée. Redessinez ou retirez la sélection.|Eingabe geändert. Auswahl erneuern oder entfernen.|Изображение изменилось. Выделите область заново или удалите её.|A imagem mudou. Redesenhe ou remova a seleção.
regionTooLarge|选区编辑最多支持 1677 万像素，单边不超过 8192 像素|Region editing is limited to 16.77 MP and 8192 px per side|最大 1677 万画素、各辺 8192 px まで|Máximo 16,77 MP y 8192 px por lado|Limite de 16,77 Mpx et 8192 px par côté|Maximal 16,77 MP und 8192 px je Seite|Максимум 16,77 Мп и 8192 пикс. на сторону|Máximo de 16,77 MP e 8192 px por lado
badMask|请在图上保留一部分原图并选中要重绘的区域|Mark an area to edit and keep part of the original|元の部分を残して編集範囲を指定してください|Selecciona una zona y conserva parte de la imagen|Sélectionnez une zone et gardez une partie de l’original|Bereich markieren und Teil des Originals behalten|Выделите область, оставив часть исходного изображения|Marque uma área e preserve parte da imagem
canvasDuration|当前参考素材组合超出时长限制，请缩短时长|Shorten the duration for these references|参照素材に合わせて時間を短くしてください|Reduce la duración para estas referencias|Réduisez la durée pour ces références|Dauer für diese Referenzen kürzen|Сократите длительность для этих образцов|Reduza a duração para estas referências
canvasFrameDuration|已超过首尾帧时长上限，请在模型能力中查看|First and last frame duration exceeded. Check model features.|開始・終了フレームの上限を超えました。モデル機能を確認してください|Duración excesiva con ambos fotogramas. Comprueba los límites.|Durée excessive avec deux images clés. Vérifiez les limites.|Dauer mit Start- und Endbild überschritten. Modellgrenzen prüfen.|Превышена длительность с двумя кадрами. Проверьте ограничения.|Duração excessiva com dois quadros. Confira os limites.
canvasVideoDuration|当前时长不支持多段参考视频|Too many reference videos for this duration|この長さでは複数の動画を参照できません|Demasiados vídeos para esta duración|Trop de vidéos pour cette durée|Zu viele Videos für diese Dauer|Слишком много видео для этой длительности|Vídeos demais para esta duração
canvasFrameResolution|首尾帧模式不支持该分辨率|Resolution not supported with first and last frames|この解像度では開始・終了を指定できません|Resolución incompatible con ambos fotogramas|Résolution incompatible avec ces images clés|Auflösung für Start- und Endbild ungeeignet|Разрешение не подходит для двух кадров|Resolução incompatível com dois quadros`;

// src/locale.js
var rows = `tab|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas|InfCanvas
language|zh|en|ja|es|fr|de|ru|pt
${termsRows}
${projectRows}
${capabilityRows}
numberBoolean|数字转布尔|Number to boolean|数値から真偽値|Número a booleano|Nombre en booléen|Zahl in Wahrheitswert|Число в логику|Número em booleano
booleanNumber|布尔转数字|Boolean to number|真偽値から数値|Booleano a número|Booléen en nombre|Wahrheitswert in Zahl|Логика в число|Booleano em número
textBoolean|文本转布尔|Text to boolean|テキストから真偽値|Texto a booleano|Texte en booléen|Text in Wahrheitswert|Текст в логику|Texto em booleano
variables|变量|Variables|変数|Variables|Variables|Variablen|Переменные|Variáveis
localVariables|局部变量|Local variables|ローカル変数|Variables locales|Variables locales|Lokale Variablen|Локальные переменные|Variáveis locais
varText|文本变量|Text variable|テキスト変数|Variable de texto|Variable de texte|Textvariable|Текстовая переменная|Variável de texto
varNumber|数字变量|Number variable|数値変数|Variable numérica|Variable numérique|Zahlenvariable|Числовая переменная|Variável numérica
varBoolean|布尔变量|Boolean variable|真偽値変数|Variable booleana|Variable booléenne|Boolesche Variable|Логическая переменная|Variável booleana
varImage|图片变量|Image variable|画像変数|Variable de imagen|Variable d’image|Bildvariable|Переменная изображения|Variável de imagem
varAudio|音频变量|Audio variable|音声変数|Variable de audio|Variable audio|Audiovariable|Переменная аудио|Variável de áudio
varVideo|视频变量|Video variable|動画変数|Variable de vídeo|Variable vidéo|Videovariable|Переменная видео|Variável de vídeo
newTypedLocalVariable|新建{type}局部变量|New local variable · {type}|{type}のローカル変数を作成|Nueva variable local · {type}|Nouvelle variable locale · {type}|Neue lokale Variable · {type}|Новая локальная переменная · {type}|Nova variável local · {type}
newTypedVariable|新建{type}|New {type}|{type}を作成|Crear {type}|Créer une {type}|{type} erstellen|Создать · {type}|Criar {type}
readNamed|读取 {name}|Read {name}|{name} を取得|Leer {name}|Lire {name}|{name} lesen|Читать {name}|Ler {name}
writeNamed|编辑 {name}|Set {name}|{name} を設定|Asignar {name}|Définir {name}|{name} setzen|Задать {name}|Definir {name}
variableSettings|变量设置|Variable settings|変数の設定|Ajustes de variable|Paramètres de variable|Variableneinstellungen|Настройка переменной|Configurar variável
variableName|变量名称|Variable name|変数名|Nombre de variable|Nom de la variable|Variablenname|Имя переменной|Nome da variável
variableType|变量类型|Variable type|変数の型|Tipo de variable|Type de variable|Variablentyp|Тип переменной|Tipo de variável
variableInUse|变量已被引用，移除相关读写节点后可改类型|Remove readers and setters before changing the type.|型の変更前に読み書きノードを削除してください|Quita los nodos de lectura y asignación para cambiar el tipo.|Retirer les nœuds de lecture et d’écriture avant de changer de type.|Vor dem Typwechsel Lese- und Schreibknoten entfernen.|Удалите узлы чтения и записи, чтобы изменить тип.|Remova os nós de leitura e escrita antes de trocar o tipo.
separatedVariables|已拆分旧画布的变量。需要写入的步骤请从 Start 接线。|Variables were separated. Connect writes to Start in the desired order.|変数を分離しました。代入は Start から順に接続してください。|Variables separadas. Conecta las asignaciones desde Start en el orden deseado.|Variables séparées. Reliez les affectations depuis Start dans l’ordre voulu.|Variablen getrennt. Zuweisungen ab Start in der gewünschten Reihenfolge verbinden.|Переменные отделены. Соедините присваивания по порядку от Start.|Variáveis separadas. Conecte as atribuições a partir de Start na ordem desejada.
undefinedValue|未定义|Undefined|未定義|Sin definir|Non définie|Nicht definiert|Не определено|Indefinido
deleteVariable|删除变量|Delete variable|変数を削除|Eliminar variable|Supprimer la variable|Variable löschen|Удалить переменную|Excluir variável
deleteVariableHint|删除此变量？相关的读取和赋值节点需要重新选择变量。可撤销。|Delete this variable? Its readers and setters will need another variable. This can be undone.|変数を削除しますか？読み書きノードでは変数の再選択が必要です。元に戻せます。|¿Eliminar esta variable? Los nodos que la usaban tendrán que elegir otra. Se puede deshacer.|Supprimer la variable ? Les nœuds devront en choisir une autre. Action réversible.|Variable löschen? Betroffene Knoten benötigen eine neue Variable. Rückgängig möglich.|Удалить переменную? Узлам понадобится другая переменная. Можно отменить.|Excluir esta variável? Os nós precisarão de outra variável. É possível desfazer.
useInitial|设置初始值|Set initial value|初期値を設定|Definir valor inicial|Définir la valeur initiale|Anfangswert festlegen|Задать начальное значение|Definir valor inicial
exec|执行|Execution|実行|Ejecución|Exécution|Ausführung|Выполнение|Execução
execHint|从 Start 的白色箭头拉线，按顺序连接赋值、生成或子工作流节点|Connect the white arrow on Start to setters, tasks or subworkflows in order.|Start の白い矢印から、代入・生成・サブフローの順序をつなぎます|Conecta la flecha blanca de Start a asignaciones, tareas o subflujos en orden.|Relier la flèche blanche de Start aux affectations, tâches ou sous-flux dans l’ordre.|Den weißen Pfeil von Start der Reihe nach mit Zuweisungen, Aufgaben oder Unterabläufen verbinden.|Соедините белую стрелку Start с присваиваниями, задачами и подпроцессами по порядку.|Ligue a seta branca de Start às atribuições, tarefas ou subfluxos na ordem desejada.
runStart|从 Start 运行|Run from Start|Start から実行|Ejecutar desde Start|Exécuter depuis Start|Ab Start ausführen|Запустить от Start|Executar do Start
execOccupied|此执行端口已有连线，按 Alt 单击可断开|Execution pin occupied. Alt-click to disconnect.|実行端子は接続済みです。Alt＋クリックで切断|Puerto de ejecución ocupado. Alt + clic para desconectar.|Port d’exécution occupé. Alt + clic pour déconnecter.|Ausführungsanschluss belegt. Alt-Klick zum Trennen.|Разъём выполнения занят. Alt + щелчок отключает связь.|Porta de execução ocupada. Alt + clique para desconectar.
assignmentOrder|请检查执行线，先运行提供此值的节点|Check the execution order. Run the step that supplies this value first.|実行順を確認し、この値を渡すノードを先に実行してください|Revisa el orden. Ejecuta primero el nodo que da este valor.|Vérifier l’ordre. Exécuter d’abord le nœud qui fournit cette valeur.|Reihenfolge prüfen. Zuerst den Knoten ausführen, der diesen Wert liefert.|Проверьте порядок. Сначала выполните узел, который передаёт значение.|Confira a ordem. Execute primeiro o nó que fornece o valor.
splitLocal|请一起选中此局部变量的所有读写节点，或通过子工作流端口传递值|Select all readers and setters of this local variable, or pass its value through a port.|このローカル変数の読み書きノードをすべて選択するか、ポートで値を渡してください|Selecciona todos los nodos de esta variable local o pasa su valor por un puerto.|Sélectionner toutes les lectures et écritures de cette variable locale ou passer sa valeur par un port.|Alle Lese- und Schreibknoten der lokalen Variable auswählen oder den Wert über einen Anschluss übergeben.|Выберите все узлы этой локальной переменной или передайте её значение через порт.|Selecione todos os nós dessa variável local ou passe o valor por uma porta.
detachedWrite|未接入 Start|Not connected to Start|Start に未接続|Sin conexión a Start|Non relié à Start|Nicht mit Start verbunden|Нет связи со Start|Sem conexão com Start
assignValue|赋值|Set value|代入|Asignar|Affecter|Wert setzen|Присвоить|Atribuir
variableInput|连接素材|Connect media|素材を接続|Conectar recurso|Relier un média|Medien verbinden|Подключите медиа|Conectar mídia
newVarHint|点名称管理变量，拖到画布或点省略号选择读取或编辑|Click the name for settings. Drag to the canvas or use the menu to read or set.|名前をクリックして設定。ドラッグまたはメニューで読み書きします|Pulsa el nombre para configurar. Arrastra o abre el menú para leer o asignar.|Cliquer sur le nom pour configurer. Glisser ou ouvrir le menu pour lire ou écrire.|Name für Einstellungen anklicken. Zum Lesen oder Setzen ziehen oder Menü öffnen.|Нажмите на имя для настройки. Перетащите или откройте меню для чтения или записи.|Clique no nome para configurar. Arraste ou abra o menu para ler ou atribuir.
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
emptyVariables|点 ＋ 新建，或从端口拉线创建|Use + or right-click a port to create a variable.|＋ またはポートを右クリックして作成|Usa + o haz clic derecho en un puerto.|Utiliser + ou le clic droit sur un port.|Mit + oder Rechtsklick auf einen Anschluss erstellen.|Нажмите + или щёлкните порт правой кнопкой.|Use + ou clique com o botão direito em uma porta.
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
examples|模板库|Template library|テンプレートライブラリ|Biblioteca de plantillas|Bibliothèque de modèles|Vorlagenbibliothek|Библиотека шаблонов|Biblioteca de modelos
recipeHint|点击模板添加到画布。画布已有内容时，带 Start 连线的模板会在独立子工作流中打开。|Click a template to add it. On a populated canvas, templates wired to Start open in a new subworkflow.|クリックして追加します。作業中のキャンバスでは Start に接続されたテンプレートが新しいサブフローで開きます。|Haz clic para añadir. En un lienzo con contenido, las plantillas con Start se abren en un subflujo.|Cliquer pour ajouter. Sur un canevas occupé, les modèles reliés à Start s’ouvrent dans un sous-flux.|Zum Einfügen anklicken. Auf belegten Arbeitsflächen öffnen Vorlagen mit Start-Verbindung einen Teilablauf.|Нажмите для добавления. На непустом холсте шаблоны со связью Start открываются в новом подпроцессе.|Clique para adicionar. Em uma tela com conteúdo, modelos ligados a Start abrem em um subfluxo.
findTemplate|搜索模板|Search templates|テンプレートを検索|Buscar plantillas|Rechercher un modèle|Vorlagen suchen|Поиск шаблонов|Buscar modelos
saveSelection|选区存为模板|Save selection as template|選択範囲をテンプレートに保存|Guardar selección como plantilla|Créer à partir de la sélection|Auswahl als Vorlage speichern|Сохранить выделение как шаблон|Salvar seleção como modelo
saveTemplate|保存模板|Save template|テンプレートを保存|Guardar plantilla|Enregistrer le modèle|Vorlage speichern|Сохранить шаблон|Salvar modelo
editTemplate|编辑模板|Edit template|テンプレートを編集|Editar plantilla|Modifier le modèle|Vorlage bearbeiten|Изменить шаблон|Editar modelo
templateTitle|模板名称|Template name|テンプレート名|Nombre de la plantilla|Nom du modèle|Vorlagenname|Название шаблона|Nome do modelo
templateNote|说明（选填）|Description (optional)|説明（任意）|Descripción (opcional)|Description (facultatif)|Beschreibung (optional)|Описание (необязательно)|Descrição (opcional)
templateSize|{n} 个节点|{n} nodes|ノード {n} 個|{n} nodos|{n} nœuds|{n} Knoten|Узлов {n}|{n} nós
templatePrivacy|提示词、链接和输入素材将保存在本地模板库，可在其他对话中使用。运行结果不保存。|Prompts, URLs and input files are saved locally for use in other conversations. Run results are omitted.|プロンプト、リンク、入力素材をローカルに保存し、他の会話で利用できます。実行結果は保存しません。|Las instrucciones, enlaces y archivos de entrada se guardan localmente para otras conversaciones. Se omiten los resultados.|Les consignes, liens et fichiers d’entrée sont conservés en local pour les autres conversations. Les résultats sont exclus.|Prompts, Links und Eingaben werden lokal für andere Chats gespeichert. Ergebnisse werden ausgelassen.|Промпты, ссылки и файлы сохранятся локально для других чатов. Результаты не сохраняются.|Comandos, links e arquivos de entrada ficam salvos localmente para outras conversas. Os resultados são omitidos.
templateSaved|模板已保存|Template saved|保存しました|Plantilla guardada|Modèle enregistré|Vorlage gespeichert|Шаблон сохранён|Modelo salvo
templateInFlow|已在新子工作流中打开模板|Opened in a new subworkflow|新しいサブフローで開きました|Plantilla abierta en un subflujo|Modèle ouvert dans un sous-flux|Im neuen Teilablauf geöffnet|Шаблон открыт в новом подпроцессе|Modelo aberto em um novo subfluxo
templateExists|存在同名模板，是否覆盖？|A template with this name exists. Overwrite it?|同名のテンプレートがあります。上書きしますか？|Ya existe una plantilla con ese nombre. ¿Sobrescribirla?|Un modèle porte déjà ce nom. Le remplacer ?|Eine Vorlage mit diesem Namen ist vorhanden. Überschreiben?|Шаблон с таким названием уже есть. Заменить?|Já existe um modelo com esse nome. Substituir?
overwriteTemplate|覆盖|Overwrite|上書き|Sobrescribir|Remplacer|Überschreiben|Заменить|Substituir
deleteTemplateConfirm|从模板库删除这个模板？已放到画布上的节点会保留。|Delete this template from the library? Nodes on the canvas will stay.|このテンプレートを削除しますか？キャンバス上のノードは残ります。|¿Eliminar la plantilla? Los nodos del lienzo se conservarán.|Supprimer ce modèle ? Les nœuds du canevas seront conservés.|Vorlage löschen? Knoten auf der Arbeitsfläche bleiben erhalten.|Удалить шаблон? Узлы на холсте сохранятся.|Excluir o modelo? Os nós na tela serão mantidos.
discardTemplate|放弃修改|Discard changes|変更を破棄|Descartar cambios|Abandonner|Änderungen verwerfen|Отменить правки|Descartar alterações
discardTemplateHint|退出编辑并放弃未保存的模板修改？|Close the template and discard unsaved changes?|保存せずにテンプレートを閉じますか？|¿Salir sin guardar los cambios de la plantilla?|Quitter sans enregistrer les modifications du modèle ?|Vorlage ohne Speichern schließen?|Закрыть шаблон без сохранения изменений?|Sair sem salvar as alterações no modelo?
templatesChanged|模板库已在其他窗口更新。请核对后重试，或换个名称保存。|The library changed in another window. Review it and retry or save under another name.|別の画面で更新されました。確認して再試行するか、別名で保存してください。|La biblioteca cambió en otra ventana. Revisa y reintenta o usa otro nombre.|La bibliothèque a changé. Vérifier puis réessayer ou enregistrer sous un autre nom.|Bibliothek in anderem Fenster geändert. Prüfen und erneut versuchen oder anderen Namen wählen.|Библиотека изменилась. Проверьте и повторите или сохраните под другим именем.|A biblioteca mudou em outra janela. Confira e tente de novo ou use outro nome.
noTemplates|选中画布上的节点，右键选择「选区存为模板」。|Select nodes and choose Save selection as template from the context menu.|ノードを選択し、右クリックでテンプレートに保存できます。|Selecciona nodos y guarda la selección como plantilla desde el menú contextual.|Sélectionner des nœuds puis enregistrer la sélection dans le menu contextuel.|Knoten auswählen und per Rechtsklick als Vorlage speichern.|Выделите узлы и сохраните их как шаблон через контекстное меню.|Selecione nós e salve a seleção como modelo no menu de contexto.
${templateRows}
sceneText|场景文案|Scene text|場面の文章|Texto de escena|Texte de la scène|Szenentext|Текст сцены|Texto da cena
runningTotal|累计值|Running total|累計|Acumulado|Cumul|Zwischensumme|Сумма|Acumulado
finalTotal|最终结果|Final total|最終結果|Resultado final|Total final|Ergebnis|Итог|Total final
sampleMotion|镜头沿水面缓慢推进，水面泛起涟漪。|Track slowly across the water as ripples spread.|波紋が広がる水面をゆっくりと前進する。|Avanza lentamente sobre el agua mientras se forman ondas.|Avancer lentement sur l’eau tandis que des rides se forment.|Langsam über das Wasser fahren, während sich Wellen ausbreiten.|Камера медленно движется над водой, расходится рябь.|Avance devagar sobre a água enquanto as ondulações se espalham.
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
controlFlow|流程控制|Flow control|フロー制御|Control de flujo|Contrôle du flux|Ablaufsteuerung|Управление потоком|Controle de fluxo
execBranch|条件分支|Branch|条件分岐|Bifurcación|Branchement|Verzweigung|Условие|Condição
sequence|并行序列|Parallel sequence|並列シーケンス|Secuencia paralela|Séquence parallèle|Parallele Sequenz|Параллельные ветви|Sequência paralela
forLoop|For 循环|For loop|For ループ|Bucle For|Boucle For|For-Schleife|Цикл For|Laço For
firstIndex|起始值|First|開始値|Inicio|Début|Startwert|Начало|Início
lastIndex|结束值|Last|終了値|Fin|Fin|Endwert|Конец|Fim
loopStep|步长|Step|増分|Paso|Pas|Schritt|Шаг|Passo
loopIndex|索引|Index|インデックス|Índice|Indice|Index|Индекс|Índice
loopBody|循环体|Loop body|ループ本体|Cuerpo|Corps|Schleife|Тело цикла|Corpo
arm|分支|Branch|分岐|Rama|Branche|Zweig|Ветвь|Ramo
armCount|分支数|Branches|分岐数|Ramas|Branches|Zweige|Ветви|Ramos
addArm|添加并行分支|Add parallel branch|並列分岐を追加|Añadir rama paralela|Ajouter une branche parallèle|Parallelen Zweig hinzufügen|Добавить параллельную ветвь|Adicionar ramo paralelo
removeArm|移除末尾分支|Remove last branch|最後の分岐を削除|Quitar última rama|Supprimer la dernière branche|Letzten Zweig entfernen|Убрать последнюю ветвь|Remover último ramo
onCompleted|完成|Completed|完了|Al terminar|Terminé|Abgeschlossen|Готово|Concluído
execBranchHint|根据条件只运行真或假其中一路，执行完再从「完成」继续。|Run only the True or False path, then continue from Completed.|真か偽の一方を実行し、完了へ進みます。|Ejecuta solo Verdadero o Falso y continúa al terminar.|Exécuter Vrai ou Faux, puis passer à Terminé.|Nur Wahr oder Falsch ausführen, dann fortfahren.|Выполняется одна ветвь, затем выход «Готово».|Executa apenas Verdadeiro ou Falso e continua ao concluir.
sequenceHint|各分支同时启动，执行线汇合后继续。只在用到生成结果时等待。|Branches start together and rejoin at Completed. Wait for generated results only when used.|各分岐を同時に開始し、完了で合流します。生成結果は使う時にだけ待ちます。|Las ramas empiezan juntas y se reúnen al terminar. Los resultados se esperan cuando se usan.|Les branches démarrent ensemble puis se rejoignent. Les générations sont attendues à leur utilisation.|Zweige starten zusammen und laufen wieder zusammen. Auf erzeugte Ergebnisse wird erst bei Bedarf gewartet.|Ветви стартуют вместе и сходятся в конце. Ожидание генерации только при использовании результата.|Os ramos começam juntos e voltam a se unir. A geração só aguarda quando o resultado é usado.
forLoopHint|包含结束值。每轮执行完循环体再更新索引，负步长可倒序。|Includes the last index. Finish each pass before the next. Use a negative step to count down.|終了値を含み、各回の終了後に進みます。負の増分で降順になります。|Incluye el final. Espera cada vuelta y admite pasos negativos.|Fin incluse. Chaque tour attend le précédent. Pas négatif pour décompter.|Endwert inklusive. Jeder Durchlauf wartet auf den vorherigen. Negativer Schritt zählt abwärts.|Конец включён. Шаг выполняется после завершения тела. Отрицательный шаг для обратного счёта.|Inclui o fim. Cada volta aguarda a anterior. Passo negativo para ordem inversa.
parallelWrite|多个并行分支写入同一个变量。请分开保存，或在「完成」后赋值。|Parallel branches write the same variable. Use separate variables or assign after Completed.|並列分岐が同じ変数に書き込みます。変数を分けるか、完了後に代入してください。|Varias ramas escriben la misma variable. Usa variables distintas o asigna al terminar.|Des branches écrivent la même variable. Séparer les variables ou affecter après la fin.|Mehrere Zweige schreiben dieselbe Variable. Getrennte Variablen nutzen oder danach zuweisen.|Параллельные ветви меняют одну переменную. Разделите их или присвойте значение после завершения.|Vários ramos gravam na mesma variável. Use variáveis diferentes ou atribua ao concluir.
parallelDependency|并行分支共用同一项任务。请把这项任务接到并行序列之前。|Run the shared task before the parallel sequence.|共有タスクを並列処理の前に実行してください。|Ejecuta la tarea compartida antes de la secuencia paralela.|Exécuter la tâche partagée avant la séquence parallèle.|Gemeinsame Aufgabe vor der parallelen Sequenz ausführen.|Выполните общую задачу до параллельных ветвей.|Execute a tarefa compartilhada antes da sequência paralela.
parallelLimit|并行任务超过 12 个，请分组运行。|More than 12 concurrent tasks. Split into groups.|同時実行は 12 件までです。グループに分けてください。|Máximo de 12 tareas simultáneas. Divide el trabajo.|Maximum de 12 tâches simultanées. Former des groupes.|Maximal 12 gleichzeitige Aufgaben. In Gruppen aufteilen.|Не более 12 одновременных задач. Разбейте на группы.|Máximo de 12 tarefas simultâneas. Divida em grupos.
loopStepInvalid|起始值、结束值和步长须为整数，步长不能为 0。|Use whole numbers and a nonzero step.|整数を指定し、増分は 0 以外にしてください。|Usa enteros y un paso distinto de cero.|Utiliser des entiers et un pas non nul.|Ganze Zahlen und Schritt ungleich null verwenden.|Нужны целые числа и ненулевой шаг.|Use números inteiros e passo diferente de zero.
iterationLimit|单个循环最多执行 100 轮，请缩小范围或增大步长。|Limit each loop to 100 passes. Reduce the range or increase the step.|ループは 100 回までです。範囲を狭めるか増分を大きくしてください。|Máximo de 100 vueltas. Reduce el rango o aumenta el paso.|Maximum de 100 tours. Réduire la plage ou augmenter le pas.|Maximal 100 Durchläufe. Bereich verkleinern oder Schritt vergrößern.|До 100 итераций. Уменьшите диапазон или увеличьте шаг.|Até 100 voltas. Reduza o intervalo ou aumente o passo.
executionLimit|执行步骤超过 2000 个，请减少循环轮数。|Over 2,000 steps. Reduce the loop counts.|2,000 ステップを超えました。ループ回数を減らしてください。|Más de 2000 pasos. Reduce las iteraciones.|Plus de 2 000 étapes. Réduire le nombre de tours.|Über 2000 Schritte. Weniger Durchläufe verwenden.|Больше 2000 шагов. Уменьшите число итераций.|Mais de 2000 etapas. Reduza as repetições.
loopPending|运行前需要确定循环次数，请为范围和步长提供已知数值。|The loop count must be known before running. Supply a known range and step.|実行前に回数を確定できる範囲と増分を指定してください。|Indica el rango y el paso antes de ejecutar.|Fournir la plage et le pas avant de lancer la boucle.|Bereich und Schritt vor dem Start festlegen.|До запуска укажите известные границы и шаг цикла.|Informe intervalo e passo conhecidos antes de executar.
loopIndexUnavailable|索引仅在循环体内可用。要在完成后使用，请先存入变量。|The index is available inside the loop body. Save it to a variable to use it afterward.|インデックスはループ内のみ有効です。後で使うには変数に保存してください。|El índice solo está disponible en el bucle. Guárdalo en una variable para usarlo después.|Indice disponible dans la boucle. Le stocker dans une variable pour le réutiliser ensuite.|Index nur im Schleifenkörper verfügbar. Für später in einer Variable speichern.|Индекс доступен в теле цикла. Сохраните его в переменной для дальнейшего использования.|O índice só existe no corpo do laço. Salve-o em uma variável para uso posterior.
runMaximum|条件取决于运行结果。以下为可能产生费用的请求上限，实际只运行命中的分支。|A condition depends on a result. This is the maximum billable request count. Only the matching path will run.|結果に応じて分岐します。表示は課金対象の最大件数です。選ばれた経路のみ実行します。|La condición depende del resultado. Se muestra el máximo de solicitudes de pago. Solo se ejecuta la rama elegida.|La condition dépend du résultat. Le maximum de requêtes payantes est affiché. Seule la branche choisie sera exécutée.|Die Bedingung hängt vom Ergebnis ab. Angegeben ist die Höchstzahl kostenpflichtiger Anfragen. Nur der gewählte Zweig läuft.|Условие зависит от результата. Указан максимум платных запросов. Запустится только выбранная ветвь.|A condição depende do resultado. Este é o limite de solicitações pagas. Só o ramo escolhido será executado.
runCount|将提交以下生成任务，可能产生费用。|These requests may incur charges.|次の生成を実行します。料金がかかる場合があります。|Las siguientes tareas pueden generar cargos.|Ces requêtes peuvent être facturées.|Diese Aufträge können Kosten verursachen.|За следующие запросы может взиматься плата.|As solicitações a seguir podem ter custos.
running|生成中|Generating|生成中|Generando|Génération|Läuft|Создание|Gerando
waitingInput|等待输入|Waiting for input|入力待ち|Espera datos|Attend l’entrée|Warte auf Eingabe|Ждёт данные|Aguarda entrada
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
importHint|替换当前画布？可撤销。素材文件仍保存在原项目目录。|Replace the canvas? This can be undone. Files stay in the original project.|置き換えますか？元に戻せます。素材は元のプロジェクトに残ります。|¿Reemplazar? Se puede deshacer. Los archivos quedan en el proyecto original.|Remplacer le canevas ? Action réversible. Les fichiers restent dans le projet initial.|Ersetzen? Rückgängig möglich. Dateien bleiben im ursprünglichen Projekt.|Заменить холст? Действие обратимо. Файлы остаются в исходном проекте.|Substituir? É possível desfazer. Os arquivos ficam no projeto original.
exportHint|工作流包含提示词和链接，不含媒体文件|Includes prompts and URLs. Media files stay in this project.|プロンプトと URL のみ。素材はプロジェクトに残ります。|Incluye prompts y enlaces. No incluye archivos.|Inclut les prompts et liens, sans fichiers.|Mit Prompts und Links, ohne Mediendateien.|С запросами и ссылками, без файлов.|Inclui prompts e links, sem arquivos.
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
var style_default = '/* A narrow page scrolls the board and the floating composer together.\n   Only the active conversation gets a minimum width, never the DSH shell. */\n[data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page {\n  --mi-min-page:480px; min-width:0; min-height:0; overflow-x:auto!important; overflow-y:hidden!important;\n  scrollbar-width:auto!important; scrollbar-color:auto!important; overscroll-behavior-x:contain;\n}\n/* Explicit scrollbar styling also keeps the horizontal rail discoverable\n   when DSH uses overlay scrollbars on other parts of the application. */\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar:horizontal {\n  display:block!important; height:12px!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-track:horizontal {\n  background:var(--dsw-alias-bg-module-platform,#22242a);\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal {\n  border-radius:10px!important; border:2px solid transparent!important;\n  background:var(--dsw-alias-label-tertiary,#848a99) padding-box!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal:hover {\n  background:var(--dsw-alias-label-secondary,#a5a9b5) padding-box!important;\n}\n[data-slot="conversation.view"]:has(> .mi-root), .mi-page { display:flex; flex:1 1 auto }\n[data-mi-workspace], [data-slot="conversation.view"]:has(> .mi-root) > .mi-root, .mi-page > .mi-root {\n  min-width:var(--mi-min-page,480px)!important;\n}\n.mi-page { position:fixed; inset:0; z-index:2147483000 }\n.mi-root {\n  --bg:#f5f7fa; --card:#fff; --base:#fff; --surface:#f3f5f8; --inside:#f7f9fb; --ghost:#e8edf4;\n  --ink:#1b2333; --muted:#5e6a7c; --light:#748096; --edge:#d8dee8; --line:#e6eaf0; --dot:#d6dce5;\n  --primary:#346be3; --accent:#2f67e2; --press:#e7efff; --danger:#cf3040; --good:#23a77f;\n  --number:#007b97; --boolean:#c03a76; --enum:#ae5415;\n  --text:#148565; --image:#3975dd; --video:#895ed5; --audio:#bd7413; --node-shadow:0 4px 12px #1523440b,0 1px 2px #15234408;\n  --float-shadow:0 5px 18px #15234411,0 1px 3px #15234409; --popup-shadow:0 14px 48px #10234426,0 2px 6px #10234412;\n  color-scheme:light;\n  font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;\n  color:var(--ink); background:var(--bg); display:flex; position:relative; flex:1 1 auto; flex-direction:column;\n  min-width:0; width:100%; height:100%; min-height:340px; overflow:hidden; isolation:isolate;\n  container-type:inline-size; text-align:left; user-select:none; -webkit-app-region:no-drag;\n}\n.mi-root[data-theme=dark] {\n  --bg:#151619; --card:#24262b; --base:#1d1f23; --surface:#303238; --inside:#1b1d21; --ghost:#383b42;\n  --ink:#eef0f5; --muted:#b0b6c2; --light:#9098a7; --edge:#3b3e46; --line:#33363d; --dot:#32353c;\n  --primary:#77a6ff; --accent:#426fdb; --press:#273a5b; --danger:#ff6575; --good:#56d1a4;\n  --number:#47d5fa; --boolean:#ff86ba; --enum:#ff9657;\n  --text:#50d4ad; --image:#7faaff; --video:#b193fa; --audio:#f0bc63;\n  --node-shadow:0 5px 14px #0002,0 1px 3px #0002; --float-shadow:0 6px 20px #0003,0 2px 4px #0002;\n  --popup-shadow:0 16px 54px #0007,0 3px 12px #0003; color-scheme:dark;\n}\n.mi-root [data-kind=number] { --type:var(--number) }\n.mi-root [data-kind=boolean] { --type:var(--boolean) }\n.mi-root [data-kind=enum] { --type:var(--enum) }\n.mi-root [data-kind=text] { --type:var(--text) }\n.mi-root [data-kind=image] { --type:var(--image) }\n.mi-root [data-kind=audio] { --type:var(--audio) }\n.mi-root [data-kind=video] { --type:var(--video) }\n.mi-root *, .mi-root *::before, .mi-root *::after { box-sizing:border-box }\n.mi-root :is(button,textarea,input,select) { margin:0; font:inherit; color:inherit; background:none; padding:0; outline:none; border:0; box-shadow:none; min-width:0; text-transform:none; letter-spacing:normal }\n.mi-root :is(button,select,a) { cursor:pointer; touch-action:manipulation }\n.mi-root button:disabled { opacity:.43; cursor:not-allowed }\n.mi-root :is(button,a):focus-visible { outline:2px solid var(--primary); outline-offset:1px }\n.mi-root :is(textarea,input) { user-select:text; cursor:text; caret-color:var(--primary) }\n.mi-root :is(p,h4,ol) { margin:0 }\n.mi-root .mi-icon { flex:none; display:block; pointer-events:none; max-width:none }\n.mi-root .mi-btn {\n  height:30px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center;\n  color:var(--muted); gap:6px; padding:0 10px; white-space:nowrap; text-decoration:none; flex:none; font-size:12px;\n  font-weight:500; transition:background .12s,color .12s,box-shadow .12s;\n}\n.mi-root .mi-square { width:30px; padding:0 }\n.mi-root .mi-btn:not(:disabled):hover { background:var(--ghost); color:var(--ink) }\n.mi-root .mi-btn:not(:disabled):active { box-shadow:inset 0 0 0 18px #0001 }\n.mi-root .mi-btn[aria-pressed=true] { color:var(--primary); background:var(--press) }\n.mi-root .mi-primary { background:var(--accent); color:white; padding-inline:13px; box-shadow:inset 0 1px 0 #fff2 }\n.mi-root .mi-btn.mi-primary:not(:disabled):hover { background:color-mix(in srgb,var(--accent) 90%,white); color:white }\n.mi-root .mi-stop, .mi-root .mi-problem { color:var(--danger) }\n.mi-root .mi-stop { background:color-mix(in srgb,var(--danger) 10%,transparent) }\n.mi-root .mi-group { display:flex; gap:3px; align-items:center; flex:none }\n.mi-root .mi-divider { height:15px; width:1px; margin:0 5px; background:var(--edge) }\n.mi-root hr { margin:4px 2px; height:1px; width:calc(100% - 4px); border:0; flex:none; background:var(--line) }\n.mi-page .mi-root.mi-expanded { min-height:0; height:100% }\n.mi-root .mi-toolbar {\n  min-height:48px; padding:0 12px; background:var(--base); border-bottom:1px solid var(--line); display:flex;\n  align-items:center; justify-content:space-between; gap:8px; position:relative; z-index:3;\n}\n.mi-root .mi-toolbar .mi-brand { color:var(--primary); margin:0 5px }\n.mi-root .mi-save { margin-left:4px; display:flex; align-items:center; gap:6px; font-size:11px; color:var(--light); max-width:135px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-save i { width:6px; height:6px; background:var(--good); border-radius:50%; flex:none }\n.mi-root .mi-save.saving i { background:var(--audio) }\n.mi-root .mi-save:is(.saveFailed,.conflict) { font-size:12px; color:var(--danger) }\n.mi-root .mi-save:is(.saveFailed,.conflict) i { background:currentColor }\n.mi-root .mi-actions { gap:5px }\n.mi-root .mi-actions .mi-primary { margin-right:4px }\n.mi-root .mi-content-area { flex:1; position:relative; min-height:0; overflow:hidden; container-type:size }\n.mi-root .mi-stage, .mi-root .mi-gate {\n  position:absolute; inset:0; overflow:hidden; touch-action:none; outline:none; overscroll-behavior:none;\n}\n.mi-root .mi-world { position:absolute; left:0; top:0; width:0; height:0; overflow:visible; transform-origin:0 0; will-change:transform }\n.mi-root .mi-stage.mi-hand, .mi-root .mi-hand .mi-node { cursor:grab }\n.mi-root .mi-stage.mi-panning, .mi-root .mi-panning * { cursor:grabbing!important }\n.mi-root .mi-stage.mi-linking { cursor:crosshair }\n.mi-root .mi-box { position:absolute; pointer-events:none; border:1px solid var(--primary); background:color-mix(in srgb,var(--primary) 12%,transparent); border-radius:3px }\n.mi-root .mi-drop { position:absolute; inset:10px; border-radius:12px; display:grid; place-content:center; pointer-events:none; background:color-mix(in srgb,var(--press) 90%,transparent); color:var(--primary); border:2px dashed var(--primary); z-index:8 }\n.mi-root .mi-float { position:absolute; background:var(--card); border:1px solid var(--edge); border-radius:12px; box-shadow:var(--float-shadow); z-index:2 }\n.mi-root .mi-palette { display:flex; gap:3px; align-items:center; flex-direction:column; top:calc(50% - 16px); transform:translateY(-50%); padding:5px; left:14px }\n.mi-root .mi-palette .mi-square { width:34px; height:34px; color:var(--type,var(--muted)); border-radius:8px }\n.mi-root .mi-palette .mi-square[data-kind]:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 13%,transparent) }\n.mi-root .mi-palette .mi-add { background:var(--press); color:var(--primary) }\n.mi-root .mi-zoom { left:14px; bottom:14px; padding:4px; display:flex; gap:1px; align-items:center; border-radius:10px }\n.mi-root .mi-zoom .mi-btn { height:26px }\n.mi-root .mi-zoom .mi-percent { font-size:12px; font-variant-numeric:tabular-nums; min-width:50px; color:var(--ink); padding:0 5px }\n.mi-root .mi-minimap { right:14px; bottom:14px; width:146px; height:auto; cursor:crosshair; touch-action:none; opacity:.9 }\n.mi-root .mi-tip, .mi-root .mi-toast { padding:9px 14px; border-radius:20px; max-width:90%; left:50%; transform:translateX(-50%); font-size:12px; pointer-events:none; text-align:center; z-index:5; display:flex; align-items:center; gap:7px }\n.mi-root .mi-tip { bottom:62px; color:var(--muted) }\n.mi-root .mi-toast { top:14px }\n.mi-root .mi-welcome, .mi-root .mi-gate-message {\n  position:absolute; display:flex; flex-direction:column; align-items:center; gap:9px; width:min(440px,78%); text-align:center;\n  left:50%; top:48%; transform:translate(-50%,-50%); pointer-events:none;\n}\n.mi-root .mi-welcome::before, .mi-root .mi-gate-message::before { content:""; position:absolute; inset:-36px; z-index:-1; background:radial-gradient(ellipse closest-side,var(--bg) 48%,transparent) }\n.mi-root .mi-art { width:226px; max-width:78%; height:auto; margin-bottom:7px }\n.mi-root .mi-welcome strong, .mi-root .mi-gate-message strong { font-size:19px; line-height:1.4; letter-spacing:.1px; font-weight:600 }\n.mi-root .mi-welcome p, .mi-root .mi-gate p { font-size:13px; color:var(--muted); line-height:1.65 }\n.mi-root .mi-welcome .mi-group { gap:10px; margin-top:11px; justify-content:center; flex-wrap:wrap }\n.mi-root .mi-welcome .mi-btn, .mi-root .mi-gate .mi-btn { height:34px; pointer-events:auto; font-size:13px; padding-inline:14px; border-radius:8px }\n.mi-root .mi-welcome .mi-btn:not(.mi-primary), .mi-root .mi-gate .mi-btn { border:1px solid var(--edge); background:var(--card); color:var(--ink) }\n.mi-root .mi-gate { filter:grayscale(1); background-color:color-mix(in srgb,var(--bg) 92%,#888); }\n.mi-root .mi-gate-message { top:50%; max-width:90%; pointer-events:auto; gap:14px; }\n.mi-root .mi-gate-message strong { font-size:17px }\n.mi-root .mi-ghost { position:absolute; inset:0; opacity:.10; display:grid; place-items:center; pointer-events:none }\n.mi-root .mi-ghost .mi-art { width:460px; transform:scale(1.9); filter:blur(2px) }\n\n/* Nodes and wires use one common world transform and the same typed color tokens. */\n.mi-root .mi-wires { position:absolute; top:0; left:0; overflow:visible; pointer-events:none; fill:none }\n.mi-root .mi-wire { color:var(--type); pointer-events:stroke; cursor:pointer }\n.mi-root .mi-wire.is-broken { color:var(--danger) }\n.mi-root .mi-wire-main, .mi-root .mi-wire-draft { stroke:currentColor; stroke-width:2.4; stroke-linecap:round; fill:none; vector-effect:non-scaling-stroke; pointer-events:none }\n.mi-root .mi-wire-draft { stroke:var(--type); stroke-dasharray:5 5 }\n.mi-root .mi-wire-hit { stroke:transparent; stroke-width:16; vector-effect:non-scaling-stroke }\n.mi-root .mi-wire.is-broken .mi-wire-main { stroke-width:2.6; stroke-dasharray:6 5 }\n.mi-root .mi-wire:is(.is-selected,:hover) .mi-wire-main { stroke-width:3.4; filter:drop-shadow(0 0 4px currentColor) }\n.mi-root .mi-wire-point { opacity:0; pointer-events:all }\n.mi-root .mi-wire:is(.is-selected,.is-broken,:hover) .mi-wire-point { opacity:1 }\n.mi-root .mi-wire-point circle { stroke:currentColor; fill:var(--card); stroke-width:1.6 }\n.mi-root .mi-wire-point path { stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.8 }\n.mi-root .mi-node {\n  position:absolute; left:0; top:0; background:var(--card); border:1px solid var(--edge); border-radius:15px;\n  box-shadow:var(--node-shadow); z-index:1; cursor:default; color:var(--ink); font-size:13px; text-align:left;\n}\n.mi-root .mi-node.is-selected {\n  border-color:var(--type); z-index:2; box-shadow:0 0 0 2px color-mix(in srgb,var(--type) 20%,transparent), var(--node-shadow)\n}\n.mi-root .mi-node.is-moving { z-index:4; cursor:grabbing }\n.mi-root .mi-node:focus-within { z-index:3 }\n.mi-root .mi-node.is-running { border-color:var(--type); box-shadow:0 0 20px color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-head {\n  position:absolute; inset:0 0 auto; height:44px; display:flex; gap:9px; align-items:center; padding:0 9px 0 12px;\n  cursor:grab; border-bottom:1px solid var(--line); border-radius:14px 14px 0 0;\n  background:linear-gradient(105deg,color-mix(in srgb,var(--type) 8%,transparent),transparent 84%);\n}\n.mi-root .is-moving .mi-head, .mi-root .mi-head:active { cursor:grabbing }\n.mi-root .mi-head .mi-chip { width:25px; height:25px; border-radius:7px; background:color-mix(in srgb,var(--type) 14%,transparent); color:var(--type); display:grid; place-items:center; flex:none }\n.mi-root .mi-head strong { white-space:nowrap; text-overflow:ellipsis; overflow:hidden; font-size:13px; font-weight:600; letter-spacing:.1px }\n.mi-root .mi-head small { font:11px/1 ui-monospace,Consolas,monospace; color:var(--light); margin-right:auto }\n.mi-root .mi-head .mi-more { width:24px; height:24px; flex:none; color:var(--light) }\n.mi-root .mi-pin { position:absolute; height:24px; display:flex; align-items:center; transform:translateY(-50%); gap:5px; font-size:11.5px; line-height:1.1; color:var(--muted) }\n.mi-root .mi-in { left:-13px }\n.mi-root .mi-out { right:-13px; flex-direction:row-reverse }\n.mi-root .mi-pin .mi-port { display:grid; place-content:center; width:24px; height:24px; cursor:crosshair; border-radius:50%; margin:0 -3px 0 0; flex:none }\n.mi-root .mi-out .mi-port { margin:0 0 0 -3px }\n.mi-root .mi-port span { display:block; width:13px; height:13px; border-radius:50%; border:2px solid var(--type); background:var(--base); box-shadow:0 0 0 2px var(--card); transition:transform .12s }\n.mi-root .mi-port span, .mi-root .mi-save i, .mi-root .mi-legend i, .mi-root .mi-model-inputs i { corner-shape:round }\n.mi-root .mi-pin.is-connected .mi-port span { background:var(--type); border-color:var(--type) }\n.mi-root .mi-pin .mi-port:disabled { opacity:1; cursor:not-allowed }\n.mi-root .mi-pin:not(.is-disabled) .mi-port:hover span, .mi-root .mi-pin.is-target .mi-port span { transform:scale(1.3); box-shadow:0 0 0 4px color-mix(in srgb,var(--type) 23%,transparent) }\n.mi-root .mi-pin.is-target .mi-pin-label { color:var(--type) }\n.mi-root .mi-pin.is-disabled .mi-port { cursor:not-allowed }\n.mi-root .mi-pin.is-disabled .mi-port span { border-color:color-mix(in srgb,var(--light) 58%,var(--edge)); background:var(--surface) }\n.mi-root .mi-pin.is-disabled .mi-pin-label { color:var(--light); opacity:.7; text-decoration:line-through }\n.mi-root .mi-pin.is-broken .mi-port span { border-color:var(--danger) }\n.mi-root .mi-pin.is-broken.is-disabled .mi-port span { border-color:var(--light) }\n.mi-root .mi-pin.is-broken .mi-pin-label { color:var(--danger); opacity:1 }\n.mi-root .mi-pin .mi-plus, .mi-root .mi-pin .mi-count { height:16px; background:var(--surface); font-size:10px; display:inline-flex; align-items:center; justify-content:center; border-radius:5px; padding:0 4px }\n.mi-root .mi-pin .mi-plus { width:16px; color:var(--type); padding:0 }\n.mi-root .mi-pin .mi-plus:hover, .mi-root .mi-pin .mi-count:hover { background:var(--ghost) }\n.mi-root .mi-content { padding:0 12px 11px; display:flex; flex-direction:column; gap:9px }\n.mi-root .mi-model-row { display:flex; align-items:center; gap:6px; padding-top:3px }\n.mi-root .mi-model {\n  border-radius:7px; padding:0 8px; display:flex; flex:1; align-items:center; gap:7px; background:var(--surface); height:32px; text-align:left;\n}\n.mi-root .mi-model:hover { background:var(--ghost) }\n.mi-root .mi-model strong { flex:1; font-size:12px; font-weight:500; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }\n.mi-root .mi-provider { max-width:36%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted); font-size:11px; padding-right:7px; border-right:1px solid var(--edge) }\n.mi-root .mi-model .mi-icon, .mi-root .mi-muted { color:var(--light) }\n.mi-root .mi-params { border:1px solid var(--edge); height:32px; width:32px }\n.mi-root .mi-prompt, .mi-root .mi-text-source { border:1px solid var(--line); border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-prompt:focus-within, .mi-root .mi-text-source:focus { border-color:color-mix(in srgb,var(--type) 64%,var(--edge)) }\n.mi-root .mi-node textarea { width:100%; resize:none; padding:9px 10px; display:block; font-size:12.5px; line-height:1.6; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain }\n.mi-root .mi-node textarea::placeholder, .mi-root .mi-node input::placeholder { color:var(--light); opacity:.86 }\n.mi-root .mi-prompt textarea { height:69px; border:0 }\n.mi-root .mi-text-source { height:113px }\n.mi-root .mi-text-open { position:absolute; left:9px; top:51px; gap:4px; height:24px; padding:0 6px; font-size:11.5px }\n.mi-root .mi-fixed textarea:disabled, .mi-root .mi-field-line :is(input,select):disabled {\n  color:var(--muted); -webkit-text-fill-color:var(--muted); cursor:not-allowed; background:var(--surface); opacity:.84\n}\n.mi-root .mi-field-line { display:flex; align-items:center; gap:8px; height:31px; font-size:12px; min-width:0 }\n.mi-root .mi-field-line>span { width:38%; color:var(--muted); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-field-line :is(input,select), .mi-root .mi-node .mi-format {\n  padding:5px 8px; flex:1 1 auto; width:0; height:31px; border-radius:7px; border:1px solid var(--line); background:var(--inside)\n}\n.mi-root .mi-field-line :is(input,select):focus, .mi-root .mi-node .mi-format:focus { border-color:var(--primary) }\n.mi-root .mi-field-line.is-broken :is(input,select) { border-color:var(--danger) }\n.mi-root .mi-field-line.is-broken>span { color:var(--danger) }\n.mi-root .mi-size-picker { position:relative; display:flex; align-items:center; flex:1; min-width:0 }\n.mi-root .mi-size-picker.is-custom input { padding-right:30px }\n.mi-root .mi-size-picker.is-custom select { position:absolute; right:0; width:29px; height:100%; opacity:0 }\n.mi-root .mi-size-picker.is-custom .mi-icon { position:absolute; right:8px; color:var(--muted) }\n.mi-root .mi-size-picker.is-custom:focus-within input { border-color:var(--primary) }\n.mi-root .mi-part-controls { display:flex; position:absolute; top:52px; left:12px; align-items:center; height:24px; gap:5px; font-size:11px; color:var(--muted) }\n.mi-root .mi-part-controls .mi-btn { width:22px; height:22px; background:var(--surface) }\n.mi-root .mi-field-line.mi-part>span { width:26px; color:var(--text); text-align:center }\n.mi-root .mi-node .mi-format { height:55px; width:100% }\n.mi-root .mi-combined { height:48px; padding:6px 8px; white-space:pre-wrap; word-break:break-word; overflow:auto; overscroll-behavior:contain;\n  color:var(--text); font-size:12px; line-height:1.5; border-radius:7px; background:color-mix(in srgb,var(--text) 7%,transparent); user-select:text }\n.mi-root .mi-prompt-tools { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 6px 5px; height:32px }\n.mi-root .mi-prompt-open { width:24px; height:24px; margin-left:auto }\n.mi-root .mi-preset { height:24px; position:relative; display:flex; align-items:center; color:var(--muted); font-size:11.5px; padding:0 4px; gap:4px; min-width:0; border-radius:5px }\n.mi-root .mi-preset span, .mi-root .mi-meta { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-preset:hover { background:var(--surface) }\n.mi-root .mi-preset.is-active { color:var(--type) }\n.mi-root .mi-preset select { position:absolute; inset:0; width:100%; height:100%; opacity:0 }\n.mi-root option { color:var(--ink); background:var(--card) }\n.mi-root .mi-ai { font-size:11.5px; height:24px; padding:0 5px; gap:4px; color:var(--video); max-width:50%; overflow:hidden }\n.mi-root .mi-run-row { display:flex; gap:6px; align-items:center; height:31px }\n.mi-root .mi-run-row .mi-btn:not(.mi-generate) { padding:0 4px; height:25px; font-size:11px }\n.mi-root .mi-run-row .mi-expand-fields { gap:4px; min-width:0; flex-shrink:1 }\n.mi-root .mi-expand-fields span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mi-root .mi-meta { flex:1; font-size:11px; color:var(--light) }\n.mi-root .mi-generate { color:var(--type); font-weight:600; background:color-mix(in srgb,var(--type) 13%,transparent); min-width:78px; padding:0 14px; height:29px }\n.mi-root .mi-generate.is-waiting:disabled { opacity:1; color:var(--muted); background:var(--ghost); cursor:progress; padding-inline:8px }\n.mi-root .mi-btn.mi-generate:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-issue.mi-ignored span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-issue { display:flex; align-items:center; gap:6px; font-size:11.5px; color:var(--danger); overflow-wrap:anywhere }\n.mi-root .mi-source { display:flex; flex-direction:column; gap:8px }\n.mi-root .mi-upload { display:flex; gap:9px; flex-direction:column; justify-content:center; align-items:center; height:124px; border:1px dashed var(--edge); border-radius:8px; color:var(--muted); font-size:12px; background:var(--inside) }\n.mi-root .mi-upload:hover { border-color:var(--type); color:var(--type) }\n.mi-root .mi-url, .mi-root .mi-search { display:flex; align-items:center; gap:6px; background:var(--inside); border:1px solid var(--edge); border-radius:7px; padding:0 9px; height:34px; color:var(--light); font-size:12px; flex:none }\n.mi-root .mi-url input, .mi-root .mi-search input { flex:1; height:100%; color:var(--ink); border:0 }\n.mi-root .mi-preview { display:grid; place-items:center; position:relative; height:160px; border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-preview .mi-thumb { cursor:zoom-in; width:100%; height:160px; padding:0 }\n.mi-root .mi-preview :is(img,video,audio) { display:block; width:100%; height:100%; object-fit:contain; min-width:0; max-height:160px }\n.mi-root .mi-preview video { background:#0e0f10 }\n.mi-root .mi-audio-preview { padding-right:30px; height:52px }\n.mi-root .mi-preview-tools { display:flex; gap:4px; position:absolute; top:6px; right:6px; opacity:0; transition:opacity .12s }\n.mi-root .mi-preview:hover .mi-preview-tools, .mi-root .mi-preview-tools:focus-within, .mi-root .mi-audio-preview .mi-preview-tools { opacity:1 }\n.mi-root .mi-audio-preview .mi-preview-tools { top:13px; right:2px }\n.mi-root .mi-preview-tools .mi-btn { width:26px; height:26px; background:var(--card); box-shadow:0 1px 4px #0002 }\n.mi-root .mi-file-error { display:block; font-size:11px; padding:5px 12px; color:var(--muted); text-align:center }\n\n.mi-root .mi-popover {\n  border-radius:13px; background:var(--card); border:1px solid var(--edge); color:var(--ink); box-shadow:var(--popup-shadow);\n  font-size:13px; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain;\n}\n.mi-root .mi-menu { position:absolute; padding:6px; z-index:10; width:min(248px,96%); max-height:calc(100% - 12px); outline:none }\n.mi-root .mi-menu-models { width:min(312px,96%); display:flex; flex-direction:column; max-height:min(366px,100% - 12px); overflow:hidden }\n.mi-root .mi-menu-models > button { flex:none }\n.mi-root .mi-menu .mi-search { margin-bottom:5px; height:32px }\n.mi-root .mi-model-list { overflow:auto; overscroll-behavior:contain; min-height:0; scrollbar-width:thin }\n.mi-root .mi-menu .mi-model-back { color:var(--muted); font-weight:500; margin-bottom:3px }\n.mi-root .mi-menu > small,.mi-root .mi-model-list > small { display:block; font-weight:500; color:var(--light); padding:6px 9px 4px; font-size:11px }\n.mi-root .mi-menu > small.mi-problem { color:var(--danger); font-size:12px }\n.mi-root .mi-menu-row { display:flex; align-items:center; gap:10px; text-align:left; width:100%; min-height:32px; padding:6px 9px; font-size:12.5px; border-radius:7px }\n.mi-root .mi-menu-row > span { flex:1; min-width:0; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-menu-row > .mi-icon { color:var(--type, var(--muted)) }\n.mi-root .mi-menu-row.is-danger, .mi-root .mi-menu-row.is-danger .mi-icon { color:var(--danger) }\n.mi-root .mi-menu-row:not(:disabled):hover, .mi-root .mi-menu-row:not(:disabled):focus-visible { background:var(--surface) }\n.mi-root .mi-menu-row.is-active { background:var(--press); color:var(--primary) }\n.mi-root .mi-menu-row em { display:block; font-size:11px; font-style:normal; color:var(--light); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-model-inputs { display:flex; gap:3px; padding-top:4px }\n.mi-root .mi-model-inputs i, .mi-root .mi-legend i { width:6px; height:6px; display:inline-block; background:var(--type); border-radius:50% }\n.mi-root kbd { font:inherit; font-size:11px; line-height:1.4; color:var(--light); white-space:nowrap; margin-left:auto }\n.mi-root dialog.mi-dialog {\n  z-index:90; position:fixed; top:0; bottom:0; left:0; right:0; margin:auto; padding:0;\n  width:min(440px,calc(100vw - 26px)); max-height:calc(100dvh - 44px); outline:none;\n}\n.mi-root dialog.mi-dialog::backdrop { background:#080b125e; backdrop-filter:blur(2px) }\n.mi-root .mi-dialog > div { padding:17px 19px 19px }\n.mi-root .mi-dialog header, .mi-root .mi-dialog footer { display:flex; align-items:center; gap:8px }\n.mi-root .mi-dialog header { font-size:15px; font-weight:600; margin-bottom:13px; justify-content:space-between }\n.mi-root .mi-dialog footer { justify-content:flex-end; margin-top:16px; flex-wrap:wrap; font-size:12px }\n.mi-root .mi-dialog h4 { font-size:13px; margin:16px 0 7px }\n.mi-root .mi-dialog :is(p,ol) { font-size:13px; margin:10px 0; line-height:1.65; overflow-wrap:anywhere }\n.mi-root .mi-dialog ol { padding-left:20px }\n.mi-root .mi-dialog p.mi-detail { color:var(--muted); font-size:12px }\n.mi-root .mi-dialog p.mi-recipe { white-space:pre-wrap; padding:10px 12px; border-radius:9px; background:var(--inside); font-size:12px; max-height:185px; overflow:auto; user-select:text }\n.mi-root .mi-dialog input, .mi-root .mi-dialog textarea, .mi-root .mi-dialog select {\n  display:block; width:100%; border-radius:7px; border:1px solid var(--edge); padding:8px 9px; font-size:13px;\n  line-height:1.5; background:var(--inside); color:var(--ink);\n}\n.mi-root .mi-dialog :is(input,select,textarea):focus { border-color:var(--primary) }\n.mi-root .mi-dialog .mi-suggestion { min-height:160px; resize:vertical }\n.mi-root dialog.mi-dialog-openPrompt { width:min(620px,94vw) }\n.mi-root .mi-dialog .mi-long-prompt { min-height:min(35vh,260px); padding:12px; resize:vertical; line-height:1.7 }\n.mi-root .mi-dialog footer small { margin-right:auto; color:var(--light); font-variant-numeric:tabular-nums }\n.mi-root .mi-fields { display:grid; gap:9px }\n.mi-root .mi-dialog .mi-search-fields { position:sticky; top:1px; z-index:1; margin-bottom:10px; box-shadow:0 0 0 5px var(--card) }\n.mi-root .mi-search-fields input[type=search] { border:0; padding:0; font-size:12px; outline:none }\n.mi-root .mi-search-fields:focus-within { border-color:var(--primary) }\n.mi-root .mi-search-fields small { font-size:11px; font-variant-numeric:tabular-nums }\n.mi-root .mi-fields .mi-field-line>span { text-overflow:clip; overflow-wrap:anywhere; white-space:normal }\n.mi-root .mi-fields .mi-field-line { height:auto; min-height:31px }\n.mi-root .mi-ref-row, .mi-root .mi-support { display:flex; align-items:center; gap:6px; padding:5px; color:var(--muted); font-size:12px }\n.mi-root .mi-support span { margin-left:auto }\n.mi-root :is(.mi-ref-row,.mi-support) > .mi-icon { color:var(--type) }\n.mi-root .mi-ref-row span { color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:0 }\n.mi-root .mi-ref-row.is-broken span { color:var(--danger) }\n.mi-root dialog:is(.mi-dialog-preview,.mi-dialog-history) { width:min(800px,92vw) }\n.mi-root .mi-large { display:grid; place-items:center; border-radius:9px; overflow:hidden; background:var(--inside) }\n.mi-root .mi-large :is(video,img,audio) { width:100%; max-height:62vh; object-fit:contain }\n.mi-root dialog.mi-dialog-shortcuts { width:min(600px,94vw) }\n.mi-root .mi-legend { display:flex; flex-wrap:wrap; gap:15px }\n.mi-root .mi-legend span { display:flex; align-items:center; gap:5px; color:var(--type); font-weight:500 }\n.mi-root .mi-legend i { width:9px; height:9px }\n.mi-root .mi-shortcuts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:6px 22px; margin-top:15px }\n.mi-root .mi-shortcuts span { font-size:12px; color:var(--muted); padding:4px 0; display:flex; align-items:center; gap:10px; justify-content:space-between }\n.mi-root .mi-shortcuts kbd { padding:2px 6px; border:1px solid var(--edge); border-radius:5px; color:var(--ink); background:var(--inside) }\n@container (max-width:615px) {\n  .mi-root .mi-toolbar { gap:4px; padding:0 7px; min-height:44px }\n  .mi-root .mi-save.saved,.mi-root .mi-save.saving,.mi-root .mi-wide { display:none }\n  .mi-root .mi-group { gap:1px }\n  .mi-root .mi-toolbar .mi-btn { width:28px; height:28px }\n  .mi-root .mi-actions .mi-primary { padding:0 9px; width:auto }\n  .mi-root .mi-welcome { left:53%; width:69% }\n}\n@container (max-width:440px) {\n  .mi-root .mi-actions .mi-primary span,.mi-root .mi-toolbar .mi-brand { display:none }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:auto }\n  .mi-root .mi-palette { left:5px; padding:3px }\n  .mi-root .mi-palette .mi-square { width:29px; height:29px }\n  .mi-root .mi-zoom { left:8px; bottom:8px; padding:3px }\n  .mi-root .mi-welcome { left:55% }\n  .mi-root .mi-welcome strong { font-size:16px }\n  .mi-root .mi-welcome p { font-size:12px }\n  .mi-root .mi-welcome .mi-group { gap:5px }\n}\n@container (max-width:310px) {\n  .mi-root .mi-toolbar { gap:1px; padding-inline:4px; overflow-x:auto; scrollbar-width:thin }\n  .mi-root .mi-toolbar .mi-btn,.mi-root .mi-zoom .mi-square { width:24px; min-width:24px }\n  .mi-root .mi-toolbar .mi-divider { margin:0 1px }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:0 }\n  .mi-root .mi-welcome .mi-art { width:135px }\n  .mi-root .mi-welcome p { display:none }\n  .mi-root .mi-welcome strong { font-size:14px }\n  .mi-root .mi-zoom { max-width:calc(100% - 16px); left:50%; transform:translateX(-50%) }\n  .mi-root .mi-zoom .mi-percent { min-width:38px }\n}\n@container (max-height:390px) {\n  .mi-root .mi-palette { top:42%; gap:0; padding:3px }\n  .mi-root .mi-palette .mi-square { height:29px }\n  .mi-root .mi-palette hr { margin-block:2px }\n  .mi-root .mi-welcome .mi-art { width:160px; margin-bottom:0 }\n  .mi-root .mi-welcome { gap:4px; top:43% }\n}\n@media (prefers-reduced-motion:reduce) { .mi-root * { transition:none!important } }\n';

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
.mi-root .mi-port-rows { max-height:clamp(80px,calc((100dvh - 372px)/2),248px); overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; padding-right:3px; margin-right:-3px }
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

/* White execution arrows and round typed data pins share the same geometry. */
.mi-root .mi-control .mi-head { height:40px; gap:6px }
.mi-root .mi-control .mi-head strong { margin-right:auto }
.mi-root .mi-control .mi-head small { display:none }
.mi-root .mi-control .mi-head .mi-square { flex:none; width:22px; height:25px; padding:0 }
.mi-root .mi-control .mi-chip { width:22px; height:22px }
.mi-root .mi-control .mi-content { gap:5px; padding-inline:15px }
.mi-root .mi-control .mi-tool-line { width:61%; gap:6px }
.mi-root .mi-control .mi-tool-line>span { width:45% }
.mi-root .mi-control .mi-tool-line input:not([type=checkbox]) { padding:3px 6px; font-variant-numeric:tabular-nums }
.mi-root .mi-control.is-broken { border-color:var(--danger) }
.mi-root .mi-control-label {
  position:absolute; right:16px; top:0; transform:translateY(-50%); font-size:12px; line-height:28px;
  text-align:right; max-width:31%; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;
}
.mi-root .mi-control .mi-index { color:var(--type); font-weight:500 }
.mi-root .mi-control .mi-completed,.mi-root .mi-control[data-role=sequence] .mi-control-label { left:15px; max-width:none }
.mi-root .mi-control .mi-completed { line-height:35px; border-top:1px solid var(--line); font-weight:500 }
.mi-root .mi-control[data-role=sequence] [data-arm^="exec:"] {
  display:flex; align-items:center; gap:10px; font-variant-numeric:tabular-nums
}
.mi-root .mi-control[data-role=sequence] [data-arm^="exec:"]::before {
  content:""; flex:1; border-top:1px dashed var(--edge)
}
.mi-root [data-kind=exec] { --type:var(--ink) }
.mi-root .mi-exec-pin {
  display:grid; place-items:center; position:absolute; z-index:2; top:19px; width:24px; height:24px;
  transform:translateY(-50%); color:var(--type); border-radius:7px; cursor:crosshair; padding:0;
}
.mi-root .mi-exec-in { left:-13px }
.mi-root .mi-exec-out { right:-13px }
.mi-root .mi-exec-pin svg { fill:var(--card); overflow:visible; pointer-events:none }
.mi-root .mi-exec-pin.is-connected svg { fill:currentColor }
.mi-root .mi-exec-pin:is(:hover,:focus-visible,.is-target) { color:var(--primary); background:var(--press) }
.mi-root .mi-node:has(>.mi-exec-in)>.mi-head { padding-left:15px }
.mi-root .mi-node:has(>.mi-exec-out)>.mi-head { padding-right:15px }
.mi-root .mi-entry .mi-head { height:100%; border:0; border-radius:inherit; padding-left:11px }
.mi-root .mi-entry .mi-head>.mi-btn { color:var(--type) }
.mi-root .mi-entry .mi-head>.mi-btn:not(:disabled):hover { background:var(--press) }
.mi-root .mi-add-main>.mi-create-variable { flex:none; margin:0 0 4px; background:color-mix(in srgb,var(--type,var(--primary)) 8%,transparent) }
.mi-root .mi-menu-access { width:218px }
.mi-root .mi-library-item:focus-within { background:var(--surface) }
.mi-root .mi-media-input { color:var(--muted); font-size:12px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; text-align:right }
.mi-root .mi-variable-settings { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; font-size:13px }
.mi-root .mi-variable-settings>label { display:flex; flex-direction:column; gap:6px; font-size:12px; color:var(--muted) }
.mi-root .mi-variable-settings .mi-default-toggle { cursor:pointer; flex-direction:row; align-items:center; gap:8px; color:var(--ink) }
.mi-root .mi-variable-settings .mi-default-toggle input { appearance:auto; padding:0; width:15px; height:15px; accent-color:var(--type) }
.mi-root .mi-variable-settings textarea { resize:vertical; min-height:72px; max-height:35vh }
.mi-root .mi-variable-settings .mi-field-line { display:flex; min-height:34px; align-items:center }
.mi-root .mi-variable-settings .mi-field-line :is(input,select) { height:36px; width:100%; padding:6px 9px }
.mi-root .mi-variable-settings :is(select,input):disabled { opacity:.65 }
.mi-root .mi-variable-settings p { margin:0 }
.mi-root .mi-variable-settings footer { margin-top:4px }
.mi-root .mi-variable-settings footer .mi-btn:has(.mi-icon):first-child:not(.mi-primary) { margin-right:auto; color:var(--danger) }
.mi-root .mi-asset-default { display:flex; align-items:center; flex-wrap:wrap; gap:7px }
.mi-root .mi-asset-default .mi-btn { color:var(--type); background:var(--surface) }
.mi-root .mi-asset-default span { flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.mi-root .mi-asset-default input[hidden] { display:none }
`;

// src/tools.css
var tools_default = "\n.mi-root dialog.mi-dialog-examples { width:min(826px,calc(100vw - 28px)) }\n.mi-root .mi-template-filter { display:flex; align-items:center; gap:10px; flex-wrap:wrap }\n.mi-root .mi-template-filter .mi-search { flex:1; min-width:min(210px,100%); height:34px; padding-inline:10px; color:var(--muted) }\n.mi-root .mi-template-filter .mi-search input { padding:0; height:100%; border:0; background:none; min-width:0; font-size:13px }\n.mi-root .mi-template-filter .mi-search:focus-within { border-color:var(--primary) }\n.mi-root .mi-template-filter small { font-size:11px; font-variant-numeric:tabular-nums }\n.mi-root .mi-template-filter .mi-primary { height:33px; font-size:12px; flex:none }\n.mi-root .mi-examples {\n  display:grid; grid-template-columns:repeat(auto-fit,minmax(min(232px,100%),1fr)); gap:10px; padding:2px;\n  max-height:max(164px,calc(78dvh - 145px)); overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;\n}\n.mi-root .mi-template-tile { position:relative; display:flex; min-width:0 }\n.mi-root .mi-template-tile>button {\n  flex:1; min-width:0; border:1px solid var(--edge); border-radius:12px; background:var(--inside);\n  padding:14px; text-align:start; display:flex; flex-direction:column; gap:7px;\n}\n.mi-root .mi-template-tile>button:is(:hover,:focus-visible):not(:disabled) { background:var(--surface); border-color:var(--primary) }\n.mi-root .mi-template-tile>button span { display:flex; gap:5px; align-items:center; color:var(--light); margin-bottom:4px }\n.mi-root .mi-template-tile>button i {\n  display:grid; width:29px; height:29px; place-items:center; color:var(--type,var(--primary)); border-radius:8px;\n  background:color-mix(in srgb,var(--type,var(--primary)) 13%,transparent)\n}\n.mi-root .mi-template-tile strong { font-size:13px; font-weight:600; max-width:100%; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }\n.mi-root .mi-template-tile small { font-size:12px; color:var(--muted); line-height:1.55; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere }\n.mi-root .mi-template-tools { display:flex; align-items:center; position:absolute; top:12px; right:9px; gap:1px }\n.mi-root .mi-template-tools .mi-square { width:26px; height:27px; color:var(--muted) }\n.mi-root .mi-template-tools .mi-template-delete:hover { color:var(--danger) }\n.mi-root .mi-template-empty { padding:24px 8px; color:var(--muted); text-align:center }\n.mi-root .mi-template-form>label { display:flex; flex-direction:column; gap:6px; font-size:12px; margin-bottom:13px; color:var(--muted) }\n.mi-root .mi-template-form textarea { resize:vertical; min-height:76px }\n.mi-root .mi-template-confirm { overflow-wrap:anywhere; font-size:14px; padding-top:8px }\n.mi-root .mi-template-strip {\n  display:flex; align-items:center; gap:8px; flex:none; padding:5px 12px; border-bottom:1px solid var(--line);\n  background:color-mix(in srgb,var(--primary) 8%,var(--card)); font-size:12px;\n}\n.mi-root .mi-template-strip strong { flex:1; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }\n.mi-root .mi-template-strip .mi-btn { height:27px; font-size:12px; flex:none }\n@container (height < 335px) { .mi-root .mi-welcome .mi-art { display:none } }\n\n/* Workflow tools share the canvas theme. Keep overlays and media controls\n   scoped so host dialogs, including the chat composer, keep their own styles. */\n.mi-root .mi-menu-add { padding:0; overflow:visible }\n.mi-root .mi-add-main, .mi-root .mi-add-sub { padding:6px; width:100% }\n.mi-root .mi-add-main { display:flex; flex-direction:column; overflow:hidden; max-height:inherit }\n.mi-root .mi-add-sub { position:absolute; overscroll-behavior:contain; z-index:1 }\n.mi-root .mi-add-main .mi-search:focus-within { border-color:var(--primary) }\n.mi-root .mi-menu-row > .mi-add-count { flex:none; font-size:11px; color:var(--muted); font-variant-numeric:tabular-nums }\n.mi-root .mi-menu-row.is-active > :is(.mi-icon,.mi-add-count) { color:inherit }\n.mi-root .mi-add-back { flex:none; color:var(--muted); margin-bottom:4px }\n.mi-root .mi-dialog .mi-use-hint { display:flex; gap:8px; background:var(--inside); border-radius:8px; padding:9px 12px; line-height:1.6 }\n.mi-root .mi-use-hint .mi-icon { margin-top:2px }\n.mi-root .mi-add-list { overflow:auto; overscroll-behavior:contain; min-height:0; scrollbar-width:thin }\n.mi-root .mi-add-list > small { display:block; padding:9px 9px 4px; font-size:11px; font-weight:500; color:var(--light) }\n.mi-root .mi-wire.is-inactive:not(.is-broken,.is-selected):not(:hover) { opacity:.38 }\n.mi-root .mi-wire.is-inactive .mi-wire-main { stroke-dasharray:5 5 }\n.mi-root .mi-tool-hint { position:absolute; top:55px; left:14px; font-size:11px; line-height:18px; color:var(--light) }\n.mi-root .mi-tool-area { display:flex; flex-direction:column; gap:3px }\n.mi-root .mi-tool-area > div { height:19px; display:flex; align-items:center; gap:5px; color:var(--muted); font-size:12px }\n.mi-root .mi-tool-area .mi-btn { margin-left:auto; width:22px; height:19px }\n.mi-root .mi-tool-area textarea { flex:1; min-height:0 }\n.mi-root .mi-tool-area textarea:disabled { opacity:.7; cursor:not-allowed; background:var(--surface); color:var(--muted); -webkit-text-fill-color:var(--muted) }\n.mi-root .mi-tool-line > span { flex:none; width:42% }\n.mi-root .mi-tool-line:has(small) { gap:3px }\n.mi-root .mi-tool-line:has(small) > span { width:30% }\n.mi-root .mi-tool-line .mi-square { width:23px; height:27px; flex:none }\n.mi-root .mi-tool-line small { font-size:11px; color:var(--muted); margin:0 5px 0 2px; white-space:nowrap }\n.mi-root .mi-tool-line select { text-overflow:ellipsis }\n.mi-root .mi-text-result { height:76px; flex:none; position:relative; border:1px solid var(--line); border-radius:9px; overflow:hidden; background:var(--inside); display:flex; flex-direction:column }\n.mi-root .mi-text-result textarea { flex:1; min-height:0; width:100%; border:none; background:transparent; padding:7px 28px 7px 9px; white-space:pre-wrap; font-size:12px; cursor:text }\n.mi-root .mi-text-result > div { display:flex; height:22px; flex:none }\n.mi-root .mi-text-result i { flex:1 }\n.mi-root .mi-text-result .mi-square { position:absolute; bottom:3px; right:7px; width:23px; height:23px; color:var(--muted); background:var(--card) }\n.mi-root .mi-tool-footer .mi-meta { min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-expand-batch { color:var(--primary); flex:none }\n.mi-root .mi-batch-preview { max-height:42vh; overflow:auto; overflow-wrap:anywhere }\n.mi-root .mi-wipe { position:relative; background:var(--inside); border-radius:10px; overflow:hidden; display:grid; place-items:center; height:180px; color:var(--muted) }\n.mi-root .mi-wipe img, .mi-root .mi-wipe input[type=range] { position:absolute; inset:0; padding:0; margin:0; width:100%; height:100%; object-fit:contain; pointer-events:none }\n.mi-root .mi-wipe input[type=range] { pointer-events:auto; cursor:ew-resize; opacity:0; touch-action:none }\n.mi-root .mi-wipe:focus-within { outline:2px solid var(--primary) }\n.mi-root .mi-wipe > span { position:absolute; top:0; bottom:0; width:2px; background:white; box-shadow:0 0 3px #0007; transform:translateX(-1px) }\n.mi-root .mi-wipe > span::before { content:'‹ ›'; color:#383838; background:white; width:24px; height:24px; line-height:22px; text-align:center; border-radius:50%; position:absolute; top:50%; left:1px; transform:translate(-50%,-50%); box-shadow:0 1px 6px #0004; font:bold 16px/22px sans-serif }\n.mi-root .mi-wipe b { position:absolute; top:8px; left:8px; color:white; background:#0009; padding:3px 7px; border-radius:6px; font:600 12px/16px system-ui }\n.mi-root .mi-wipe b+b { left:auto; right:8px }\n.mi-root .mi-wipe .mi-btn { width:24px; height:24px; position:absolute; bottom:6px; right:6px; background:var(--card) }\n.mi-root dialog.mi-dialog-compare { width:min(92vw,1080px) }\n.mi-root .mi-dialog-compare .mi-wipe { height:min(72vh,720px) }\n.mi-root .mi-dialog-compare .mi-wipe .mi-btn { display:none }\n.mi-root dialog:is(.mi-dialog-textResult,.mi-dialog-editText) { width:min(82vw,760px) }\n.mi-root .mi-dialog .mi-wipe input[type=range] { height:100%; width:100%; cursor:ew-resize }\n.mi-root .mi-frame {\n  position:absolute; left:0; top:0; pointer-events:none; border-radius:17px; border:1.5px solid color-mix(in srgb,var(--tint) 54%,transparent);\n  background:color-mix(in srgb,var(--tint) 6%,transparent); color:var(--ink);\n}\n.mi-root .mi-frame.is-selected { border-color:var(--tint); box-shadow:0 0 0 2.5px color-mix(in srgb,var(--tint) 24%,transparent) }\n.mi-root .mi-frame header {\n  pointer-events:auto; display:flex; align-items:center; gap:8px; padding:0 9px 0 14px; height:42px; cursor:grab;\n  background:color-mix(in srgb,var(--tint) 20%,var(--card)); border-radius:15px 15px 0 0;\n  border-bottom:1px solid color-mix(in srgb,var(--tint) 25%,transparent);\n}\n.mi-root .mi-world[data-overview] .mi-frame:not(.is-selected) header strong { font-size:var(--mi-caption); line-height:1.05; font-weight:650 }\n.mi-root .mi-world[data-overview] .mi-frame:not(.is-selected) header small,\n.mi-root .mi-world[data-overview] .mi-frame header:not(:hover) :is(.mi-btn,span,.mi-icon) { display:none }\n.mi-root .mi-world[data-overview] .mi-frame header { padding-inline:16px; height:48px }\n.mi-root .mi-world[data-overview] .mi-resize-frame { transform:scale(1.5); transform-origin:right bottom }\n.mi-root .mi-frame [data-frame-field] { cursor:default }\n.mi-root .mi-frame :is(.mi-frame-title,.mi-frame-note) {\n  display:block; width:100%; padding:0 4px; resize:none; color:var(--ink); background:var(--inside);\n  border-radius:4px; border:0; outline:1px solid var(--tint); cursor:text; user-select:text;\n}\n.mi-root .mi-frame .mi-frame-title { font-size:14px; line-height:20px; height:20px; font-weight:650 }\n.mi-root .mi-frame .mi-frame-note { font-size:12px; line-height:17px; height:17px; white-space:pre; scrollbar-width:none }\n.mi-root .mi-frame header:active { cursor:grabbing }\n.mi-root .mi-frame header>div { flex:1; min-width:0; text-align:left }\n.mi-root .mi-frame header strong, .mi-root .mi-frame header small { display:block; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-frame header strong { font-size:14px; line-height:19px; font-weight:650 }\n.mi-root .mi-frame header small { color:var(--muted); font-size:11px; line-height:15px }\n.mi-root .mi-frame header>.mi-icon { color:color-mix(in srgb,var(--tint) 80%,var(--ink)); flex:none }\n.mi-root .mi-frame header>span { display:block; font-size:11px; padding:1px 6px; background:color-mix(in srgb,var(--card) 65%,transparent); border-radius:6px; font-variant-numeric:tabular-nums }\n.mi-root .mi-frame header .mi-btn { width:24px; height:24px; color:var(--muted); flex:none }\n.mi-root .mi-resize-frame { pointer-events:auto; display:grid; place-items:center; position:absolute; bottom:-3px; right:-3px; width:30px; height:30px; color:var(--tint); cursor:nwse-resize; touch-action:none }\n.mi-root .mi-frame-form textarea { margin-top:12px; height:115px; resize:vertical; line-height:1.5 }\n.mi-root .mi-swatches { display:flex; gap:12px; margin:16px 0 8px }\n.mi-root .mi-swatch { display:grid; place-items:center; width:26px; height:26px; border-radius:50%; color:#16191e }\n.mi-root .mi-swatch[aria-pressed=true] { outline:1px solid var(--ink); outline-offset:3px }\n@container (height < 360px) {\n  .mi-root .mi-palette { top:calc(50% - 16px); max-height:calc(100% - 55px); overflow:auto; scrollbar-width:none }\n  .mi-root .mi-palette > * { flex-shrink:0 }\n}\n\n.mi-root .mi-node .mi-scalar-result { color:var(--type); font-size:12px; font-weight:600; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }\n.mi-root .mi-tool-line.is-inactive > span { opacity:.65 }\n.mi-root .mi-field-line.mi-enum-target > :is(div,select), .mi-root .mi-negative .mi-prompt-tools span {\n  text-overflow:ellipsis; overflow:hidden; white-space:nowrap; min-width:0; font-size:12px;\n}\n.mi-root .mi-field-line.mi-enum-target > div { padding:0 5px; color:var(--muted) }\n.mi-root .mi-negative .mi-prompt-tools span { color:var(--muted); padding-left:4px }\n.mi-root .mi-dialog .mi-negative textarea { width:100%; padding:8px; resize:vertical }\n\n.mi-root .mi-node.mi-convert { min-width:0; display:grid; place-items:center; cursor:grab; border-radius:14px; color:var(--muted) }\n.mi-root .mi-node.mi-convert:active { cursor:grabbing }\n.mi-root .mi-node.mi-convert.is-broken { border-color:var(--danger); color:var(--danger) }\n\n/* A native checkbox keeps keyboard, focus and indeterminate state available\n   both in the node and in the model settings dialog. */\n.mi-root .mi-checkbox { flex:1; min-width:0; display:flex; align-items:center; gap:3px }\n.mi-root .mi-checkbox label { display:flex; min-width:0; align-items:center; gap:8px; flex:1; height:27px; cursor:pointer }\n.mi-root .mi-checkbox label span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mi-root .mi-checkbox label:has(:disabled) { cursor:not-allowed; color:var(--muted) }\n.mi-root .mi-checkbox label:has(:indeterminate) { color:var(--muted) }\n.mi-root .mi-checkbox .mi-inherit { height:24px; width:24px }\n.mi-root .mi-field-line .mi-checkbox input[type=checkbox] {\n  appearance:auto; cursor:inherit; flex:none; width:16px; height:16px; padding:0;\n  border:0; accent-color:var(--boolean); background:none\n}\n.mi-root .mi-field-line .mi-checkbox input:focus-visible { outline:2px solid var(--primary); outline-offset:2px }\n.mi-root .mi-field-line .mi-checkbox input:indeterminate { accent-color:var(--muted) }\n\n/* The live result and output pin sit half way down the list of operands. */\n.mi-root .mi-operation .mi-head { height:36px; gap:5px; padding:0 5px 0 9px }\n.mi-root .mi-operation .mi-head strong { margin-right:auto; font-size:12.5px }\n.mi-root .mi-operation .mi-head .mi-btn { height:23px; width:23px }\n.mi-root .mi-operation .mi-head .mi-add-operand { color:var(--type) }\n.mi-root .mi-op-symbol {\n  color:var(--type); background:color-mix(in srgb,var(--type) 11%,transparent);\n  display:inline-flex; align-items:center; justify-content:center; min-width:25px; height:21px; padding:0 4px;\n  flex:none; border-radius:5px; font:600 12px/1 ui-monospace,Consolas,monospace; letter-spacing:-.3px;\n}\n.mi-root .mi-menu-row .mi-op-symbol { min-width:38px; font-size:12px }\n.mi-root .mi-operation .mi-content { padding:0 13px 8px; gap:6px }\n.mi-root .mi-operation .mi-field-line { height:28px; width:54%; gap:6px }\n.mi-root .mi-operation .mi-field-line > span { width:13px; text-align:center; font:12px ui-monospace,Consolas,monospace }\n.mi-root .mi-operation .mi-field-line input:not([type=checkbox]) { height:28px; padding:3px 6px; font-variant-numeric:tabular-nums }\n.mi-root .mi-operation .mi-issue { height:28px; line-height:14px }\n.mi-root .mi-operation .mi-issue span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-operation .mi-op-output {\n  position:absolute; right:14px; max-width:35%; transform:translateY(-50%); display:flex;\n  align-items:center; color:var(--type); gap:4px; font-variant-numeric:tabular-nums\n}\n.mi-root .mi-operation .mi-op-output .mi-square { width:19px; height:23px }\n.mi-root .mi-operation .mi-op-output output { cursor:default }\n\n.mi-root .mi-condition .mi-head { height:38px; gap:7px; padding:0 7px 0 10px }\n.mi-root .mi-condition .mi-head .mi-chip { width:22px; height:22px }\n.mi-root .mi-condition .mi-scalar-result { margin-left:auto; text-align:right; padding-right:3px }\n.mi-root .mi-operation .mi-head .mi-add-operand:hover:not(:disabled) {\n  background:color-mix(in srgb,var(--type) 15%,transparent); color:var(--type)\n}\n";

// src/assistant.css
var assistant_default = "/* Leave the host editor mounted and its draft untouched. */\n[data-mi-view] [data-width-handle], [data-mi-workspace] > [data-composer-seat] { display:none!important }\n[data-mi-workspace] {\n  position:relative!important; overflow:hidden!important; padding:0!important; scrollbar-gutter:auto!important;\n  --dsh-composer-height:0px!important;\n}\n.mi-root .mi-btn.mi-toggle-input, .mi-root .mi-mini {\n  position:absolute; bottom:14px; left:50%; transform:translateX(-50%); z-index:4;\n}\n.mi-root .mi-btn.mi-toggle-input {\n  height:35px; padding:0 15px; color:var(--primary); background:var(--card); border-radius:22px;\n  border:1px solid var(--edge); box-shadow:var(--float-shadow);\n}\n.mi-root .mi-toggle-input i { width:6px; height:6px; background:var(--good); border-radius:50% }\n.mi-root .mi-mini {\n  display:flex; flex-direction:column; background:var(--card); border:1px solid var(--edge);\n  width:min(470px,100% - 24px); height:min(475px,100% - 26px); border-radius:15px;\n  box-shadow:var(--popup-shadow); overflow:hidden; user-select:text; text-align:left;\n}\n.mi-mini .mi-chat-title { display:flex; gap:5px; padding:8px 8px 3px 14px; align-items:center; color:var(--primary) }\n.mi-mini .mi-chat-title strong { margin-right:auto; color:var(--ink) }\n.mi-mini p.mi-isolated { color:var(--muted); font-size:11px; padding:0 14px 9px }\n.mi-mini .mi-chat-scroll {\n  flex:1; min-height:0; padding:12px 14px; overflow:auto; background:var(--inside); color:var(--muted);\n  word-break:break-word; overscroll-behavior:contain; scrollbar-width:thin;\n}\n.mi-mini .mi-chat-scroll article + article { margin-top:17px }\n.mi-mini .mi-chat-scroll p { white-space:pre-wrap; overflow-wrap:anywhere }\n.mi-mini .mi-chat-scroll .mi-question {\n  margin:0 0 10px auto; padding:8px 11px; color:var(--ink); background:var(--press);\n  width:fit-content; max-width:90%; border-radius:11px 11px 2px 11px;\n}\n.mi-mini .mi-chat-scroll small { font-size:11px }\n.mi-mini .mi-chat-scroll .mi-answer { line-height:1.6; margin-top:4px; color:var(--ink) }\n.mi-mini .mi-chat-note, .mi-mini .mi-chat-input { display:flex; padding:9px 12px; gap:5px; align-items:center; font-size:12px }\n.mi-mini .mi-chat-note { border-top:1px solid var(--line) }\n.mi-mini .mi-chat-input { align-items:flex-end; padding-block:12px }\n.mi-mini .mi-chat-input textarea { flex:1; resize:none; font-size:13px; line-height:1.45 }\n.mi-mini .mi-chat-input .mi-primary { padding:0; border-radius:50% }\n.mi-root .mi-plan { padding:9px 13px; flex:0 1 auto; overflow:auto; max-height:50%; min-height:0; border-top:1px solid var(--line); font-size:12px }\n.mi-plan summary { font-weight:550; cursor:pointer; line-height:1.6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-plan summary .mi-icon { vertical-align:-2px; margin-inline:1px 3px; color:var(--muted); display:inline }\n.mi-root .mi-plan ol { margin:6px 0; padding:0 0 0 19px; max-height:115px; overflow:auto; scrollbar-width:thin; overscroll-behavior:contain; overflow-wrap:anywhere }\n.mi-plan li { margin:5px 0 }\n.mi-root .mi-plan p,.mi-plan small { display:block; margin:3px 0; color:var(--muted); white-space:pre-wrap; line-height:1.45 }\n.mi-plan-actions { display:flex; align-items:center; flex-wrap:wrap-reverse; justify-content:flex-end; gap:6px; margin-top:7px }\n.mi-root .mi-plan-actions button { display:flex; align-items:center; gap:5px; font-size:12px; padding:2px 9px; line-height:1.3; min-height:27px; border-radius:7px }\n.mi-plan-actions button.mi-plan-apply { color:var(--primary); background:var(--press) }\n.mi-root .mi-plan-actions button:hover { background:var(--ghost) }\n@container (max-width:700px) {\n  .mi-root .mi-btn.mi-toggle-input { bottom:58px }\n}\n@container (max-height:310px) {\n  .mi-root .mi-mini { height:calc(100% - 8px); bottom:4px }\n  .mi-mini .mi-isolated { display:none }\n  .mi-mini .mi-chat-input { padding:6px 10px }\n}\n";

// src/resources.css
var resources_default = ".mi-root .mi-versions {\n  display:inline-flex; flex:none; gap:0; align-items:center; background:var(--surface);\n  border-radius:6px; font-variant-numeric:tabular-nums;\n}\n.mi-root .mi-versions .mi-btn.mi-square { width:20px; padding:0 }\n.mi-root .mi-versions .mi-btn:not(.mi-square) { color:var(--primary); padding:0 3px }\n.mi-root .mi-dialog .mi-version-number { display:inline-flex; align-items:center; gap:5px }\n.mi-root .mi-version-number input[type=number] { width:64px; text-align:center; padding:5px 3px }\n.mi-root dialog.mi-dialog-resources { width:min(940px,95vw) }\n.mi-root .mi-resource-filter { display:flex; gap:10px; align-items:center; margin-bottom:14px; color:var(--muted) }\n.mi-root .mi-resource-filter select { flex:0 0 auto; width:auto; max-width:36%; min-height:34px }\n.mi-root .mi-resource-filter small { margin-left:auto; font-variant-numeric:tabular-nums }\n.mi-root .mi-resource-body {\n  display:grid; grid-template-columns:minmax(170px,34%) minmax(0,1fr); gap:16px; max-height:65vh;\n}\n.mi-root .mi-resource-results { display:flex; flex-direction:column; min-height:0; gap:6px }\n.mi-root .mi-resource-list {\n  min-height:0; overflow:auto; display:flex; flex-direction:column; gap:4px; overscroll-behavior:contain;\n  padding:2px; scrollbar-width:thin; border-right:1px solid var(--line); padding-right:9px;\n}\n.mi-root .mi-resource-row {\n  display:grid; text-align:left; align-items:center; gap:10px; grid-template-columns:44px minmax(0,1fr);\n  padding:6px 7px; border-radius:9px; flex:none; background:var(--inside); color:var(--ink);\n}\n.mi-resource-row:hover { background:var(--surface) }\n.mi-resource-row[aria-pressed=true] { background:var(--press); box-shadow:inset 0 0 0 1px var(--primary) }\n.mi-resource-row .mi-icon { color:var(--type); margin:auto; height:44px }\n.mi-resource-row img { width:44px; height:44px; object-fit:cover; border-radius:6px }\n.mi-resource-row strong, .mi-resource-row small { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-resource-row strong { font-size:12px; font-weight:550 }\n.mi-resource-row small { font-size:11px; color:var(--muted); margin-top:4px }\n.mi-root .mi-resource-detail { min-width:0; min-height:0; overflow:auto; scrollbar-width:thin; padding-right:4px }\n.mi-resource-detail strong { display:block; margin-bottom:10px; overflow-wrap:anywhere }\n.mi-resource-detail .mi-detail span { display:block; user-select:text }\n.mi-root .mi-resource-detail .mi-large { min-height:160px }\n.mi-root .mi-resource-detail .mi-large :is(img,video) { max-height:40vh }\n.mi-root .mi-resource-detail footer { margin-top:7px; gap:4px }\n.mi-root .mi-pages { display:flex; align-items:center; justify-content:center; gap:5px; font-size:11px; color:var(--muted) }\n@media (max-width:650px) {\n  .mi-root .mi-resource-body { grid-template-columns:minmax(0,1fr); max-height:none; gap:12px }\n  .mi-root .mi-resource-list { max-height:24vh; border-right:0 }\n  .mi-root .mi-resource-detail { overflow:visible }\n  .mi-root .mi-resource-detail .mi-large :is(img,video) { max-height:28vh }\n}\n";

// src/projects.css
var projects_default = ".mi-projects .mi-project-wrap {\n  width:min(890px,100%); margin:0 auto; overflow:auto; padding:clamp(18px,4cqw,45px);\n  display:flex; flex-direction:column; gap:16px; scrollbar-width:thin;\n}\n.mi-project-wrap > * { flex:none }\n.mi-project-wrap :is(header,.mi-project-actions,.mi-project-row,.mi-project-tabs,.mi-location,.mi-crumbs) {\n  display:flex; align-items:center; gap:8px;\n}\n.mi-project-wrap header { margin:0 0 12px; flex-wrap:wrap; color:var(--primary) }\n.mi-project-wrap header strong { margin-right:auto; font-size:18px; color:var(--ink); letter-spacing:-.4px }\n.mi-project-wrap header .mi-btn, .mi-project-wrap .mi-project-actions .mi-btn { height:35px }\n.mi-project-wrap .mi-project-actions { justify-content:flex-end; flex-wrap:wrap }\n.mi-project-wrap .mi-project-tabs { flex-wrap:wrap; padding-bottom:10px; gap:5px; border-bottom:1px solid var(--edge) }\n.mi-project-wrap .mi-project-tabs small { font-size:11px; font-variant-numeric:tabular-nums; opacity:.8 }\n.mi-project-wrap .mi-project-tabs .mi-square { margin-left:auto }\n.mi-project-wrap p { color:var(--muted); line-height:1.65 }\n.mi-project-wrap .mi-project-row {\n  gap:14px; padding:15px; background:var(--card); border-radius:12px;\n  border:1px solid var(--line); box-shadow:var(--node-shadow); color:var(--primary);\n}\n.mi-project-wrap .mi-project-row:focus-within, .mi-project-wrap .mi-project-row:hover { border-color:var(--edge) }\n.mi-project-wrap .mi-project-row > span { margin-right:auto; color:var(--ink) }\n.mi-project-wrap .mi-project-list { display:flex; flex-direction:column; gap:9px }\n.mi-project-wrap .mi-project-path { flex:1; text-align:left; display:grid; gap:2px; color:var(--muted); font-size:12px }\n.mi-project-wrap .mi-project-path:not(:disabled):hover strong { color:var(--primary) }\n.mi-project-wrap .mi-project-path:disabled { opacity:1; cursor:default }\n.mi-project-wrap .mi-project-path strong { color:var(--ink); font-size:14px; overflow-wrap:anywhere }\n.mi-project-wrap .mi-project-path span { overflow-wrap:anywhere; font-variant-numeric:tabular-nums; user-select:text }\n.mi-project-wrap .mi-project-empty {\n  display:grid; justify-items:center; gap:8px; text-align:center; color:var(--muted); padding:clamp(20px,9vh,96px) 14px;\n  border:1px dashed var(--edge); border-radius:14px;\n}\n.mi-project-wrap .mi-project-empty strong { font-size:16px; margin-top:6px; color:var(--ink) }\n.mi-project-wrap .mi-project-empty svg { color:var(--primary) }\n.mi-project-form {\n  display:grid; gap:17px; padding:clamp(18px,4cqw,32px); width:min(100%,580px); margin:0 auto;\n  background:var(--card); border-radius:14px; border:1px solid var(--edge); box-shadow:var(--float-shadow);\n}\n.mi-project-form h3 { font-size:17px; margin:0; font-weight:600 }\n.mi-project-form label { display:grid; gap:6px; font-weight:500 }\n.mi-project-form :is(label,code,strong,.mi-location,.mi-browser) { min-width:0; overflow-wrap:anywhere }\n.mi-project-form code { padding:10px; background:var(--surface); border-radius:8px; font-size:12px; user-select:text }\n.mi-project-wrap input, .mi-root .mi-resource-filter :is(input,select) {\n  box-sizing:border-box; padding:8px 10px; background:var(--inside); font-weight:400; color:var(--ink);\n  border:1px solid var(--edge); border-radius:8px; width:100%; min-width:0;\n}\n.mi-project-wrap input:focus, .mi-root .mi-resource-filter :is(input,select):focus { border-color:var(--primary) }\n.mi-project-wrap input.mi-project-search { background:var(--card) }\n.mi-project-wrap .mi-location button { border:1px solid var(--edge); height:36px }\n.mi-project-wrap .mi-browser { border:1px solid var(--line); border-radius:9px; padding:7px }\n.mi-project-wrap .mi-crumbs { overflow:auto; padding-bottom:6px; border-bottom:1px solid var(--line) }\n.mi-project-wrap .mi-crumbs button:last-child { color:var(--primary) }\n.mi-project-wrap .mi-folders { overflow:auto; max-height:26vh; display:grid; justify-items:start; padding:4px 0 }\n.mi-root .mi-toolbar .mi-project-switch { max-width:170px; padding:0 6px; color:var(--ink); flex-shrink:1 }\n.mi-root .mi-project-switch span { overflow:hidden; text-overflow:ellipsis; font-weight:550; min-width:0 }\n.mi-root .mi-project-switch > .mi-icon:first-child { color:var(--primary) }\n.mi-root .mi-project-gate { position:absolute; top:10px; left:10px; z-index:2 }\n@container (max-width:930px) {\n  .mi-root .mi-toolbar .mi-project-switch { max-width:94px }\n}\n@container (max-width:780px) {\n  .mi-root .mi-toolbar .mi-project-switch { width:30px }\n  .mi-root .mi-toolbar .mi-project-switch :is(span,svg:last-child) { display:none }\n}\n@container (max-width:580px) {\n  .mi-project-wrap .mi-project-row { gap:8px; padding:12px }\n  .mi-project-wrap .mi-project-row > svg { display:none }\n  .mi-project-wrap header { gap:5px }\n  .mi-project-wrap header strong { font-size:14px }\n  .mi-project-wrap header > svg { width:21px }\n}\n";

// src/capabilities.css
var capabilities_default = ".mi-root .mi-model { min-width:0 }\n.mi-root .mi-cap-button {\n  font-size:11px; padding:0 7px; color:var(--primary); background:var(--press);\n  max-width:36%; border:1px solid var(--edge); height:32px; white-space:nowrap; overflow:hidden;\n}\n.mi-root .mi-cap-button.is-active { border-color:var(--primary) }\n.mi-root .mi-model-list .mi-menu-row em.mi-cap-preview { color:var(--primary); margin-top:2px }\n.mi-root .mi-cap-tags, .mi-root .mi-cap-actions {\n  display:flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0;\n}\n.mi-root .mi-cap-tags span {\n  font-size:12px; padding:4px 8px; border-radius:6px;\n  color:var(--type); background:color-mix(in srgb,var(--type) 9%,transparent);\n}\n.mi-root .mi-cap-actions .mi-btn, .mi-root .mi-cap-input .mi-btn {\n  border:1px solid var(--edge); padding:6px 10px; height:auto; min-height:30px; white-space:normal;\n}\n.mi-root .mi-cap-actions .mi-btn.is-active { border-color:var(--primary) }\n.mi-root .mi-cap-input { display:flex; gap:8px; align-items:center; margin-top:8px; font-size:13px }\n.mi-root .mi-cap-input > .mi-icon { color:var(--type) }\n.mi-root .mi-cap-input > span { flex:1; min-width:0 }\n.mi-root .mi-cap-input > small { color:var(--muted); font-size:12px; font-variant-numeric:tabular-nums }\n.mi-root dialog:is(.mi-dialog-inpaint,.mi-dialog-outpaint) { width:min(710px,94vw) }\n.mi-root .mi-paint-stage {\n  border:1px solid var(--edge); overflow:hidden; border-radius:9px; background:var(--inside);\n  min-height:100px; margin-block:12px; align-content:center;\n}\n.mi-root .mi-paint-stage > div {\n  position:relative; margin:auto; background:repeating-conic-gradient(#8893a630 0 25%,#8893a60a 0 50%) 0 0 / 20px 20px;\n}\n.mi-root .mi-dialog-outpaint .mi-paint-stage > div { background-color:color-mix(in srgb,var(--accent) 16%,transparent) }\n.mi-root .mi-paint-stage img, .mi-root .mi-paint-stage canvas { display:block; position:absolute; inset:0; width:100%; height:100% }\n.mi-root .mi-paint-stage img { user-select:none; pointer-events:none }\n.mi-root .mi-paint-stage canvas { opacity:.6; touch-action:none; cursor:crosshair }\n.mi-root .mi-paint-notice { margin:8px 0 0; line-height:1.4 }\n.mi-root .mi-brushes small { font-size:12px; min-width:50px; font-variant-numeric:tabular-nums }\n.mi-root .mi-brushes input[type=range] { flex:1; width:100px; min-width:80px; accent-color:var(--accent); padding:0 }\n.mi-root .mi-pad-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(100px,1fr)); gap:10px }\n.mi-root .mi-pad-grid label { font-size:12px; display:grid; gap:5px; color:var(--muted) }\n.mi-root dialog.mi-dialog-capLayout { width:min(820px,95vw) }\n.mi-root .mi-compose-head { display:flex; align-items:center; gap:8px; justify-content:space-between; flex-wrap:wrap }\n.mi-root .mi-compose-head label { display:flex; align-items:center; gap:8px; white-space:nowrap; font-size:13px }\n.mi-root .mi-compose-head select { width:auto; min-width:0; max-width:100%; padding:5px 7px }\n.mi-root .mi-compose-body {\n  display:grid; gap:14px; grid-template-columns:minmax(0,3fr) minmax(208px,2fr); margin:12px 0;\n}\n.mi-root .mi-compose-preview { background:var(--inside); border-radius:8px; padding:12px; display:grid; place-items:center; min-height:152px; min-width:0 }\n.mi-root .mi-compose-page {\n  position:relative; box-shadow:0 0 0 1px var(--edge); cursor:crosshair; user-select:none; touch-action:none;\n  background:linear-gradient(to right, var(--edge) 1px,transparent 1px) 50% 50%/25% 100%,\n    linear-gradient(to bottom, var(--edge) 1px,transparent 1px) 50% 50%/100% 25%,var(--card);\n}\n.mi-root .mi-compose-page button {\n  position:absolute; padding:0; margin:0; display:block; min-width:0; min-height:0; cursor:move;\n  background:color-mix(in srgb,var(--primary) 12%,transparent); border:1px solid var(--primary);\n  color:var(--ink); border-radius:3px; text-align:left; font-size:12px; overflow:visible;\n}\n.mi-root .mi-compose-page button span { display:block; padding:2px 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-height:100% }\n.mi-root .mi-compose-page button.is-active { background:color-mix(in srgb,var(--primary) 26%,transparent); outline:1px solid var(--primary); z-index:1 }\n.mi-root .mi-compose-page button i { display:block; position:absolute; right:-4px; bottom:-4px; width:9px; height:9px; background:var(--primary); border-radius:2px; cursor:nwse-resize }\n.mi-root .mi-compose-fields { display:grid; align-content:start; gap:10px; color:var(--muted); font-size:12px; min-width:0 }\n.mi-root .mi-compose-fields label { display:grid; gap:5px }\n.mi-root .mi-compose-fields textarea { resize:vertical }\n@media (max-width:630px) {\n  .mi-root .mi-compose-body { grid-template-columns:100% }\n}\n";

// src/index.jsx
var inject = ["slots", "locale"];
var NS = "mo-infcanvas";
function isDark() {
  const root = document.documentElement;
  const paint2 = getComputedStyle(root);
  const theme = root.dataset.theme || root.getAttribute("data-color-scheme");
  if (theme === "dark" || theme === "light") return theme === "dark";
  const css = paint2.getPropertyValue("--dsw-alias-bg-base").trim();
  if (/^#[0-9a-f]{6}$/i.test(css)) return parseInt(css.slice(1, 3), 16) < 130;
  if (paint2.colorScheme === "dark" || paint2.colorScheme === "light") return paint2.colorScheme === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
function useDark() {
  const [dark, set] = import_react22.default.useState(isDark);
  import_react22.default.useEffect(() => {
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
  const api = canvasApi();
  ctx.effect(() => ctx.locale.register(NS, messages), "infcanvas: translations");
  const translate = ctx.locale.bind(NS);
  ctx.effect(() => {
    const tag = document.createElement("style");
    tag.dataset.plugin = "dsh-mo-infcanvas";
    tag.textContent = style_default + "\n" + tools_default + "\n" + flows_default + "\n" + assistant_default + "\n" + agreement_default + "\n" + projects_default + "\n" + resources_default + "\n" + capabilities_default;
    document.head.appendChild(tag);
    return () => {
      tag.remove();
      for (const editor of editors.values()) editor.save();
      editors.clear();
    };
  }, "infcanvas: stylesheet and editors");
  function CanvasView({ t = translate }) {
    const dark = useDark();
    const anchor = import_react22.default.useRef(null);
    import_react22.default.useLayoutEffect(() => {
      const scroll = anchor.current.closest("[data-conversation-scroll]");
      const host = scroll?.closest("[data-conversation-content]");
      scroll?.setAttribute("data-mi-workspace", "");
      host?.setAttribute("data-mi-view", "");
      return () => {
        scroll?.removeAttribute("data-mi-workspace");
        host?.removeAttribute("data-mi-view");
      };
    }, []);
    return /* @__PURE__ */ import_react22.default.createElement(import_react22.default.Fragment, null, /* @__PURE__ */ import_react22.default.createElement("span", { hidden: true, ref: anchor }), /* @__PURE__ */ import_react22.default.createElement(AgreementGate, { api, dark, t }, /* @__PURE__ */ import_react22.default.createElement(Projects, { ...{ api, editors, t, dark }, navigation: () => ctx.get?.("uiWorkspace") })));
  }
  ctx.slots.inject("conversation.view", () => ctx.slots.register({
    name: "conversation.view",
    id: "mo-infcanvas",
    order: 1,
    label: () => translate("tab"),
    locale: NS,
    inject: () => ({})
  }, CanvasView));
}
return module.exports;
}});

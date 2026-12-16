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
var import_react7 = __toESM(require("react"), 1);

// lib/fields.js
var portOf = (edge) => edge.port || edge.kind;
var combining = (node) => node?.role === "join" || node?.role === "format";
var parameter = (port) => ["size", "aspect", "tier", "quality", "imageMode", "negative"].includes(port) || port.startsWith("option:");
var partKey = (index) => "part:" + index;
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
  return fields;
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
  if (choices?.length) {
    const match = choices.find((v) => String(v) === str);
    if (match !== void 0 || !field.custom) return match;
  }
  if (type === "size") return /^[1-9]\d{0,3}[x:][1-9]\d{0,3}$/.test(str) ? str : void 0;
  if (["number", "int", "float"].includes(type)) {
    const n = Number(str);
    if (!Number.isFinite(n) || n < field.min || n > field.max || (type === "int" || field.integer) && !Number.isInteger(n)) return void 0;
    return n;
  }
  if (["boolean", "bool"].includes(type)) {
    if (["1", "true"].includes(str.toLowerCase())) return true;
    if (["0", "false"].includes(str.toLowerCase())) return false;
    return void 0;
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
function wireAt(index, id, port) {
  return index.incoming.get(id)?.find((edge) => portOf(edge) === port);
}
function textAt(index, id, port, fallback) {
  const edge = wireAt(index, id, port);
  return edge ? textOutput(index, edge.from) : fallback;
}
function textOutput(index, id) {
  const node = index.nodes.get(id);
  if (!node || node.kind !== "text") return "";
  if (!combining(node)) return node.prompt;
  if (index.text.has(id)) return index.text.get(id);
  const parts = node.parts.map((part, i) => textAt(index, id, partKey(i), part));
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
  index.text.set(id, result);
  return result;
}
function resolvedFields(node, index) {
  const result = { options: {}, size: "", aspect: "", tier: "", quality: "", negative: "", imageMode: "" };
  const errors = [];
  for (const field of index.fields.get(node.id) || []) {
    const raw = textAt(index, node.id, field.port, fieldValue(node, field));
    if (raw === "" && !wireAt(index, node.id, field.port)) continue;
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

// lib/graph.js
var MEDIA = ["image", "audio", "video"];
var TYPES = ["text", ...MEDIA];
var INPUTS = { image: ["text", "image"], audio: ["text", "audio"], video: ["text", "image", "video"] };
var MAX_NODES = 500;
var MIN_ZOOM = 0.1;
var MAX_ZOOM = 3;
var MAX_PROMPT = 16e3;
var clamp = (n, min, max) => Math.max(min, Math.min(n, max));
var uid = () => globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
var emptyBoard = () => ({ version: 1, nodes: [], edges: [], view: { x: 0, y: 0, z: 1 } });
var generating = (node) => node?.role === "generate";
var sockets = (node) => generating(node) ? INPUTS[node.kind] : [];
var output = (node) => generating(node) ? node.results?.[0]?.asset : node.asset;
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
function preferredModel(catalog, kind, accepts = () => true) {
  const models = catalog.models.filter((m) => m.kind === kind && !m.unavailable && accepts(m));
  const active = catalog.active?.[kind];
  return models.find((m) => m.providerId === active?.providerId && m.model === active.model) ?? models.find((m) => m.providerId === active?.providerId) ?? models[0];
}
function modelForLink(catalog, kind, source) {
  if (!source) return;
  return preferredModel(catalog, kind, (m) => !sourceIssue(source, m.inputs[source.kind]));
}
var initialPreset = (kind, model) => kind === "image" ? "" : model?.presetId || "";
function createNode(kind, role, position, catalog) {
  const base = { id: uid(), kind, role, ...position, title: "", prompt: "" };
  if (role === "source") return { ...base, asset: "", url: "" };
  if (combining(base)) return { ...base, parts: ["", ""], separator: "\n", prompt: role === "format" ? "{1} · {2}" : "" };
  const model = preferredModel(catalog, kind);
  return { ...base, ...modelPatch(model), presetId: initialPreset(kind, model), results: [] };
}
function inputFor(node, kind, catalog, port = kind, index) {
  if (combining(node)) return kind === "text" && node.parts.some((_, i) => partKey(i) === port) ? { max: 1 } : null;
  if (!sockets(node).includes(kind)) return null;
  if (port !== kind) return kind === "text" && (index?.fields.get(node.id) || fieldList(findModel(catalog, node), node)).some((field) => field.port === port) ? { max: 1 } : null;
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
  if (source.kind === "text") return "";
  if (source.url) {
    const scheme = remoteKind(source.url.trim());
    if (scheme === "asset" && input.acceptsAssetId || scheme === "mm_file" && input.assetScheme === scheme || scheme === "runway" && input.acceptsRunwayUri) return "";
    if (!["http", "https"].includes(scheme) || input.allowUrl === false || input.httpsOnly && scheme !== "https") return "badUrl";
  } else if (generating(source) || output(source)) {
    if (!input.local) return "urlOnly";
    const ext = output(source)?.split(".").pop();
    if (ext && input.formats && !input.formats.includes(ext)) return "badReference";
  }
  return "";
}
function inspect(board, catalog) {
  const nodes = new Map(board.nodes.map((n) => [n.id, n]));
  const incoming = new Map(board.nodes.map((n) => [n.id, []]));
  const outgoing = new Map(board.nodes.map((n) => [n.id, []]));
  const invalid = /* @__PURE__ */ new Map();
  const issues = /* @__PURE__ */ new Map();
  const index = { nodes, incoming, outgoing, invalid, issues, fields: /* @__PURE__ */ new Map(), text: /* @__PURE__ */ new Map(), fixed: /* @__PURE__ */ new Set() };
  for (const edge of board.edges) {
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  for (const node of board.nodes) {
    if (combining(node)) {
      if (textOutput(index, node.id).length > MAX_PROMPT) issues.set(node.id, "tooLarge");
      continue;
    }
    if (!generating(node)) continue;
    const model = findModel(catalog, node);
    if (fixed(presetOf(catalog, node))) index.fixed.add(node.id);
    index.fields.set(node.id, fieldList(model, node));
    const edges = incoming.get(node.id);
    const counts = {};
    let issue = "";
    if (!model || model.unavailable) issue = "modelMissing";
    else if (node.presetId && !presetOf(catalog, node)) issue = "presetMissing";
    for (const edge of edges) {
      const port = portOf(edge);
      const input = inputFor(node, edge.kind, catalog, port, index);
      const count = counts[port] = (counts[port] || 0) + 1;
      const problem = sourceIssue(nodes.get(edge.from), input) || (count > input.max ? "badCount" : "");
      if (problem) {
        invalid.set(edge.id, problem);
        issue ||= problem;
      }
    }
    const fields = resolvedFields(node, index);
    for (const port of fields.errors || []) {
      const wire = wireAt(index, node.id, port);
      if (wire) invalid.set(wire.id, "badOption");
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
  return index;
}
function descendants(outgoing, ids) {
  const seen = new Set(ids);
  for (const id of seen) for (const edge of outgoing.get(id) || []) seen.add(edge.to);
  return seen;
}
function connectionIssue(index, catalog, from, to, kind, port = kind) {
  const source = index.nodes.get(from);
  const target = index.nodes.get(to);
  if (!source || !target || source.kind !== kind) return "wrongType";
  const input = inputFor(target, kind, catalog, port, index);
  const problem = sourceIssue(source, input);
  if (problem) return problem;
  const siblings = index.incoming.get(to).filter((e) => portOf(e) === port);
  if (siblings.some((e) => e.from === from)) return "duplicateLink";
  if (siblings.length >= input.max) return "badCount";
  if (descendants(index.outgoing, [to]).has(from)) return "cycle";
  return "";
}
function requestFor(node, index) {
  const references = [];
  for (const edge of index.incoming.get(node.id)) {
    const source = index.nodes.get(edge.from);
    if (edge.kind !== "text") references.push({ kind: edge.kind, asset: output(source) || "", url: source.url?.trim() || "" });
  }
  const { kind, providerId, model, presetId } = node;
  const fields = resolvedFields(node, index);
  return {
    kind,
    providerId,
    model,
    presetId,
    ...fields,
    imageMode: references.some((r) => r.kind === "image") ? fields.imageMode : "",
    prompt: index.fixed.has(node.id) ? "" : textAt(index, node.id, "text", node.prompt),
    references
  };
}
function planRun(board, catalog, targets) {
  const index = inspect(board, catalog);
  const requested = new Set(targets);
  const seen = /* @__PURE__ */ new Set();
  const order = [];
  function visit(id) {
    if (seen.has(id)) return;
    seen.add(id);
    const node = index.nodes.get(id);
    function fail(code) {
      throw Object.assign(new Error(code), { code, node: id });
    }
    if (!node) fail("badGraph");
    if (index.issues.has(id)) fail(index.issues.get(id));
    if (combining(node)) {
      if (!textOutput(index, id).trim()) fail("emptySource");
      for (const edge of index.incoming.get(id)) visit(edge.from);
      return;
    }
    if (!generating(node)) {
      if (node.kind === "text" ? !node.prompt.trim() : !node.asset && !node.url.trim()) fail("emptySource");
      return;
    }
    if (!requested.has(id) && output(node) && !node.dirty) return;
    const prompt = requestFor(node, index).prompt;
    if (!prompt.trim() && !fixed(presetOf(catalog, node))) fail("emptyPrompt");
    if (prompt.length > MAX_PROMPT) fail("tooLarge");
    for (const edge of index.incoming.get(id)) visit(edge.from);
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
function readBoard(raw) {
  assert(raw?.version === 1 && Array.isArray(raw.nodes) && raw.nodes.length <= MAX_NODES && Array.isArray(raw.edges) && raw.edges.length <= 3e3);
  const { view } = raw;
  assert(view && coordinate(view.x) && coordinate(view.y) && Number.isFinite(view.z) && view.z >= MIN_ZOOM && view.z <= MAX_ZOOM);
  const map = /* @__PURE__ */ new Map();
  const nodes = raw.nodes.map((node) => {
    assert(node && identifier(node.id) && !map.has(node.id) && TYPES.includes(node.kind) && (node.role === "source" || generating(node) && node.kind !== "text" || combining(node) && node.kind === "text") && coordinate(node.x) && coordinate(node.y) && bounded(node.title, 120) && bounded(node.prompt, MAX_PROMPT));
    const { id, kind, role, x, y, title, prompt } = node;
    const base = { id, kind, role, x, y, title, prompt };
    map.set(id, base);
    if (combining(node)) {
      assert(Array.isArray(node.parts) && node.parts.length >= 2 && node.parts.length <= MAX_PARTS && node.parts.every((v) => bounded(v, MAX_PROMPT)) && bounded(node.separator, 256));
      return Object.assign(base, { parts: node.parts, separator: node.separator });
    }
    if (!generating(node)) {
      assert(bounded(node.url, 8192) && bounded(node.asset, 140) && !(node.url && node.asset));
      return { ...base, url: node.url, asset: node.asset };
    }
    const { model, providerId, presetId, options, size, aspect = "", tier = "", quality, imageMode, negative = "", expanded, dirty, results } = node;
    assert(bounded(negative, MAX_PROMPT));
    assert([model, providerId, presetId, size, aspect, tier, quality, imageMode].every((v) => bounded(v, 512)) && options && typeof options === "object" && !Array.isArray(options) && Object.entries(options).every(([k, v]) => k.length <= 512 && !["__proto__", "prototype", "constructor"].includes(k) && (bounded(v, MAX_PROMPT) || Number.isFinite(v) || typeof v === "boolean")));
    assert(Array.isArray(results) && results.length <= 12);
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
      results: results.map((r) => {
        assert(r && bounded(r.asset, 140) && Number.isSafeInteger(r.time) && bounded(r.model, 512));
        return { asset: r.asset, time: r.time, model: r.model };
      })
    };
  });
  const ids = /* @__PURE__ */ new Set();
  const pairs = /* @__PURE__ */ new Set();
  const outgoing = new Map(nodes.map((n) => [n.id, []]));
  const indegree = new Map(nodes.map((n) => [n.id, 0]));
  const edges = raw.edges.map((e) => {
    assert(e && identifier(e.id) && !ids.has(e.id) && map.has(e.from) && map.has(e.to) && map.get(e.from).kind === e.kind && bounded(portOf(e), 530));
    const target = map.get(e.to), port = portOf(e);
    assert(combining(target) ? e.kind === "text" && target.parts.some((_, i) => port === partKey(i)) : sockets(target).includes(e.kind) && (port === e.kind || e.kind === "text" && parameter(port)));
    const pair = JSON.stringify([e.kind === "text" ? null : e.from, e.to, port]);
    assert(!pairs.has(pair));
    pairs.add(pair);
    ids.add(e.id);
    outgoing.get(e.from).push(e.to);
    indegree.set(e.to, indegree.get(e.to) + 1);
    return { id: e.id, from: e.from, to: e.to, kind: e.kind, port };
  });
  const ready = nodes.filter((n) => !indegree.get(n.id)).map((n) => n.id);
  for (const id of ready) for (const next of outgoing.get(id)) {
    indegree.set(next, indegree.get(next) - 1);
    if (!indegree.get(next)) ready.push(next);
  }
  assert(ready.length === nodes.length);
  return { version: 1, nodes, edges, view: { x: view.x, y: view.y, z: view.z } };
}

// src/api.js
function canvasApi(session) {
  const base = "/api/mo-infcanvas/";
  function url(route, params = {}) {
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
    load: () => send("board"),
    save: (board, revision) => send("board", "PUT", { board, revision }),
    catalog: () => send("catalog"),
    presence: (active) => send("assistant", "POST", void 0, { active: active ? "1" : "0" }),
    draft: () => send("assistant"),
    consume: (id) => send("assistant", "DELETE", void 0, { id }),
    optimize: (body, signal) => send("optimize", "POST", body, {}, signal),
    file: (kind, id) => url("file", { kind, id }),
    upload: (kind, file) => send("upload", "POST", file, { kind }),
    start: (id, body) => send("job", "POST", body, { id }),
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
  const index = inspect(combined, catalog);
  for (const node of additions.nodes) {
    check(!index.issues.has(node.id), (node.title || node.kind) + " · " + index.issues.get(node.id));
    if (!generating(node)) continue;
    const fields = index.fields.get(node.id);
    for (const key of ["size", "aspect", "tier", "quality", "negative", "imageMode", ...Object.keys(node.options).map((k) => "option:" + k)]) {
      if (!key.startsWith("option:") && !node[key]) continue;
      check(fields.some((f) => f.port === key), "Unsupported parameter " + key);
    }
    check(
      !node.prompt || !index.fixed.has(node.id) && !index.incoming.get(node.id).some((e) => portOf(e) === "text"),
      "Choose one prompt source per generator"
    );
    if (node.presetId) check(presetOf(catalog, node), "Unknown preset");
  }
  return { combined, index };
}

// src/layout.js
var WIDTH = 298;
var PIN_Y = 64;
var ROW = 26;
var layouts = /* @__PURE__ */ new WeakMap();
function layoutOf(node, index) {
  if (!index) return measure(node);
  if (!layouts.has(index)) layouts.set(index, /* @__PURE__ */ new WeakMap());
  const cache = layouts.get(index);
  if (!cache.has(node)) cache.set(node, measure(node, index));
  return cache.get(node);
}
function measure(node, index) {
  if (combining(node)) {
    return {
      pins: new Map(node.parts.map((_, i) => [partKey(i), 96 + i * 40])),
      height: 181 + node.parts.length * 40 + (node.role === "format" ? 24 : 0)
    };
  }
  if (!generating(node)) return { pins: /* @__PURE__ */ new Map(), height: node.kind === "text" ? 206 : node.kind === "audio" ? 127 : node.asset ? 290 : 258 };
  const refs = sockets(node).filter((k) => k !== "text");
  const pins = new Map(refs.map((k, i) => [k, PIN_Y + ROW * i]));
  const top = PIN_Y + (refs.length - 1) * ROW + 15;
  pins.set("text", top + 64);
  const fields = index?.fields.get(node.id) || [];
  const wired = new Set((index?.incoming.get(node.id) || []).map(portOf).filter(parameter));
  const visible = fields.filter((field) => node.expanded || wired.has(field.port));
  for (const port of wired) if (!fields.some((f) => f.port === port)) visible.push({ port, unsupported: true });
  visible.forEach((field, i) => pins.set(field.port, top + 172 + i * 40));
  const height = top + 200 + visible.length * 40 + (output(node) ? node.kind === "audio" ? 61 : 169 : 0) + (index?.issues.has(node.id) ? 34 : 0);
  return { pins, height, top, fields, visible };
}
var heightOf = (n, index) => layoutOf(n, index).height;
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
function bounds(nodes, index) {
  const x = Math.min(...nodes.map((n) => n.x)), y = Math.min(...nodes.map((n) => n.y));
  const right = Math.max(...nodes.map((n) => n.x + WIDTH));
  const bottom = Math.max(...nodes.map((n) => n.y + heightOf(n, index)));
  return { x, y, width: right - x, height: bottom - y };
}
function fit(nodes, rect, index) {
  if (!nodes.length) return { x: 0, y: 0, z: 1 };
  const area = bounds(nodes, index);
  const pad = Math.min(84, rect.width * 0.11);
  const limit = Math.min((rect.width - pad * 2) / area.width, (rect.height - 110) / area.height);
  const z = clamp(Math.floor(limit * 10) / 10, MIN_ZOOM, 1);
  return {
    x: Math.round(rect.width / 2 - (area.x + area.width / 2) * z),
    y: Math.round((rect.height - 18) / 2 - (area.y + area.height / 2) * z),
    z
  };
}
function arrange(board, index) {
  const { nodes, incoming, outgoing } = index;
  const depth = /* @__PURE__ */ new Map(), placed = /* @__PURE__ */ new Map();
  function level(id) {
    if (!depth.has(id)) depth.set(id, Math.max(-1, ...incoming.get(id).map((e) => level(e.from))) + 1);
    return depth.get(id);
  }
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
    const heights = columns.map((col) => col.reduce((h, n) => h + gap + heightOf(n, index), -gap));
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
          const pin = socketPoint(target, "in", portOf(e), index);
          return pin.y + incoming.get(e.to).indexOf(e) / (incoming.get(e.to).length + 1);
        });
        desired.set(node.id, points.reduce((sum, y2) => sum + y2, 0) / points.length);
      }
      col.sort((a, b) => (desired.get(a.id) ?? Infinity) - (desired.get(b.id) ?? Infinity) || a.y - b.y);
      let y = chain ? top : top + (height - heights[x]) / 2;
      for (const node of col) {
        placed.set(node.id, { ...node, x: x * (WIDTH + 108), y: Math.round(y) });
        y += heightOf(node, index) + gap;
      }
    }
    top += height + gap;
  }
  return { ...board, nodes: board.nodes.map((n) => placed.get(n.id)) };
}
function socketPoint(node, side, port, index) {
  const y = side === "out" ? PIN_Y : layoutOf(node, index).pins.get(port) ?? PIN_Y;
  return { x: node.x + (side === "out" ? WIDTH : 0), y: node.y + y };
}
function curve(a, b) {
  const dx = clamp(Math.abs(a.x - b.x) * 0.46 + Math.abs(a.y - b.y) * 0.14, 52, 320);
  return "M" + a.x + "," + a.y + " C" + (a.x + dx) + "," + a.y + " " + (b.x - dx) + "," + b.y + " " + b.x + "," + b.y;
}
function freeSpot(nodes, point) {
  let { x, y } = point;
  for (let i = 0; i < 24 && nodes.some((n) => Math.abs(n.x - x) < 84 && Math.abs(n.y - y) < 84); i++) {
    x += 44;
    y += 38;
  }
  return { x: Math.round(x), y: Math.round(y) };
}
function intersect(node, box, index) {
  return node.x <= box.x + box.width && node.x + WIDTH >= box.x && node.y <= box.y + box.height && node.y + heightOf(node, index) >= box.y;
}

// src/editor.js
var blankCatalog = { models: [], presets: {}, active: {} };
var applyNodes = (board, fn) => ({ ...board, nodes: board.nodes.map(fn) });
function dirtyFrom(board, ids) {
  const links = new Map(board.nodes.map((n) => [n.id, []]));
  for (const e of board.edges) links.get(e.from).push(e);
  const changed = descendants(links, ids);
  return applyNodes(board, (n) => changed.has(n.id) && output(n) && generating(n) ? { ...n, dirty: true } : n);
}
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
      catalog: blankCatalog,
      gate: "loading",
      selected: [],
      wire: null,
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
  get board() {
    return this.state.board;
  }
  get catalog() {
    return this.state.catalog;
  }
  get graph() {
    const { nodes, edges } = this.board;
    if (this.cached?.nodes !== nodes || this.cached.edges !== edges || this.cached.catalog !== this.catalog) {
      this.cached = { nodes, edges, catalog: this.catalog, value: inspect(this.board, this.catalog) };
    }
    return this.cached.value;
  }
  getNode(id) {
    return this.graph.nodes.get(id);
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
        this.set({ board: this.saved, selected: [], wire: null, saving: "saved" });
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
    if (board.nodes.length > MAX_NODES || board.edges.length > 3e3) return this.notify("tooLarge", { error: true });
    if (history) {
      const now = Date.now();
      if (!group || this.group !== group || this.groupTime < now - 650) {
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
      }
      this.group = group;
      this.groupTime = now;
      this.future.length = 0;
    }
    this.set({ board, error: null });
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
    while (this.saved !== this.board) {
      const board = this.board;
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
    this.set({ board: { ...this.board, view } });
    this.queueSave();
  }
  checkpoint() {
    return { board: this.board, selected: this.state.selected, wire: this.state.wire };
  }
  history(redo = false) {
    if (this.locked) return;
    const stack = redo ? this.future : this.past;
    if (!stack.length) return;
    (redo ? this.past : this.future).push(this.checkpoint());
    this.group = void 0;
    const { board, selected, wire } = stack.pop();
    this.set({ board: { ...board, view: this.board.view }, selected, wire, error: null });
    this.queueSave();
  }
  select(ids, wire = null) {
    this.set({ selected: ids, wire });
  }
  patch(id, patch, group) {
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, ...patch } : n);
    this.change(Object.keys(patch).every((k) => ["title", "expanded"].includes(k)) ? board : dirtyFrom(board, [id]), true, group);
  }
  addDraft(draft, rect) {
    if (this.locked || !draft) return false;
    try {
      const { combined, index } = validateAdditions(this.board, draft, this.catalog);
      const ids = new Set(draft.nodes.map((n) => n.id));
      const sub = { ...emptyBoard(), nodes: draft.nodes, edges: draft.edges.filter((e) => ids.has(e.from)) };
      const arranged = arrange(sub, inspect(sub, this.catalog));
      const old = this.board.nodes.length && bounds(this.board.nodes, this.graph);
      const x = old ? old.x + old.width + 125 : 0;
      const y = old ? old.y : 0;
      const added = arranged.nodes.map((n) => ({ ...n, x: n.x + x, y: n.y + y }));
      const board = readBoard({ ...combined, nodes: [...this.board.nodes, ...added], view: fit(added, rect, index) });
      if (!this.change(board)) return false;
      this.select([...ids]);
      this.notify("draftAdded");
      return true;
    } catch {
      this.notify("draftStale", { error: true });
      return false;
    }
  }
  add(kind, role, position, pin, values = {}) {
    const node = { ...createNode(kind, role, freeSpot(this.board.nodes, position), this.catalog), ...values };
    let board = { ...this.board, nodes: [...this.board.nodes, node] };
    if (pin) {
      if (pin.side === "out" && generating(node)) {
        const source = this.getNode(pin.id);
        const model = source && modelForLink(this.catalog, kind, source);
        if (!model) return this.notify("unsupported", { error: true });
        Object.assign(node, modelPatch(model), { presetId: initialPreset(kind, model) });
        if (pin.kind === "text" && fixed(presetOf(this.catalog, node))) node.presetId = "";
      }
      const from = pin.side === "out" ? pin.id : node.id;
      const to = pin.side === "in" ? pin.id : node.id;
      const port = pin.side === "in" ? pin.port || pin.kind : combining(node) ? partKey(0) : pin.kind;
      const issue = connectionIssue(inspect(board, this.catalog), this.catalog, from, to, pin.kind, port);
      if (issue) {
        this.notify(issue, { error: true });
        return;
      }
      board = dirtyFrom({ ...board, edges: [...board.edges, { id: uid(), from, to, kind: pin.kind, port }] }, [to]);
    }
    if (this.change(board)) {
      this.select([node.id]);
      return node;
    }
  }
  link(first, last) {
    if (first.side === last.side || first.kind !== last.kind) return this.notify("wrongType", { error: true });
    const [from, to] = first.side === "out" ? [first.id, last.id] : [last.id, first.id];
    const kind = first.kind;
    const port = (first.side === "in" ? first.port : last.port) || kind;
    const issue = connectionIssue(this.graph, this.catalog, from, to, kind, port);
    if (issue) return this.notify(issue, { error: true });
    const edge = { id: uid(), from, to, kind, port };
    if (this.change(dirtyFrom({ ...this.board, edges: [...this.board.edges, edge] }, [to]))) this.select([to]);
  }
  edgesFor({ id, side, port, kind }) {
    return side === "out" ? this.graph.outgoing.get(id) || [] : (this.graph.incoming.get(id) || []).filter((edge) => portOf(edge) === (port || kind));
  }
  unlink(pin) {
    const wires = this.edgesFor(pin).map((e) => e.id);
    if (wires.length) this.remove([], wires);
  }
  remove(ids = this.state.selected, wire = this.state.wire) {
    if (!ids.length && !wire) return;
    const removed = new Set(Array.isArray(wire) ? wire : [wire]);
    const edges = this.board.edges.filter((e) => !removed.has(e.id) && !ids.includes(e.from) && !ids.includes(e.to));
    const dropped = this.board.edges.filter((e) => !edges.includes(e));
    const board = { ...this.board, nodes: this.board.nodes.filter((n) => !ids.includes(n.id)), edges };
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
  copy() {
    const selected = new Set(this.state.selected);
    if (!selected.size) return;
    this.clipboard = {
      nodes: this.board.nodes.filter((n) => selected.has(n.id)),
      edges: this.board.edges.filter((e) => selected.has(e.from) && selected.has(e.to))
    };
  }
  paste(point) {
    if (!this.clipboard || this.locked) return;
    const { nodes, edges } = this.clipboard;
    const dx = point ? point.x - Math.min(...nodes.map((n) => n.x)) : 44;
    const dy = point ? point.y - Math.min(...nodes.map((n) => n.y)) : 48;
    const ids = new Map(nodes.map((n) => [n.id, uid()]));
    const copies = nodes.map((n) => ({
      ...n,
      id: ids.get(n.id),
      x: n.x + dx,
      y: n.y + dy,
      ...generating(n) && { dirty: true }
    }));
    const wires = edges.map((e) => ({ ...e, id: uid(), from: ids.get(e.from), to: ids.get(e.to) }));
    if (this.change({ ...this.board, nodes: [...this.board.nodes, ...copies], edges: [...this.board.edges, ...wires] })) {
      this.select(copies.map((n) => n.id));
      this.clipboard = { nodes: copies, edges: wires };
    }
  }
  move(ids, dx, dy, group) {
    this.change(applyNodes(this.board, (n) => ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n), true, group);
  }
  tidy(rect) {
    const board = arrange(this.board, this.graph);
    this.change({ ...board, view: fit(board.nodes, rect, this.graph) });
  }
  template(rect) {
    const text = createNode("text", "source", { x: 0, y: 0 }, this.catalog);
    const image = createNode("image", "generate", { x: WIDTH + 86, y: 0 }, this.catalog);
    const video = createNode("video", "generate", { x: 2 * (WIDTH + 86), y: 0 }, this.catalog);
    const start = preferredModel(this.catalog, "image", (m) => m.canGenerate && m.inputs.text);
    const finish = modelForLink(this.catalog, "video", image);
    if (!start || !finish) return this.notify("noTemplate", { error: true });
    Object.assign(image, modelPatch(start), { presetId: "" });
    Object.assign(video, modelPatch(finish), { presetId: "" });
    const nodes = [text, image, video];
    this.change({ ...emptyBoard(), nodes, edges: [
      { id: uid(), from: text.id, to: image.id, kind: "text" },
      { id: uid(), from: image.id, to: video.id, kind: "image" }
    ], view: fit(nodes, rect) });
    this.select([text.id]);
  }
  async upload(file, position, pin, replace) {
    if (this.locked || !file) return;
    const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : "";
    if (!kind || pin && pin.kind !== kind || replace && replace.kind !== kind) return this.notify("badReference", { error: true });
    if (pin && !inputFor(this.getNode(pin.id), kind, this.catalog)?.local) return this.notify("unsupported", { error: true });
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
  chooseResult(id, index) {
    const node = this.getNode(id);
    const results = [...node.results];
    results.unshift(...results.splice(index, 1));
    const board = applyNodes(this.board, (n) => n.id === id ? { ...n, results, dirty: false } : n);
    this.change(dirtyFrom(board, this.graph.outgoing.get(id).map((e) => e.to)));
  }
  check(ids) {
    try {
      return planRun(this.board, this.catalog, ids);
    } catch (error) {
      this.select([error.node]);
      this.set({ error: { id: error.node, code: error.code } });
      this.notify(error.code, { error: true });
      return [];
    }
  }
  rememberJob() {
    const { id, job } = this.task;
    this.ticket.set({ id, job, revision: this.revision });
  }
  resume() {
    const ticket = this.ticket.get();
    if (!ticket || this.locked) return false;
    if (ticket.revision !== this.revision || !generating(this.getNode(ticket.id)) || this.saved !== this.board) {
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
    const task = { cancel: false };
    this.task = task;
    this.set({ error: null, progress: { order, step: 0 } });
    try {
      for (const [step, id] of order.entries()) {
        if (task.cancel) break;
        this.set({ progress: { order, step } });
        if (!ticket && this.saved !== this.board) {
          await this.save();
          if (this.saved !== this.board) throw Object.assign(new Error(this.state.saving), { code: this.state.saving });
          if (task.cancel) break;
        }
        const node = this.getNode(id);
        task.id = id;
        task.job = ticket?.job ?? uid();
        this.rememberJob();
        const result = await waitForResult(this.api, task, ticket ? void 0 : requestFor(node, this.graph));
        task.job = null;
        const results = [result, ...node.results.filter((r) => r.asset !== result.asset)].slice(0, 12);
        const board = applyNodes(this.board, (n) => n.id === id ? { ...n, results, dirty: false } : n);
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
        this.future.length = 0;
        this.group = void 0;
        this.set({ board: dirtyFrom(board, this.graph.outgoing.get(id).map((e) => e.to)) });
        await this.save();
        if (this.saved !== this.board) throw Object.assign(new Error(this.state.saving), { code: this.state.saving, pending: true });
        this.ticket.set(null);
      }
      this.notify(task.cancel ? "cancelled" : ticket ? "recovered" : "complete");
    } catch (error) {
      if (!error.pending) this.ticket.set(null);
      const code = task.cancel ? "cancelled" : error.uncertain ? "uncertain" : error.code || "requestFailed";
      const id = order[this.state.progress.step];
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
    if (this.task.job) this.api.cancel(this.task.job).catch(() => {
    });
    this.set({ progress: { ...this.state.progress, stopping: true } });
  }
};

// src/workspace.jsx
var import_react6 = __toESM(require("react"), 1);
var import_react_dom2 = require("react-dom");

// src/cards.jsx
var import_react2 = __toESM(require("react"), 1);

// src/icons.jsx
var import_react = __toESM(require("react"), 1);
var paths = {
  chat: "M3 6Q3 3 6 3H18Q21 3 21 6V15Q21 18 18 18H10L5 21V18Q3 18 3 15ZM7 9H17M7 13H13",
  canvas: "M12 12C8.5 6.5 7 6 5.4 6C.5 6 .5 18 5.4 18C11 18 13 6 18.6 6C23.5 6 23.5 18 18.6 18C17 18 15.5 17.5 12 12Z",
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
      strokeWidth: name === "more" ? 3.8 : 1.8,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ import_react.default.createElement("path", { d: paths[name] })
  );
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

// src/cards.jsx
var labelOf = (node, t) => node.title || t(combining(node) ? node.role : node.kind + (generating(node) ? "Node" : "Source"));
function pinData(element) {
  const port = element?.closest?.("[data-port]");
  if (port) return { id: port.dataset.node, side: port.dataset.port, kind: port.dataset.kind, port: port.dataset.field };
}
function Pin({ ui, node, kind, side, port = kind, y = PIN_Y }) {
  const { editor, t, link } = ui;
  const input = side === "in" ? inputFor(node, kind, editor.catalog, port, editor.graph) : null;
  const enabled = side === "out" || !!input;
  const active = link?.pin;
  const related = active && active.kind === kind && active.side !== side && active.id !== node.id;
  const edges = editor.edgesFor({ id: node.id, side, port, kind });
  const broken = edges.some((e) => editor.graph.invalid.has(e.id));
  const connected = edges.some((e) => !editor.graph.invalid.has(e.id));
  const compact = side === "in" && kind === "text";
  const type = compact ? port === "text" ? t("prompt") : port.replace(/^(part|option):/, "") : t(kind);
  const hint = !enabled ? t(port === "text" && fixed(presetOf(editor.catalog, node)) ? "fixedPreset" : "unsupported") : input ? [!input.local && kind !== "text" && t("urlOnly"), kind !== "text" && (input.exact ? t("required") : t("limit")) + " " + input.max].filter(Boolean).join(" · ") : t("linkHint");
  const label = type + " · " + t(side === "in" ? "input" : "output");
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-pin mi-" + side + (!enabled ? " is-disabled" : "") + (related && enabled ? " is-target" : "") + (broken && !connected ? " is-broken" : "") + (connected ? " is-connected" : ""), "data-kind": kind, style: { top: y }, title: label + (hint ? " · " + hint : "") }, /* @__PURE__ */ import_react2.default.createElement(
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
    /* @__PURE__ */ import_react2.default.createElement("span", null)
  ), !compact && /* @__PURE__ */ import_react2.default.createElement("span", { className: "mi-pin-label" }, type), input && kind !== "text" && /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, edges.length > 0 && /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-count",
      title: t("order"),
      onClick: () => ui.dialog("settings", node.id)
    },
    edges.length,
    "/",
    input.max
  ), edges.length < input.max && /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      disabled: editor.locked,
      className: "mi-plus",
      "aria-label": t("add") + " · " + type,
      title: input.local ? t("upload") : t("urlOnly"),
      onClick: (e) => ui.addInput(e.currentTarget, node, kind, input)
    },
    /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "add", size: 12 })
  )));
}
function Player({ ui, kind, asset, large = false }) {
  const src = ui.editor.api.file(kind, asset);
  const [failed, setFailed] = import_react2.default.useState(false);
  import_react2.default.useEffect(() => setFailed(false), [src]);
  if (failed) return /* @__PURE__ */ import_react2.default.createElement("span", { className: "mi-file-error" }, ui.t("fileMissing"));
  const props = { src, onError: () => setFailed(true), draggable: false };
  if (kind === "image") return /* @__PURE__ */ import_react2.default.createElement("img", { ...props, alt: ui.t("preview") });
  if (kind === "video") return /* @__PURE__ */ import_react2.default.createElement("video", { ...props, playsInline: true, controls: true, preload: large ? "auto" : "metadata" });
  return /* @__PURE__ */ import_react2.default.createElement("audio", { ...props, controls: true, preload: "metadata" });
}
function Preview({ ui, node, asset }) {
  const { editor, t } = ui;
  const src = editor.api.file(node.kind, asset);
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-preview mi-" + node.kind + "-preview", onDoubleClick: (e) => e.stopPropagation() }, node.kind === "image" ? /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-thumb",
      onClick: () => ui.dialog("preview", node.id),
      "aria-label": t("preview")
    },
    /* @__PURE__ */ import_react2.default.createElement(Player, { ui, kind: node.kind, asset })
  ) : /* @__PURE__ */ import_react2.default.createElement(Player, { ui, kind: node.kind, asset }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-preview-tools" }, node.kind !== "audio" && /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "expand", label: t("preview"), size: 14, onClick: () => ui.dialog("preview", node.id) }), /* @__PURE__ */ import_react2.default.createElement("a", { className: "mi-btn mi-square", href: src, download: asset, title: t("download"), "aria-label": t("download") }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "download", size: 14 }))));
}
function Source({ ui, node }) {
  const { t, editor } = ui;
  const busy = editor.locked;
  if (node.kind === "text") return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement(
    Button,
    {
      className: "mi-text-open",
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      onClick: () => ui.dialog("openPrompt", node.id)
    },
    t("prompt")
  ), /* @__PURE__ */ import_react2.default.createElement(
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
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-source" }, node.asset ? /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement(Preview, { ui, node, asset: node.asset }), /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "refresh", label: t("replace"), size: 13, disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, t("replace"))) : /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, node.kind !== "audio" && /* @__PURE__ */ import_react2.default.createElement("button", { className: "mi-upload", type: "button", disabled: busy, onClick: () => ui.pickFile({ replace: node }) }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "upload", size: 22 }), t("choose")), /* @__PURE__ */ import_react2.default.createElement("label", { className: "mi-url" }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "link", size: 15 }), /* @__PURE__ */ import_react2.default.createElement(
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
  const [editing, setEditing] = import_react2.default.useState(false);
  const customValue = props.value && !choices.some((choice) => String(choice) === props.value);
  const manual = custom && (editing || customValue);
  const input = import_react2.default.useRef(null);
  import_react2.default.useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-size-picker" + (manual ? " is-custom" : "") }, manual && /* @__PURE__ */ import_react2.default.createElement("input", { ...props, ref: input, type: "text", maxLength: 24, placeholder: example }), /* @__PURE__ */ import_react2.default.createElement(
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
    /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, t("defaults")),
    !custom && customValue && /* @__PURE__ */ import_react2.default.createElement("option", { value: props.value, disabled: true }, props.value),
    choices.map(option),
    custom && /* @__PURE__ */ import_react2.default.createElement("option", { value: "@custom" }, t("customSize"))
  ), manual && /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "down", size: 14 }));
}
function Field({ field, ui, node, setDraft }) {
  const { editor, t } = ui;
  const { port, key, type, unsupported } = field;
  const linked = !!wireAt(editor.graph, node.id, port);
  const disabled = editor.locked || linked || unsupported;
  const value = textAt(editor.graph, node.id, port, fieldValue(node, field));
  const id = import_react2.default.useId();
  const choices = ["bool", "boolean"].includes(type) ? [true, false] : field.choices;
  const label = fieldLabel(field, ui);
  const option = (choice) => {
    const text = typeof choice === "boolean" ? t(choice ? "on" : "off") : port === "imageMode" ? t(choice) : field.labels?.[choice] || String(choice);
    return /* @__PURE__ */ import_react2.default.createElement("option", { key: String(choice), value: String(choice) }, typeof text === "string" ? text : String(choice));
  };
  const update = (e) => {
    const raw = e.target.value;
    const next = choices?.length && !field.custom && raw !== "" ? parseField(field, raw) : raw;
    const patch = fieldPatch(node, field, next);
    if (setDraft) setDraft(patch);
    else editor.patch(node.id, patch, node.id + port);
  };
  const suggestions = [.../* @__PURE__ */ new Set([...choices || [], ...field.suggestions || [], ...Object.keys(field.labels || {})])];
  const props = { disabled, value: String(value), onChange: update, "aria-label": label };
  const example = { size: "1024x1024 · 16:9", object: "{ … }", array: "[ … ]", json: "JSON" }[type];
  const invalid = unsupported || value !== "" && parseField(field, value) === void 0;
  const limits = [field.min, field.max].filter((x) => x !== void 0).join(" – ");
  return /* @__PURE__ */ import_react2.default.createElement(
    "label",
    {
      className: "mi-field-line" + (invalid ? " is-broken" : ""),
      "data-input": port,
      title: [label, key && label !== key && key, limits, field.description].filter(Boolean).join(" · ")
    },
    /* @__PURE__ */ import_react2.default.createElement("span", null, label),
    type === "size" && choices?.length && (!linked || !field.custom) ? /* @__PURE__ */ import_react2.default.createElement(SizePicker, { key: node.providerId + "/" + node.model, ...{ props, choices, custom: field.custom === true, t, option, example } }) : choices?.length && !field.custom && !linked ? /* @__PURE__ */ import_react2.default.createElement("select", { ...props }, /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, t("defaults")), choices.map(option)) : /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement(
      "input",
      {
        ...props,
        type: "text",
        inputMode: ["number", "float", "int"].includes(type) ? "decimal" : "text",
        maxLength: Math.min(MAX_PROMPT, field.maxLength || MAX_PROMPT),
        list: suggestions.length ? id : void 0,
        placeholder: unsupported ? t("unsupported") : example || limits || t("defaults")
      }
    ), suggestions.length > 0 && /* @__PURE__ */ import_react2.default.createElement("datalist", { id }, suggestions.map(option)))
  );
}
function Combine({ ui, node }) {
  const { editor, t } = ui;
  const count = node.parts.length;
  const output2 = textOutput(editor.graph, node.id);
  const busy = editor.locked;
  const format = node.role === "format";
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-part-controls" }, /* @__PURE__ */ import_react2.default.createElement(
    Button,
    {
      icon: "minus",
      label: t("removePart"),
      size: 13,
      disabled: busy || count <= 2 || !!wireAt(editor.graph, node.id, partKey(count - 1)),
      onClick: () => editor.patch(node.id, { parts: node.parts.slice(0, -1) })
    }
  ), /* @__PURE__ */ import_react2.default.createElement("span", null, count), /* @__PURE__ */ import_react2.default.createElement(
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
    return /* @__PURE__ */ import_react2.default.createElement("label", { className: "mi-field-line mi-part", "data-input": port, key: port }, /* @__PURE__ */ import_react2.default.createElement("span", null, "{" + (i + 1) + "}"), /* @__PURE__ */ import_react2.default.createElement(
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
  }), format ? /* @__PURE__ */ import_react2.default.createElement(
    "textarea",
    {
      className: "mi-format",
      "aria-label": t("format"),
      maxLength: MAX_PROMPT,
      readOnly: busy,
      value: node.prompt,
      onChange: (e) => editor.patch(node.id, { prompt: e.target.value }, node.id + "prompt")
    }
  ) : /* @__PURE__ */ import_react2.default.createElement("label", { className: "mi-field-line" }, /* @__PURE__ */ import_react2.default.createElement("span", null, t("separator")), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      value: node.separator.replaceAll("\n", "\\n"),
      "aria-label": t("separator"),
      placeholder: t("direct"),
      maxLength: 256,
      disabled: busy,
      onChange: (e) => editor.patch(node.id, { separator: e.target.value.replaceAll("\\n", "\n") }, node.id + "separator")
    }
  )), /* @__PURE__ */ import_react2.default.createElement(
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
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-model-row" }, /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-model" + (hiddenModel ? " mi-muted" : ""),
      "aria-label": t("model"),
      disabled: blocked,
      onClick: (e) => ui.openMenu("models", e.currentTarget, node.id),
      title: model ? model.providerName + " / " + model.model : t("modelMissing")
    },
    /* @__PURE__ */ import_react2.default.createElement("span", { className: "mi-provider" }, model?.providerName || "—"),
    /* @__PURE__ */ import_react2.default.createElement("strong", null, model?.name || node.model || t("modelMissing")),
    /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "down", size: 14 })
  ), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "mi-params", icon: "options", label: t("settings"), disabled: blocked || !model, onClick: () => ui.dialog("settings", node.id) })), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-prompt" + (locked || linked ? " mi-fixed" : ""), "data-input": "text" }, /* @__PURE__ */ import_react2.default.createElement(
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
  ), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-prompt-tools" }, /* @__PURE__ */ import_react2.default.createElement("label", { className: "mi-preset" + (preset ? " is-active" : ""), title: preset?.content || t("preset") }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "presets", size: 13 }), /* @__PURE__ */ import_react2.default.createElement("span", null, preset?.name || t("preset")), /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "down", size: 12 }), /* @__PURE__ */ import_react2.default.createElement(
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
    /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, t("none")),
    node.presetId && !preset && /* @__PURE__ */ import_react2.default.createElement("option", { disabled: true, value: node.presetId }, t("presetMissing")),
    presets.map((p) => /* @__PURE__ */ import_react2.default.createElement("option", { key: p.id, value: p.id }, p.name)),
    /* @__PURE__ */ import_react2.default.createElement("option", { "data-action": "edit", value: "@edit-presets" }, "✎  ", t("editPresets"), "…")
  )), /* @__PURE__ */ import_react2.default.createElement(
    Button,
    {
      icon: "expand",
      size: 13,
      label: t("openPrompt"),
      className: "mi-prompt-open",
      onClick: () => ui.dialog("openPrompt", node.id)
    }
  ), /* @__PURE__ */ import_react2.default.createElement(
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
  ))), layout.visible.map((field) => /* @__PURE__ */ import_react2.default.createElement(Field, { key: field.port, field, ui, node })), asset && /* @__PURE__ */ import_react2.default.createElement(Preview, { ui, node, asset }), issue && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-issue", role: "status" }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "warning", size: 14 }), /* @__PURE__ */ import_react2.default.createElement("span", null, t(issue), state.error?.id === node.id && state.error.http ? " · HTTP " + state.error.http : "")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-run-row" }, layout.fields.length > 0 && /* @__PURE__ */ import_react2.default.createElement(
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
    /* @__PURE__ */ import_react2.default.createElement("span", null, t(node.expanded ? "collapse" : "expandFields")),
    layout.fields.length
  ), asset && /* @__PURE__ */ import_react2.default.createElement(Button, { icon: "history", size: 14, label: t("history"), onClick: () => ui.dialog("history", node.id) }, node.results.length), /* @__PURE__ */ import_react2.default.createElement("span", { className: "mi-meta" }, node.dirty && asset ? t("dirty") : node.size || [node.aspect, node.tier].filter(Boolean).join(" · ") || node.imageMode && t(node.imageMode) || ""), /* @__PURE__ */ import_react2.default.createElement(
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
function Card({ ui, node, selected, moving, number }) {
  const { t, editor } = ui;
  const title = labelOf(node, t);
  const layout = layoutOf(node, editor.graph);
  const progress = editor.state.progress;
  const active = progress?.order[progress.step] === node.id;
  return /* @__PURE__ */ import_react2.default.createElement(
    "article",
    {
      className: "mi-node" + (selected ? " is-selected" : "") + (moving ? " is-moving" : "") + (active ? " is-running" : ""),
      "data-id": node.id,
      "data-kind": node.kind,
      "data-role": node.role,
      "aria-label": title,
      "aria-selected": selected,
      style: { width: WIDTH, transform: "translate(" + node.x + "px," + node.y + "px)" }
    },
    /* @__PURE__ */ import_react2.default.createElement("header", { className: "mi-head", onDoubleClick: (e) => {
      e.stopPropagation();
      if (!editor.locked) ui.dialog("rename", node.id);
    } }, /* @__PURE__ */ import_react2.default.createElement("i", { className: "mi-chip" }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: combining(node) ? node.role : node.kind })), /* @__PURE__ */ import_react2.default.createElement("strong", { title }, title), /* @__PURE__ */ import_react2.default.createElement("small", null, String(number).padStart(2, "0")), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "mi-more", icon: "more", label: t("more"), onClick: (e) => ui.openMenu("node", e.currentTarget, node.id) })),
    /* @__PURE__ */ import_react2.default.createElement("div", { className: "mi-content", style: { paddingTop: layout.top ?? PIN_Y + 16 } }, generating(node) ? /* @__PURE__ */ import_react2.default.createElement(Generator, { ui, node, layout }) : combining(node) ? /* @__PURE__ */ import_react2.default.createElement(Combine, { ui, node }) : /* @__PURE__ */ import_react2.default.createElement(Source, { ui, node })),
    [...layout.pins].map(([port, y]) => /* @__PURE__ */ import_react2.default.createElement(
      Pin,
      {
        key: port,
        ui,
        node,
        port,
        y,
        side: "in",
        kind: sockets(node).includes(port) ? port : "text"
      }
    )),
    /* @__PURE__ */ import_react2.default.createElement(Pin, { ui, node, side: "out", kind: node.kind })
  );
}

// src/overlays.jsx
var import_react3 = __toESM(require("react"), 1);
function MenuRow({ icon, label, hint, kind, children, active, danger, disabled, onClick }) {
  return /* @__PURE__ */ import_react3.default.createElement(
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
    /* @__PURE__ */ import_react3.default.createElement(Icon, { name: icon, size: 16 }),
    /* @__PURE__ */ import_react3.default.createElement("span", null, label, children),
    hint && /* @__PURE__ */ import_react3.default.createElement("kbd", null, hint),
    active && /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "check", size: 14 })
  );
}
function Menu({ ui, menu }) {
  const { editor, t } = ui;
  const { kind, id, pin } = menu;
  const node = editor.getNode(id);
  const [query, setQuery] = import_react3.default.useState("");
  const ref = import_react3.default.useRef(null);
  const [provider, setProvider] = import_react3.default.useState(null);
  const openProvider = (value) => {
    setProvider(value);
    ref.current.querySelector(".mi-search input")?.focus({ preventScroll: true });
  };
  import_react3.default.useLayoutEffect(() => {
    const panel = ref.current.querySelector(".mi-model-list");
    if (panel) panel.scrollTop = 0;
  }, [provider, query]);
  const [position, setPosition] = import_react3.default.useState({ left: menu.x, top: menu.y });
  import_react3.default.useLayoutEffect(() => {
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
  const match = (text) => text.toLowerCase().includes(query.trim().toLowerCase());
  const item = (icon, key, fn, hint, disabled, danger) => /* @__PURE__ */ import_react3.default.createElement(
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
  const compatible = (role, type) => {
    if (!pin) return true;
    if (pin.side === "out") return role === "generate" && modelForLink(editor.catalog, type, editor.getNode(pin.id));
    if (type !== pin.kind) return false;
    return role === "source" || inputFor(editor.getNode(pin.id), type, editor.catalog, pin.port)?.local;
  };
  const groups = ["generate", "source"].map((role) => {
    const rows2 = (role === "generate" ? MEDIA : TYPES).filter((k) => compatible(role, k) && match(t(k + (role === "generate" ? "Node" : "Source")) + " " + k));
    return rows2.length ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, { key: role }, /* @__PURE__ */ import_react3.default.createElement("small", null, t(role === "generate" ? "nodes" : "sources")), rows2.map((k) => /* @__PURE__ */ import_react3.default.createElement(
      MenuRow,
      {
        key: k,
        icon: k,
        kind: k,
        label: t(k + (role === "generate" ? "Node" : "Source")),
        disabled: locked,
        onClick: action(() => ui.create(k, role, menu.at, pin))
      }
    ))) : null;
  });
  const processors = ["join", "format"].filter((role) => (!pin || pin.kind === "text") && match(t(role) + " " + role));
  if (processors.length) groups.push(/* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, { key: "processors" }, /* @__PURE__ */ import_react3.default.createElement("small", null, t("processors")), processors.map((role) => /* @__PURE__ */ import_react3.default.createElement(
    MenuRow,
    {
      key: role,
      icon: role,
      kind: "text",
      label: t(role),
      disabled: locked,
      onClick: action(() => ui.create("text", role, menu.at, pin))
    }
  ))));
  const selected = editor.state.selected;
  const generators = selected.filter((i) => generating(editor.getNode(i)));
  const search = kind === "models" || kind === "add";
  return /* @__PURE__ */ import_react3.default.createElement(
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
        const index = items.indexOf(e.target);
        if (e.key === "Enter") (items[index] || items[0]).click();
        else items[((index < 0 && e.key === "ArrowUp" ? 0 : index) + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
      }
    },
    search && /* @__PURE__ */ import_react3.default.createElement("label", { className: "mi-search" }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react3.default.createElement(
      "input",
      {
        autoFocus: true,
        type: "search",
        placeholder: t(kind === "add" ? "search" : "searchModels"),
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    )),
    kind === "add" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, groups.some(Boolean) ? groups : /* @__PURE__ */ import_react3.default.createElement("small", null, t("nothing")), !query && !pin && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("hr", null), item("upload", "upload", () => ui.pickFile({ position: menu.at }), null, locked), editor.clipboard && item("copy", "paste", () => editor.paste(menu.at), "Ctrl V", locked), editor.board.nodes.length > 0 && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("hr", null), item("fit", "fit", () => ui.fit(), "Home"), item("arrange", "arrange", ui.arrange, null, locked), item("select", "selectAll", ui.selectAll, "Ctrl A")))),
    kind === "models" && node && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, provider && /* @__PURE__ */ import_react3.default.createElement(
      "button",
      {
        type: "button",
        className: "mi-menu-row mi-model-back",
        onClick: () => openProvider(null),
        title: t("allProviders"),
        "aria-label": t("allProviders")
      },
      /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "left", size: 15 }),
      /* @__PURE__ */ import_react3.default.createElement("span", null, provider.name)
    ), /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-model-list" }, !provider && [...providers].map(([id2, list]) => {
      const name = list[0].providerName || id2;
      return /* @__PURE__ */ import_react3.default.createElement(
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
        /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "plugin", size: 16 }),
        /* @__PURE__ */ import_react3.default.createElement("span", null, name),
        /* @__PURE__ */ import_react3.default.createElement("kbd", null, list.length),
        /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "right", size: 14 })
      );
    }), models.map((m) => /* @__PURE__ */ import_react3.default.createElement(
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
      /* @__PURE__ */ import_react3.default.createElement("em", null, m.providerName, m.name !== m.model ? " · " + m.model : ""),
      /* @__PURE__ */ import_react3.default.createElement("span", { className: "mi-model-inputs" }, TYPES.map((k) => m.inputs[k] && /* @__PURE__ */ import_react3.default.createElement("i", { key: k, "data-kind": k, title: t(k) })))
    )), !(provider ? models.length : providers.size) && /* @__PURE__ */ import_react3.default.createElement("small", null, t("nothing"))), /* @__PURE__ */ import_react3.default.createElement("hr", null), item("refresh", "models", () => editor.refresh(true))),
    kind === "node" && node && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, generators.length > 0 && item("play", "runSelected", () => ui.run(generators), "Ctrl ↵", locked), generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), item("edit", "rename", () => ui.dialog("rename", id), "F2", locked), item("fit", "focus", () => ui.fit(true), "F"), /* @__PURE__ */ import_react3.default.createElement("hr", null), item("copy", "copy", () => editor.copy(), "Ctrl C"), item("copy", "duplicate", ui.duplicate, "Ctrl D", locked), item("cut", "cut", ui.cut, "Ctrl X", locked), /* @__PURE__ */ import_react3.default.createElement("hr", null), item("trash", "delete", () => editor.remove(), "Del", locked, true)),
    kind === "pin" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, generating(node) && item("options", "settings", () => ui.dialog("settings", id), null, locked), item("cut", "unlink", () => editor.unlink(pin), "Alt + " + t("click"), locked, true)),
    kind === "edge" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, editor.graph.invalid.has(id) && /* @__PURE__ */ import_react3.default.createElement("small", { className: "mi-problem" }, t(editor.graph.invalid.get(id))), item("cut", "unlink", () => editor.remove([], id), "Del", locked, true)),
    kind === "more" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, item("refresh", "models", () => editor.refresh(true), null, locked), item("save", "save", () => editor.save(), "Ctrl S"), item("download", "export", ui.exportBoard), item("upload", "import", ui.importBoard, "Ctrl O", locked), /* @__PURE__ */ import_react3.default.createElement("hr", null), item("arrange", "arrange", ui.arrange, null, locked), item("map", "map", ui.toggleMap), item("grid", ui.grid ? "hideGrid" : "showGrid", ui.toggleGrid, "G"), item("help", "shortcuts", () => ui.dialog("shortcuts"), "?"), /* @__PURE__ */ import_react3.default.createElement("hr", null), item("trash", "clear", () => ui.dialog("clear"), null, locked || !editor.board.nodes.length, true))
  );
}
function Settings({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const [draft, setDraft] = import_react3.default.useState({});
  const [bad, setBad] = import_react3.default.useState(false);
  const [query, setQuery] = import_react3.default.useState("");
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
  return /* @__PURE__ */ import_react3.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (resolvedFields(candidate, editor.graph).bad) {
      setQuery("");
      setBad(true);
      return;
    }
    if (Object.keys(draft).length) editor.patch(node.id, draft);
    close();
  } }, /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, model ? model.providerName + " / " + model.model : t("modelMissing")), fields.length >= 6 && /* @__PURE__ */ import_react3.default.createElement("label", { className: "mi-search mi-search-fields" }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ import_react3.default.createElement(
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
  ), /* @__PURE__ */ import_react3.default.createElement("small", null, visible.length, "/", fields.length)), /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-fields" }, !!filter && !visible.length && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, t("nothing")), visible.map((field) => /* @__PURE__ */ import_react3.default.createElement(Field, { key: field.port, field, ui, node: candidate, setDraft: update }))), preset && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-recipe" }, preset.content), /* @__PURE__ */ import_react3.default.createElement("h4", null, t("input")), MEDIA.filter((k) => model?.inputs[k]).map((k) => {
    const port = model.inputs[k];
    return /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-support", key: k, "data-kind": k }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: k }), t(k), /* @__PURE__ */ import_react3.default.createElement("span", null, port.local ? t("upload") : t("urlOnly"), " · ", t(port.exact ? "required" : "limit"), " ", port.max));
  }), !MEDIA.some((k) => model?.inputs[k]) && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-support", "data-kind": "text" }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "text" }), t("text")), incoming.length > 0 && /* @__PURE__ */ import_react3.default.createElement("h4", null, t("order")), incoming.map((e) => {
    const siblings = incoming.filter((other) => portOf(other) === portOf(e));
    const index = siblings.indexOf(e);
    const slot = model?.inputs[e.kind]?.slots?.[index];
    const role = e.kind === "text" ? portOf(e) === "text" ? t("prompt") : portOf(e).replace(/^option:/, "") : index + 1;
    const label = [role, slot, labelOf(editor.getNode(e.from), t)].filter(Boolean).join(" · ");
    return /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-ref-row" + (editor.graph.invalid.has(e.id) ? " is-broken" : ""), key: e.id, "data-kind": e.kind }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: e.kind }), /* @__PURE__ */ import_react3.default.createElement("span", { title: label }, label), siblings.length > 1 && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: index === 0, onClick: () => editor.reorder(e.id, -1) }), /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "right", label: t("later"), disabled: index === siblings.length - 1, onClick: () => editor.reorder(e.id, 1) })), /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "close", label: t("unlink"), onClick: () => editor.remove([], e.id) }));
  }), bad && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-problem" }, t("badOption")), /* @__PURE__ */ import_react3.default.createElement("footer", null, /* @__PURE__ */ import_react3.default.createElement(Button, { label: t("defaults"), onClick: () => update({ options: {}, size: "", aspect: "", tier: "", quality: "", imageMode: "", negative: "" }) }, t("defaults")), /* @__PURE__ */ import_react3.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply"))));
}
function PromptEditor({ ui, node, close }) {
  const { editor, t } = ui;
  const preset = generating(node) && presetOf(editor.catalog, node);
  const linked = !!wireAt(editor.graph, node.id, "text");
  const locked = fixed(preset);
  const readOnly = locked || linked || editor.locked;
  const [draft, setDraft] = import_react3.default.useState(node.prompt);
  const text = locked ? preset.content : textAt(editor.graph, node.id, "text", draft);
  const formatted = preset && !locked && preset.content.replaceAll("{prompt}", () => text);
  return /* @__PURE__ */ import_react3.default.createElement("form", { onSubmit: (e) => {
    e.preventDefault();
    if (!readOnly && draft !== node.prompt) editor.patch(node.id, { prompt: draft });
    close();
  } }, /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, labelOf(node, t), preset && " · " + preset.name), readOnly ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, (locked || linked) && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, t(locked ? "fixedPreset" : "linked")), /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-recipe" }, text)) : /* @__PURE__ */ import_react3.default.createElement(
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
  ), formatted && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("h4", null, t("fullPrompt")), /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-recipe" }, formatted)), /* @__PURE__ */ import_react3.default.createElement("footer", null, /* @__PURE__ */ import_react3.default.createElement("small", null, text.length, !readOnly && " / " + MAX_PROMPT), /* @__PURE__ */ import_react3.default.createElement(Button, { label: t(readOnly ? "close" : "cancel"), onClick: close }, t(readOnly ? "close" : "cancel")), !readOnly && /* @__PURE__ */ import_react3.default.createElement(Button, { type: "submit", className: "mi-primary", icon: "check", label: t("apply") }, t("apply"))));
}
function Refine({ ui, node, close }) {
  const { editor, t } = ui;
  const [suggestion, setSuggestion] = import_react3.default.useState("");
  const [error, setError] = import_react3.default.useState("");
  import_react3.default.useEffect(() => {
    const controller = new AbortController();
    const { kind, providerId, model, presetId, prompt } = node;
    editor.api.optimize({ kind, providerId, model, presetId, prompt }, controller.signal).then((result) => setSuggestion(result.suggestion)).catch((e) => {
      if (!controller.signal.aborted) setError(e.code || "aiFailed");
    });
    return () => controller.abort();
  }, []);
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, t("aiHint")), /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-recipe" }, node.prompt), error ? /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-problem" }, t(error)) : /* @__PURE__ */ import_react3.default.createElement(
    "textarea",
    {
      className: "mi-suggestion",
      maxLength: MAX_PROMPT,
      "aria-label": t("suggestion"),
      value: suggestion,
      onChange: (e) => setSuggestion(e.target.value),
      placeholder: "…"
    }
  ), /* @__PURE__ */ import_react3.default.createElement("footer", null, /* @__PURE__ */ import_react3.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react3.default.createElement(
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
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-legend" }, TYPES.map((k) => /* @__PURE__ */ import_react3.default.createElement("span", { key: k, "data-kind": k }, /* @__PURE__ */ import_react3.default.createElement("i", null), t(k)))), /* @__PURE__ */ import_react3.default.createElement("p", null, t("linkHint")), /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-problem" }, t("redHint")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-shortcuts" }, [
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
  ].map(([key, value]) => /* @__PURE__ */ import_react3.default.createElement("span", { key }, t(key), /* @__PURE__ */ import_react3.default.createElement("kbd", null, value)))));
}
function Dialog({ ui, modal, close }) {
  const { t, editor } = ui;
  const { kind, id, confirm, items } = modal;
  const node = editor.getNode(id);
  const ref = import_react3.default.useRef(null);
  const [name, setName] = import_react3.default.useState(node?.title || "");
  const [index, setIndex] = import_react3.default.useState(0);
  const result = node?.results?.[index];
  const asset = result?.asset || node?.asset;
  import_react3.default.useLayoutEffect(() => {
    const original = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    if (kind === "rename") dialog.querySelector("input").select();
    return () => {
      dialog.close();
      original?.focus?.({ preventScroll: true });
    };
  }, []);
  return /* @__PURE__ */ import_react3.default.createElement(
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
    /* @__PURE__ */ import_react3.default.createElement("div", null, /* @__PURE__ */ import_react3.default.createElement("header", null, /* @__PURE__ */ import_react3.default.createElement("strong", null, t(kind === "ai" ? "aiTitle" : kind)), /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "close", label: t("close"), onClick: close })), kind === "shortcuts" && /* @__PURE__ */ import_react3.default.createElement(Help, { t }), kind === "ai" && /* @__PURE__ */ import_react3.default.createElement(Refine, { ui, node, close }), kind === "openPrompt" && /* @__PURE__ */ import_react3.default.createElement(PromptEditor, { ui, node, close }), kind === "settings" && /* @__PURE__ */ import_react3.default.createElement(Settings, { ui, node, close }), kind === "rename" && /* @__PURE__ */ import_react3.default.createElement("form", { onSubmit: (e) => {
      e.preventDefault();
      editor.patch(id, { title: name.trim() });
      close();
    } }, /* @__PURE__ */ import_react3.default.createElement("input", { value: name, maxLength: 120, "aria-label": t("rename"), placeholder: labelOf(node, t), onChange: (e) => setName(e.target.value) }), /* @__PURE__ */ import_react3.default.createElement("footer", null, /* @__PURE__ */ import_react3.default.createElement(Button, { type: "submit", className: "mi-primary", label: t("apply") }, t("apply")))), ["history", "preview"].includes(kind) && asset && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "mi-large" }, /* @__PURE__ */ import_react3.default.createElement(Player, { ui, kind: node.kind, asset, large: true })), result && /* @__PURE__ */ import_react3.default.createElement("p", { className: "mi-detail" }, result.model, " · ", new Date(result.time).toLocaleString()), /* @__PURE__ */ import_react3.default.createElement("footer", null, kind === "history" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "left", label: t("earlier"), disabled: index === 0, onClick: () => setIndex(index - 1) }), index + 1, " / ", node.results.length, /* @__PURE__ */ import_react3.default.createElement(Button, { icon: "right", label: t("later"), disabled: index + 1 >= node.results.length, onClick: () => setIndex(index + 1) }), /* @__PURE__ */ import_react3.default.createElement(
      Button,
      {
        icon: "check",
        label: t("useResult"),
        disabled: editor.locked || index === 0 && !node.dirty,
        onClick: () => {
          editor.chooseResult(id, index);
          close();
        }
      },
      t("useResult")
    )), /* @__PURE__ */ import_react3.default.createElement("a", { href: editor.api.file(node.kind, asset), download: asset, className: "mi-btn mi-primary" }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: "download" }), t("download")))), confirm && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("p", null, t(modal.message)), items && /* @__PURE__ */ import_react3.default.createElement("ol", null, items.map((i) => /* @__PURE__ */ import_react3.default.createElement("li", { key: i }, labelOf(editor.getNode(i), t), " · ", editor.getNode(i).model))), /* @__PURE__ */ import_react3.default.createElement("footer", null, /* @__PURE__ */ import_react3.default.createElement(Button, { label: t("cancel"), onClick: close }, t("cancel")), /* @__PURE__ */ import_react3.default.createElement(Button, { className: "mi-primary", label: t(kind), onClick: () => {
      close();
      confirm();
    } }, t(kind), items && " · " + items.length))))
  );
}

// src/assistant.jsx
var import_react4 = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
var Composer = "[data-composer-seat]";
var Card2 = "[data-composer-card]";
var Publish = import_react4.default.createContext(null);
function TranscriptOutlet({ renderSlot }) {
  const publish = import_react4.default.useContext(Publish);
  import_react4.default.useLayoutEffect(() => {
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
    const destination = import_react4.default.useSyncExternalStore(subscribe, current);
    const [renderSession, publish] = import_react4.default.useState(null);
    if (!destination || !SessionProvider || !renderFactorySlot) return null;
    return /* @__PURE__ */ import_react4.default.createElement(import_react4.default.Fragment, null, /* @__PURE__ */ import_react4.default.createElement(Publish.Provider, { value: publish }, /* @__PURE__ */ import_react4.default.createElement(SessionProvider, { session: void 0, empty: () => /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-session-template", hidden: true, inert: true }, renderFactorySlot("conversation.content", {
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
  const names = new Map([...editor.board.nodes, ...draft.nodes].map((n) => [n.id, labelOf(n, t)]));
  return /* @__PURE__ */ import_react4.default.createElement("section", { className: "mi-plan", "aria-label": t("proposal") }, /* @__PURE__ */ import_react4.default.createElement("details", null, /* @__PURE__ */ import_react4.default.createElement("summary", { title: t("preview") }, draft.title || t("proposal"), " · ", draft.nodes.length, " ", /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "grid", size: 13 }), " ", draft.edges.length, " ", /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "link", size: 13 })), /* @__PURE__ */ import_react4.default.createElement("ol", null, draft.nodes.map((n) => /* @__PURE__ */ import_react4.default.createElement("li", { key: n.id }, /* @__PURE__ */ import_react4.default.createElement("strong", null, names.get(n.id)), n.model && " · " + n.model, n.prompt && /* @__PURE__ */ import_react4.default.createElement("p", null, n.prompt), n.parts && /* @__PURE__ */ import_react4.default.createElement("p", null, n.parts.filter(Boolean).join(n.separator)), draft.edges.filter((e) => e.to === n.id).map((e) => /* @__PURE__ */ import_react4.default.createElement("small", { key: e.id }, names.get(e.from), " → ", e.port)))))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-plan-actions" }, /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", disabled: busy, onClick: onDismiss }, t("dismissDraft")), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", className: "mi-plan-apply", onClick: onAccept, disabled: editor.locked || busy }, /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "add", size: 14 }), t("addDraft"))));
}
function useDraft(editor, enabled, running, chat, showChat) {
  const [draft, setDraft] = import_react4.default.useState(null);
  const latest = import_react4.default.useRef("");
  const serial = import_react4.default.useRef(0);
  const refresh = import_react4.default.useCallback(async () => {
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
  import_react4.default.useEffect(() => {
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
  const area = import_react4.default.useRef(null);
  import_react4.default.useLayoutEffect(() => attach(area.current, editor.session), [attach, editor]);
  return /* @__PURE__ */ import_react4.default.createElement("aside", { className: "mi-mini", "aria-label": t("chatProgress") }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-chat-title" }, /* @__PURE__ */ import_react4.default.createElement("i", { className: running ? "is-busy" : "" }), /* @__PURE__ */ import_react4.default.createElement("strong", null, t("chatProgress")), /* @__PURE__ */ import_react4.default.createElement("button", { type: "button", "aria-label": t("hideChat"), title: t("hideChat"), onClick: close }, /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "minus", size: 16 }))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-chat-scroll", "data-conversation-scroll": "", ref: area }), children);
}
function useSeat(root, expanded, gate, editor) {
  const [seat, setSeat] = import_react4.default.useState(null);
  const [short, setShort] = import_react4.default.useState(false);
  import_react4.default.useLayoutEffect(() => {
    if (gate) return;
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
  }, [editor, gate, root]);
  import_react4.default.useLayoutEffect(() => {
    seat?.closest("[data-mi-view]")?.toggleAttribute("data-mi-expanded", expanded);
  }, [seat, expanded]);
  return { seat, short };
}
function Assistant({ root, editor, expanded, gate, host, t, attach, stage }) {
  const { seat, short } = useSeat(root, expanded, gate, editor);
  const [open, show] = import_react4.default.useState(false);
  const [chat, showChat] = import_react4.default.useState(false);
  const running = host.useSession((s) => !!s.running);
  const pending = host.useSessionStatus((s) => !!s.get(editor.session)?.pendingInteraction);
  const [draft, refresh] = useDraft(editor, !gate, running, chat, showChat);
  const [busy, setBusy] = import_react4.default.useState(false);
  const previous = import_react4.default.useRef(running);
  import_react4.default.useEffect(() => {
    if (running && !previous.current) showChat(true);
    previous.current = running;
  }, [running]);
  import_react4.default.useEffect(() => {
    if (pending) {
      show(true);
      showChat(true);
    }
  }, [pending]);
  const visible = open && !(short && chat) || pending;
  const transcript = chat && !(short && pending);
  import_react4.default.useLayoutEffect(() => {
    if (!seat || !visible || pending) return;
    seat.querySelector("[data-composer-input]")?.focus({ preventScroll: true });
  }, [seat, visible, pending]);
  import_react4.default.useEffect(() => {
    if (!visible || gate) return;
    const mark = () => editor.api.presence(true).catch(() => {
    });
    mark();
    const timer = setInterval(mark, 45e3);
    return () => {
      clearInterval(timer);
      editor.api.presence(false).catch(() => {
      });
    };
  }, [editor, visible, gate]);
  if (!seat || gate) return null;
  const resolve = async (apply2) => {
    if (busy || !draft) return;
    setBusy(true);
    try {
      if (apply2) {
        const current = await editor.api.draft();
        if (current.draft?.id !== draft.id) throw new Error("draftStale");
        if (!stage.current || !editor.addDraft(current.draft, stage.current.getBoundingClientRect())) return;
        showChat(false);
        show(false);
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
    show(!visible);
    if (visible) stage.current?.focus({ preventScroll: true });
  };
  return (0, import_react_dom.createPortal)(/* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-assist", "data-open": visible, "data-chat": chat }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "mi-launcher" }, /* @__PURE__ */ import_react4.default.createElement(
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
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: visible ? "down" : "ai", size: 17 }),
    !visible && /* @__PURE__ */ import_react4.default.createElement("span", null, t("assistant"))
  ), /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-toggle-chat",
      "aria-expanded": chat,
      onClick: () => showChat(!chat),
      title: t(chat ? "hideChat" : "chatProgress"),
      "aria-label": t(chat ? "hideChat" : "chatProgress")
    },
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "chat", size: 16 }),
    (running || draft) && /* @__PURE__ */ import_react4.default.createElement("i", null)
  )), transcript && /* @__PURE__ */ import_react4.default.createElement(ChatPanel, { t, editor, attach, running, close: () => showChat(false) }, draft && /* @__PURE__ */ import_react4.default.createElement(WorkflowPreview, { key: draft.id, ...{ editor, draft, t, busy }, onAccept: () => resolve(true), onDismiss: () => resolve(false) }))), seat);
}

// src/gestures.js
var import_react5 = __toESM(require("react"), 1);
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
  const gesture = import_react5.default.useRef(null);
  const space = import_react5.default.useRef(false);
  const last = import_react5.default.useRef(null);
  const noMenu = import_react5.default.useRef(0);
  const [box, setBox] = import_react5.default.useState(null);
  const [moving, setMoving] = import_react5.default.useState(null);
  const [link, setLink] = import_react5.default.useState(null);
  const [panning, setPanning] = import_react5.default.useState(false);
  const [drop, setDrop] = import_react5.default.useState(false);
  const current = import_react5.default.useRef(null);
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
    if (pin.side === "in" && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port)) {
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
  import_react5.default.useEffect(() => {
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
    const run = () => {
      const targets = selected.filter((id) => generating(editor.getNode(id)));
      ui.run(targets.length ? targets : ui.generators);
    };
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
    else if (key === "f2" && selected.length === 1 && !editor.locked) fn = () => ui.dialog("rename", selected[0]);
    else if (key === "home" || key === "f") fn = () => ui.fit(key === "f");
    else if (key === "h" || key === "v") fn = () => setTool(key === "h" ? "pan" : "select");
    else if (key === "g" && !e.repeat && !e.altKey) fn = ui.toggleGrid;
    else if (key === "?") fn = () => ui.dialog("shortcuts");
    else if (key === "a" && e.shiftKey && !editor.locked) fn = () => ui.addAt(last.current || center(stage.current.getBoundingClientRect()));
    else if (key.startsWith("arrow") && selected.length) fn = () => {
      const step = e.shiftKey ? 16 : 1;
      editor.move(
        selected,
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
    } else if (node) {
      const ids = additive ? selected.includes(id) ? selected.filter((i) => i !== id) : [...selected, id] : selected.includes(id) ? selected : [id];
      editor.select(ids);
      if (editor.locked || !ids.includes(id)) return;
      g.type = "move";
      g.ids = ids;
      g.group = uid();
    } else {
      g.type = "box";
      g.additive = additive;
      if (!additive) editor.select([]);
    }
    gesture.current = g;
    stage.current.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const now = last.current = stagePoint(e);
    const g = gesture.current;
    if (link) setLink({ ...link, point: point(e) });
    if (!g || g.pointer !== e.pointerId) return;
    const dx = now.x - g.start.x, dy = now.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < 3) return;
    g.moved = true;
    if (g.type === "pan") editor.view({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    if (g.type === "move") {
      setMoving(g.ids);
      editor.move(g.ids, (now.x - g.previous.x) / g.view.z, (now.y - g.previous.y) / g.view.z, g.group);
      g.previous = now;
    }
    if (g.type === "box") {
      setBox(rectOf(g.start, now));
      const bounds2 = rectOf(g.at, point(e));
      const hits = editor.board.nodes.filter((n) => intersect(n, bounds2, editor.graph)).map((n) => n.id);
      editor.select(g.additive ? [.../* @__PURE__ */ new Set([...g.selected, ...hits])] : hits);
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
    if (g.type !== "link" || !g.moved) return;
    setLink(null);
    const end = document.elementFromPoint(e.clientX, e.clientY);
    const target = pinData(end);
    if (target) return editor.link(g.pin, target);
    if (end?.closest(".mi-node")) {
      const id = end.closest(".mi-node").dataset.id;
      const node = editor.getNode(id);
      const port = g.pin.kind === "text" && g.pin.side === "out" ? end.closest("[data-input]")?.dataset.input || (combining(node) ? node.parts.map((_, i) => partKey(i)).find((p) => !wireAt(editor.graph, id, p)) || partKey(0) : "text") : g.pin.kind;
      editor.link(g.pin, { id, side: g.pin.side === "in" ? "out" : "in", kind: g.pin.kind, port });
    } else if (stage.current.contains(end)) ui.addAt(stagePoint(e), g.pin);
  }
  function context(e) {
    if (editable(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() < noMenu.current || gesture.current?.moved) return;
    cancel();
    const id = e.target.closest(".mi-node")?.dataset.id;
    const edge = e.target.closest("[data-wire]")?.dataset.wire;
    const pin = pinData(e.target);
    if (pin && editor.edgesFor(pin).length) return ui.openMenu("pin", e, id, pin);
    if (id && !editor.state.selected.includes(id)) editor.select([id]);
    if (edge) editor.select([], edge);
    if (edge || id) ui.openMenu(edge ? "edge" : "node", e, edge || id);
    else ui.addAt(stagePoint(e));
  }
  function importFiles(files, at, target) {
    const pin = pinData(target);
    const source = target?.closest?.('.mi-node[data-role="source"]');
    const replace = source && editor.getNode(source.dataset.id);
    if (pin?.side === "in" && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port)) return editor.notify("unsupported", { error: true });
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
      editor.paste();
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
        if (!e.target.closest(".mi-node,[data-wire],button") && !editor.locked) ui.addAt(stagePoint(e));
      },
      onDragOver: (e) => {
        if (!editor.locked && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDrop(true);
        }
      },
      onDragLeave: (e) => {
        if (!stage.current.contains(e.relatedTarget)) setDrop(false);
      },
      onDrop: (e) => {
        e.preventDefault();
        setDrop(false);
        if (!editor.locked) importFiles(e.dataTransfer.files, point(e), e.target);
      }
    }
  };
}

// src/workspace.jsx
function Edges({ ui }) {
  const { editor, link, t } = ui;
  const { board, wire } = editor.state;
  const { nodes, invalid } = editor.graph;
  const pin = link?.pin;
  const origin = pin && nodes.has(pin.id) && socketPoint(nodes.get(pin.id), pin.side, pin.port, editor.graph);
  return /* @__PURE__ */ import_react6.default.createElement("svg", { className: "mi-wires", width: "1", height: "1", overflow: "visible" }, board.edges.map((e) => {
    const a = socketPoint(nodes.get(e.from), "out", e.kind);
    const b = socketPoint(nodes.get(e.to), "in", portOf(e), editor.graph);
    const d = curve(a, b);
    const error = invalid.get(e.id);
    return /* @__PURE__ */ import_react6.default.createElement(
      "g",
      {
        key: e.id,
        "data-kind": e.kind,
        "data-wire": e.id,
        className: "mi-wire" + (error ? " is-broken" : "") + (wire === e.id ? " is-selected" : "")
      },
      /* @__PURE__ */ import_react6.default.createElement("title", null, t(error || e.kind)),
      /* @__PURE__ */ import_react6.default.createElement("path", { className: "mi-wire-hit", d }),
      /* @__PURE__ */ import_react6.default.createElement("path", { className: "mi-wire-main", d }),
      /* @__PURE__ */ import_react6.default.createElement("g", { transform: "translate(" + (a.x + b.x) / 2 + " " + (a.y + b.y) / 2 + ")", className: "mi-wire-point" }, /* @__PURE__ */ import_react6.default.createElement("circle", { r: "9" }), /* @__PURE__ */ import_react6.default.createElement("path", { d: error ? "M0 -4V1M0 4V4.1" : "M-2 -3L2 0L-2 3" }))
    );
  }), origin && /* @__PURE__ */ import_react6.default.createElement(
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
  const scene = bounds(nodes, editor.graph);
  const viewport = { x: -view.x / view.z, y: -view.y / view.z, width: size.width / view.z, height: size.height / view.z };
  const x = Math.min(scene.x, viewport.x), y = Math.min(scene.y, viewport.y);
  const width = Math.max(scene.x + scene.width, viewport.x + viewport.width) - x;
  const height = Math.max(scene.y + scene.height, viewport.y + viewport.height) - y;
  const s = Math.min(136 / width, 80 / height);
  const left = x + width / 2 - 76 / s, top = y + height / 2 - 48 / s;
  const drag = import_react6.default.useRef(null);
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
  return /* @__PURE__ */ import_react6.default.createElement(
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
    nodes.map((node) => /* @__PURE__ */ import_react6.default.createElement(
      "rect",
      {
        key: node.id,
        x: (node.x - left) * s,
        y: (node.y - top) * s,
        width: WIDTH * s,
        height: heightOf(node, editor.graph) * s,
        rx: "1.5",
        "data-kind": node.kind,
        fill: "var(--type)",
        opacity: ".65"
      }
    )),
    /* @__PURE__ */ import_react6.default.createElement(
      "rect",
      {
        x: (viewport.x - left) * s,
        y: (viewport.y - top) * s,
        width: viewport.width * s,
        height: viewport.height * s,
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
  const chosen = selected.filter((id) => generators.includes(id));
  const runKey = chosen.length ? "runSelected" : "runAll";
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-toolbar", role: "toolbar", "aria-label": t("toolbar") }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-group" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { className: "mi-brand", name: "canvas", size: 24 }), /* @__PURE__ */ import_react6.default.createElement(
    "button",
    {
      type: "button",
      className: "mi-save " + saving,
      title: t(saving || "save"),
      onClick: () => saving === "conflict" ? ui.dialog("reload", null, { message: "conflict", confirm: () => editor.reload() }) : editor.save()
    },
    /* @__PURE__ */ import_react6.default.createElement("i", null),
    t(saving || "save")
  )), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-group mi-edit-tools" }, /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "select", label: t("select") + " (V)", "aria-pressed": tool === "select", onClick: () => setTool("select") }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "hand", label: t("pan") + " (H)", "aria-pressed": tool === "pan", onClick: () => setTool("pan") }), /* @__PURE__ */ import_react6.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "undo", label: t("undo") + " (Ctrl Z)", disabled: !editor.past.length || editor.locked, onClick: () => editor.history() }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "redo", label: t("redo") + " (Ctrl Y)", disabled: !editor.future.length || editor.locked, onClick: () => editor.history(true) }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "arrange", className: "mi-wide", label: t("arrange"), disabled: !editor.board.nodes.length || editor.locked, onClick: ui.arrange })), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-group mi-actions" }, progress ? /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "stop", className: "mi-stop", size: 13, label: t("stop"), disabled: progress.stopping, onClick: () => editor.stop() }, t(progress.stopping ? "stopping" : "stop"), " ", progress.step + 1, "/", progress.order.length) : /* @__PURE__ */ import_react6.default.createElement(
    Button,
    {
      className: "mi-primary",
      icon: "play",
      size: 13,
      label: t(runKey),
      disabled: !generators.length,
      onClick: () => ui.run(chosen.length ? chosen : generators)
    },
    /* @__PURE__ */ import_react6.default.createElement("span", null, t(runKey))
  ), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: expanded ? "shrink" : "expand", label: t(expanded ? "shrink" : "expand"), onClick: ui.toggleExpand }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "more", label: t("more"), onClick: (e) => ui.openMenu("more", e.currentTarget) })));
}
function Palette({ ui }) {
  const { editor, t } = ui;
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-palette mi-float" }, /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "add", className: "mi-add", size: 20, label: t("add"), disabled: editor.locked, onClick: (e) => ui.openMenu("add", e.currentTarget) }), /* @__PURE__ */ import_react6.default.createElement("hr", null), TYPES.map((k) => /* @__PURE__ */ import_react6.default.createElement(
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
  )), /* @__PURE__ */ import_react6.default.createElement("hr", null), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "upload", size: 17, label: t("upload"), disabled: editor.locked, onClick: () => ui.pickFile({}) }));
}
function Gate({ code, editor, t }) {
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-gate" }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-ghost", "aria-hidden": "true" }, /* @__PURE__ */ import_react6.default.createElement(WelcomeArt, null)), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-gate-message" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: code === "loading" ? "canvas" : "plugin", size: 35 }), /* @__PURE__ */ import_react6.default.createElement("strong", null, t(code)), ["missing", "upgrade", "noModels"].includes(code) && /* @__PURE__ */ import_react6.default.createElement("p", null, t("missingHint")), code !== "loading" && /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "refresh", label: t("retry"), onClick: () => editor.refresh() }, t("retry"))));
}
var GRID_KEY = "dsh-mo-infcanvas.grid";
function Workspace({ editor, t, dark, host, attach }) {
  const state = import_react6.default.useSyncExternalStore(editor.subscribe, editor.snapshot);
  const { board, selected, gate, toast } = state;
  const { nodes, view } = board;
  const root = import_react6.default.useRef(null), stage = import_react6.default.useRef(null);
  const [size, setSize] = import_react6.default.useState({ width: 900, height: 560 });
  const [modal, setModal] = import_react6.default.useState(null);
  const [menu, setMenu] = import_react6.default.useState(null);
  const [tool, setTool] = import_react6.default.useState("select");
  const [expanded, setExpanded] = import_react6.default.useState(false);
  const [map, setMap] = import_react6.default.useState(true);
  const [grid, setGrid] = import_react6.default.useState(() => {
    try {
      return localStorage.getItem(GRID_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const pick = import_react6.default.useRef(null), files = import_react6.default.useRef(null), workflow = import_react6.default.useRef(null);
  const rect = () => stage.current?.getBoundingClientRect() || size;
  const focus = () => stage.current?.focus({ preventScroll: true });
  const closeMenu = () => {
    if (menu) {
      setMenu(null);
      focus();
    }
  };
  const dialog = (kind, id, extra = {}) => {
    if (kind === "clear") extra = { message: "clearHint", confirm: () => {
      editor.change(emptyBoard());
      editor.select([]);
    } };
    setModal({ kind, id, ...extra });
  };
  const createSpot = () => {
    const at = world(center(rect()), editor.board.view);
    return { x: at.x - WIDTH / 2, y: at.y - 140 };
  };
  const ui = {
    t,
    language: t("language"),
    editor,
    dialog,
    closeMenu,
    generators: nodes.filter(generating).map((n) => n.id),
    openMenu(kind, anchor, id, pin) {
      const r = root.current.getBoundingClientRect();
      const a = anchor.getBoundingClientRect?.();
      const x = a ? a.left : anchor.clientX;
      const y = a ? a.bottom + 5 : anchor.clientY;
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
      if (editor.add(kind, role, at, pin)) {
        setTool("select");
        focus();
      }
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
      files.current.accept = kind === "image" ? "image/png,image/jpeg,image/webp,image/gif" : kind === "video" ? "video/mp4,video/webm,video/quicktime" : "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime";
      files.current.click();
    },
    run(ids) {
      if (editor.locked || !ids.length) return;
      const order = editor.check(ids);
      if (!order.length) {
        if (editor.state.error) ui.fit(true);
        return;
      }
      if (order.length > 1) dialog("run", null, { message: "runCount", items: order, confirm: () => editor.run(ids) });
      else editor.run(ids);
    },
    fit(selection = false) {
      const current = editor.board.nodes;
      const list = selection && editor.state.selected.length ? current.filter((n) => editor.state.selected.includes(n.id)) : current;
      editor.view(fit(list, rect(), editor.graph));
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
      editor.tidy(rect());
    },
    selectAll() {
      editor.select(nodes.map((n) => n.id));
    },
    duplicate() {
      if (editor.state.selected.length) {
        editor.copy();
        editor.paste();
      }
    },
    cut() {
      if (!editor.locked) {
        editor.copy();
        editor.remove();
      }
    },
    exportBoard() {
      const blob = new Blob([JSON.stringify(editor.board, null, 2)], { type: "application/json" });
      const src = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = src;
      a.download = "infcanvas-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(src), 5e3);
      editor.notify("exportHint");
    },
    importBoard() {
      if (!editor.locked) workflow.current.click();
    }
  };
  const gestures = useGestures(ui, stage, tool, setTool, modal, menu, expanded);
  Object.assign(ui, { link: gestures.link, keyboardLink: gestures.keyboardLink });
  const interacting = import_react6.default.useRef(false);
  interacting.current = !!(modal || menu || gestures.link || gestures.moving);
  import_react6.default.useEffect(() => {
    if (gate) {
      setExpanded(false);
      setMenu(null);
      setModal(null);
    }
  }, [gate]);
  import_react6.default.useLayoutEffect(() => {
    if (!stage.current) return;
    const resize = () => setSize({ width: rect().width, height: rect().height });
    const observer = new ResizeObserver(resize);
    observer.observe(stage.current);
    resize();
    focus();
    return () => observer.disconnect();
  }, [editor, expanded, !!gate]);
  import_react6.default.useEffect(() => {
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
  import_react6.default.useEffect(() => {
    if (!menu) return;
    function close(e) {
      if (!root.current?.querySelector(".mi-menu")?.contains(e.target)) setMenu(null);
    }
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [menu]);
  const { box, moving, link, panning, drop } = gestures;
  const cards = import_react6.default.useMemo(
    () => nodes.map((node, i) => /* @__PURE__ */ import_react6.default.createElement(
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
    [editor.graph, state.progress, state.error, selected, moving, link?.pin, ui.language, gate]
  );
  const wires = import_react6.default.useMemo(() => /* @__PURE__ */ import_react6.default.createElement(Edges, { ui }), [editor.graph, state.wire, link, ui.language]);
  const body = /* @__PURE__ */ import_react6.default.createElement(
    "section",
    {
      className: "mi-root" + (expanded && !host ? " mi-expanded" : ""),
      "data-theme": dark ? "dark" : "light",
      ref: root,
      "aria-label": t("tab"),
      ...gestures.rootEvents
    },
    gate ? /* @__PURE__ */ import_react6.default.createElement(Gate, { code: gate, editor, t }) : /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, /* @__PURE__ */ import_react6.default.createElement(Toolbar, { ui, tool, setTool, expanded }), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-content-area" }, /* @__PURE__ */ import_react6.default.createElement(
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
      /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-world", style: { transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")" } }, wires, cards),
      box && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-box", style: { left: box.x, top: box.y, width: box.width, height: box.height } }),
      !nodes.length && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-welcome" }, /* @__PURE__ */ import_react6.default.createElement(WelcomeArt, null), /* @__PURE__ */ import_react6.default.createElement("strong", null, t("welcome")), /* @__PURE__ */ import_react6.default.createElement("p", null, t("welcomeHint")), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-group" }, /* @__PURE__ */ import_react6.default.createElement(
        Button,
        {
          icon: "add",
          label: t("add"),
          className: "mi-primary",
          onClick: (e) => ui.openMenu("add", e.currentTarget)
        },
        t("add")
      ), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "arrange", label: t("template"), onClick: () => editor.template(rect()) }, t("template"))))
    ), /* @__PURE__ */ import_react6.default.createElement(Palette, { ui }), /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-zoom mi-float" }, /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "minus", size: 15, label: t("zoomOut"), disabled: view.z <= MIN_ZOOM, onClick: () => ui.zoomBy(-1) }), /* @__PURE__ */ import_react6.default.createElement(Button, { className: "mi-percent", label: t("reset"), onClick: () => ui.zoom(1) }, Math.round(view.z * 100), "%"), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "add", size: 15, label: t("zoomIn"), disabled: view.z >= MAX_ZOOM, onClick: () => ui.zoomBy(1) }), /* @__PURE__ */ import_react6.default.createElement("i", { className: "mi-divider" }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "fit", label: t("fit") + " (Home)", onClick: () => ui.fit() }), /* @__PURE__ */ import_react6.default.createElement(Button, { className: "mi-wide", icon: "map", label: t("map"), "aria-pressed": map, onClick: ui.toggleMap }), /* @__PURE__ */ import_react6.default.createElement(Button, { icon: "help", label: t("shortcuts"), onClick: () => dialog("shortcuts") })), map && !!nodes.length && size.width >= 580 && size.height >= 380 && /* @__PURE__ */ import_react6.default.createElement(MiniMap, { ui, size }), link && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-tip mi-float" }, t("linkHint")), drop && /* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-drop" }, t("drop")), toast && /* @__PURE__ */ import_react6.default.createElement("div", { role: "status", className: "mi-toast mi-float" + (toast.error ? " mi-problem" : "") }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: toast.error ? "warning" : "check" }), t(toast.code))), /* @__PURE__ */ import_react6.default.createElement("input", { hidden: true, type: "file", ref: files, onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      const { position, pin, replace } = pick.current;
      await editor.upload(file, position || createSpot(), pin, replace);
      if (pin) ui.fit();
    } }), /* @__PURE__ */ import_react6.default.createElement("input", { hidden: true, ref: workflow, type: "file", accept: ".json,application/json", onChange: async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) return editor.notify("tooLarge", { error: true });
      try {
        const imported = readBoard(JSON.parse(await file.text()));
        dialog("import", null, { message: "importHint", confirm: () => {
          editor.change(imported);
          editor.select([]);
        } });
      } catch {
        editor.notify("badGraph", { error: true });
      }
    } }), menu && /* @__PURE__ */ import_react6.default.createElement(Menu, { key: menu.kind + (menu.id || ""), ui, menu }), modal && /* @__PURE__ */ import_react6.default.createElement(Dialog, { ui, modal, close: () => {
      setModal(null);
      focus();
    } }))
  );
  if (!host) return expanded ? (0, import_react_dom2.createPortal)(/* @__PURE__ */ import_react6.default.createElement("div", { className: "mi-page" }, body), document.body) : body;
  return /* @__PURE__ */ import_react6.default.createElement(import_react6.default.Fragment, null, body, /* @__PURE__ */ import_react6.default.createElement(Assistant, { ...{ host, attach, root, editor, t, expanded, stage, gate: !!gate } }));
}

// src/locale.js
var languages = ["zh", "en", "ja", "es", "fr", "de", "ru", "pt"];
var rows = `tab|无限画布|Canvas|無限キャンバス|Lienzo|Canevas|Leinwand|Холст|Tela
language|zh|en|ja|es|fr|de|ru|pt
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
chatHint|告诉助手你想搭建的工作流|Describe the workflow you want to build|作成したいワークフローを伝えてください|Describe el flujo que quieres crear|Décrivez le flux à créer|Beschreibe den gewünschten Workflow|Опишите нужный рабочий процесс|Descreva o fluxo que deseja criar
proposal|工作流草案|Workflow draft|ワークフローの下書き|Borrador de flujo|Brouillon de flux|Workflow-Entwurf|Черновик процесса|Rascunho de fluxo
addDraft|添加到画布|Add to canvas|キャンバスに追加|Añadir al lienzo|Ajouter au canevas|Zur Leinwand hinzufügen|Добавить на холст|Adicionar à tela
dismissDraft|忽略草案|Dismiss draft|下書きを破棄|Descartar borrador|Ignorer le brouillon|Entwurf verwerfen|Отклонить черновик|Descartar rascunho
draftStale|模型或引用的节点已更改，请让助手重新搭建|Models or referenced nodes changed. Ask the assistant for a new draft.|モデルまたは参照ノードが変更されました。下書きを再作成してください|Cambiaron los modelos o nodos. Pide otro borrador.|Les modèles ou nœuds ont changé. Demandez un autre brouillon.|Modelle oder Knoten geändert. Neuen Entwurf anfordern.|Модели или узлы изменились. Запросите новый черновик.|Modelos ou nós alterados. Solicite outro rascunho.
draftAdded|工作流已添加，可撤销|Workflow added. You can undo this.|追加しました。元に戻せます|Flujo añadido. Puedes deshacerlo.|Flux ajouté. Action réversible.|Workflow hinzugefügt. Rückgängig möglich.|Процесс добавлен. Можно отменить.|Fluxo adicionado. É possível desfazer.
searchFields|搜索参数名称或说明|Search parameter names or descriptions|パラメータ名や説明を検索|Buscar parámetros o descripciones|Chercher un paramètre ou une description|Parameter oder Beschreibung suchen|Поиск по параметрам и описаниям|Buscar parâmetros ou descrições
on|开启|On|オン|Activado|Activé|Ein|Вкл.|Ativado
off|关闭|Off|オフ|Desactivado|Désactivé|Aus|Выкл.|Desativado
aspect|宽高比|Aspect ratio|縦横比|Relación de aspecto|Format d’image|Seitenverhältnis|Соотношение сторон|Proporção
tier|分辨率档位|Resolution|解像度|Resolución|Résolution|Auflösung|Разрешение|Resolução
text|文字|Text|テキスト|Texto|Texte|Text|Текст|Texto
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
sources|素材|Sources|素材|Recursos|Sources|Quellen|Материалы|Fontes
nodes|生成节点|Generators|生成ノード|Generadores|Générateurs|Generatoren|Генераторы|Geradores
add|添加节点|Add node|ノードを追加|Añadir nodo|Ajouter un nœud|Knoten hinzufügen|Добавить узел|Adicionar nó
welcome|从一个节点开始|Start with a node|ノードから始めましょう|Empieza con un nodo|Commencez par un nœud|Mit einem Knoten beginnen|Начните с узла|Comece com um nó
welcomeHint|双击空白处添加节点，或拖入图片和视频|Double-click to add a node, or drop images and videos here|ダブルクリックで追加、または画像や動画をドロップ|Haz doble clic o arrastra imágenes y vídeos|Double-cliquez ou déposez des images ou des vidéos|Doppelklicken oder Bilder und Videos ablegen|Дважды нажмите или перетащите фото и видео|Clique duas vezes ou arraste imagens e vídeos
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
linked|已接入上游文字，断开后恢复草稿|Linked text replaces your draft until disconnected.|接続中は入力元を使用。切断すると下書きに戻ります|Desconecta para recuperar tu borrador.|Débranchez pour retrouver votre brouillon.|Nach dem Trennen wird der Entwurf wiederhergestellt.|После отключения вернётся черновик.|Desconecte para restaurar o rascunho.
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
importHint|替换当前画布？可以撤销。素材文件仅在原会话可用。|Replace the canvas? You can undo. Files stay in the original session.|置き換えますか？元に戻せます。素材は元のセッションのみで使えます。|¿Reemplazar? Se puede deshacer. Los archivos quedan en la sesión original.|Remplacer le canevas ? Action réversible. Les fichiers restent dans la session initiale.|Ersetzen? Rückgängig möglich. Dateien bleiben in der ursprünglichen Sitzung.|Заменить холст? Действие обратимо. Файлы остаются в исходном сеансе.|Substituir? É possível desfazer. Os arquivos ficam na sessão original.
exportHint|工作流包含提示词和链接，不含媒体文件|Includes prompts and URLs. Media files stay in this session.|プロンプトと URL のみ。素材はセッションに残ります。|Incluye prompts y enlaces. No incluye archivos.|Inclut les prompts et liens, sans fichiers.|Mit Prompts und Links, ohne Mediendateien.|С запросами и ссылками, без файлов.|Inclui prompts e links, sem arquivos.
shortcuts|快捷键与操作|Keyboard & mouse|ショートカットと操作|Teclado y ratón|Clavier et souris|Tastatur und Maus|Клавиши и мышь|Teclado e mouse
zoom|以光标为中心缩放|Zoom at cursor|カーソル位置で拡大縮小|Zoom en el cursor|Zoom sur le pointeur|Am Zeiger zoomen|Масштаб у курсора|Zoom no cursor
wheel|滚轮|Wheel|ホイール|Rueda|Molette|Mausrad|Колесо|Roda
drag|拖动|Drag|ドラッグ|Arrastrar|Glisser|Ziehen|Тянуть|Arrastar
marquee|框选节点|Box select|範囲選択|Seleccionar área|Sélection par zone|Rahmenauswahl|Рамка выделения|Selecionar área
multi|多选|Multi-select|複数選択|Selección múltiple|Sélection multiple|Mehrfachauswahl|Множественный выбор|Seleção múltipla
click|单击|Click|クリック|Clic|Clic|Klick|Щелчок|Clique
linkHint|拖动同色端口连线，拖向空白处可新建节点|Drag between matching ports, or drop on empty space to add a node.|同色の端子を接続。空白へドラッグするとノードを追加できます。|Une puertos del mismo color o suelta en el fondo para crear un nodo.|Reliez les ports de même couleur ou déposez dans le vide pour créer un nœud.|Gleichfarbige Anschlüsse verbinden oder ins Leere ziehen, um Knoten anzulegen.|Соедините разъёмы одного цвета или тяните на фон для создания узла.|Conecte portas da mesma cor ou solte no fundo para criar um nó.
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
conflict|其他窗口已保存新版本。请先导出本地工作流再重新加载。|Another window saved changes. Export your copy before reloading.|別の画面で保存済みです。書き出してから再読み込みしてください。|Otra ventana guardó cambios. Exporta antes de recargar.|Modifié ailleurs. Exportez avant de recharger.|Anderes Fenster hat gespeichert. Vor dem Neuladen exportieren.|Изменено в другом окне. Экспортируйте перед обновлением.|Outra janela salvou. Exporte antes de recarregar.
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
recovered|已找回生成结果，后续节点可手动运行|Result restored. Run downstream nodes when ready.|結果を復元しました。後続ノードは手動で実行できます|Resultado recuperado. Ejecuta los siguientes nodos cuando quieras.|Résultat récupéré. Lancez les nœuds suivants à votre rythme.|Ergebnis wiederhergestellt. Folgeknoten bei Bedarf starten.|Результат восстановлен. Следующие узлы можно запустить вручную.|Resultado recuperado. Execute os próximos nós quando quiser.
jobChanged|画布已更改，未覆盖当前结果。请先核对服务商记录|The canvas changed. Current results kept. Check the provider before retrying.|キャンバス変更のため上書きしません。再実行前に提供元を確認してください|El lienzo cambió. Resultados conservados. Comprueba el proveedor antes de repetir.|Canevas modifié. Résultats conservés. Vérifiez auprès du fournisseur avant de relancer.|Leinwand geändert. Ergebnisse behalten. Vor erneutem Start Anbieter prüfen.|Холст изменён. Результаты сохранены. Перед повтором проверьте статус у провайдера.|Tela alterada. Resultados mantidos. Confira o provedor antes de repetir.
connect|连接|Connect|接続|Conectar|Relier|Verbinden|Соединить|Conectar
clear|清空画布|Clear canvas|すべて消去|Vaciar lienzo|Effacer le canevas|Leinwand leeren|Очистить холст|Limpar tela
clearHint|移除所有节点和连线？可通过撤销恢复。|Remove all nodes and links? You can undo this.|すべてのノードと接続を削除しますか？元に戻せます。|¿Quitar todos los nodos y enlaces? Se puede deshacer.|Supprimer tous les nœuds et liens ? Action réversible.|Alle Knoten und Verbindungen entfernen? Rückgängig möglich.|Удалить все узлы и связи? Можно отменить.|Remover todos os nós e conexões? É possível desfazer.`;
var messages = Object.fromEntries(languages.map((lang) => [lang, {}]));
for (const row of rows.split("\n")) {
  const [key, ...translations] = row.split("|");
  if (translations.length !== languages.length || translations.some((value) => !value.trim()) || Object.hasOwn(messages.en, key)) {
    throw new Error("Invalid translation: " + key);
  }
  languages.forEach((lang, i) => {
    messages[lang][key] = translations[i];
  });
}

// src/style.css
var style_default = '/* A narrow page scrolls the board and the floating composer together.\n   Only the active conversation gets a minimum width, never the DSH shell. */\n[data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page {\n  --mi-min-page:480px; min-width:0; min-height:0; overflow-x:auto!important; overflow-y:hidden!important;\n  scrollbar-width:auto!important; scrollbar-color:auto!important; overscroll-behavior-x:contain;\n}\n/* Explicit scrollbar styling also keeps the horizontal rail discoverable\n   when DSH uses overlay scrollbars on other parts of the application. */\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar:horizontal {\n  display:block!important; height:12px!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-track:horizontal {\n  background:var(--dsw-alias-bg-module-platform,#22242a);\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal {\n  border-radius:10px!important; border:2px solid transparent!important;\n  background:var(--dsw-alias-label-tertiary,#848a99) padding-box!important;\n}\n:is([data-mi-view], [data-slot="conversation.view"]:has(> .mi-root), .mi-page)::-webkit-scrollbar-thumb:horizontal:hover {\n  background:var(--dsw-alias-label-secondary,#a5a9b5) padding-box!important;\n}\n[data-slot="conversation.view"]:has(> .mi-root), .mi-page { display:flex; flex:1 1 auto }\n[data-mi-workspace], [data-slot="conversation.view"]:has(> .mi-root) > .mi-root, .mi-page > .mi-root {\n  min-width:var(--mi-min-page,480px)!important;\n}\n.mi-page { position:fixed; inset:0; z-index:2147483000 }\n.mi-root {\n  --bg:#f5f7fa; --card:#fff; --base:#fff; --surface:#f3f5f8; --inside:#f7f9fb; --ghost:#e8edf4;\n  --ink:#1b2333; --muted:#5e6a7c; --light:#748096; --edge:#d8dee8; --line:#e6eaf0; --dot:#d6dce5;\n  --primary:#346be3; --accent:#2f67e2; --press:#e7efff; --danger:#cf3040; --good:#23a77f;\n  --text:#148565; --image:#3975dd; --video:#895ed5; --audio:#bd7413; --node-shadow:0 4px 12px #1523440b,0 1px 2px #15234408;\n  --float-shadow:0 5px 18px #15234411,0 1px 3px #15234409; --popup-shadow:0 14px 48px #10234426,0 2px 6px #10234412;\n  color-scheme:light;\n  font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;\n  color:var(--ink); background:var(--bg); display:flex; position:relative; flex:1 1 auto; flex-direction:column;\n  min-width:0; width:100%; height:100%; min-height:340px; overflow:hidden; isolation:isolate;\n  container-type:inline-size; text-align:left; user-select:none; -webkit-app-region:no-drag;\n}\n.mi-root[data-theme=dark] {\n  --bg:#151619; --card:#24262b; --base:#1d1f23; --surface:#303238; --inside:#1b1d21; --ghost:#383b42;\n  --ink:#eef0f5; --muted:#b0b6c2; --light:#9098a7; --edge:#3b3e46; --line:#33363d; --dot:#32353c;\n  --primary:#77a6ff; --accent:#426fdb; --press:#273a5b; --danger:#ff6575; --good:#56d1a4;\n  --text:#50d4ad; --image:#7faaff; --video:#b193fa; --audio:#f0bc63;\n  --node-shadow:0 5px 14px #0002,0 1px 3px #0002; --float-shadow:0 6px 20px #0003,0 2px 4px #0002;\n  --popup-shadow:0 16px 54px #0007,0 3px 12px #0003; color-scheme:dark;\n}\n.mi-root [data-kind=text] { --type:var(--text) }\n.mi-root [data-kind=image] { --type:var(--image) }\n.mi-root [data-kind=audio] { --type:var(--audio) }\n.mi-root [data-kind=video] { --type:var(--video) }\n.mi-root *, .mi-root *::before, .mi-root *::after { box-sizing:border-box }\n.mi-root :is(button,textarea,input,select) { margin:0; font:inherit; color:inherit; background:none; padding:0; outline:none; border:0; box-shadow:none; min-width:0; text-transform:none; letter-spacing:normal }\n.mi-root :is(button,select,a) { cursor:pointer; touch-action:manipulation }\n.mi-root button:disabled { opacity:.43; cursor:not-allowed }\n.mi-root :is(button,a):focus-visible { outline:2px solid var(--primary); outline-offset:1px }\n.mi-root :is(textarea,input) { user-select:text; cursor:text; caret-color:var(--primary) }\n.mi-root :is(p,h4,ol) { margin:0 }\n.mi-root .mi-icon { flex:none; display:block; pointer-events:none; max-width:none }\n.mi-root .mi-btn {\n  height:30px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center;\n  color:var(--muted); gap:6px; padding:0 10px; white-space:nowrap; text-decoration:none; flex:none; font-size:12px;\n  font-weight:500; transition:background .12s,color .12s,box-shadow .12s;\n}\n.mi-root .mi-square { width:30px; padding:0 }\n.mi-root .mi-btn:not(:disabled):hover { background:var(--ghost); color:var(--ink) }\n.mi-root .mi-btn:not(:disabled):active { box-shadow:inset 0 0 0 18px #0001 }\n.mi-root .mi-btn[aria-pressed=true] { color:var(--primary); background:var(--press) }\n.mi-root .mi-primary { background:var(--accent); color:white; padding-inline:13px; box-shadow:inset 0 1px 0 #fff2 }\n.mi-root .mi-btn.mi-primary:not(:disabled):hover { background:color-mix(in srgb,var(--accent) 90%,white); color:white }\n.mi-root .mi-stop, .mi-root .mi-problem { color:var(--danger) }\n.mi-root .mi-stop { background:color-mix(in srgb,var(--danger) 10%,transparent) }\n.mi-root .mi-group { display:flex; gap:3px; align-items:center; flex:none }\n.mi-root .mi-divider { height:15px; width:1px; margin:0 5px; background:var(--edge) }\n.mi-root hr { margin:4px 2px; height:1px; width:calc(100% - 4px); border:0; flex:none; background:var(--line) }\n.mi-page .mi-root.mi-expanded { min-height:0; height:100% }\n.mi-root .mi-toolbar {\n  min-height:48px; padding:0 12px; background:var(--base); border-bottom:1px solid var(--line); display:flex;\n  align-items:center; justify-content:space-between; gap:8px; position:relative; z-index:3;\n}\n.mi-root .mi-toolbar .mi-brand { color:var(--primary); margin:0 5px }\n.mi-root .mi-save { margin-left:4px; display:flex; align-items:center; gap:6px; font-size:11px; color:var(--light); max-width:135px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-save i { width:6px; height:6px; background:var(--good); border-radius:50%; flex:none }\n.mi-root .mi-save.saving i { background:var(--audio) }\n.mi-root .mi-save:is(.saveFailed,.conflict) { font-size:12px; color:var(--danger) }\n.mi-root .mi-save:is(.saveFailed,.conflict) i { background:currentColor }\n.mi-root .mi-actions { gap:5px }\n.mi-root .mi-actions .mi-primary { margin-right:4px }\n.mi-root .mi-content-area { flex:1; position:relative; min-height:0; overflow:hidden; container-type:size }\n.mi-root .mi-stage, .mi-root .mi-gate {\n  position:absolute; inset:0; overflow:hidden; touch-action:none; outline:none; overscroll-behavior:none;\n}\n.mi-root .mi-world { position:absolute; left:0; top:0; width:0; height:0; overflow:visible; transform-origin:0 0; will-change:transform }\n.mi-root .mi-stage.mi-hand, .mi-root .mi-hand .mi-node { cursor:grab }\n.mi-root .mi-stage.mi-panning, .mi-root .mi-panning * { cursor:grabbing!important }\n.mi-root .mi-stage.mi-linking { cursor:crosshair }\n.mi-root .mi-box { position:absolute; pointer-events:none; border:1px solid var(--primary); background:color-mix(in srgb,var(--primary) 12%,transparent); border-radius:3px }\n.mi-root .mi-drop { position:absolute; inset:10px; border-radius:12px; display:grid; place-content:center; pointer-events:none; background:color-mix(in srgb,var(--press) 90%,transparent); color:var(--primary); border:2px dashed var(--primary); z-index:8 }\n.mi-root .mi-float { position:absolute; background:var(--card); border:1px solid var(--edge); border-radius:12px; box-shadow:var(--float-shadow); z-index:2 }\n.mi-root .mi-palette { display:flex; gap:3px; align-items:center; flex-direction:column; top:calc(50% - 16px); transform:translateY(-50%); padding:5px; left:14px }\n.mi-root .mi-palette .mi-square { width:34px; height:34px; color:var(--type,var(--muted)); border-radius:8px }\n.mi-root .mi-palette .mi-square[data-kind]:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 13%,transparent) }\n.mi-root .mi-palette .mi-add { background:var(--press); color:var(--primary) }\n.mi-root .mi-zoom { left:14px; bottom:14px; padding:4px; display:flex; gap:1px; align-items:center; border-radius:10px }\n.mi-root .mi-zoom .mi-btn { height:26px }\n.mi-root .mi-zoom .mi-percent { font-size:12px; font-variant-numeric:tabular-nums; min-width:50px; color:var(--ink); padding:0 5px }\n.mi-root .mi-minimap { right:14px; bottom:14px; width:146px; height:auto; cursor:crosshair; touch-action:none; opacity:.9 }\n.mi-root .mi-tip, .mi-root .mi-toast { padding:9px 14px; border-radius:20px; max-width:90%; left:50%; transform:translateX(-50%); font-size:12px; pointer-events:none; text-align:center; z-index:5; display:flex; align-items:center; gap:7px }\n.mi-root .mi-tip { bottom:62px; color:var(--muted) }\n.mi-root .mi-toast { top:14px }\n.mi-root .mi-welcome, .mi-root .mi-gate-message {\n  position:absolute; display:flex; flex-direction:column; align-items:center; gap:9px; width:min(440px,78%); text-align:center;\n  left:50%; top:48%; transform:translate(-50%,-50%); pointer-events:none;\n}\n.mi-root .mi-welcome::before, .mi-root .mi-gate-message::before { content:""; position:absolute; inset:-36px; z-index:-1; background:radial-gradient(ellipse closest-side,var(--bg) 48%,transparent) }\n.mi-root .mi-art { width:226px; max-width:78%; height:auto; margin-bottom:7px }\n.mi-root .mi-welcome strong, .mi-root .mi-gate-message strong { font-size:19px; line-height:1.4; letter-spacing:.1px; font-weight:600 }\n.mi-root .mi-welcome p, .mi-root .mi-gate p { font-size:13px; color:var(--muted); line-height:1.65 }\n.mi-root .mi-welcome .mi-group { gap:10px; margin-top:11px; justify-content:center; flex-wrap:wrap }\n.mi-root .mi-welcome .mi-btn, .mi-root .mi-gate .mi-btn { height:34px; pointer-events:auto; font-size:13px; padding-inline:14px; border-radius:8px }\n.mi-root .mi-welcome .mi-btn:not(.mi-primary), .mi-root .mi-gate .mi-btn { border:1px solid var(--edge); background:var(--card); color:var(--ink) }\n.mi-root .mi-gate { filter:grayscale(1); background-color:color-mix(in srgb,var(--bg) 92%,#888); }\n.mi-root .mi-gate-message { top:50%; max-width:90%; pointer-events:auto; gap:14px; }\n.mi-root .mi-gate-message strong { font-size:17px }\n.mi-root .mi-ghost { position:absolute; inset:0; opacity:.10; display:grid; place-items:center; pointer-events:none }\n.mi-root .mi-ghost .mi-art { width:460px; transform:scale(1.9); filter:blur(2px) }\n\n/* Nodes and wires use one common world transform and the same typed color tokens. */\n.mi-root .mi-wires { position:absolute; top:0; left:0; overflow:visible; pointer-events:none; fill:none }\n.mi-root .mi-wire { color:var(--type); pointer-events:stroke; cursor:pointer }\n.mi-root .mi-wire.is-broken { color:var(--danger) }\n.mi-root .mi-wire-main, .mi-root .mi-wire-draft { stroke:currentColor; stroke-width:2.4; stroke-linecap:round; fill:none; vector-effect:non-scaling-stroke; pointer-events:none }\n.mi-root .mi-wire-draft { stroke:var(--type); stroke-dasharray:5 5 }\n.mi-root .mi-wire-hit { stroke:transparent; stroke-width:16; vector-effect:non-scaling-stroke }\n.mi-root .mi-wire.is-broken .mi-wire-main { stroke-width:2.6; stroke-dasharray:6 5 }\n.mi-root .mi-wire:is(.is-selected,:hover) .mi-wire-main { stroke-width:3.4; filter:drop-shadow(0 0 4px currentColor) }\n.mi-root .mi-wire-point { opacity:0; pointer-events:all }\n.mi-root .mi-wire:is(.is-selected,.is-broken,:hover) .mi-wire-point { opacity:1 }\n.mi-root .mi-wire-point circle { stroke:currentColor; fill:var(--card); stroke-width:1.6 }\n.mi-root .mi-wire-point path { stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.8 }\n.mi-root .mi-node {\n  position:absolute; left:0; top:0; background:var(--card); border:1px solid var(--edge); border-radius:15px;\n  box-shadow:var(--node-shadow); z-index:1; cursor:default; color:var(--ink); font-size:13px; text-align:left;\n}\n.mi-root .mi-node.is-selected {\n  border-color:var(--type); z-index:2; box-shadow:0 0 0 2px color-mix(in srgb,var(--type) 20%,transparent), var(--node-shadow)\n}\n.mi-root .mi-node.is-moving { z-index:4; cursor:grabbing }\n.mi-root .mi-node:focus-within { z-index:3 }\n.mi-root .mi-node.is-running { border-color:var(--type); box-shadow:0 0 20px color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-head {\n  position:absolute; inset:0 0 auto; height:44px; display:flex; gap:9px; align-items:center; padding:0 9px 0 12px;\n  cursor:grab; border-bottom:1px solid var(--line); border-radius:14px 14px 0 0;\n  background:linear-gradient(105deg,color-mix(in srgb,var(--type) 8%,transparent),transparent 84%);\n}\n.mi-root .is-moving .mi-head, .mi-root .mi-head:active { cursor:grabbing }\n.mi-root .mi-head .mi-chip { width:25px; height:25px; border-radius:7px; background:color-mix(in srgb,var(--type) 14%,transparent); color:var(--type); display:grid; place-items:center; flex:none }\n.mi-root .mi-head strong { white-space:nowrap; text-overflow:ellipsis; overflow:hidden; font-size:13px; font-weight:600; letter-spacing:.1px }\n.mi-root .mi-head small { font:11px/1 ui-monospace,Consolas,monospace; color:var(--light); margin-right:auto }\n.mi-root .mi-head .mi-more { width:24px; height:24px; flex:none; color:var(--light) }\n.mi-root .mi-pin { position:absolute; height:24px; display:flex; align-items:center; transform:translateY(-50%); gap:5px; font-size:11.5px; line-height:1.1; color:var(--muted) }\n.mi-root .mi-in { left:-13px }\n.mi-root .mi-out { right:-13px; flex-direction:row-reverse }\n.mi-root .mi-pin .mi-port { display:grid; place-content:center; width:24px; height:24px; cursor:crosshair; border-radius:50%; margin:0 -3px 0 0; flex:none }\n.mi-root .mi-out .mi-port { margin:0 0 0 -3px }\n.mi-root .mi-port span { display:block; width:13px; height:13px; border-radius:50%; border:2px solid var(--type); background:var(--base); box-shadow:0 0 0 2px var(--card); transition:transform .12s }\n.mi-root .mi-port span, .mi-root .mi-save i, .mi-root .mi-legend i, .mi-root .mi-model-inputs i { corner-shape:round }\n.mi-root .mi-pin.is-connected .mi-port span { background:var(--type); border-color:var(--type) }\n.mi-root .mi-pin .mi-port:disabled { opacity:1; cursor:not-allowed }\n.mi-root .mi-pin:not(.is-disabled) .mi-port:hover span, .mi-root .mi-pin.is-target .mi-port span { transform:scale(1.3); box-shadow:0 0 0 4px color-mix(in srgb,var(--type) 23%,transparent) }\n.mi-root .mi-pin.is-target .mi-pin-label { color:var(--type) }\n.mi-root .mi-pin.is-disabled .mi-port { cursor:not-allowed }\n.mi-root .mi-pin.is-disabled .mi-port span { border-color:color-mix(in srgb,var(--light) 58%,var(--edge)); background:var(--surface) }\n.mi-root .mi-pin.is-disabled .mi-pin-label { color:var(--light); opacity:.7; text-decoration:line-through }\n.mi-root .mi-pin.is-broken .mi-port span { border-color:var(--danger) }\n.mi-root .mi-pin.is-broken.is-disabled .mi-port span { border-color:var(--light) }\n.mi-root .mi-pin.is-broken .mi-pin-label { color:var(--danger); opacity:1 }\n.mi-root .mi-pin .mi-plus, .mi-root .mi-pin .mi-count { height:16px; background:var(--surface); font-size:10px; display:inline-flex; align-items:center; justify-content:center; border-radius:5px; padding:0 4px }\n.mi-root .mi-pin .mi-plus { width:16px; color:var(--type); padding:0 }\n.mi-root .mi-pin .mi-plus:hover, .mi-root .mi-pin .mi-count:hover { background:var(--ghost) }\n.mi-root .mi-content { padding:0 12px 11px; display:flex; flex-direction:column; gap:9px }\n.mi-root .mi-model-row { display:flex; align-items:center; gap:6px; padding-top:3px }\n.mi-root .mi-model {\n  border-radius:7px; padding:0 8px; display:flex; flex:1; align-items:center; gap:7px; background:var(--surface); height:32px; text-align:left;\n}\n.mi-root .mi-model:hover { background:var(--ghost) }\n.mi-root .mi-model strong { flex:1; font-size:12px; font-weight:500; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }\n.mi-root .mi-provider { max-width:36%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted); font-size:11px; padding-right:7px; border-right:1px solid var(--edge) }\n.mi-root .mi-model .mi-icon, .mi-root .mi-muted { color:var(--light) }\n.mi-root .mi-params { border:1px solid var(--edge); height:32px; width:32px }\n.mi-root .mi-prompt, .mi-root .mi-text-source { border:1px solid var(--line); border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-prompt:focus-within, .mi-root .mi-text-source:focus { border-color:color-mix(in srgb,var(--type) 64%,var(--edge)) }\n.mi-root .mi-node textarea { width:100%; resize:none; padding:9px 10px; display:block; font-size:12.5px; line-height:1.6; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain }\n.mi-root .mi-node textarea::placeholder, .mi-root .mi-node input::placeholder { color:var(--light); opacity:.86 }\n.mi-root .mi-prompt textarea { height:69px; border:0 }\n.mi-root .mi-text-source { height:113px }\n.mi-root .mi-text-open { position:absolute; left:9px; top:51px; gap:4px; height:24px; padding:0 6px; font-size:11.5px }\n.mi-root .mi-fixed textarea:disabled, .mi-root .mi-field-line :is(input,select):disabled {\n  color:var(--muted); -webkit-text-fill-color:var(--muted); cursor:not-allowed; background:var(--surface); opacity:.84\n}\n.mi-root .mi-field-line { display:flex; align-items:center; gap:8px; height:31px; font-size:12px; min-width:0 }\n.mi-root .mi-field-line>span { width:38%; color:var(--muted); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-field-line :is(input,select), .mi-root .mi-node .mi-format {\n  padding:5px 8px; flex:1 1 auto; width:0; height:31px; border-radius:7px; border:1px solid var(--line); background:var(--inside)\n}\n.mi-root .mi-field-line :is(input,select):focus, .mi-root .mi-node .mi-format:focus { border-color:var(--primary) }\n.mi-root .mi-field-line.is-broken :is(input,select) { border-color:var(--danger) }\n.mi-root .mi-field-line.is-broken>span { color:var(--danger) }\n.mi-root .mi-size-picker { position:relative; display:flex; align-items:center; flex:1; min-width:0 }\n.mi-root .mi-size-picker.is-custom input { padding-right:30px }\n.mi-root .mi-size-picker.is-custom select { position:absolute; right:0; width:29px; height:100%; opacity:0 }\n.mi-root .mi-size-picker.is-custom .mi-icon { position:absolute; right:8px; color:var(--muted) }\n.mi-root .mi-size-picker.is-custom:focus-within input { border-color:var(--primary) }\n.mi-root .mi-part-controls { display:flex; position:absolute; top:52px; left:12px; align-items:center; height:24px; gap:5px; font-size:11px; color:var(--muted) }\n.mi-root .mi-part-controls .mi-btn { width:22px; height:22px; background:var(--surface) }\n.mi-root .mi-field-line.mi-part>span { width:26px; color:var(--text); text-align:center }\n.mi-root .mi-node .mi-format { height:55px; width:100% }\n.mi-root .mi-combined { height:48px; padding:6px 8px; white-space:pre-wrap; word-break:break-word; overflow:auto; overscroll-behavior:contain;\n  color:var(--text); font-size:12px; line-height:1.5; border-radius:7px; background:color-mix(in srgb,var(--text) 7%,transparent); user-select:text }\n.mi-root .mi-prompt-tools { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 6px 5px; height:32px }\n.mi-root .mi-prompt-open { width:24px; height:24px; margin-left:auto }\n.mi-root .mi-preset { height:24px; position:relative; display:flex; align-items:center; color:var(--muted); font-size:11.5px; padding:0 4px; gap:4px; min-width:0; border-radius:5px }\n.mi-root .mi-preset span, .mi-root .mi-meta { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }\n.mi-root .mi-preset:hover { background:var(--surface) }\n.mi-root .mi-preset.is-active { color:var(--type) }\n.mi-root .mi-preset select { position:absolute; inset:0; width:100%; height:100%; opacity:0 }\n.mi-root option { color:var(--ink); background:var(--card) }\n.mi-root .mi-ai { font-size:11.5px; height:24px; padding:0 5px; gap:4px; color:var(--video); max-width:50%; overflow:hidden }\n.mi-root .mi-run-row { display:flex; gap:6px; align-items:center; height:31px }\n.mi-root .mi-run-row .mi-btn:not(.mi-generate) { padding:0 4px; height:25px; font-size:11px }\n.mi-root .mi-run-row .mi-expand-fields { gap:4px; min-width:0; flex-shrink:1 }\n.mi-root .mi-expand-fields span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.mi-root .mi-meta { flex:1; font-size:11px; color:var(--light) }\n.mi-root .mi-generate { color:var(--type); font-weight:600; background:color-mix(in srgb,var(--type) 13%,transparent); min-width:78px; padding:0 14px; height:29px }\n.mi-root .mi-btn.mi-generate:not(:disabled):hover { color:var(--type); background:color-mix(in srgb,var(--type) 22%,transparent) }\n.mi-root .mi-issue { display:flex; align-items:center; gap:6px; font-size:11.5px; color:var(--danger); overflow-wrap:anywhere }\n.mi-root .mi-source { display:flex; flex-direction:column; gap:8px }\n.mi-root .mi-upload { display:flex; gap:9px; flex-direction:column; justify-content:center; align-items:center; height:124px; border:1px dashed var(--edge); border-radius:8px; color:var(--muted); font-size:12px; background:var(--inside) }\n.mi-root .mi-upload:hover { border-color:var(--type); color:var(--type) }\n.mi-root .mi-url, .mi-root .mi-search { display:flex; align-items:center; gap:6px; background:var(--inside); border:1px solid var(--edge); border-radius:7px; padding:0 9px; height:34px; color:var(--light); font-size:12px; flex:none }\n.mi-root .mi-url input, .mi-root .mi-search input { flex:1; height:100%; color:var(--ink); border:0 }\n.mi-root .mi-preview { display:grid; place-items:center; position:relative; height:160px; border-radius:9px; background:var(--inside); overflow:hidden }\n.mi-root .mi-preview .mi-thumb { cursor:zoom-in; width:100%; height:160px; padding:0 }\n.mi-root .mi-preview :is(img,video,audio) { display:block; width:100%; height:100%; object-fit:contain; min-width:0; max-height:160px }\n.mi-root .mi-preview video { background:#0e0f10 }\n.mi-root .mi-audio-preview { padding-right:30px; height:52px }\n.mi-root .mi-preview-tools { display:flex; gap:4px; position:absolute; top:6px; right:6px; opacity:0; transition:opacity .12s }\n.mi-root .mi-preview:hover .mi-preview-tools, .mi-root .mi-preview-tools:focus-within, .mi-root .mi-audio-preview .mi-preview-tools { opacity:1 }\n.mi-root .mi-audio-preview .mi-preview-tools { top:13px; right:2px }\n.mi-root .mi-preview-tools .mi-btn { width:26px; height:26px; background:var(--card); box-shadow:0 1px 4px #0002 }\n.mi-root .mi-file-error { display:block; font-size:11px; padding:5px 12px; color:var(--muted); text-align:center }\n\n.mi-root .mi-popover {\n  border-radius:13px; background:var(--card); border:1px solid var(--edge); color:var(--ink); box-shadow:var(--popup-shadow);\n  font-size:13px; scrollbar-width:thin; overflow:auto; overscroll-behavior:contain;\n}\n.mi-root .mi-menu { position:absolute; padding:6px; z-index:10; width:min(248px,96%); max-height:calc(100% - 12px); outline:none }\n.mi-root .mi-menu-models { width:min(312px,96%); display:flex; flex-direction:column; max-height:min(366px,100% - 12px); overflow:hidden }\n.mi-root .mi-menu-models > button { flex:none }\n.mi-root .mi-menu .mi-search { margin-bottom:5px; height:32px }\n.mi-root .mi-menu-add .mi-search { position:sticky; top:0; z-index:1; box-shadow:0 0 0 6px var(--card) }\n.mi-root .mi-model-list { overflow:auto; overscroll-behavior:contain; min-height:0; scrollbar-width:thin }\n.mi-root .mi-menu .mi-model-back { color:var(--muted); font-weight:500; margin-bottom:3px }\n.mi-root .mi-menu > small,.mi-root .mi-model-list > small { display:block; font-weight:500; color:var(--light); padding:6px 9px 4px; font-size:11px }\n.mi-root .mi-menu > small.mi-problem { color:var(--danger); font-size:12px }\n.mi-root .mi-menu-row { display:flex; align-items:center; gap:10px; text-align:left; width:100%; min-height:32px; padding:6px 9px; font-size:12.5px; border-radius:7px }\n.mi-root .mi-menu-row > span { flex:1; min-width:0; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-menu-row > .mi-icon { color:var(--type, var(--muted)) }\n.mi-root .mi-menu-row.is-danger, .mi-root .mi-menu-row.is-danger .mi-icon { color:var(--danger) }\n.mi-root .mi-menu-row:not(:disabled):hover, .mi-root .mi-menu-row:not(:disabled):focus-visible { background:var(--surface) }\n.mi-root .mi-menu-row.is-active { background:var(--press); color:var(--primary) }\n.mi-root .mi-menu-row em { display:block; font-size:11px; font-style:normal; color:var(--light); text-overflow:ellipsis; overflow:hidden; white-space:nowrap }\n.mi-root .mi-model-inputs { display:flex; gap:3px; padding-top:4px }\n.mi-root .mi-model-inputs i, .mi-root .mi-legend i { width:6px; height:6px; display:inline-block; background:var(--type); border-radius:50% }\n.mi-root kbd { font:inherit; font-size:11px; line-height:1.4; color:var(--light); white-space:nowrap; margin-left:auto }\n.mi-root dialog.mi-dialog {\n  z-index:90; position:fixed; top:0; bottom:0; left:0; right:0; margin:auto; padding:0;\n  width:min(440px,calc(100vw - 26px)); max-height:calc(100dvh - 44px); outline:none;\n}\n.mi-root dialog.mi-dialog::backdrop { background:#080b125e; backdrop-filter:blur(2px) }\n.mi-root .mi-dialog > div { padding:17px 19px 19px }\n.mi-root .mi-dialog header, .mi-root .mi-dialog footer { display:flex; align-items:center; gap:8px }\n.mi-root .mi-dialog header { font-size:15px; font-weight:600; margin-bottom:13px; justify-content:space-between }\n.mi-root .mi-dialog footer { justify-content:flex-end; margin-top:16px; flex-wrap:wrap; font-size:12px }\n.mi-root .mi-dialog h4 { font-size:13px; margin:16px 0 7px }\n.mi-root .mi-dialog :is(p,ol) { font-size:13px; margin:10px 0; line-height:1.65; overflow-wrap:anywhere }\n.mi-root .mi-dialog ol { padding-left:20px }\n.mi-root .mi-dialog p.mi-detail { color:var(--muted); font-size:12px }\n.mi-root .mi-dialog p.mi-recipe { white-space:pre-wrap; padding:10px 12px; border-radius:9px; background:var(--inside); font-size:12px; max-height:185px; overflow:auto; user-select:text }\n.mi-root .mi-dialog input, .mi-root .mi-dialog textarea, .mi-root .mi-dialog select {\n  display:block; width:100%; border-radius:7px; border:1px solid var(--edge); padding:8px 9px; font-size:13px;\n  line-height:1.5; background:var(--inside); color:var(--ink);\n}\n.mi-root .mi-dialog :is(input,select,textarea):focus { border-color:var(--primary) }\n.mi-root .mi-dialog .mi-suggestion { min-height:160px; resize:vertical }\n.mi-root dialog.mi-dialog-openPrompt { width:min(620px,94vw) }\n.mi-root .mi-dialog .mi-long-prompt { min-height:min(35vh,260px); padding:12px; resize:vertical; line-height:1.7 }\n.mi-root .mi-dialog footer small { margin-right:auto; color:var(--light); font-variant-numeric:tabular-nums }\n.mi-root .mi-fields { display:grid; gap:9px }\n.mi-root .mi-dialog .mi-search-fields { position:sticky; top:1px; z-index:1; margin-bottom:10px; box-shadow:0 0 0 5px var(--card) }\n.mi-root .mi-search-fields input[type=search] { border:0; padding:0; font-size:12px; outline:none }\n.mi-root .mi-search-fields:focus-within { border-color:var(--primary) }\n.mi-root .mi-search-fields small { font-size:11px; font-variant-numeric:tabular-nums }\n.mi-root .mi-fields .mi-field-line>span { text-overflow:clip; overflow-wrap:anywhere; white-space:normal }\n.mi-root .mi-fields .mi-field-line { height:auto; min-height:31px }\n.mi-root .mi-ref-row, .mi-root .mi-support { display:flex; align-items:center; gap:6px; padding:5px; color:var(--muted); font-size:12px }\n.mi-root .mi-support span { margin-left:auto }\n.mi-root :is(.mi-ref-row,.mi-support) > .mi-icon { color:var(--type) }\n.mi-root .mi-ref-row span { color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1; min-width:0 }\n.mi-root .mi-ref-row.is-broken span { color:var(--danger) }\n.mi-root dialog:is(.mi-dialog-preview,.mi-dialog-history) { width:min(800px,92vw) }\n.mi-root .mi-large { display:grid; place-items:center; border-radius:9px; overflow:hidden; background:var(--inside) }\n.mi-root .mi-large :is(video,img,audio) { width:100%; max-height:62vh; object-fit:contain }\n.mi-root dialog.mi-dialog-shortcuts { width:min(600px,94vw) }\n.mi-root .mi-legend { display:flex; flex-wrap:wrap; gap:15px }\n.mi-root .mi-legend span { display:flex; align-items:center; gap:5px; color:var(--type); font-weight:500 }\n.mi-root .mi-legend i { width:9px; height:9px }\n.mi-root .mi-shortcuts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:6px 22px; margin-top:15px }\n.mi-root .mi-shortcuts span { font-size:12px; color:var(--muted); padding:4px 0; display:flex; align-items:center; gap:10px; justify-content:space-between }\n.mi-root .mi-shortcuts kbd { padding:2px 6px; border:1px solid var(--edge); border-radius:5px; color:var(--ink); background:var(--inside) }\n@container (max-width:615px) {\n  .mi-root .mi-toolbar { gap:4px; padding:0 7px; min-height:44px }\n  .mi-root .mi-save.saved,.mi-root .mi-save.saving,.mi-root .mi-wide { display:none }\n  .mi-root .mi-group { gap:1px }\n  .mi-root .mi-toolbar .mi-btn { width:28px; height:28px }\n  .mi-root .mi-actions .mi-primary { padding:0 9px; width:auto }\n  .mi-root .mi-welcome { left:53%; width:69% }\n}\n@container (max-width:440px) {\n  .mi-root .mi-actions .mi-primary span,.mi-root .mi-toolbar .mi-brand { display:none }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:auto }\n  .mi-root .mi-palette { left:5px; padding:3px }\n  .mi-root .mi-palette .mi-square { width:29px; height:29px }\n  .mi-root .mi-zoom { left:8px; bottom:8px; padding:3px }\n  .mi-root .mi-welcome { left:55% }\n  .mi-root .mi-welcome strong { font-size:16px }\n  .mi-root .mi-welcome p { font-size:12px }\n  .mi-root .mi-welcome .mi-group { gap:5px }\n}\n@container (max-width:310px) {\n  .mi-root .mi-toolbar { gap:1px; padding-inline:4px; overflow-x:auto; scrollbar-width:thin }\n  .mi-root .mi-toolbar .mi-btn,.mi-root .mi-zoom .mi-square { width:24px; min-width:24px }\n  .mi-root .mi-toolbar .mi-divider { margin:0 1px }\n  .mi-root .mi-toolbar .mi-edit-tools { margin-right:0 }\n  .mi-root .mi-welcome .mi-art { width:135px }\n  .mi-root .mi-welcome p { display:none }\n  .mi-root .mi-welcome strong { font-size:14px }\n  .mi-root .mi-zoom { max-width:calc(100% - 16px); left:50%; transform:translateX(-50%) }\n  .mi-root .mi-zoom .mi-percent { min-width:38px }\n}\n@container (max-height:390px) {\n  .mi-root .mi-palette { top:42%; gap:0; padding:3px }\n  .mi-root .mi-palette .mi-square { height:29px }\n  .mi-root .mi-palette hr { margin-block:2px }\n  .mi-root .mi-welcome .mi-art { width:160px; margin-bottom:0 }\n  .mi-root .mi-welcome { gap:4px; top:43% }\n}\n@media (prefers-reduced-motion:reduce) { .mi-root * { transition:none!important } }\n';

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
  const [dark, set] = import_react7.default.useState(isDark);
  import_react7.default.useEffect(() => {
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
    tag.textContent = style_default + "\n" + assistant_default;
    document.head.appendChild(tag);
    return () => {
      tag.remove();
      for (const editor of editors.values()) editor.save();
      editors.clear();
    };
  }, "infcanvas: stylesheet and editors");
  function CanvasView({ canvasSession, t = translate, ...host }) {
    const dark = useDark();
    const editor = import_react7.default.useMemo(() => {
      if (!canvasSession) return null;
      let current = editors.get(canvasSession);
      if (!current) {
        current = new Editor(canvasSession);
        editors.set(canvasSession, current);
        for (const [id, other] of editors) {
          if (editors.size <= 12) break;
          if (id !== canvasSession && !other.listeners.size && !other.task && other.saved === other.board) editors.delete(id);
        }
      }
      return current;
    }, [canvasSession]);
    if (!editor) return /* @__PURE__ */ import_react7.default.createElement("div", null, t("noSession"));
    return /* @__PURE__ */ import_react7.default.createElement(
      Workspace,
      {
        editor,
        key: canvasSession,
        t,
        dark,
        host: host.useSession && host.useSessionStatus ? host : null,
        attach
      }
    );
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

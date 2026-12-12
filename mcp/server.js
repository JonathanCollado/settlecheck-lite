"use strict";
const readline = require("node:readline");
const versions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const amount = "^[+-]?[0-9]{1,14}([.][0-9]{1,2})?$";
const rows = {
  type: "array", maxItems: 2000,
  items: {
    type: "object", required: ["reference", "currency", "amount"], additionalProperties: false,
    properties: {
      reference: {type: "string", minLength: 1, maxLength: 128, description: "Shared payout identifier"},
      currency: {type: "string", pattern: "^[A-Za-z]{3}$"},
      amount: {type: "string", pattern: amount, description: "Signed decimal string, e.g. -3.25"}
    }
  }
};
const tool = {
  name: "compare_deposits",
  description: "Sum net payout and bank rows by exact trimmed reference and currency. Return differences (bank minus payout) and input row numbers. Use anonymized references. Equal totals can hide split deposits.",
  annotations: {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false},
  inputSchema: {
    type: "object", required: ["payouts", "bank"], additionalProperties: false,
    properties: {payouts: rows, bank: rows, offset: {type: "integer", minimum: 0}}
  }
};

function money(n) {
  const digits = (n < 0n ? -n : n).toString().padStart(3, "0");
  return (n < 0n ? "-" : "") + digits.slice(0, -2) + "." + digits.slice(-2);
}

function compare({payouts, bank, offset = 0, ...extra}) {
  if (Object.keys(extra).length || !Number.isSafeInteger(offset) || offset < 0)
    throw Error("Unexpected arguments or invalid offset");
  const groups = new Map();
  for (const [side, entries] of [payouts, bank].entries()) {
    if (!Array.isArray(entries) || entries.length > 2000) throw Error("Provide two arrays of at most 2000 entries each");
    entries.forEach((row, i) => {
      const {reference, currency, amount: value} = row || {};
      if (typeof reference !== "string" || !reference.trim() || reference.length > 128 ||
          typeof currency !== "string" || !/^[A-Za-z]{3}$/.test(currency) ||
          typeof value !== "string" || !(new RegExp(amount)).test(value) || Object.keys(row).length !== 3)
        throw Error("Invalid " + (side ? "bank" : "payout") + " row " + (i + 1) + ". Check reference, currency and decimal string.");
      const code = currency.toUpperCase(), ref = reference.trim(), key = code + ":" + ref;
      if (!groups.has(key)) groups.set(key, {currency: code, reference: ref, sums: [0n, 0n], lines: [[], []]});
      const g = groups.get(key);
      const [whole, fraction = ""] = value.split(".");
      g.sums[side] += BigInt(whole + fraction.padEnd(2, "0"));
      g.lines[side].push(i + 1);
    });
  }
  if (!groups.size) throw Error("Both inputs are empty");
  const differences = [];
  for (const {currency, reference, sums: [a,b], lines: [payoutRows,bankRows]} of groups.values()) {
    if (a === b && payoutRows.length && bankRows.length) continue;
    differences.push({currency, reference, expected: money(a), received: money(b),
      difference: money(b-a), payoutRows, bankRows});
  }
  return {groups: groups.size, differenceCount: differences.length,
    differences: differences.slice(offset, offset + 50),
    nextOffset: offset + 50 < differences.length ? offset + 50 : null};
}

function reply(id, payload) {
  process.stdout.write(JSON.stringify({jsonrpc:"2.0", id, ...payload}) + "\n");
}
function handle(line) {
  let request;
  try { request = JSON.parse(line); }
  catch { return reply(null, {error:{code:-32700, message:"Parse error"}}); }
  if (request?.jsonrpc !== "2.0" || typeof request.method !== "string")
    return reply(null, {error:{code:-32600, message:"Invalid request"}});
  const {id, method, params} = request;
  if (id === undefined) return;
  let result;
  switch (method) {
    case "initialize":
      result = {protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: {tools: {}}, serverInfo: {name:"settlecheck-lite",version:"1.1.0"}};
      break;
    case "ping": result = {}; break;
    case "tools/list": result = {tools:[tool]}; break;
    case "tools/call":
      if (params?.name !== tool.name) return reply(id, {error:{code:-32602,message:"Unknown tool"}});
      try {
        result = {content:[{type:"text",text:JSON.stringify(compare(params.arguments || {}))}]};
      } catch (e) {
        result = {isError:true, content:[{type:"text",text:e.message}]};
      }
      break;
    default: return reply(id, {error:{code:-32601,message:"Method not found"}});
  }
  reply(id,{result});
}
if (require.main === module) readline.createInterface({input:process.stdin, crlfDelay:Infinity}).on("line",handle);
module.exports = {compare};

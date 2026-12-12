const {compare} = require("./server.js");
const assert = require("node:assert/strict");
const row = (amount,reference="0001",currency="USD") => ({amount,reference,currency});
const run = (payouts,bank,offset) => compare({payouts,bank,offset});
assert.equal(run([row("+0.30"),row("-0.20")],[row("0.1")]).differenceCount,0);
assert.equal(run([row("0.00")],[]).differenceCount,1);
assert.equal(run([row("1.00")],[row("1","0001","EUR")]).groups,2);
assert.equal(run([row("0.01")],[row("0")]).differences[0].difference,"-0.01");
assert.equal(run([row("99999999999999.99"),row("0.01")],[]).differences[0].expected,"100000000000000.00");
const many = Array.from({length:51},(_,i)=>row("1",String(i)));
assert.equal(run(many,[]).nextOffset,50);
assert.equal(run(many,[],50).differences[0].reference,"50");
for (const bad of [row("1.333"), row("1"," "), row(0), row("NaN"),row("5","x","$")])
  assert.throws(()=>run([bad],[]));
console.log("Deposit comparison tests passed");

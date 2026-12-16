// Numeric and boolean operators share one port scheme across the canvas,
// saved boards and assistant. Inputs run from a to z in visual order.
export const OPERANDS = 'abcdefghijklmnopqrstuvwxyz';
const arithmetic = (symbol,reduce,identity=0) => ({
  group:'math', symbol, kind:'number', identity, calculate:values=>values.reduce(reduce)
});
const compare = (symbol,test) => ({
  group:'numberCompare', symbol, kind:'boolean',
  calculate:values=>values.every((v,i)=>i===0 || test(values[i-1],v))
});
const gate = (symbol,calculate,identity=false) => ({group:'logic',symbol,kind:'boolean',calculate,identity});
const every = values=>values.every(Boolean);
const any = values=>values.some(Boolean);
const odd = values=>values.reduce((a,b)=>a!==b);
export const operators = {
  sum:arithmetic('+',(a,b)=>a+b),
  subtract:arithmetic('−',(a,b)=>a-b),
  multiply:arithmetic('×',(a,b)=>a*b,1),
  divide:arithmetic('÷',(a,b)=>a/b,1),
  modulo:arithmetic('%',(a,b)=>a%b,1),
  power:arithmetic('^',(a,b)=>a**b,1),
  min:arithmetic('MIN',(a,b)=>Math.min(a,b)),
  max:arithmetic('MAX',(a,b)=>Math.max(a,b)),
  greater:compare('>',(a,b)=>a>b),
  greaterEqual:compare('≥',(a,b)=>a>=b),
  less:compare('<',(a,b)=>a<b),
  lessEqual:compare('≤',(a,b)=>a<=b),
  equal:compare('==',(a,b)=>a===b),
  notEqual:compare('≠',(a,b)=>a!==b),
  and:gate('&&',every,true),
  or:gate('||',any),
  not:{...gate('NOT',([value])=>!value),unary:true},
  xor:gate('XOR',odd),
  nand:gate('NAND',values=>!every(values),true),
  nor:gate('NOR',values=>!any(values)),
  xnor:gate('XNOR',values=>!odd(values))
};

export function calculate(role,values) {
  const op=operators[role];
  const inputs=values.map(value=>op.group==='logic' ? value==='true' : Number(value));
  if((role==='divide'||role==='modulo') && inputs.slice(1).includes(0)) return {error:'zeroDivisor'};
  const result=op.calculate(inputs);
  if(op.kind==='boolean') return {text:String(result)};
  if(!Number.isFinite(result)) return {error:'badOption'};
  return {text:String(Number(result.toPrecision(15)))};
}

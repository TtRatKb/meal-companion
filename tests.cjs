const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];const ui=html.match(/<\/script>\s*<script>([\s\S]*?)<\/script>/)[1];new vm.Script(ui); // syntax
const ctx=vm.createContext({console,assert});vm.runInContext(core+`
const w='2026-12-14',next=dateAdd(w,7); assert.equal(monday('2026-12-20'),w);assert.equal(dateAdd('2026-12-31',1),'2027-01-01');
const s=initial();s.dishes=Array.from({length:16},(_,i)=>({id:String(i),name:'Dish '+i,days:2,tags:[['Nudeln','Kartoffeln','Suppe','Reis'][i%4]],last:null}));
const a=generate(s,w,[],()=>0.5); assert.equal(a.length,4);assert.equal(a[0].start,w);assert.equal(a[3].start,'2026-12-20');assert.equal(evaluate(s,w,a).violations.length,0);s.weeks[w]=a;
assert.equal(carries(s,next).length,1);const b=generate(s,next,[],()=>0.5);assert.equal(b[0].start,'2026-12-22');assert.equal(b.length,3);assert.equal(evaluate(s,next,b).violations.length,0);assert.ok(b.every(x=>!a.some(y=>y.id===x.id)));s.weeks[next]=b;validate(s);
const lock={...b[1],locked:true};const reroll=generate(s,next,[lock],()=>0.3);assert.ok(reroll.some(x=>x.start===lock.start&&x.id===lock.id&&x.locked));
const options=replacements(s,next,b,b[0].start);assert.ok(options.length===15);assert.ok(options[0].violations.length===0);
const small=initial();small.dishes=[{id:'one',name:'One',days:2,tags:['Nudeln'],last:null}];const c=generate(small,w,[],()=>0);assert.equal(c.length,4);assert.ok(evaluate(small,w,c).violations.length>0);
const long=initial();long.dishes=[{id:'one',name:'One',days:3,tags:[],last:null}];assert.equal(generate(long,w,[],()=>0).at(-1).start,'2026-12-20');
assert.throws(()=>validate({...s,weeks:{...s.weeks,[next]:[{...b[0],start:next}]}}));
console.log('All core checks passed.');`,ctx);

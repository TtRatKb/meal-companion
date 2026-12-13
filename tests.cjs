const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(core+`
const w='2026-12-14', d=(id,days,tags=[])=>({id,name:id,days,tags,archived:false,last:null});
const s=initial();s.dishes=[d('Toast',1),d('Pasta',2,['Nudeln']),d('Soup',2,['Suppe']),d('Rice',3,['Reis']),d('Potato',2,['Kartoffeln'])];
const b=(id,start,days,locked=false)=>({id,start,days,locked});
const check=(x,m)=>assert(x,m);
s.weeks[w]=[b('Pasta',w,2),b('Soup',dateAdd(w,2),2),b('Toast',dateAdd(w,6),2)];
syncDuration(s,'Toast',w);check(s.weeks[w][2].days===1,'duration sync');check(carries(s,dateAdd(w,7)).length===0,'carry removed');
check(moveBlock(s,w,w,dateAdd(w,6)),'move');check(s.weeks[w][0].id==='Soup'&&s.weeks[w][1].id==='Toast'&&s.weeks[w][2].id==='Pasta','order');check(s.weeks[w][2].start===dateAdd(w,3),'reflow order');
s.dayStatus[dateAdd(w,1)]='none';reflow(s,allBlocks(s));check(mealDates(s,s.weeks[w][0]).join(',')===w+','+dateAdd(w,2),'skip day');
s.dayStatus[dateAdd(w,3)]='self';check(!noMeal(s,dateAdd(w,3)),'one person eats');validate(s);
const gen=generate(s,w,[],()=>0.5);check(gen,'generation');const eaten=gen.flatMap(b=>mealDates(s,b));check(!eaten.includes(dateAdd(w,1)),'no meal day excluded');check(Array.from({length:7},(_,i)=>dateAdd(w,i)).every(x=>noMeal(s,x)||eaten.includes(x)),'coverage');
s.weeks[w]=gen;check(replaceBlock(s,w,gen[0].start,'Toast'),'replace');check(s.weeks[w][0].days===1,'swap duration');validate(s);
const s2=initial();s2.dishes=s.dishes;s2.weeks[w]=[b('Pasta',dateAdd(w,6),2)];s2.dayStatus[dateAdd(w,7)]='away';check(carries(s2,dateAdd(w,7)).length===1,'carry after skipped Monday');check(mealDates(s2,s2.weeks[w][0])[1]===dateAdd(w,8),'Tuesday carry');
const g2=generate(s2,dateAdd(w,7),[],()=>0.3);check(g2[0].start===dateAdd(w,9),'next start after carry');
const old=initial();old.dishes=s.dishes;delete old.durationSync;delete old.dayStatus;const now=monday(today());old.weeks[now]=[b('Toast',dateAdd(now,6),2)];validate(old);check(old.weeks[now][0].days===1,'migration');
const s3=initial();s3.dishes=s.dishes;for(let i=0;i<7;i++)s3.dayStatus[dateAdd(w,i)]='none';check(generate(s3,w).length===0,'all days off');
console.log('All core checks passed');`,{assert,console});

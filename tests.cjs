const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(core+`
const w='2026-12-14', d=(id,days,tags=[],allowGap=false)=>({id,name:id,days,tags,allowGap,archived:false,last:null});
const s=initial();s.dishes=[d('Toast',1),d('Pasta',2,['Nudeln'],true),d('Soup',2,['Suppe'],true),d('Rice',3,['Reis']),d('Potato',2,['Kartoffeln'])];
const b=(id,start,days,locked=false)=>({id,start,days,locked});
const check=(x,m)=>assert(x,m);
s.weeks[w]=[b('Pasta',w,2),b('Soup',dateAdd(w,2),2),b('Toast',dateAdd(w,6),2)];
syncDuration(s,'Toast',w);check(s.weeks[w][2].days===1,'duration sync');check(carries(s,dateAdd(w,7)).length===0,'carry removed');
check(moveBlock(s,w,w,dateAdd(w,6)),'move');check(s.weeks[w][0].id==='Soup'&&s.weeks[w][1].id==='Toast'&&s.weeks[w][2].id==='Pasta','order');check(s.weeks[w][2].start===dateAdd(w,3),'reflow order');
s.dayStatus[dateAdd(w,1)]='none';reflow(s,allBlocks(s));check(mealDates(s,s.weeks[w][0]).join(',')===w+','+dateAdd(w,2),'skip day');
s.dayStatus[dateAdd(w,3)]='self';check(noMeal(s,dateAdd(w,3)),'one person excluded');reflow(s,allBlocks(s));validate(s);
const gen=generate(s,w,[],()=>0.5);check(gen,'generation');const eaten=gen.flatMap(b=>mealDates(s,b));check(!eaten.includes(dateAdd(w,1)),'no meal day excluded');check(Array.from({length:7},(_,i)=>dateAdd(w,i)).every(x=>noMeal(s,x)||eaten.includes(x)),'coverage');
s.weeks[w]=gen;check(replaceBlock(s,w,gen[0].start,'Toast'),'replace');check(s.weeks[w][0].days===1,'swap duration');validate(s);
const s2=initial();s2.dishes=s.dishes;s2.weeks[w]=[b('Pasta',dateAdd(w,6),2)];s2.dayStatus[dateAdd(w,7)]='away';check(carries(s2,dateAdd(w,7)).length===1,'carry after skipped Monday');check(mealDates(s2,s2.weeks[w][0])[1]===dateAdd(w,8),'Tuesday carry');
const g2=generate(s2,dateAdd(w,7),[],()=>0.3);check(g2[0].start===dateAdd(w,9),'next start after carry');
const old=initial();old.dishes=s.dishes;delete old.durationSync;delete old.dayStatus;const now=monday(today());old.weeks[now]=[b('Toast',dateAdd(now,6),2)];validate(old);check(old.weeks[now][0].days===1,'migration');
const s3=initial();s3.dishes=s.dishes;for(let i=0;i<7;i++)s3.dayStatus[dateAdd(w,i)]='none';check(generate(s3,w).length===0,'all days off');
const g=initial();g.dishes=[d('Gyros',2),d('Suppe',2,[],true),d('Toast',1),d('Drei Tage',3,[],true)];
g.dayStatus[dateAdd(w,3)]='self';check(noMeal(g,dateAdd(w,3)),'solo excluded');
check(!fits(g,b('Gyros',dateAdd(w,2),2)),'Gyros cannot skip Thursday');
check(mealDates(g,b('Suppe',dateAdd(w,2),2)).join(',')===dateAdd(w,2)+','+dateAdd(w,4),'allowed Thursday gap');
g.dayStatus[dateAdd(w,5)]='partner';check(noMeal(g,dateAdd(w,5)),'partner excluded');
check(!fits(g,b('Drei Tage',dateAdd(w,2),3)),'maximum one skipped day per block');
g.weeks[w]=[b('Gyros',dateAdd(w,2),2)];reflow(g,allBlocks(g));check(allBlocks(g)[0].start===dateAdd(w,6),'move to consecutive days');
g.weeks={};const plan=generate(g,w,[],()=>0.5);check(plan&&plan.every(b=>fits(g,b)),'generated plan respects gaps');const dates=plan.flatMap(b=>mealDates(g,b));check(Array.from({length:7},(_,i)=>dateAdd(w,i)).every(x=>noMeal(g,x)||dates.includes(x)),'covers shared days');check(!dates.includes(dateAdd(w,3))&&!dates.includes(dateAdd(w,5)),'no solo days');
const migration=initial();delete migration.gapPolicy;migration.dishes=g.dishes;migration.dayStatus[dateAdd(w,3)]='self';migration.weeks[w]=[b('Gyros',dateAdd(w,2),2)];validate(migration);check(migration.gapPolicy===1&&fits(migration,allBlocks(migration)[0]),'legacy migration');
console.log('All core checks passed');`,{assert,console});


const ingredientCode=fs.readFileSync(__dirname+'/ingredients.js','utf8');
vm.runInNewContext(ingredientCode+core+String.raw`
const sample=parseCrumb({name:'Testgericht',defaultScale:1.5000000223517418,serves:4,ingredients:[{order:1,ingredient:{name:'Salz'}},{order:0,ingredient:{name:'Kartoffeln'},quantity:{quantityType:'GRAMS',amount:500}}],images:['ignored']});
assert.equal(sample.ingredients[0].unit,'g');assert.equal(sample.ingredients[1].amount,null);assert.equal(sample.scale,1.5);
assert.equal(matchRecipe('Testgericht + Beilage',[sample]),0);
assert.equal(scaleIngredients(sample.ingredients,1.5)[0].amount,750);
assert.equal(parseIngredientLines('1 1/2 EL Öl')[0].amount,1.5);
const state=initial();state.dishes=[{id:'d',name:'Test',days:2,tags:[],ingredients:sample.ingredients}];validate(state);
console.log('Ingredient checks passed');
`,{assert,console});
if(process.argv[2]){
 const input=fs.readFileSync(process.argv[2]);
 const archive=input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength);
 vm.runInNewContext(ingredientCode+String.raw`
 (async()=>{const entries=crumbZipEntries(archive);assert(entries.length>0);let count=0;for(const entry of entries){const recipe=await unpackCrumb(archive,entry);count+=recipe.ingredients.length;}console.log('ZIP recipes: '+entries.length+'; ingredients: '+count);})()
 `,{assert,console,archive,TextDecoder,Blob,DecompressionStream}).catch(e=>{console.error(e);process.exitCode=1});
}


const shoppingCode=fs.readFileSync(__dirname+'/shopping.js','utf8');
vm.runInNewContext(ingredientCode+core+shoppingCode+`
const w='2026-12-14',s=initial(),d=(id,name,ingredients)=>({id,name,days:2,tags:[],ingredients});
s.dishes=[d('a','A',[{name:'Kartoffeln',amount:500,unit:'g'},{name:'Salz',amount:null,unit:''}]),d('b','B',[{name:' kartoffeln ',amount:1,unit:'kg'},{name:'Salz',amount:null,unit:''},{name:'Kartoffeln',amount:2,unit:'Stück'}]),d('c','C',[]),d('d','D',[{name:'Reis',amount:200,unit:'g'}])];
s.weeks[w]=[{id:'a',start:w,days:2},{id:'b',start:dateAdd(w,2),days:2},{id:'c',start:dateAdd(w,4),days:2}];s.weeks[dateAdd(w,-7)]=[{id:'d',start:dateAdd(w,-1),days:2}];
const before=JSON.stringify(s),x=shoppingData(s,w);
assert.equal(x.items.length,3);assert(x.items.some(r=>shopLine(r)==='1,5 kg Kartoffeln'));assert(x.items.some(r=>shopLine(r)==='2 Stück Kartoffeln'));assert.equal(x.missing.length,1);assert.equal(x.carry.length,1);assert(!x.items.some(r=>r.name==='Reis'));assert(shoppingData(s,w,true).items.some(r=>r.name==='Reis'));assert.equal(JSON.stringify(s),before);
assert.equal(shoppingText([{line:'A',included:false,category:'Sonstiges'},{line:'B',included:true,category:'Sonstiges'}],false,'C'),'B\\nC');
console.log('Shopping export checks passed');
`,{assert,console});

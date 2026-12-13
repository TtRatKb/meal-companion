/* Meal Companion ingredient tools. Import happens entirely in the browser. */
const crumbUnits={GRAMS:'g',KGS:'kg',MILLS:'ml',LITRES:'l',CENTILITER:'cl',ITEM:'Stück',TABLESPOON:'EL',TEASPOON:'TL',CUP:'cup',PACKET:'Packung',CAN:'Dose',POUND:'lb',OUNCE:'oz',BOTTLE:'Flasche',BUNCH:'Bund'};
function parseCrumb(x){
 if(!x||typeof x.name!=='string'||!x.name.trim()||!Array.isArray(x.ingredients))throw Error('Keine gültige Crouton-Rezeptdatei');
 const ingredients=x.ingredients.slice().sort((a,b)=>(a.order??0)-(b.order??0)).map(i=>{
  const name=i?.ingredient?.name;if(typeof name!=='string'||!name.trim())throw Error('Zutatenname fehlt');
  const q=i.quantity||{},amount=typeof q.amount==='number'&&Number.isFinite(q.amount)&&q.amount>=0?q.amount:null;
  return {name:name.trim(),amount,unit:amount===null?'':(Object.hasOwn(crumbUnits,q.quantityType)?crumbUnits[q.quantityType]:String(q.quantityType||''))};
 });
 return {name:x.name.trim(),ingredients,scale:Number.isFinite(x.defaultScale)&&x.defaultScale>0?Math.round(x.defaultScale*1e6)/1e6:1,serves:Number.isFinite(x.serves)&&x.serves>0?x.serves:null};
}
const recipeNorm=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function matchRecipe(name,recipes){
 const n=recipeNorm(name),base=recipeNorm(name.split('+')[0]);
 const pool=recipes.map((r,i)=>({r,i,n:recipeNorm(r.name)})).filter(x=>x.r.ingredients.length);
 const exact=pool.filter(x=>x.n===n);if(exact.length===1)return exact[0].i;
 const baseExact=pool.filter(x=>x.n===base);if(baseExact.length===1)return baseExact[0].i;
 const prefix=pool.filter(x=>x.n.startsWith(base+' ')||x.n.endsWith(' '+base));if(prefix.length===1)return prefix[0].i;
 const words=base.split(' ').filter(x=>x.length>2);
 const allWords=pool.filter(x=>words.length>=2&&words.every(w=>x.n.includes(w)));if(allWords.length===1)return allWords[0].i;
 return -1;
}
function scaleIngredients(items,factor){if(!Number.isFinite(factor)||factor<=0||factor>100)throw Error('Ungültiger Mengenfaktor');return items.map(i=>({...i,amount:i.amount===null?null:Math.round(i.amount*factor*1e6)/1e6}));}
const ingredientValid=i=>i&&typeof i.name==='string'&&i.name.trim()&&i.name.length<=1000&&(i.amount===null||(typeof i.amount==='number'&&Number.isFinite(i.amount)&&i.amount>=0))&&typeof i.unit==='string'&&i.unit.length<=100;
function parseIngredientLines(text){
 const units='kg|mg|g|ml|cl|dl|l|EL|TL|Tbsp|tsp|cups?|Stück|Stk\\.?|Packungen?|Pck\\.?|Dosen?|Flaschen?|Bund|Prisen?|lb|oz';
 const fractions={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125};
 return text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{
  const m=line.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+[.,]\d+|\d+\s*[½¼¾⅓⅔⅛]|[½¼¾⅓⅔⅛]|\d+)(?=\s|[a-zA-Z])\s*(.+)$/);
  if(!m)return {name:line,amount:null,unit:''};
  let a=m[1].trim(),amount;
  if(/[½¼¾⅓⅔⅛]/.test(a)){amount=Number(a.slice(0,-1).trim()||0)+fractions[a.at(-1)];}
  else if(a.includes('/')){const p=a.split(/\s+/),f=p.at(-1).split('/').map(Number);amount=(p.length>1?Number(p[0]):0)+f[0]/f[1];}
  else amount=Number(a.replace(',','.'));
  if(!Number.isFinite(amount))return {name:line,amount:null,unit:''};
  const u=m[2].match(new RegExp('^('+units+')\\s+(.+)$','i'));
  return {name:(u?u[2]:m[2]).trim(),amount,unit:u?u[1]:''};
 });
}
function crumbZipEntries(buffer){
 const v=new DataView(buffer),len=v.byteLength,u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let e=-1;for(let p=len-22;p>=Math.max(0,len-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===len){e=p;break}
 if(e<0||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('ZIP-Datei nicht unterstützt');
 const count=u16(e+10),central=u32(e+16);if(count>1000||central>e||central+u32(e+12)>e)throw Error('ZIP-Datei zu groß oder ungültig');
 let p=central,total=0;const out=[],dec=new TextDecoder();
 for(let i=0;i<count;i++){
  if(p+46>e||u32(p)!==0x02014b50)throw Error('ZIP-Verzeichnis ungültig');
  const flags=u16(p+8),method=u16(p+10),compressed=u32(p+20),size=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),offset=u32(p+42),crc=u32(p+16);
  if(p+46+n+extra+comment>e)throw Error('ZIP-Verzeichnis unvollständig');
  const name=dec.decode(new Uint8Array(buffer,p+46,n));p+=46+n+extra+comment;
  if(!/\.(crumb|json)$/i.test(name)||name.startsWith('__MACOSX/')||name.split('/').at(-1).startsWith('._'))continue;
  if(flags&1||![0,8].includes(method)||size>32*1024*1024||offset+30>central||u32(offset)!==0x04034b50)throw Error('ZIP-Eintrag nicht unterstützt');
  const start=offset+30+u16(offset+26)+u16(offset+28);
  if(start+compressed>central)throw Error('ZIP-Eintrag unvollständig');
  total+=size;if(total>350*1024*1024)throw Error('ZIP entpackt zu groß');
  out.push({name,method,size,compressed,start,crc});
 }
 return out;
}
const crumbCRCtable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0});
function crumbCRC(bytes){let crc=-1;for(const byte of bytes)crc=(crc>>>8)^crumbCRCtable[(crc^byte)&255];return (crc^-1)>>>0;}
async function unpackCrumb(buffer,entry){
 const data=new Uint8Array(buffer,entry.start,entry.compressed);let bytes;
 if(entry.method===0)bytes=data;
 else{
  let stream;try{stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}catch{throw Error('Dieser Browser unterstützt ZIP-Import nicht. Entpacke die ZIP-Datei und wähle die .crumb-Dateien aus.');}
  const reader=stream.getReader(),out=new Uint8Array(entry.size);let pos=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;if(pos+value.length>out.length){await reader.cancel();throw Error('ZIP-Größe ungültig')}out.set(value,pos);pos+=value.length}}finally{reader.releaseLock()}
  if(pos!==entry.size)throw Error('ZIP-Eintrag unvollständig');bytes=out;
 }
 if(bytes.length!==entry.size||crumbCRC(bytes)!==entry.crc)throw Error('ZIP-Prüfsumme ungültig');
 return parseCrumb(JSON.parse(new TextDecoder().decode(bytes)));
}
function ingredientEditorMarkup(){return '<div class="field"><label>Zutaten für einen gesamten Kochblock (optional)</label><span class="tiny muted">Mengen für alle gemeinsamen Esstage dieses Gerichts. Leere Menge ist erlaubt.</span><div class="ingredient-row tiny muted"><span>Menge</span><span>Einheit</span><span>Zutat</span><span></span></div><div id="ingredient-rows" class="ingredient-list"></div><button type="button" id="ingredient-add">+ Zutat</button><details><summary>Mehrere Zutaten einfügen</summary><textarea id="ingredient-paste" class="ingredient-paste" rows="4" placeholder="500 g Kartoffeln&#10;2 Zwiebeln&#10;Salz"></textarea><button type="button" id="ingredient-paste-add">Zeilen übernehmen</button></details></div>'}
function initIngredientEditor(items){
 const root=$('#ingredient-rows');
 function add(i={name:'',amount:null,unit:''}){
  const row=document.createElement('div');row.className='ingredient-row';row.innerHTML='<input class="ing-amount" aria-label="Menge" type="number" step="any" min="0" placeholder="–" value="'+attr(i.amount??'')+'"><input class="ing-unit" aria-label="Einheit" maxlength="100" placeholder="g" value="'+attr(i.unit)+'"><input class="ing-name" aria-label="Zutat" maxlength="1000" placeholder="Zutat" value="'+attr(i.name)+'"><button type="button" aria-label="Zutat entfernen">×</button>';row.querySelector('button').onclick=()=>row.remove();root.append(row);
 }
 items.forEach(add);$('#ingredient-add').onclick=()=>add();$('#ingredient-paste-add').onclick=()=>{parseIngredientLines($('#ingredient-paste').value).forEach(add);$('#ingredient-paste').value=''};
}
function readIngredientEditor(){
 const items=[...document.querySelectorAll('#ingredient-rows .ingredient-row')].map(r=>({name:r.querySelector('.ing-name').value.trim(),amount:r.querySelector('.ing-amount').value===''?null:Number(r.querySelector('.ing-amount').value),unit:r.querySelector('.ing-unit').value.trim()})).filter(i=>i.name||i.unit||i.amount!==null);
 if(items.length>500||!items.every(ingredientValid))throw Error('Bitte gültige Zutaten und Mengen eingeben.');return items;
}
function crumbImportForm(){
 openModal('<div class="flex between"><h2>Crouton-Import</h2><button data-action="close">×</button></div><p>Wähle die komplette ZIP-Sicherung oder mehrere .crumb-Dateien. Es werden nur Zutaten für von dir ausgewählte bestehende Gerichte übernommen. Keine neuen Gerichte, keine Bilder oder Kochschritte.</p><input id="crumb-files" type="file" multiple accept=".zip,.crumb,.json"><p id="crumb-progress" class="tiny muted" role="status"></p><div id="crumb-results"></div>');
 const modal=$('#modal'),fileInput=$('#crumb-files'),progress=$('#crumb-progress'),results=$('#crumb-results');
 fileInput.onchange=async()=>{
  const files=[...fileInput.files];if(!files.length)return;
  fileInput.disabled=true;results.innerHTML='';const recipes=[],errors=[];let empty=0,done=0;
  const accept=r=>{if(r.ingredients.length)recipes.push(r);else empty++};
  try{
   for(const f of files){
    if(f.size>150*1024*1024)throw Error('Datei ist größer als 150 MB.');
    if(/\.zip$/i.test(f.name)){
     const buffer=await f.arrayBuffer(),entries=crumbZipEntries(buffer);if(!entries.length)throw Error('Keine .crumb- oder JSON-Rezepte in der ZIP-Datei.');
     for(const entry of entries){if(!modal.open||!progress.isConnected)return;progress.textContent='Rezepte lesen: '+(++done)+' / '+entries.length;try{accept(await unpackCrumb(buffer,entry))}catch(e){errors.push(entry.name+': '+e.message)}}
    }else{
     if(f.size>32*1024*1024)throw Error('Einzelrezept zu groß.');
     try{accept(parseCrumb(JSON.parse(await f.text())))}catch(e){errors.push(f.name+': '+e.message)}
    }
   }
   if(!progress.isConnected||!modal.open)return;
   recipes.sort((a,b)=>a.name.localeCompare(b.name));progress.textContent=recipes.length+' Rezepte mit Zutaten · '+empty+' ohne Zutaten · '+errors.length+' nicht lesbar';
   if(errors.length){const details=document.createElement('details');details.innerHTML='<summary>Importhinweise</summary><p class="tiny import-summary">'+esc(errors.slice(0,50).join('\n'))+'</p>';results.append(details)}
   if(recipes.length)renderCrumbMapping(recipes,results);
  }catch(e){if(progress.isConnected)progress.textContent=e.message}
  finally{if(fileInput.isConnected)fileInput.disabled=false;}
 };
}
function renderCrumbMapping(recipes,root){
 const dishes=s.dishes.filter(d=>!d.archived).slice().sort((a,b)=>a.name.localeCompare(b.name));
 const startState=JSON.stringify(s.dishes);
 const form=document.createElement('form');form.innerHTML='<p class="tiny muted">Vorschläge prüfen und bei Bedarf ändern. Bereits gepflegte Zutaten werden nur mit ausdrücklicher Auswahl ersetzt. Der Mengenfaktor wird je Rezept angezeigt; 1 = unveränderte Exportmengen. Prüfe, ob er zu eurem Kochblock passt.</p><div class="flex"><button type="button" id="crumb-select-suggested">Passende Vorschläge auswählen</button><button type="button" id="crumb-clear">Alle abwählen</button></div><div class="import-scroll" id="crumb-mappings"></div><p id="crumb-count" class="tiny muted"></p><button class="primary" type="submit">Ausgewählte Zutaten übernehmen</button>';root.append(form);
 const list=form.querySelector('#crumb-mappings'),rows=[];
 function count(){form.querySelector('#crumb-count').textContent=rows.filter(r=>r.check.checked&&r.select.value!=='').length+' Gerichte ausgewählt';}
 for(const dish of dishes){
  const suggestion=matchRecipe(dish.name,recipes),existing=!!dish.ingredients?.length;
  const row=document.createElement('div');row.className='import-row';
  row.innerHTML='<label class="flex"><input type="checkbox" class="crumb-use"><strong>'+esc(dish.name)+'</strong>'+(existing?'<span class="tiny muted">Bereits '+dish.ingredients.length+' Zutaten (Ersetzen)</span>':'')+'</label><select class="crumb-recipe" aria-label="Crouton-Rezept für '+attr(dish.name)+'"><option value="">Nicht zuordnen</option>'+recipes.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+' ('+r.ingredients.length+')</option>').join('')+'</select><div class="import-controls tiny"><label>Mengenfaktor <input class="crumb-factor" type="number" min="0.000001" max="100" step="any" value="1"></label><span class="crumb-info muted"></span></div><details><summary>Zutatenvorschau</summary><div class="crumb-preview tiny"></div></details>';
  list.append(row);
  const check=row.querySelector('.crumb-use'),select=row.querySelector('.crumb-recipe'),factor=row.querySelector('.crumb-factor'),info=row.querySelector('.crumb-info'),preview=row.querySelector('.crumb-preview');
  select.value=suggestion<0?'':String(suggestion);check.checked=suggestion>=0&&!existing;
  function refresh(reset){const r=select.value===''?null:recipes[Number(select.value)];check.disabled=!r;factor.disabled=!r;if(!r){check.checked=false;info.textContent='Kein Rezept ausgewählt';preview.textContent='';count();return}
   if(reset)factor.value=String(r.scale);info.textContent=(r.serves?'Basisportionen: '+r.serves+' · ':'')+'Crouton-Faktor: '+r.scale;
   try{preview.innerHTML=scaleIngredients(r.ingredients,Number(factor.value)).map(i=>'<div>'+esc([i.amount===null?'':String(i.amount).replace('.',','),i.unit,i.name].filter(Boolean).join(' '))+'</div>').join('')}catch{preview.textContent='Ungültiger Faktor'}
   count();
  }
  rows.push({dish,check,select,factor,suggestion,existing});refresh(true);select.onchange=()=>{check.checked=select.value!=='';refresh(true)};factor.oninput=()=>refresh(false);check.onchange=count;
 }
 form.querySelector('#crumb-select-suggested').onclick=()=>{for(const r of rows)r.check.checked=!r.existing&&r.suggestion>=0&&r.select.value!=='';count()};
 form.querySelector('#crumb-clear').onclick=()=>{for(const r of rows)r.check.checked=false;count()};
 count();
 form.onsubmit=e=>{
  e.preventDefault();
  if(JSON.stringify(s.dishes)!==startState){notify('Gerichteliste hat sich geändert. Bitte Import neu öffnen.');return}
  const selected=rows.filter(r=>r.check.checked&&r.select.value!=='');if(!selected.length){notify('Bitte mindestens ein Rezept auswählen.');return}
  if(selected.some(r=>r.existing)&&!confirm('Vorhandene Zutaten der ausgewählten Gerichte ersetzen?'))return;
  try{
   const next=JSON.parse(JSON.stringify(s));
   for(const r of selected){const recipe=recipes[Number(r.select.value)],d=next.dishes.find(d=>d.id===r.dish.id);d.ingredients=scaleIngredients(recipe.ingredients,Number(r.factor.value));if(d.ingredients.length>500||!d.ingredients.every(ingredientValid))throw Error('Zutaten zu lang oder ungültig: '+d.name);}
   if(JSON.stringify(next).length>200000)throw Error('Datenlimit erreicht. Bitte weniger Gerichte bzw. kürzere Zutaten übernehmen.');
   const previous=s;s=next;if(!save()){s=previous;render();return}closeModal();render();notify(selected.length+' Gerichte mit Zutaten ergänzt');
  }catch(err){notify(err.message)}
 };
}

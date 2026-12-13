/* Temporary shopping export. No changes to the household or local storage. */
const shopCategories=['Obst & Gemüse','Fleisch & Fisch','Kühlregal & Eier','Brot & Backwaren','Tiefkühl','Vorrat & Gewürze','Sonstiges'];
const shopName=n=>String(n).normalize('NFC').trim().replace(/\s+/g,' ');
function shopUnit(unit,amount){
 const original=String(unit||'').trim(),u=original.toLowerCase().replace(/\.$/,'');
 const aliases={g:['g',1,'mass'],gramm:['g',1,'mass'],kg:['g',1000,'mass'],kilogramm:['g',1000,'mass'],mg:['g',.001,'mass'],ml:['ml',1,'volume'],cl:['ml',10,'volume'],dl:['ml',100,'volume'],l:['ml',1000,'volume'],liter:['ml',1000,'volume'],stück:['Stück',1,'count'],stk:['Stück',1,'count'],item:['Stück',1,'count'],packung:['Packung',1,'pack'],packungen:['Packung',1,'pack'],pck:['Packung',1,'pack'],dose:['Dose',1,'can'],dosen:['Dose',1,'can'],flasche:['Flasche',1,'bottle'],flaschen:['Flasche',1,'bottle'],el:['EL',1,'el'],tl:['TL',1,'tl'],cup:['cup',1,'cup'],cups:['cup',1,'cup'],bund:['Bund',1,'bund'],prise:['Prise',1,'pinch'],prisen:['Prise',1,'pinch']};
 const a=Object.hasOwn(aliases,u)?aliases[u]:[original,1,'other:'+u];
 return {unit:a[0],amount:amount===null?null:amount*a[1],key:a[2]};
}
function shopCategory(name){
 const n=name.toLowerCase();
 if(/tiefkühl|tiefgefroren|\btk\b|frozen/.test(n))return 'Tiefkühl';
 if(/tomatenmark|passierte tomaten|gehackte tomaten|dosentomaten|tomato paste|kokosmilch|kokosnussmilch|knoblauchpulver|zwiebelpulver|paprikapulver|kartoffelstärke|kartoffelmehl|apfelessig|sojasoße|sojasauce|brühe|gewürz|sauce|soße|pesto|mehl|zucker|salz|pfeffer|nudeln|pasta|reis\b|spaghetti|penne|öl\b|essig|senf|ketchup|linsen|hafer|backpulver|stärke|flour|sugar|rice|oil\b|pepper|stock|broth|soy sauce|pasta|canned|konserve|muskat|curry(pulver)?|oregano|zimt|kreuzkümmel/.test(n))return 'Vorrat & Gewürze';
 if(/hähnchen|huhn|hackfleisch|rindfleisch|schweinefleisch|schinken|speck|bacon|beef|pork|chicken|lachs|thunfisch|fisch|salmon|garnelen|wurst|gyros/.test(n))return 'Fleisch & Fisch';
 if(/käse|mozzarella|parmesan|cheddar|feta|sahne|milch|butter|joghurt|quark|schmand|crème fraîche|creme fraiche|eier\b|\bei\b|eggs?\b|cheese|cream|milk|yogurt|valess|tofu|frischkäse|margarine/.test(n))return 'Kühlregal & Eier';
 if(/baguette|brot\b|brötchen|toast\b|tortilla|wraps?\b|bread|buns?\b/.test(n))return 'Brot & Backwaren';
 if(/kartoffel|zwiebel|knoblauch|brokkoli|paprika|tomate|gurke|möhre|karotte|salat|zucchini|aubergine|kürbis|lauch|pilz|champignon|apfel|zitrone|limette|banane|petersilie|schnittlauch|frühlingszwiebel|potato|onion|garlic|broccoli|carrot|tomato|mushroom|lemon|celery|sellerie|spinat|spinach|ingwer|ginger|avocado|kohl|cabbage/.test(n))return 'Obst & Gemüse';
 return 'Sonstiges';
}
function shoppingData(state,w,includeCarry=false){
 const blocks=(state.weeks[w]||[]).slice().sort((a,b)=>a.start.localeCompare(b.start)),carry=carries(state,w);
 const entries=includeCarry?[...carry,...blocks]:blocks,rows=new Map(),missing=[],meals=[];
 for(const b of entries){
  const dish=findDish(state,b.id);if(!dish)continue;
  meals.push({name:dish.name,start:b.start,carry:b.start<w});
  const ingredients=dish.ingredients||[];
  if(!ingredients.length){missing.push({name:dish.name,start:b.start});continue}
  for(const item of ingredients){
   if(!ingredientValid(item))continue;
   const name=shopName(item.name),u=shopUnit(item.unit,item.amount),k=JSON.stringify([name.toLowerCase(),u.key,item.amount===null]);
   let row=rows.get(k);
   if(!row){row={name,unit:u.unit,amount:u.amount,category:shopCategory(name),sources:[]};rows.set(k,row)}
   else if(u.amount!==null)row.amount+=u.amount;
   if(!row.sources.includes(dish.name))row.sources.push(dish.name);
  }
 }
 return {items:[...rows.values()].sort((a,b)=>shopCategories.indexOf(a.category)-shopCategories.indexOf(b.category)||a.name.localeCompare(b.name,'de')),missing,meals,carry:carry.map(b=>findDish(state,b.id)?.name||'Unbekannt')};
}
function shopLine(row){
 let amount=row.amount,unit=row.unit;
 if(amount!==null){if(unit==='g'&&amount>=1000){amount/=1000;unit='kg'}else if(unit==='ml'&&amount>=1000){amount/=1000;unit='l'}}
 return [amount===null?'':new Intl.NumberFormat('de-DE',{maximumFractionDigits:6,useGrouping:false}).format(amount),unit,row.name].filter(Boolean).join(' ');
}
function shoppingText(rows,grouped=false,extras=''){
 const included=rows.filter(r=>r.included!==false&&r.line.trim());
 const lines=grouped?shopCategories.flatMap(c=>{const items=included.filter(r=>r.category===c);return items.length?[c,...items.map(r=>r.line.trim()),'']:[]}):included.map(r=>r.line.trim());
 const extraLines=extras.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(extraLines.length){if(grouped)lines.push('Sonstige Einkäufe');lines.push(...extraLines)}
 return lines.join('\n').trim();
}
function shoppingForm(){
 const selectedWeek=week, snapshot=JSON.parse(JSON.stringify(s));
 let rows=[],data,includeCarry=false;
 openModal('<div class="flex between"><h2>Einkaufsliste exportieren</h2><button data-action="close" aria-label="Schließen">×</button></div><p class="muted tiny">Für '+esc(fmt(selectedWeek))+' – '+esc(fmt(dateAdd(selectedWeek,6)))+'. Nur für diesen Export: Änderungen werden nicht gespeichert.</p><div id="shop-meals"></div><label class="flex tiny"><input type="checkbox" id="shop-carry"> Auch Reste aus der Vorwoche berücksichtigen</label><div id="shop-warnings"></div><div class="flex between" style="margin-top:12px"><strong>Zutaten zum Einkaufen</strong><div class="flex"><button type="button" class="small" id="shop-all">Alle</button><button type="button" class="small" id="shop-none">Keine</button></div></div><p class="tiny muted">Abwählen, was ihr schon zu Hause habt. Text und Mengen kannst du direkt ändern. Bereiche sind automatische Vorschläge.</p><div id="shop-rows" class="shop-scroll"></div><label for="shop-extra">Weitere Einkäufe (optional, eine Zeile pro Artikel)</label><textarea id="shop-extra" rows="3" class="ingredient-paste" placeholder="Milch&#10;Toilettenpapier"></textarea><label class="flex tiny"><input type="checkbox" id="shop-group"> Bereichsüberschriften mitkopieren</label><p class="tiny muted">Für Apple Notizen am besten ohne Überschriften kopieren und die eingefügten Zeilen in eine Checkliste umwandeln.</p><label for="shop-output">Textvorschau</label><textarea id="shop-output" rows="7" class="ingredient-paste" readonly aria-label="Kopierfertige Einkaufsliste"></textarea><div class="flex" style="margin-top:10px"><button type="button" class="primary" id="shop-copy">Einkaufsliste kopieren</button><button type="button" id="shop-share" hidden>Teilen …</button><button type="button" id="shop-download">Als Textdatei</button></div><p id="shop-status" class="tiny muted" role="status"></p>');
 const $m=id=>document.getElementById(id);
 function refresh(){
  const output=shoppingText(rows,$m('shop-group').checked,$m('shop-extra').value);
  $m('shop-output').value=output;
  const n=rows.filter(r=>r.included&&r.line.trim()).length+$m('shop-extra').value.split(/\r?\n/).filter(x=>x.trim()).length;
  $m('shop-status').textContent=n+' Artikel zum Export';
  for(const id of ['shop-copy','shop-share','shop-download'])$m(id).disabled=!output;
 }
 function draw(){
  $m('shop-meals').innerHTML='<p class="tiny"><strong>'+data.meals.length+' Kochblöcke:</strong> '+esc(data.meals.map(m=>m.name+(m.carry?' (Reste)':'')).join(' · ')||'Keine geplant')+'</p>';
  $m('shop-carry').parentElement.hidden=!data.carry.length;
  $m('shop-warnings').innerHTML=(data.missing.length?'<div class="notice"><strong>Liste unvollständig:</strong> Keine Zutaten hinterlegt für '+esc(data.missing.map(m=>m.name).join(', '))+'. Ergänze sie bei den Gerichten oder unten manuell.</div>':'')+(!data.meals.length?'<p class="tiny muted">In dieser Woche sind keine neuen Kochblöcke geplant.</p>':'');
  const root=$m('shop-rows');root.replaceChildren();
  for(const category of shopCategories){
   const items=rows.filter(r=>r.category===category);if(!items.length)continue;
   const heading=document.createElement('h3');heading.textContent=category;root.append(heading);
   for(const r of items){
    const row=document.createElement('div');row.className='shop-row';row.innerHTML='<input type="checkbox" aria-label="Artikel einschließen"><div><input class="shop-line" aria-label="Artikel und Menge bearbeiten"><div class="tiny muted shop-source"></div></div>';
    const check=row.querySelector('input[type=checkbox]'),input=row.querySelector('.shop-line');check.checked=r.included;input.value=r.line;row.querySelector('.shop-source').textContent=r.sources.join(' · ');row.classList.toggle('shop-off',!r.included);
    check.onchange=()=>{r.included=check.checked;row.classList.toggle('shop-off',!r.included);refresh()};input.oninput=()=>{r.line=input.value;refresh()};root.append(row);
   }
  }
  refresh();
 }
 function rebuild(){data=shoppingData(snapshot,selectedWeek,includeCarry);rows=data.items.map(r=>({...r,included:true,line:shopLine(r)}));draw()}
 $m('shop-carry').onchange=e=>{if(!confirm('Liste neu zusammenstellen? Bisherige Änderungen an den Zutatenzeilen werden zurückgesetzt.')){e.target.checked=includeCarry;return}includeCarry=e.target.checked;rebuild()};
 for(const [id,value] of [['shop-all',true],['shop-none',false]])$m(id).onclick=()=>{rows.forEach(r=>r.included=value);draw()};
 $m('shop-group').onchange=refresh;$m('shop-extra').oninput=refresh;
 $m('shop-copy').onclick=async()=>{const out=$m('shop-output');try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(out.value);$m('shop-status').textContent='Kopiert! Jetzt in Apple Notizen einfügen.'}catch{out.focus();out.select();try{if(document.execCommand('copy')){$m('shop-status').textContent='Kopiert! Jetzt in Apple Notizen einfügen.';return}}catch{}$m('shop-status').textContent='Bitte markierten Text manuell kopieren.'}};
 const share=$m('shop-share');share.hidden=typeof navigator.share!=='function';share.onclick=async()=>{try{await navigator.share({text:$m('shop-output').value})}catch(e){if(e.name!=='AbortError')$m('shop-status').textContent='Teilen nicht möglich. Bitte kopieren.'}};
 $m('shop-download').onclick=()=>{const url=URL.createObjectURL(new Blob([$m('shop-output').value],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='einkaufsliste-'+selectedWeek+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 rebuild();
}

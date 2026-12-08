'use strict';
const measurementTypes={garage:'Гаражні ворота',industrial:'Промислові ворота',fenceGate:'Ворота огородження',wicket:'Хвіртка',door:'Двері',section:'Секція'};
const unitCategory=t=>['section','fenceGate','wicket'].includes(t)?'fence':t;
const unitType=()=>state.tab==='fence'?({section:'section',gate:'fenceGate',wicket:'wicket'}[state.sub]):state.tab;
const copy=value=>JSON.parse(JSON.stringify(value));
function blankMeasurementData(type){return type==='garage'||type==='industrial'?gate():type==='fenceGate'?{...panel(),type:'swing',automatic:false,side:'left'}:type==='wicket'?{...panel(),automatic:false}:type==='door'?{...panel(),model:'',direction:''}:panel()}
function initMeasurements(){
 ensure();ensureDetails();
 if(!state.measurements){state.measurements={};state.activeMeasurements={};state.fenceDetails=copy(state.details.fence);for(const type of Object.keys(measurementTypes).filter(t=>t!=='section')){const id=`legacy-${type}-1`;state.measurements[type]=[{id,name:'',data:state[type],details:copy(state.details[unitCategory(type)]||{}),included:false}];state.activeMeasurements[type]=id}state.measurementSchema=2}
 state.activeMeasurements??={};state.fenceDetails??={};
 for(const [i,s] of state.sections.entries()){s.measurementId??=`legacy-section-${i+1}`;s.measurementName??='';s.details??={}}
 for(const type of Object.keys(state.measurements)){const records=state.measurements[type];if(!records.some(r=>r.id===state.activeMeasurements[type]))state.activeMeasurements[type]=records[0].id;const record=records.find(r=>r.id===state.activeMeasurements[type]);state[type]=record.data;if(unitCategory(type)!=='fence')state.details[type]=record.details}
 if(!state.sections.some(s=>s.measurementId===state.activeMeasurements.section))state.activeMeasurements.section=state.sections[0].measurementId;
 const type=unitType();state.details.fence=type==='fenceGate'||type==='wicket'?state.measurements[type].find(r=>r.id===state.activeMeasurements[type]).details:state.fenceDetails;
}
function measurementList(type){if(type==='section')return state.sections.map((data,i)=>({id:data.measurementId,name:data.measurementName,data,details:state.fenceDetails,included:!!data.measurementIncluded,type,index:i}));return (state.measurements[type]||[]).map((r,i)=>({...r,type,index:i}))}
function allMeasurements(){return Object.keys(measurementTypes).flatMap(measurementList)}
function currentMeasurement(){const type=unitType();return measurementList(type).find(r=>r.id===state.activeMeasurements[type])||measurementList(type)[0]}
function measurementTitle(r){return `${measurementTypes[r.type]} ${r.index+1}${r.name?.trim()?' — '+r.name.trim():''}`}
function measurementHasData(r){return hasData(r.data)||r.data.model||r.data.direction||Object.values(r.details||{}).some(Boolean)||Object.values(r.data.details||{}).some(Boolean)||photos.some(p=>p.measurementId===r.id)||(r.type==='section'&&state.sketch.length)}
function includedMeasurements(){initMeasurements();return allMeasurements().filter(measurementHasData)}
function renameMeasurement(value){const r=currentMeasurement();if(r.type==='section')r.data.measurementName=value;else state.measurements[r.type].find(x=>x.id===r.id).name=value;save();renderPhotos()}
function addMeasurement(type=unitType()){
 if(photoBusy||!photoReady)return;
 state.tab=unitCategory(type);if(type==='section')state.sub='section';else if(type==='fenceGate')state.sub='gate';else if(type==='wicket')state.sub='wicket';
 const id=crypto.randomUUID();if(type==='section')state.sections.push({...panel(),measurementId:id,measurementName:'',measurementIncluded:true,details:{}});else state.measurements[type].push({id,name:'',data:blankMeasurementData(type),details:{},included:true});
 state.activeMeasurements[type]=id;render();save();document.querySelector('[data-measurement-name]')?.focus();
}
function renderMeasurementNav(){const type=unitType(),records=measurementList(type),active=currentMeasurement();const box=document.createElement('section');box.className='measurement-nav';box.innerHTML=`<p class="measurement-count">${measurementTypes[type]} · замірів: ${records.length}</p><div class="grid"><label>Поточний замір<select data-measurement-select>${records.map(r=>`<option value="${esc(r.id)}" ${r.id===active.id?'selected':''}>${esc(measurementTitle(r))}</option>`).join('')}</select></label><label>Назва / розташування<input data-measurement-name maxlength="120" placeholder="Наприклад: в’їзд зі сторони вулиці" value="${esc(active.name||'')}"></label></div>`;$('#form').prepend(box);box.querySelector('select').onchange=e=>{state.activeMeasurements[type]=e.target.value;render();save()};box.querySelector('input').oninput=e=>renameMeasurement(e.target.value);
 document.querySelectorAll('.measurement-add-panel').forEach(el=>el.remove());const add=document.createElement('section');add.className='measurement-add-panel';add.innerHTML=`<label>Що потрібно заміряти додатково?<select id="add-measurement-type">${[['garage','Гаражні ворота'],['industrial','Промислові ворота'],['section','Секція огородження'],['fenceGate','Ворота огородження'],['wicket','Хвіртка'],['door','Двері']].map(([v,t])=>`<option value="${v}" ${v===type?'selected':''}>${t}</option>`).join('')}</select></label><button type="button" class="primary measurement-add" id="add-another-measurement" ${photoBusy||!photoReady?'disabled':''}>＋ Додати ще один прорахунок / проріз</button>`;$('#photos').after(add);add.querySelector('button').onclick=()=>addMeasurement(add.querySelector('select').value);
 if(type==='section')document.querySelectorAll('.sectiontop').forEach((el,i)=>{const r=records[i];const photo=document.createElement('button');photo.type='button';photo.className='section-photo';photo.textContent=`Фото · ${photos.filter(p=>p.measurementId===r.id).length}`;photo.onclick=()=>{state.activeMeasurements.section=r.id;render();save();$('#photos').scrollIntoView({behavior:'smooth',block:'start'})};el.append(photo);const b=document.createElement('button');b.type='button';b.className='section-photo';b.textContent='＋ Додати замір';b.disabled=photoBusy||!photoReady;b.onclick=()=>addMeasurement('section');el.append(b)})
}
const renderBeforeMeasurements=render;render=()=>{initMeasurements();renderBeforeMeasurements();renderMeasurementNav()};
// Existing section add/duplicate/remove controls retain their behaviour, with distinct IDs.
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||unitType()!=='section')return;if(b.id==='add'){const s=state.sections.at(-1);s.measurementId=crypto.randomUUID();s.measurementIncluded=true;state.activeMeasurements.section=s.measurementId;render();save()}});
const saveBeforeMeasurements=save;save=()=>{initMeasurements();saveBeforeMeasurements()};
function photoMeasurement(p){return allMeasurements().find(r=>r.id===p.measurementId)}
function photoTitle(p){const r=photoMeasurement(p);return `${r?measurementTitle(r):'Нерозподілене фото'} · ${p.caption?.trim()||p.name}`}
renderPhotos=()=>{if(!state.measurements)return;const r=currentMeasurement(),own=photos.filter(p=>p.measurementId===r.id);$('#photos').innerHTML=`<h3>Фото · ${esc(measurementTitle(r))}</h3><div class="photo-actions"><label>Зняти фото<input type="file" accept="image/*" capture="environment" data-photo></label><label>Із галереї<input type="file" accept="image/*" multiple data-photo></label></div><p class="status">Фото закріплюється за цим заміром. До 40 фото на замір; стискання до 1600 px.</p><div class="photo-grid">${own.map(p=>`<figure><img src="${p.url}" alt="${esc(p.caption||'Фото заміру')}"><figcaption>${esc(p.name)}</figcaption><label>Підпис фото<input data-photo-caption="${esc(p.id)}" maxlength="200" placeholder="Наприклад: перемичка зсередини" value="${esc(p.caption||'')}"></label><label>Належить заміру<select data-photo-owner="${esc(p.id)}">${allMeasurements().map(m=>`<option value="${esc(m.id)}" ${m.id===p.measurementId?'selected':''}>${esc(measurementTitle(m))}</option>`).join('')}</select></label><button class="delete" data-photo-remove="${esc(p.id)}">Видалити</button></figure>`).join('')}</div>`;document.querySelectorAll('[data-photo]').forEach(i=>i.disabled=photoBusy||!photoReady);const orphan=photos.filter(p=>!photoMeasurement(p));if(orphan.length){const box=document.createElement('div');box.innerHTML=`<p class="status">Фото видалених замірів: ${orphan.length}. Оберіть замір для збережених фото.</p>${orphan.map(p=>`<label>${esc(p.name)}<select data-photo-owner="${esc(p.id)}"><option value="">Оберіть замір</option>${allMeasurements().map(m=>`<option value="${esc(m.id)}">${esc(measurementTitle(m))}</option>`).join('')}</select></label>`).join('')}`;$('#photos').append(box)}};
document.addEventListener('input',e=>{const id=e.target.dataset.photoCaption;if(!id)return;const p=photos.find(p=>p.id===id);if(p){p.caption=e.target.value;invalidate();const {url,...stored}=p;dbOp('readwrite',s=>s.put(stored)).catch(()=>{photoStorageOK=false;$('#status').textContent='Підпис фото не збережено на пристрої. Завантажте ZIP.'})}});
document.addEventListener('change',async e=>{const id=e.target.dataset.photoCaption||e.target.dataset.photoOwner;if(!id)return;const p=photos.find(p=>p.id===id);if(!p)return;if(e.target.dataset.photoOwner){const r=allMeasurements().find(r=>r.id===e.target.value);if(!r)return;p.measurementId=r.id;p.category=unitCategory(r.type);invalidate()}const {url,...stored}=p;try{await dbOp('readwrite',s=>s.put(stored))}catch{photoStorageOK=false;$('#status').textContent='Не вдалося зберегти підпис / прив’язку фото. Завантажте ZIP перед закриттям.'}if(e.target.dataset.photoOwner)renderPhotos()});
async function migrateMeasurementPhotos(){initMeasurements();let migratedFence=false;for(const p of photos){if(p.measurementId)continue;const type=p.category==='fence'?'section':p.category;const r=measurementList(type)[0];if(!r)continue;p.measurementId=r.id;p.caption??='';migratedFence||=p.category==='fence';const {url,...stored}=p;try{await dbOp('readwrite',s=>s.put(stored))}catch{photoStorageOK=false}}if(migratedFence)$('#status').textContent='Старі фото огородження прикріплено до першої секції. За потреби змініть замір у меню під фото.'}
function snapshotForMeasurement(r){const s=fresh();s.tab=unitCategory(r.type);s.object=state.object;s.geo=state.geo?copy(state.geo):null;s.meta=copy(state.meta);s.door=blankMeasurementData('door');s.sketch=[];s.sections=[];s.details=Object.fromEntries(Object.keys(detailSchema).map(k=>[k,{}]));s.details.common=copy(state.details.common);s.details[unitCategory(r.type)]=copy(r.details||{});if(r.type==='section'){s.sections=[copy(r.data)];s.sketch=copy(state.sketch)}else s[r.type]=copy(r.data);return s}
function unitReportGroups(s,title){const out=[];for(const [name,d] of [['Гаражні ворота',s.garage],['Промислові ворота',s.industrial],['Двері',s.door],...s.sections.map((d,i)=>[`Секція ${i+1}`,d]),['Ворота огородження',s.fenceGate],['Хвіртка',s.wicket]])if(hasData(d)||d.model||d.direction)out.push([title+' · '+name,Object.fromEntries(Object.entries(d).filter(([k])=>!['details','measurementId','measurementName','measurementIncluded'].includes(k)))]);for(const [key,fields] of Object.entries(detailSchema)){const d=s.details[key]||{},rows=Object.fromEntries(fields.filter(f=>d[f.id]).map(f=>[f.label,d[f.id]]));if(Object.keys(rows).length)out.push([title+' · '+(key==='common'?'реквізити':'деталі'),rows])}for(const data of s.sections){const rows=Object.fromEntries(sectionDetails.filter(([id])=>data.details?.[id]).map(([id,l])=>[l,data.details[id]]));if(Object.keys(rows).length)out.push([title+' · деталі секції',rows])}if(!out.length)out.push([title,{'Стан':'Заміри ще не заповнені'}]);return out}
const safePath=value=>String(value).normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g,'_').replace(/\.{2,}/g,'_').trim().replace(/[. ]+$/g,'').slice(0,80)||'без-підпису';
function exportManifest(){const records=includedMeasurements();if(!records.length)throw new Error('Додайте хоча б один замір перед підготовкою результату.');if(photos.some(p=>!photoMeasurement(p)))throw new Error('Прив’яжіть фото видалених замірів до нового заміру перед експортом.');return {schemaVersion:2,object:state.object,geo:state.geo?copy(state.geo):null,meta:copy(state.meta),commonDetails:copy(state.details.common),units:'mm',exportedAt:new Date().toISOString(),siteSketch:copy(state.sketch),measurements:records.map((r,i)=>{const title=measurementTitle(r),folder=`фото/${String(i+1).padStart(2,'0')}_${safePath(title)}_${safePath(r.id)}`;return {id:r.id,type:r.type,category:unitCategory(r.type),number:r.index+1,name:r.name||'',title,data:Object.fromEntries(Object.entries(copy(r.data)).filter(([k])=>!['measurementId','measurementName','measurementIncluded'].includes(k))),details:copy(r.details||{}),photos:photos.filter(p=>p.measurementId===r.id).map((p,j)=>({id:p.id,measurementId:r.id,caption:p.caption||'',originalName:p.name,mimeType:'image/jpeg',path:`${folder}/${String(j+1).padStart(2,'0')}_${safePath(p.caption||p.name.replace(/\.[^.]+$/,''))}_${safePath(p.id)}.jpg`}))}})}}
reportGroups=()=>includedMeasurements().flatMap(r=>unitReportGroups(snapshotForMeasurement(r),measurementTitle(r)));
reportBody=photoData=>{const records=includedMeasurements();return `<h1>Замірник Lite — об’єкт</h1><p><b>Об’єкт:</b> ${esc(state.object)}<br>${geoOK(state.geo)?`<b>Геомітка:</b> <a href="${esc(mapUrl(state.geo))}">${state.geo.lat}, ${state.geo.lng}</a><br>`:''}<b>Замовник:</b> ${esc(state.meta.client)}<br><b>Телефон:</b> ${esc(state.meta.phone)}<br><b>Заміри провів:</b> ${esc(state.meta.manager)}</p><p>Розміри в мм. Замірів: ${records.length}.</p>${records.map(r=>`<section><h2>${esc(measurementTitle(r))}</h2><p>ID: ${esc(r.id)}</p>${unitReportGroups(snapshotForMeasurement(r),'').map(([title,data])=>`<h3>${esc(title.replace(/^ · /,''))}</h3><table>${Object.entries(data).filter(([k])=>k!=='side'||data.type==='sliding').map(([k,v])=>`<tr><td>${esc(({...labels,direction:'Відкривання',model:'Модель'})[k]||k)}</td><td>${esc(format(k,v))}</td></tr>`).join('')}</table>`).join('')}${photoData.filter(p=>p.measurementId===r.id).map(p=>`<figure><img src="${p.data}" alt="${esc(p.caption||'Фото заміру')}"><figcaption>${esc(photoTitle(p))}</figcaption></figure>`).join('')}</section>`).join('')}${state.sketch.length?'<h2>Схема огородження · без масштабу</h2>'+sketchSVG():''}`};
$('#export').onclick=()=>{if(!photoReady){$('#status').textContent='Зачекайте, завантажуємо збережені фото.';return}try{download(new Blob([JSON.stringify(exportManifest(),null,2)],{type:'application/json'}),'zamiry-'+new Date().toISOString().slice(0,10)+'.json')}catch(e){$('#status').textContent=e.message}};
async function createFenceGroupPDF(records,ownPhotos){
 const doc=await PDFLib.PDFDocument.create(),page=doc.addPage([841.89,595.28]),height=page.getHeight();
 const rows=[];
 for(const r of records){
  const d=r.data||{},type=r.type;
  if(type==='section')rows.push({kind:measurementTitle(r),width:d.width,height:d.height,color:d.color,extra:[d.details?.segment,d.details?.length?d.details.length+' мм':'',d.details?.series,d.details?.material,d.details?.base?'Підмуровка '+d.details.base+' мм':''].filter(Boolean).join(' · '),note:d.note||''});
  else if(type==='fenceGate')rows.push({kind:'Ворота огородження '+(r.index+1),width:d.width,height:d.height,color:d.color,extra:[format('type',d.type),d.type==='sliding'?format('side',d.side):'',d.automatic?'Автоматика':''].filter(Boolean).join(' · '),note:d.note||''});
  else if(type==='wicket')rows.push({kind:'Хвіртка '+(r.index+1),width:d.width,height:d.height,color:d.color,extra:d.automatic?'Автоматика':'',note:d.note||''});
 }
 const line=(x1,y1,x2,y2,w=.45)=>page.drawLine({start:{x:x1,y:height-y1},end:{x:x2,y:height-y2},thickness:w,color:PDFLib.rgb(.68,.72,.67)});
 await pdfText(doc,page,'БЛАНК ЗАМІРІВ — ОГОРОДЖЕННЯ',30,20,500,16);
 await pdfText(doc,page,'Об’єкт: '+(state.object||'—'),30,47,360,9);
 await pdfText(doc,page,'Замовник: '+(state.meta.client||'—')+'   Телефон: '+(state.meta.phone||'—'),30,64,500,8);
 await pdfText(doc,page,'Заміри провів: '+(state.meta.manager||'—')+'   Дата: '+new Date().toLocaleDateString('uk-UA'),30,80,500,8);
 const x=[30,154,218,282,340,442,535],top=108;
 const available=360,rowH=Math.max(8,Math.min(18,available/(rows.length+1)));
 const bottom=top+rowH*(rows.length+1);
 for(const xx of x)line(xx,top,xx,bottom);
 line(x[0],top,x[x.length-1],top,1);
 line(x[0],top+rowH,x[x.length-1],top+rowH,1);
 const heads=['Елемент','Ширина','Висота','Колір','Тип / параметри','Примітка'];
 for(let i=0;i<heads.length;i++)await pdfText(doc,page,heads[i],x[i]+3,top+3,x[i+1]-x[i]-6,Math.min(8,rowH*.55));
 rows.forEach((r,i)=>{const y=top+rowH*(i+1);line(x[0],y+rowH,x[x.length-1],y+rowH,.35)});
 for(let i=0;i<rows.length;i++){
  const r=rows[i],y=top+rowH*(i+1)+2,size=Math.max(5.2,Math.min(8,rowH*.48));
  for(const [j,v] of [[0,r.kind],[1,r.width],[2,r.height],[3,r.color],[4,r.extra],[5,r.note]])await pdfText(doc,page,v||'—',x[j]+3,y,x[j+1]-x[j]-6,size);
 }
 await pdfText(doc,page,'Схема розміщення (умовна, без масштабу)',555,108,255,9);
 if(state.sketch.length){
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sketchSVG(state.sketch));await img.decode();
  const c=document.createElement('canvas');c.width=1200;c.height=800;c.getContext('2d').drawImage(img,0,0,1200,800);
  const image=await doc.embedPng(c.toDataURL('image/png'));page.drawImage(image,{x:555,y:height-132-180,width:255,height:170});
 }else{
  await pdfText(doc,page,'Схему не додано',555,132,250,8);
 }
 const fenceDetails={...state.fenceDetails};for(const r of records)Object.assign(fenceDetails,r.details||{});
 const detailRows=[...Object.entries(state.details.common||{}).map(([k,v])=>{const f=detailSchema.common.find(x=>x.id===k);return [f?.label||k,v]}),...Object.entries(fenceDetails).map(([k,v])=>{const f=detailSchema.fence.find(x=>x.id===k);return [f?.label||k,v]})];
 const detailText=detailRows.filter(([,v])=>v!==''&&v!==null&&v!==undefined).map(([k,v])=>k+': '+format(k,v)).join('   ·   ');
 await pdfText(doc,page,'Додаткові параметри: '+(detailText||'—'),30,top+available+22,780,7);
 const sectionText=records.filter(r=>r.type==='section').map((r,i)=>{const vals=sectionDetails.filter(([id])=>r.data.details?.[id]).map(([id,label])=>label+': '+r.data.details[id]);return vals.length?'Секція '+(i+1)+': '+vals.join(', '):''}).filter(Boolean).join('   |   ');
 if(sectionText)await pdfText(doc,page,sectionText,30,top+available+38,780,6.5);
 if(state.geo&&geoOK(state.geo))await pdfText(doc,page,'GPS: '+state.geo.lat+', '+state.geo.lng,555,80,250,7);
 for(const photo of ownPhotos){
  const p=doc.addPage([595.28,841.89]);await pdfText(doc,p,'Огородження · '+(photo.caption||photo.name),35,25,525,11);
  const img=await doc.embedJpg(await photo.blob.arrayBuffer()),scale=Math.min(525/img.width,730/img.height);
  p.drawImage(img,{x:(595.28-img.width*scale)/2,y:40,width:img.width*scale,height:img.height*scale});
 }
 return doc.save();
}
async function createCategoryPDF(key,records){
 const merged=await PDFLib.PDFDocument.create();
 for(const r of records){
  const own=photos.filter(p=>p.measurementId===r.id),bytes=await createUnitPDF(snapshotForMeasurement(r),own,measurementTitle(r));
  const source=await PDFLib.PDFDocument.load(bytes);
  for(const p of await merged.copyPages(source,source.getPageIndices()))merged.addPage(p);
 }
 return merged.save();
}
$('#prepare').onclick=async()=>{
 if(photoBusy||!photoReady)return;
 const main=$('main');$('#prepare').disabled=true;main.inert=true;main.setAttribute('aria-busy','true');$('#status').textContent='Готуємо заміри та окремі PDF за групами…';const revisionAtStart=revision;
 try{
  const manifest=exportManifest(),records=includedMeasurements(),zip=new JSZip(),merged=await PDFLib.PDFDocument.create(),groupNames={garage:'гаражні-ворота',industrial:'промислові-ворота',fence:'огородження',door:'двері'},groupFiles=[];
  const keys=['garage','industrial','fence','door'].filter(k=>records.some(r=>unitCategory(r.type)===k));
  for(const key of keys){
   const groupRecords=records.filter(r=>unitCategory(r.type)===key);
   const bytes=key==='fence'?await createFenceGroupPDF(groupRecords,photos.filter(p=>groupRecords.some(r=>r.id===p.measurementId))):await createCategoryPDF(key,groupRecords);
   zip.file('бланки/'+groupNames[key]+'.pdf',bytes);groupFiles.push({key,bytes});
   const source=await PDFLib.PDFDocument.load(bytes);for(const p of await merged.copyPages(source,source.getPageIndices()))merged.addPage(p);
  }
  if(!groupFiles.length)throw new Error('Немає заповнених груп для експорту.');
  const pdf=await merged.save(),report=await makeReport();
  zip.file('бланк_замірів.html',report);zip.file('заповнені_бланки.pdf',pdf);zip.file('дані.json',JSON.stringify(manifest,null,2));
  for(const r of manifest.measurements)for(const p of r.photos)zip.file(p.path,photos.find(x=>x.id===p.id).blob);
  const blob=await zip.generateAsync({type:'blob'});
  if(revision!==revisionAtStart)throw new Error('Дані змінилися під час підготовки. Спробуйте ще раз.');
  prepared={zip:blob,pdf:new Blob([pdf],{type:'application/pdf'}),groups:groupFiles.map(({key,bytes})=>({key,blob:new Blob([bytes],{type:'application/pdf'}),name:groupNames[key]})),name:'zamirnyk-'+new Date().toISOString().slice(0,10)};
  $('#group-downloads').innerHTML=prepared.groups.map(g=>`<button type="button" class="secondary" data-group-download="${g.key}">PDF · ${g.name}</button>`).join('');
  $('#delivery').hidden=false;$('#status').textContent='✓ Готово: '+keys.map(k=>groupNames[k]).join(', ')+'. Порожні групи пропущено; кожна група має окремий PDF.';
 }catch(e){$('#status').textContent='Помилка підготовки: '+e.message}
 finally{main.inert=false;main.removeAttribute('aria-busy');$('#prepare').disabled=false}
};
initMeasurements();render();save();loadMeasurementPhotos();

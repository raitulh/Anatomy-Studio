import {organs} from './data.js';
import {makeView} from './viewer.js';
const $=(s)=>document.querySelector(s);
const mainsel=$('#organs'), stage=$('#stage'), profile=$('#profile'), parts=$('#parts'), dialog=$('#dialog'), body=$('#dialogbody');
const paths={
heart:'M46 17C36 5 17 10 13 25c-5 16 6 27 15 37l20 20 22-23c13-13 20-28 10-41-9-11-24-11-34-1Z',
brain:'M47 77c-12 8-24 1-26-7-13 1-18-10-14-19-7-9-3-24 8-28 2-10 15-16 24-10 9-7 22-4 27 4 10-1 18 7 17 16 10 5 13 18 6 25 4 9-2 19-13 19-5 10-20 11-29 0Z',
lungs:'M42 26C34 14 27 22 20 34 10 49 3 69 9 78c5 8 24 5 31-2 5-5 4-14 4-19V37l6-7 6 7v20c0 5-1 14 4 19 7 7 26 10 31 2 6-9-1-29-11-44-7-12-14-20-22-8l-5-4V10h-6v12Z',
liver:'M12 29c10-12 28-16 42-10 16 6 26 2 36 0-2 14-14 17-21 30-6 12-13 17-27 21-12 3-22 13-29 6-9-9-7-34-1-47Z',
kidneys:'M33 16C15 10 6 31 7 50c1 18 12 32 24 30 11-2 12-13 6-20-5-7-5-10 0-17 8-10 5-23-4-27ZM67 16c18-6 27 15 26 34-1 18-12 32-24 30-11-2-12-13-6-20 5-7 5-10 0-17-8-10-5-23 4-27Z',
eye:'M5 49c14-16 29-24 45-24s31 8 45 24C81 66 66 75 50 75S19 66 5 49Z M50 35a15 15 0 1 0 0 30 15 15 0 0 0 0-30Z',
intestine:'M30 78H19c-5 0-8-6-8-11V28c0-9 5-15 13-15h52c9 0 14 6 14 15v37c0 9-7 15-14 15H58v9H45V76c0-6 5-9 10-9h19V28H27v38h3Z',
pancreas:'M10 51c0-11 10-19 21-17 9 2 16 5 24 1 11-6 28-16 37-13 6 2-4 15-11 22-10 10-26 14-35 17s-16 10-25 7c-7-2-11-8-11-17Z',
skin:'M8 27c9-6 17 4 29 0s18-7 30-3 18 8 25 2v10c-13 5-20-3-32-2-14 1-19 7-33 4L8 37ZM8 45c13 1 22 6 34 2s19-8 31-3 17 4 19 3v13c-12 4-18-4-32-2-13 3-19 7-32 4L8 60ZM8 67l24 5c10 2 25-6 35-6 9 0 17 7 25 2v7H8Z'
};
const svg=o=>'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+paths[o.id]+'" fill="currentColor" fill-rule="evenodd"/><path d="M22 46q22 8 45-9" fill="none" stroke="#fff" opacity=".32" stroke-width="3" stroke-linecap="round"/></svg>';
const art=o=>'<img class="organ-art" src="./art/'+o.id+'.webp" alt="" width="270" height="270">';
const plaque={
heart:['The tireless pump','About the size of a fist','Coronary arteries','The chambers and valves keep blood moving in the right direction.'],
brain:['The universe within','About two clenched fists','Internal carotid and vertebral arteries','The cerebellum helps refine movement rather than initiating it.'],
lungs:['The breath of life','Occupy much of the chest','Pulmonary and bronchial arteries','The left lung has two lobes; the right usually has three.'],
liver:['The quiet alchemist','The largest solid internal organ','Hepatic artery and portal vein','Bile is made in the liver and can be stored in the gallbladder.'],
kidneys:['The master filters','Each roughly the length of a palm','Renal arteries','Most filtered water is returned to the blood by the kidney tubules.'],
eye:['A window made of light','Roughly 24 mm across in adults','Branches of the ophthalmic artery','The cornea is normally free of blood vessels.'],
intestine:['The inner garden','The colon is roughly 1.5 m long','Mesenteric arteries','Many microbes live in the large intestine.'],
pancreas:['The double-duty gland','An elongated gland behind the stomach','Branches of the celiac and superior mesenteric arteries','Different groups of cells make digestive enzymes and hormones.'],
skin:['The living barrier','Covers the whole external body','Vessels supply the dermis','The outer epidermis has no blood vessels of its own.']
};
const icon=name=>'<svg class="ui-icon" aria-hidden="true" focusable="false"><use href="/icons.svg#'+name+'"></use></svg>';
const toolsOrder=[['orbit','Rotate'],['zoom','Zoom'],['isolate','Isolate'],['section','Cross-section'],['layer','Layers'],['compare','Compare'],['reset','Reset']];
$('.bar').innerHTML=toolsOrder.map(([k,n])=>'<button type="button" data-act="'+k+'" '+(['orbit','zoom','section','layer','isolate'].includes(k)?'aria-pressed="false"':'')+' '+(k==='layer'?'title="Choose surface, structures or wireframe"':'')+'>'+icon(k)+'<span>'+n+'</span></button>').join('');
const organBtn=(o,attrs='')=>'<button class="organ" data-organ="'+o.id+'" '+attrs+'><span class="orgicon" style="--tone:'+o.color+'">'+art(o)+'</span><span><strong>'+o.name+'</strong><small>'+o.system+'</small></span><span class="organ-selected">'+icon("check")+'</span></button>';
const tools=[
 ['tissue','microscope','Microscopic view','See how cells support this organ'],
 ['compare','compare','Compare organs','Inspect two specimens side by side'],
 ['animate','play','Function animation','Step through an illustrated process'],
 ['clinical','medical','Clinical context','Connect structure and function'],
 ['systems','systems','Body systems','See where each specimen fits']
];
const flows={
 heart:['Body returns blood','Right heart','Lungs','Left heart','Blood out to body'],
 brain:['Sensory input','Neural processing','Motor or autonomic response'],
 lungs:['Air enters','Air reaches alveoli','Gases diffuse across thin walls'],
 liver:['Nutrient-rich blood arrives','Liver cells process nutrients','Modified substances leave'],
 kidneys:['Blood enters kidney','Glomeruli filter fluid','Tubules adjust filtrate','Urine drains'],
 eye:['Light enters cornea','Lens focuses light','Retina responds','Optic nerve signals'],
 intestine:['Contents enter colon','Water is absorbed','Stool moves to rectum'],
 pancreas:['Meal changes blood nutrients','Islets release hormones','Target tissues respond'],
 skin:['Heat rises','Sweat glands secrete','Sweat evaporates and removes heat']
};
const context={
 heart:['Coronary arteries supply the pump itself. Reduced blood flow can injure the muscle.','How the Heart Works','https://www.nhlbi.nih.gov/health/heart'],
 brain:['Different regions support different functions. Injury effects depend in part on where the injury occurs.','Brain Basics','https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain'],
 lungs:['Gas exchange depends on the large shared surface area between alveoli and capillaries.','How the Lungs Work','https://www.nhlbi.nih.gov/health/lungs'],
 liver:['Damage can affect multiple jobs at once, including bile production and nutrient processing.','Liver Diseases','https://medlineplus.gov/liverdiseases.html'],
 kidneys:['Filtering blood and adjusting the filtrate are distinct tasks. Both are needed to regulate fluid balance.','Your Kidneys & How They Work','https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work'],
 eye:['Vision depends on both optical focusing and a functional retina.','How the Eyes Work','https://www.nei.nih.gov/learn-about-eye-health/healthy-vision/how-eyes-work'],
 intestine:['Reduced water absorption or faster movement through the colon can lead to looser stool.','Your Digestive System & How It Works','https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works'],
 pancreas:['Hormone-producing and enzyme-producing tissues do different jobs in the same organ.','Your Digestive System & How It Works','https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works'],
 skin:['A damaged surface barrier makes it easier to lose water and lets more irritants reach deeper layers.','Skin Conditions','https://medlineplus.gov/skinconditions.html']
};
const bodyLinks={heart:['thorax','FMA7088'],brain:['head','FMA50801'],lungs:['thorax','FMA7310'],liver:['abdomen','FMA7197'],kidneys:['abdomen','FMA7205'],eye:['head','FMA54450'],intestine:['abdomen','FMA7200'],pancreas:['abdomen','FMA7198'],skin:['whole body','']};
const textured=new Set(['heart','brain','lungs']);
let visualMode='reference';
let active=organs[0], idx=-1, mini=[], timer=null, quiz=null, compareID='', notes=JSON.parse(localStorage.getItem('anatomy-notes-v1')||'{}'), viewed=JSON.parse(localStorage.getItem('anatomy-lessons-v1')||'{}');
const highlight=$('#hotspot-card');highlight.querySelector('button').onclick=()=>highlight.hidden=true;
let viewer=makeView($('#canvas'),{status:s=>$('#loadstatus').textContent=s,markers:$('#markers'),onPart:selectPart});
function selectPart(i){
 idx=i;const [name,detail]=active.parts[i];highlight.querySelector('strong').textContent=name;highlight.querySelector('span').textContent=detail;highlight.hidden=false;parts.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 $('#partinfo').textContent=active.parts[i][0]+': '+active.parts[i][1];viewer?.run('select',i);
}
function show(o,close=true){
 if(close&&dialog.open)dialog.close();active=o;idx=-1;history.replaceState(null,'','#specimen='+o.id);document.querySelector('[data-act=isolate]').setAttribute('aria-pressed','false');
 mainsel.innerHTML=organs.map(a=>organBtn(a,'aria-current="'+(a===o)+'"')).join('');
 $('#modeltitle').textContent=o.name;$('#specimen').textContent=o.id==='kidneys'?'Paired kidney reference':o.id==='eye'?'Left eye reference':'Human Reference Atlas';
 parts.innerHTML=o.parts.map(([name],i)=>'<button data-part="'+i+'" aria-pressed="false">'+(i+1)+'. '+name+'</button>').join('');
 $('#partinfo').textContent='Select a structure. Some pins are schematic study markers.';
 const [sub,size,blood,extra]=plaque[o.id];
 const rhythm={heart:'Works continuously as you rest and move',brain:'Coordinates signals even during sleep',lungs:'Exchange gases with every breath',liver:'Processes nutrients delivered from the gut',kidneys:'Continuously adjust fluid and salt balance',eye:'Adapts to changes in light',intestine:'Moves food and absorbs nutrients and water',pancreas:'Responds to meals with enzymes and hormones',skin:'Renews cells and helps control heat'}[o.id];
 const facts=[['ruler','Size',size],['activity','At work',rhythm],['pin','Location',o.loc],['drop','Blood supply',blood],['activity','Function',o.job]];
 profile.innerHTML='<div class="profile-head"><div><p class="eyebrow">'+icon("systems")+' '+o.system.toUpperCase()+'</p><h2>'+o.name+'</h2><p class="subtitle">'+sub+'</p></div><div class="art">'+art(o)+'</div></div><p class="profile-desc">'+o.desc+'</p><p class="factheading">KEY FACTS</p><dl>'+facts.map(([mark,label,value])=>'<dt>'+icon(mark)+label+'</dt><dd>'+value+'</dd>').join('')+'</dl><div class="callout">'+icon("medical")+'<div><strong>Medical importance</strong><p>'+o.note+'</p></div></div><div class="callout factextra">'+icon("bulb")+'<div><strong>Did you know?</strong><p>'+extra+'</p></div></div><button class="primary" data-tab="lesson">View lesson</button><div class="actions"><button class="with-icon" data-tab="animate">'+icon("play")+' Animate</button><button class="with-icon" data-tab="quiz">'+icon("quiz")+' Quiz</button><button class="with-icon" data-tab="notes">'+icon("note")+' Notes</button></div>';

 const [region,part]=bodyLinks[o.id];
 const href=new URL('/atlas/',location.origin);
 href.searchParams.set('region',region);if(part)href.searchParams.set('part',part);
 const bodyLink=document.createElement('a');bodyLink.className='atlas-link';bodyLink.href=href.href;
 bodyLink.textContent=part?'Locate in Full Body Atlas':'Open Full Body Atlas';profile.append(bodyLink);
 $('#learning').innerHTML=tools.map(([id,symbol,title,description])=>'<button class="card learncard" data-tab="'+id+'"><span class="learn-icon">'+icon(symbol)+'</span><b>'+title+'</b><small>'+description+'</small></button>').join('');
 $('#viewmode').hidden=!textured.has(o.id);setMode(textured.has(o.id)?'surface':'reference');
}
function setMode(mode){
 visualMode=mode;highlight.hidden=true;idx=-1;
 viewer?.run('clear-tools');
 for(const b of document.querySelectorAll('[data-act][aria-pressed],#orbit,#parts button'))b.setAttribute('aria-pressed','false');
 $('#slicecontrol').hidden=true;$('#slice').value=0;$('#zoomtools').hidden=true;
 $('#partinfo').textContent=mode==='surface'?'Surface mode: pins are study guides. Use Structures to inspect the reference anatomy.':'Select a structure. Some pins are schematic study markers.';
 $('#specimen').textContent=mode==='surface'?(active.id==='lungs'?'Innerscene · textured study model':'Mint · textured study model'):'Human Reference Atlas · anatomical reference';
 $('#viewmode [data-mode="surface"]').setAttribute('aria-pressed',String(mode==='surface'));
 $('#viewmode [data-mode="reference"]').setAttribute('aria-pressed',String(mode==='reference'));
 viewer?.load({...active,surface:mode==='surface'});
}
function clean(){mini.forEach(v=>v?.dispose());mini=[];if(timer){clearInterval(timer);timer=null;}viewer?.run('animate',false);}
function open(title,html){
 clean();$('#dialogtitle').textContent=title;body.innerHTML=html;
 if(!dialog.open)dialog.showModal();else dialog.scrollTop=0;
}
dialog.addEventListener('close',clean);
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
const lesson=(o)=>'<p class="eyebrow">'+o.system+'</p><p>'+o.desc+'</p><h3>Structures to know</h3><ul>'+o.parts.map(([k,v])=>'<li><b>'+k+':</b> '+v+'</li>').join('')+'</ul><h3>Remember</h3><p>'+o.note+'</p><button data-complete class="primary">'+(viewed[o.id]?icon('check')+' Completed':'Mark lesson complete')+'</button> <button data-tab="quiz">Start quiz</button>';
function compare(){
 const b=organs.find(o=>o.id===compareID&&o!==active)||organs.find(o=>o!==active);compareID=b.id;
 open('Compare specimens','<label class="comparecontrol">Compare with <select id="comparison">'+organs.filter(o=>o!==active).map(o=>'<option value="'+o.id+'" '+(b===o?'selected':'')+'>'+o.name+'</option>').join('')+'</select></label><div class="tiles">'+[active,b].map((o,i)=>'<article class="tile"><h3>'+o.name+'</h3><div class="ministage" id="compare'+i+'"></div><b>'+o.job+'</b><p>'+o.loc+'</p></article>').join('')+'</div>');
 [active,b].forEach((o,i)=>{const el=$('#compare'+i);const v=makeView(el,{mini:true,status:s=>{if(!el.querySelector('p'))el.append(document.createElement('p'));el.querySelector('p').textContent=s;}});mini.push(v);v?.load({...o,surface:textured.has(o.id)});});
 $('#comparison').onchange=e=>{compareID=e.target.value;compare();};
}
function question(){
 const a=active.parts[quiz.q];
 if(!a){open(active.name+' · Quiz results','<p role="status">You scored <b>'+quiz.score+' / '+active.parts.length+'</b>.</p><button class="primary" data-tab="quiz">Try again</button> <button data-tab="lesson">Review lesson</button>');return;}
 const choices=active.parts.map(x=>x[0]);choices.push(...choices.splice((quiz.q+1)%choices.length));
 open(active.name+' · Quiz','<p class="eyebrow">QUESTION '+(quiz.q+1)+' OF '+active.parts.length+'</p><p><b>Which structure matches this description?</b></p><p>'+a[1]+'</p><div class="answers">'+choices.map(k=>'<button data-answer="'+k+'">'+k+'</button>').join('')+'</div><p id="feedback" role="status"></p><button data-next hidden class="primary">Continue</button>');
}
function tissue(){
 const colors=[active.color,'#c183a7','#e7b6c9','#9f597c'];let dots='';
 for(let i=0;i<50;i++){const x=20+(i*61)%467,y=18+(i*37)%142,r=7+(i*13)%18;dots+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+(r*.64)+'" fill="'+colors[i%4]+'" opacity=".67"/><circle cx="'+x+'" cy="'+y+'" r="2.5" fill="#71355b"/>';}
 if(active.id==='heart')dots=Array.from({length:12},(_,i)=>{const y=23+(i*29)%136,x=12+(i*67)%290;return '<g transform="translate('+x+' '+y+') rotate(-13)"><rect rx="11" width="180" height="20" fill="'+colors[i%4]+'"/><path d="M19 1v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18m14-18v18" stroke="#fbe2eb" stroke-width="2" opacity=".6"/><ellipse cx="88" cy="10" rx="12" ry="4" fill="#6f355d"/></g>';}).join('');
 if(active.id==='lungs')dots='<path d="M23 98Q110 47 195 90T354 91T490 76M29 119Q110 66 195 110T354 112T486 96" stroke="#b64c75" stroke-width="7" fill="none"/>'+Array.from({length:14},(_,i)=>'<circle cx="'+(30+(i*73)%441)+'" cy="'+(31+(i*31)%118)+'" r="'+(14+(i*7)%15)+'" stroke="#ab6990" stroke-width="3" fill="#f7d8e6" fill-opacity=".68"/>').join('');
 if(active.id==='skin'||active.id==='eye')dots=Array.from({length:5},(_,i)=>'<path d="M0 '+(32*i+10)+' Q135 '+(32*i-3)+' 252 '+(32*i+12)+' T510 '+(32*i+12)+' L510 '+(32*i+32)+' Q380 '+(32*i+44)+' 248 '+(32*i+32)+' T0 '+(32*i+32)+'Z" fill="'+colors[i%4]+'"/>').join('');
 open(active.tissue,'<p>'+active.micro+'</p><svg class="tissuesvg" role="img" aria-label="Schematic tissue illustration, not a histology slide" viewBox="0 0 510 180">'+dots+'</svg><small>Concept illustration, not a microscopy image or a tissue-identification reference.</small>');
}
function animate(){
 const f=flows[active.id];
 open(active.name+' · Function animation','<p>'+active.desc+'</p><div class="flow-art" style="--tone:'+active.color+'">'+svg(active)+'<strong id="flow-label"></strong></div><div class="flow">'+f.map(s=>'<span>'+s+'</span>').join('')+'</div><p id="flowstate" aria-live="polite"></p><button class="primary" id="play">Pause</button> <button id="step">Next stage</button><p><small>Simplified sequence for study.</small></p>');
 const nodes=[...body.querySelectorAll('.flow span')];let i=-1;
 const advance=()=>{i=(i+1)%f.length;nodes.forEach((n,k)=>n.classList.toggle('active',i===k));$('#flowstate').textContent='Step '+(i+1)+' of '+f.length;const label=$('#flow-label');label.textContent=f[i];if(!matchMedia('(prefers-reduced-motion: reduce)').matches)label.animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],300);};
 const play=()=>timer=setInterval(advance,1200);advance();play();if(matchMedia('(prefers-reduced-motion: reduce)').matches){clearInterval(timer);timer=null;$('#play').textContent='Play';}
 $('#step').onclick=advance;$('#play').onclick=e=>{if(timer){clearInterval(timer);timer=null;e.target.textContent='Play';}else{play();e.target.textContent='Pause';}};
}
function tab(k){
 if(k==='explore'){if(dialog.open)dialog.close();stage.scrollIntoView({block:'nearest'});return;}
 if(k==='library'){open('Organ library','<p>Choose a 3D reference specimen.</p><div class="tiles">'+organs.map(o=>'<div class="tile">'+organBtn(o)+'<small>'+o.job+'</small></div>').join('')+'</div>');return;}
 if(k==='systems'){
  const groups={};for(const o of organs)for(const system of o.system.split(' / '))(groups[system] ||= []).push(o);
  open('Body systems','<p>Browse specimens by the systems they help make up.</p><div class="tiles">'+Object.entries(groups).map(([n,list])=>'<div class="tile"><b>'+n+'</b>'+list.map(o=>organBtn(o)).join('')+'</div>').join('')+'</div>');return;
 }
 if(k==='lessons'){open('Lessons','<p>'+Object.values(viewed).filter(Boolean).length+' of '+organs.length+' lessons completed on this browser.</p><div class="lessonlist">'+organs.map(o=>'<button data-lesson="'+o.id+'">'+(viewed[o.id]?icon('check')+' ':'')+o.name+' · '+o.job+'</button>').join('')+'</div>');return;}
 if(k==='lesson'){open(active.name+' · Lesson',lesson(active));return;}
 if(k==='notes'){
   open('Study notes · '+active.name,'<label for="notepad">Your notes for '+active.name+'</label><textarea id="notepad" class="notepad" placeholder="Write a question or a revision tip…"></textarea><p id="notes-status" role="status">Saved on this browser only.</p>');
   $('#notepad').value=notes[active.id]||'';$('#notepad').oninput=e=>{notes[active.id]=e.target.value;localStorage.setItem('anatomy-notes-v1',JSON.stringify(notes));$('#notes-status').textContent='Saved on this browser.';};return;
 }
 if(k==='compare'){compare();return;}
 if(k==='quiz'){quiz={q:0,score:0,locked:false};question();return;}
 if(k==='tissue'){tissue();return;}
 if(k==='animate'){animate();return;}
 if(k==='clinical'){const [s,t,url]=context[active.id];open(active.name+' · Clinical context','<p>'+s+'</p><p><a href="'+url+'" target="_blank" rel="noopener">'+t+' (NIH)</a></p><small>Educational material only. Not a diagnosis or treatment guide.</small>');return;}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.organ){show(organs.find(o=>o.id===d.organ));$('#results').hidden=true;$('#search').value='';if(innerWidth<630)stage.scrollIntoView({block:'nearest'});return;}
 if(d.lesson){show(organs.find(o=>o.id===d.lesson),false);tab('lesson');return;}
 if(d.part!==undefined){selectPart(+d.part);return;}
 if(d.tab){tab(d.tab);return;}
 if(d.mode){if(d.mode!==visualMode)setMode(d.mode);return;}
 if(d.act==='compare'){compare();return;}
 if(d.act==='layer'){open('View layers','<p>Choose how to inspect the current specimen.</p><div class="lessonlist">'+(textured.has(active.id)?'<button data-layer="surface">Textured surface</button>':'')+'<button data-layer="reference">Anatomical reference</button><button data-layer="wire">Toggle mesh wireframe</button></div>');return;}
 if(d.layer){dialog.close();if(d.layer==='wire'){const on=viewer?.run('wire');$('[data-act=layer]').setAttribute('aria-pressed',String(!!on));}else setMode(d.layer);return;}
 if(d.act==='orbit'){$('#orbit').click();return;}
 if(d.act==='zoom'){const z=$('#zoomtools');z.hidden=!z.hidden;b.setAttribute('aria-pressed',String(!z.hidden));return;}
 if(d.act){
  const act={layer:'wire'}[d.act]||d.act;
  if(act==='isolate'&&visualMode==='surface')setMode('reference');
  if(act==='isolate'&&idx<0)selectPart(0);
  const value=viewer?.run(act);
  if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(!!value));
  if(act==='section'){highlight.hidden=true;$('#slicecontrol').hidden=!value;}
  if(act==='isolate'&&value)$('#partinfo').textContent+=' · Click a region on the model to isolate its mesh.';
  return;
 }
 if(d.complete!==undefined){viewed[active.id]=true;localStorage.setItem('anatomy-lessons-v1',JSON.stringify(viewed));b.innerHTML=icon('check')+' Completed';return;}
 if(d.answer&&!quiz.locked){
   quiz.locked=true;const right=active.parts[quiz.q][0];if(d.answer===right)quiz.score++;
   body.querySelectorAll('[data-answer]').forEach(a=>{a.disabled=true;if(a.dataset.answer===right)a.classList.add('good');else if(a===b)a.classList.add('bad');});
   $('#feedback').textContent=d.answer===right?'Correct.':'Correct answer: '+right+'.';$('[data-next]').hidden=false;$('[data-next]').focus();return;
 }
 if(d.next!==undefined){quiz.q++;quiz.locked=false;question();}
});
$('#slice').oninput=e=>viewer?.run('slice',e.target.value);
$('#orbit').onclick=e=>{const value=String(!!viewer?.run('orbit'));e.currentTarget.setAttribute('aria-pressed',value);$('[data-act=orbit]').setAttribute('aria-pressed',value);};
stage.addEventListener('keydown',e=>{
 if(e.target!==stage)return;
 const keys={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]};
 if(keys[e.key]){e.preventDefault();viewer?.run('rotate',keys[e.key]);}
 else if(['+','=','-'].includes(e.key)){e.preventDefault();viewer?.run(e.key==='-'?'minus':'plus');}
});
const search=$('#search'), results=$('#results');
search.addEventListener('input',()=>{
 const q=search.value.trim().toLowerCase();results.hidden=!q;
 const hit=organs.filter(o=>[o.name,o.system,o.job,...o.parts.flat()].join(' ').toLowerCase().includes(q));
 results.innerHTML=q?(hit.length?hit.map(o=>organBtn(o)).join(''):'<p>No matching specimens.</p>'):'';
});
search.addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}
 if(e.key==='Escape')results.hidden=true;
 if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus();}
});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&!e.target.matches('textarea,input,[contenteditable]')){e.preventDefault();search.focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('.search,.results'))results.hidden=true;});
window.addEventListener('hashchange',()=>{const found=organs.find(o=>location.hash==='#specimen='+o.id);if(found&&found!==active)show(found);});
show(organs.find(o=>location.hash==='#specimen='+o.id)||organs[0]);

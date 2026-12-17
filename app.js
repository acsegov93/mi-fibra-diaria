const $=s=>document.querySelector(s),val=s=>$(s).value,fmt=x=>Number(x.toFixed(1))+' g',norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),local=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16),today=()=>local(new Date()).slice(0,10),key='fibraMX1'
let entries=[],cat='Todos',limit=8,food,editing
try{entries=JSON.parse(localStorage.getItem(key)||'[]')}catch{$('#notice').textContent='Almacenamiento no disponible.'}
const cats=['Todos',...new Set(db.map(r=>r[1]))],icons=['','🍐','🫘','🥬','🌾','🥜','🥤','🥚','🥛','🧂','🛒','🌮'],special={'171705':'🥑','171688':'🍎','175036':'🌽','173905':'🥣','167755':'🌿','169388':'🌵','170554':'🌱'}
const order=['171705','171688',db.find(r=>r[0].startsWith('Frijoles negros'))[2],'173905','175036','170554','169388','167755']
db.sort((a,b)=>Number(order.includes(b[2]))-Number(order.includes(a[2]))||(order.includes(a[2])?order.indexOf(a[2])-order.indexOf(b[2]):a[0].localeCompare(b[0],'es')))
function portion([n,c,id,f,u]){
 if(c==='Platillos'||c==='Marcas')return [1,'porción',u['porción']]
 if(c==='Proteínas'&&!u['pieza grande'])return [100,'g',100]
 if(c==='Lácteos'&&/^Queso/.test(n))return [30,'g',30]
 if(c==='Despensa'&&!Object.keys(u).length)return [30,'g',30]
 if(c==='Semillas y nueces'&&u.cucharada)return [1,'cucharada',u.cucharada]
 if(!Object.keys(u).length&&c!=='Semillas y nueces')return [/Totopos|Aceitunas|Pan francés|espresso/.test(n)?30:100,'g',/Totopos|Aceitunas|Pan francés|espresso/.test(n)?30:100]
 const unit=(id==='171705'?'pieza':u['pieza mediana']&&/Manzana|Pera|Plátano|Durazno|Nectarina|Zanahoria/.test(n)?'pieza mediana':n.startsWith('Linaza')?'cucharada':c==='Semillas y nueces'?'g':Object.keys(u)[0]||'g')
 const q=unit==='g'?(id==='170554'?10:30):id==='171705'||unit==='taza'&&(c==='Leguminosas'||/Avena en|Arroz|Germen|Salvado/.test(n))?.5:1
 return [q,unit,q*(u[unit]||1)]
}
const desc=(q,u)=>({0.5:'½',0.25:'¼',0.75:'¾'}[q]||q)+' '+(q>1&&u!=='g'?(u==='pieza mediana'?'piezas medianas':u==='pieza grande'?'piezas grandes':u==='tortilla'?'tortillas':u==='mitad'?'mitades':u==='porción'?'porciones':u+'s'):u)
function list(){
 $('nav').innerHTML=cats.map(c=>'<button class="'+(cat===c?'active':'')+'">'+c+'</button>').join('')
 const words=norm(val('#q')).replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(w=>!['de','con','y'].includes(w))
 const aliases={'171705':'palta','175036':'tortillas','170554':'chia','169388':'nopalitos','167755':'frambuesa'}
 const matches=r=>{const hay=norm(r[0]+' '+r[1]+' '+(aliases[r[2]]||'')).replace(/[^a-z0-9]+/g,' ')
 return words.every(w=>hay.includes(w)||w.length>3&&w.endsWith('s')&&hay.includes(w.slice(0,-1))||w==='allbran'&&hay.includes('all bran')||w==='aguacates'&&hay.includes('aguacate'))}
 const rows=db.filter(r=>(cat==='Todos'||r[1]===cat)&&matches(r))
 $('#count').textContent=rows.length+' alimento'+(rows.length===1?'':'s')
 $('#foods').innerHTML=rows.slice(0,limit).map(r=>{
 const [n,c,id,f]=r,[q,u,w]=portion(r)
 return '<button class="row" data-id="'+id+'"><span class="icon" aria-hidden="true">'+(special[id]||({Platillos:'🌮',Marcas:'🛒',Proteínas:'🍳',Bebidas:'🥤',Lácteos:'🥛',Despensa:'🧂',Cereales:'🌾','Semillas y nueces':'🥜',Verduras:'🥬',Leguminosas:'🫘',Frutas:'🍐'})[c])+'</span><span class="grow">'+n+'<small>'+desc(q,u)+(u==='g'?'':' · '+fmt(w))+'</small></span><b>'+fmt(w*f/100)+'</b><span class="plus">+</span></button>'
 }).join('')||'<p class="empty">Sin coincidencias. Prueba otro nombre o usa los datos de la etiqueta.</p>'
 $('#more').hidden=rows.length<=limit
}
$('nav').onclick=e=>{if(e.target.tagName==='BUTTON'){cat=e.target.textContent;limit=8;list()}}
$('#q').oninput=()=>{cat='Todos';limit=8;list()}
$('#more').onclick=()=>{limit+=20;list()}
$('#foods').onclick=e=>{let b=e.target.closest('button');if(b)openFood(db.find(r=>r[2]===b.dataset.id))}
$('#manual').onclick=()=>openFood()
$('.close').onclick=()=>$('dialog').close()
function openFood(r,entry){
 food=r;editing=entry
 $('#name').textContent=r?r[0]:'Datos de la etiqueta'
 $('#detail').innerHTML=r?.[6]?'<details open><summary>Receta de ejemplo por porción</summary>'+r[6].map(([n,q,id])=>'<a target="_blank" rel="noopener" href="https://fdc.nal.usda.gov/food-details/'+id+'/nutrients">'+n+'</a> · '+q+' g').join('<br>')+'<p>Si tu receta cambia, registra los ingredientes por separado en lugar del platillo.</p></details>':r?.[5]?'<p>Una porción equivale a '+r[4]['porción']+' g. Si tu empaque indica otra cantidad de fibra, usa «Usar etiqueta».</p>':''
 $('#custom').hidden=!!r
 $('#product').disabled=$('#label').disabled=!!r
 $('#product').value=entry?.name||val('#q')
 $('#label').value=entry?.factor??''
 const [q,u]=r?portion(r):[1,'porción']
 $('#unit').replaceChildren(...(r?.[6]?['porción']:r?[...Object.keys(r[4]),'g']:['porción']).map(x=>new Option(x,x)))
 $('#unit').value=entry?.unit||u;$('#qty').value=entry?.qty??q
 const now=local(new Date()),date=selected()
 $('#time').max=now;$('#time').value=entry?local(new Date(entry.time)):date&&date!==today()?date+'T12:00':now
 $('.primary').textContent=entry?'Guardar cambios':'Agregar al registro'
 update();$('dialog').showModal();$('dialog').scrollTop=0
}
function amount(){
 const unit=val('#unit'),qty=+val('#qty'),weight=qty*(food?.[4][unit]||1),factor=food?food[3]/100:+val('#label')
 return {unit,qty,weight,factor,fiber:weight*factor}
}
function update(){
 const {unit,weight,fiber}=amount(),g=unit==='g'
 $('#qty').max=g?10000:100
 $('.quick').innerHTML=(g?[10,25,50,100]:[.25,.5,.75,1,2]).map(x=>'<button type="button" data-q="'+x+'">'+(g?x+' g':x===2?'2':desc(x,'').trim())+'</button>').join('')
 const src=food?.[5]||('https://fdc.nal.usda.gov/food-details/'+food?.[2]+'/nutrients')
 const info=food?.[6]?'<small>Estimación según la receta de ejemplo</small>':food?'<small>'+fmt(weight)+' de alimento · '+Number(food[3].toFixed(2))+' g de fibra por 100 g</small><a class="link" target="_blank" rel="noopener" href="'+src+'">'+(food[5]?'Ficha del producto':'Ficha USDA')+'</a>':'<small>Se multiplica la cantidad consumida por la fibra de cada porción.</small>'
 $('.result').innerHTML='<b>'+(fiber>0&&fiber<.05?'Menos de 0.1 g':fmt(Math.max(0,fiber)))+' de fibra</b>'+info
}
$('.quick').onclick=e=>{if(e.target.dataset.q){$('#qty').value=e.target.dataset.q;update()}}
$('#unit').onchange=()=>{$('#qty').value=val('#unit')==='g'?100:1;update()}
$('#qty').oninput=$('#label').oninput=update
$('form').onsubmit=e=>{
 e.preventDefault();const time=+new Date(val('#time'));if(time>Date.now()||!Number.isFinite(time))return
 if(!food&&!val('#product').trim()){$('#product').focus();return}
 const item={...amount(),id:food?.[2],name:food?.[0]||val('#product').trim(),time}
 if(editing&&!entries.includes(editing)){alert('El registro cambió en otra pestaña. Vuelve a abrirlo.');$('dialog').close();return}
 if(editing)entries.splice(entries.indexOf(editing),1,item);else entries.push(item)
 if(!visible(item)){$('#period').selectedIndex=2;$('#day').value=val('#time').slice(0,10)}
 $('dialog').close();save()
}
const mode=()=>$('#period').selectedIndex,selected=()=>mode()===1?null:mode()===2?val('#day')||today():today()
function visible(e){return e.time<=Date.now()&&(mode()===1?e.time>Date.now()-86400000:local(new Date(e.time)).slice(0,10)===selected())}
function save(){try{localStorage.setItem(key,JSON.stringify(entries))}catch{$('#notice').textContent='No se pudo guardar. El registro se perderá al recargar.'}render()}
function render(){
 const rows=entries.filter(visible).sort((a,b)=>b.time-a.time),total=fmt(rows.reduce((s,r)=>s+r.fiber,0))
 $('#day').hidden=mode()!==2;$('#day').max=today()
 $('.total').textContent=total;$('#mini').textContent=(mode()===1?'24 h':mode()===2?selected().slice(5):'Hoy')+' · '+total
 $('#range').textContent=selected()?new Date(selected()+'T12:00').toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'}):'Desde ayer a esta hora'
 $('#clear').hidden=!rows.length
 $('#items').innerHTML=rows.length?'':'<div class="empty"><svg width="64" height="52" viewBox="0 0 64 52" fill="none" stroke="#397b65" stroke-width="2"><path fill="#dbedcc" d="M5 23h54Q54 46 32 46T5 23Z"/><path d="M32 23Q14 24 16 7Q34 7 32 23Q31 4 49 4Q49 21 32 23Z"/><path d="M19 48H45"/></svg><b>Aún no hay alimentos</b><small>Elige un alimento y ajusta tu porción para empezar.</small></div>'
 for(const r of rows){
 const el=document.createElement('div');el.className='row';el.innerHTML='<button class="grow" style="text-align:left"><span></span><small></small></button><b></b><button class="close">×</button>'
 el.querySelector('span').textContent=r.name
 el.querySelector('small').textContent=desc(r.qty,r.unit)+' · '+new Date(r.time).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+' · Editar'
 el.querySelector('b').textContent=fmt(r.fiber)
 el.firstChild.onclick=()=>openFood(db.find(f=>f[2]===r.id),r)
 el.lastChild.setAttribute('aria-label','Eliminar '+r.name);el.lastChild.onclick=()=>{entries.splice(entries.indexOf(r),1);save()}
 $('#items').append(el)
 }
}
window.addEventListener('storage',e=>{if(e.key===key){entries=JSON.parse(e.newValue||'[]');render()}})
$('#day').value=today();$('#period').onchange=$('#day').onchange=render
$('#clear').onclick=()=>{if(confirm('¿Borrar los alimentos del periodo seleccionado?')){entries=entries.filter(e=>!visible(e));save()}}
$('#wipe').onclick=()=>{if(confirm('¿Eliminar definitivamente todos los días registrados?')){entries=[];save()}}
list();render();setInterval(()=>{render();$('#time').max=local(new Date())},30000)
new IntersectionObserver(([e])=>{$('#bar').style.visibility=e.isIntersecting?'hidden':'visible'},{rootMargin:'0px 0px -95px 0px'}).observe($('#log'))

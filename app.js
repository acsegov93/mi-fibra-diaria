const $=s=>document.querySelector(s),val=s=>$(s).value,fmt=x=>Math.round(x*10+1e-9)/10+' g',norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),local=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16),today=()=>local(new Date()).slice(0,10),key='fibraMX1'
let entries=[],cat='Todos',limit=8,food,editing
try{entries=JSON.parse(localStorage.getItem(key)||'[]')}catch{$('#notice').textContent='Almacenamiento no disponible.'}
const cats=['Todos',...new Set(db.map(r=>r[1]))],icons=['','🍐','🫘','🥬','🌾','🥜','🥤','🥚','🥛','🧂','🛒','🌮'],special={'171705':'🥑','171688':'🍎','175036':'🌽','173905':'🥣','167755':'🌿','169388':'🌵','170554':'🌱'}
const order=['171705','171688',db.find(r=>r[0].startsWith('Frijoles negros'))[2],'173905','175036','170554','169388','167755']
db.sort((a,b)=>Number(order.includes(b[2]))-Number(order.includes(a[2]))||(order.includes(a[2])?order.indexOf(a[2])-order.indexOf(b[2]):a[0].localeCompare(b[0],'es')))
function portion([,,id,,measures]){
 const [q,u]=initialMeasures[id]
 return [q,u,q*(u==='g'?1:measures[u])]
}
const unitName=(id,u)=>measureLabels[id]?.[u]||u
const gramText=x=>Number(x.toFixed(2))+' g'
const fiberText=x=>x>0&&x<.05?'Menos de 0.1 g':fmt(Math.max(0,x))
function desc(q,u){
 const num=({0.5:'½',0.25:'¼',0.75:'¾'}[q]||q)
 if(!u)return String(num)
 if(q<=1||u==='g')return num+' '+u
 const plurals={'porción':'porciones','mitad':'mitades','limón':'limones','saladet':'saladets','cherry':'cherrys','arándano':'arándanos'}
 const [head,...rest]=u.split(' ')
 const suffix=rest.map((a,i)=>i===0&&['mediana','chica','grande','gruesa','fina','entera','compacta','suelta','congelada','molida','exprimida','exprimido','regular'].includes(a)?a+(a==='regular'?'es':'s'):a)
 return num+' '+[plurals[head]||head+'s',...suffix].join(' ')
}
function portionText(id,q,u,w){
 if(u==='g')return gramText(w)
 return desc(q,unitName(id,u))+' · '+gramText(w)+(id==='171705'?' de pulpa':'')
}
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
 return '<button class="row" data-id="'+id+'"><span class="icon" aria-hidden="true">'+(special[id]||({Platillos:'🌮',Marcas:'🛒',Proteínas:'🍳',Bebidas:'🥤',Lácteos:'🥛',Despensa:'🧂',Cereales:'🌾','Semillas y nueces':'🥜',Verduras:'🥬',Leguminosas:'🫘',Frutas:'🍐'})[c])+'</span><span class="grow">'+n+'<small>'+portionText(id,q,u,w)+'</small></span><b>'+fiberText(w*f/100)+'</b><span class="plus">+</span></button>'
 }).join('')||'<p class="empty">Sin coincidencias. Prueba otro nombre o usa los datos de la etiqueta.</p>'
 $('#more').hidden=rows.length<=limit
}
$('nav').onclick=e=>{if(e.target.tagName==='BUTTON'){cat=e.target.textContent;limit=8;list()}}
$('#q').oninput=()=>{cat='Todos';limit=8;list()}
$('#more').onclick=()=>{limit+=20;list()}
$('#foods').onclick=e=>{let b=e.target.closest('button');if(b)openFood(db.find(r=>r[2]===b.dataset.id))}
$('#manual').onclick=()=>openFood()
$('dialog .close').onclick=()=>$('dialog').close()
let lastMeasure
const legacyUnit=(r,entry)=>r&&entry&&entry.unit!=='g'&&!Object.hasOwn(r[4],entry.unit)
function guidance(r,entry){
 if(!r)return ''
 const [n,category,id,,units,url,parts]=r
 if(parts)return '<details><summary>Ingredientes de 1 porción · '+gramText(units.porción)+'</summary>'+parts.map(([name,w,key])=>'<a target="_blank" rel="noopener" href="https://fdc.nal.usda.gov/food-details/'+key+'/nutrients">'+name+'</a> · '+gramText(w)).join('<br>')+'</details><p>Revisa la receta. Si cambian las cantidades, registra los ingredientes por separado y omite el platillo.</p>'
 if(url)return '<p>La referencia es de '+gramText(units.porción)+'. Revisa los gramos que comiste. Si los datos del empaque difieren, elige «Usar etiqueta».</p>'
 if(legacyUnit(r,entry))return '<p>Esta medida anterior conserva el peso registrado. Para precisarlo, elige gramos.</p>'
 if(previousRate(r,entry))return '<p>Este registro conserva la referencia de fibra con la que se creó.</p>'
 if(foodHints[id])return '<p>'+foodHints[id]+'</p>'
 const hints={Frutas:'Cuenta solo la parte que comiste. Excluye huesos, cáscaras y semillas que desechaste.',Verduras:'Pesa la parte que comiste según la preparación indicada. Si la herviste, escurre el agua.',Proteínas:'Registra solo la parte comestible ya preparada, sin huesos ni espinas.',Cereales:'El peso depende de la presentación. Comprueba los gramos del empaque si lo tienes.',Lácteos:'Mide la cantidad que consumiste. Si es un producto envasado, puedes usar su etiqueta.',Despensa:'Si fue parte de una receta, cuenta solo lo que correspondió a tu ración.'}
 return '<p>'+(hints[category]||'Ajusta la cantidad a lo que comiste. Si lo pesaste, elige gramos.')+'</p>'
}
const previousRate=(r,entry)=>r&&entry&&Math.abs(entry.factor-r[3]/100)>1e-9
function openFood(r,entry){
 food=r;editing=entry
 $('#name').textContent=r?r[0]:'Datos de la etiqueta'
 $('#detail').innerHTML=guidance(r,entry)
 $('#custom').hidden=!!r
 $('#product').disabled=$('#label').disabled=!!r
 $('#product').value=entry?.name||val('#q')
 $('#label').value=entry?.factor??''
 const [q,u]=r?portion(r):[1,'porción']
 const options=r?[...Object.keys(r[4]),'g']:['porción']
 if(legacyUnit(r,entry))options.push(entry.unit)
 $('#unit').replaceChildren(...options.map(x=>new Option(x==='g'?'Gramos':legacyUnit(r,entry)&&x===entry.unit?'taza anterior':unitName(r?.[2],x),x)))
 $('#unit').value=entry?.unit||u;$('#qty').value=entry?.qty??q
 const now=local(new Date()),date=selected()
 $('#time').max=now;$('#time').value=entry?local(new Date(entry.time)):date&&date!==today()?date+'T12:00':now
 $('dialog .primary').textContent=entry?'Guardar cambios':'Agregar al registro'
 update();$('dialog').showModal();$('dialog').scrollTop=0
}
function amount(){
 const unit=val('#unit'),qty=+val('#qty')
 // Preserve a saved entry's original conversion and nutrient rate when editing it.
 const grams=food&&editing&&unit===editing.unit?editing.weight/editing.qty:(food?.[4][unit]||1)
 const weight=qty*grams,factor=food?(editing?.factor??food[3]/100):+val('#label')
 if(editing && unit===editing.unit && qty===editing.qty && factor===editing.factor)
  return {unit,qty,weight:editing.weight,factor,fiber:editing.fiber}
 return {unit,qty,weight,factor,fiber:weight*factor}
}
function update(){
 const {unit,qty,weight,fiber,factor}=amount(),g=unit==='g',id=food?.[2]
 lastMeasure={unit,qty,weight}
 $('#qty').max=g?10000:100
 const example=food?portion(food)[2]:0
 const presets=id==='171705'?[25,50,75,100,150]:[...new Set([10,25,50,100,...(example>0?[+example.toFixed(2)]:[])])].sort((a,b)=>a-b)
 $('.quick').innerHTML=(g?presets:[.25,.5,.75,1,2]).map(x=>'<button type="button" data-q="'+x+'">'+(g?x+' g':desc(x,''))+'</button>').join('')
 const ref=previousRate(food,editing)?id:(nutrientSource[id]||id)
 const usda=k=>'https://fdc.nal.usda.gov/food-details/'+k+'/nutrients'
 const link=(url,name)=>'<a class="link" target="_blank" rel="noopener noreferrer" href="'+url+'">'+name+'</a>'
 let info='<small>Multiplicamos las porciones consumidas por la fibra de cada porción.</small>'
 if(food){
  const prep=unit==='taza'&&cupPreparation[id]?' · '+cupPreparation[id]:''
  const part=id==='171705'?' de pulpa':food[6]?' del platillo':' de alimento'
  const mass=gramText(weight)+part+prep
  info='<small>'+mass+'</small><small>'+Number((factor*100).toFixed(2))+' g de fibra por 100 g</small>'
  if(food[6])info+='<small>Estimación con la misma proporción de ingredientes.</small>'
  else{
   info+=link(food[5]||usda(ref),food[5]?'Ficha del producto':'Ficha USDA')
   if(id==='171705')info+=' · '+link('https://www.gob.mx/agricultura/articulos/aguacates-e-investigacion-de-la-mano','Pulpa del Hass')
   else if(surveyMeasures[id])info+=' · '+link(usda(surveyMeasures[id]),'Medidas USDA')
  }
 }
 $('.result').innerHTML='<b>'+fiberText(fiber)+' de fibra</b>'+info
}
$('.quick').onclick=e=>{if(e.target.dataset.q){$('#qty').value=e.target.dataset.q;update()}}
$('#unit').onchange=()=>{
 const next=val('#unit'),prev=lastMeasure
 const grams=editing&&next===editing.unit?editing.weight/editing.qty:food[4][next]
 const [initial,preferred]=portion(food)
 const family=u=>u.split(' ')[0]
 let q=next===preferred?initial:1
 if(next==='g')q=prev.weight
 else if(prev.unit==='g'&&prev.weight>0&&prev.weight/grams<=100&&prev.weight/grams>=.001)q=Number((prev.weight/grams).toFixed(3))
 else if(family(next)===family(prev.unit))q=prev.qty
 $('#qty').value=+q.toFixed(5)
 update()
}
$('#qty').oninput=$('#label').oninput=update
$('form').onsubmit=e=>{
 e.preventDefault();const time=+new Date(val('#time'));if(time>Date.now()||!Number.isFinite(time))return
 if(!food&&!val('#product').trim()){$('#product').focus();return}
 const item={...amount(),id:food?.[2],name:food?(editing?.name||food[0]):val('#product').trim(),time}
 if(editing&&!entries.includes(editing)){alert('El registro cambió en otra pestaña. Vuelve a abrirlo.');$('dialog').close();return}
 if(editing)entries.splice(entries.indexOf(editing),1,item);else entries.push(item)
 if(!visible(item)){$('#period').selectedIndex=2;$('#day').value=val('#time').slice(0,10)}
 $('dialog').close();save()
}
const mode=()=>$('#period').selectedIndex,selected=()=>mode()===1?null:mode()===2?val('#day')||today():today()
function visible(e){return e.time<=Date.now()&&(mode()===1?e.time>Date.now()-86400000:local(new Date(e.time)).slice(0,10)===selected())}
function save(){try{localStorage.setItem(key,JSON.stringify(entries))}catch{$('#notice').textContent='No se pudo guardar. El registro se perderá al recargar.'}render()}
function render(){
 const rows=entries.filter(visible).sort((a,b)=>b.time-a.time),total=fiberText(rows.reduce((s,r)=>s+r.fiber,0))
 $('#day').hidden=mode()!==2;$('#day').max=today()
 $('#rounding').hidden=rows.length<2
 $('.total').className=total.startsWith('Menos')?'total tiny':'total'
 $('.total').textContent=total;$('#mini').textContent=(mode()===1?'24 h':mode()===2?selected().slice(5):'Hoy')+' · '+total
 $('#range').textContent=selected()?new Date(selected()+'T12:00').toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'}):'Desde ayer a esta hora'
 $('#clear').hidden=!rows.length
 $('#items').innerHTML=rows.length?'':'<div class="empty"><svg width="64" height="52" viewBox="0 0 64 52" fill="none" stroke="#397b65" stroke-width="2"><path fill="#dbedcc" d="M5 23h54Q54 46 32 46T5 23Z"/><path d="M32 23Q14 24 16 7Q34 7 32 23Q31 4 49 4Q49 21 32 23Z"/><path d="M19 48H45"/></svg><b>Aún no hay alimentos</b><small>Elige un alimento y ajusta tu porción para empezar.</small></div>'
 for(const r of rows){
 const el=document.createElement('div');el.className='row';el.innerHTML='<button class="grow" style="text-align:left"><span></span><small></small></button><b></b><button class="close">×</button>'
 el.querySelector('span').textContent=r.name
 el.querySelector('small').textContent=(r.id?portionText(r.id,r.qty,r.unit,r.weight):desc(r.qty,r.unit))+' · '+new Date(r.time).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+' · Editar'
 el.querySelector('b').textContent=fiberText(r.fiber)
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

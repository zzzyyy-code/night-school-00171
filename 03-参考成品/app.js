const $=id=>document.getElementById(id), course=id=>courses.find(c=>c.id===id)
const selected=new Set(),done={},has=c=>selected.has(c.id),mine=()=>courses.filter(has)
let expanded='',timer
function conflicts(c){return mine().filter(o=>o!==c&&o.weekday===c.weekday&&o.start<c.end&&o.end>c.start)}
function mins(t){return +t.slice(0,2)*60 + +t.slice(-2)}
function when(c){return '周'+c.weekday+' '+c.start+'–'+c.end+'<span class="mins">'+(mins(c.end)-mins(c.start))+' 分钟</span>'}
function seats(c){return c.remaining-has(c)}
function status(c){return has(c)?'✓ 已报名':!seats(c)?'余 0 席':conflicts(c).length?'时间冲突　余 '+seats(c)+' 席':seats(c)==1?'仅余 1 席':'余 '+seats(c)+' 席'}
function btn(text,fn,c,cls='',other=''){return '<button class="'+cls+'" data-id="'+c.id+'" data-op="'+fn+'" '+other+' onclick="'+fn+'(course(this.dataset.id))">'+text+'</button>'}
function mainAction(c){
 if(has(c))return btn(done[c.id]?.size===4?'复习讲义':done[c.id]?.size?'继续学习':'读讲义','learn',c,'quiet')
 if(!seats(c))return '<button class="primary" disabled>已满员</button>'
 if(conflicts(c).length)return btn(expanded===c.id?'收起原因':'查看冲突','toggle',c,'warning','aria-expanded="'+(expanded===c.id)+'"')
 return btn('报名','join',c,'primary')
}
function alertBox(c){
 const blocked=conflicts(c)
 if(!blocked.length)return ''
 return '<div class="alert" role="status"><strong>周'+c.weekday+'有'+(blocked.length===2?'两':'一')+'段时间重叠，暂不可报</strong>'+blocked.map(o=>'<p>'+o.title+'<span>'+(c.start>o.start?c.start:o.start)+'–'+(c.end<o.end?c.end:o.end)+'</span></p>').join('')+'<button onclick="schedule()">调整我的课表</button></div>'
}
function row(c){
 const next=courses.find(o=>has(c)&&o.weekday===c.weekday&&c.end===o.start&&!has(o)&&seats(o)&&!conflicts(o).length)
 return '<article id="row'+c.id+'"><div class="item"><div class="clockCol" aria-hidden="true"><b>'+c.start+'</b><span>'+c.end+'</span></div><img class="cover" alt="" onclick="detail(course(this.dataset.id))" data-id="'+c.id+'" src="art/'+c.id+'.svg"><div class="desc">'+btn(c.title,'detail',c,'title')+'<p class="meta">'+c.topic+'　'+c.output+'</p><div class="time">'+when(c)+'</div></div><div class="side"><small class="'+(has(c)?'enrolled':seats(c)===1||conflicts(c).length?'last':'')+'">'+status(c)+'</small><div class="actions">'+(has(c)?roomButton(c):btn('试听','preview',c))+mainAction(c)+'</div></div></div>'+(expanded===c.id?alertBox(c):'')+(next?'<div class="follow">'+next.start+' 可接着上'+btn(next.title,'detail',next)+'</div>':'')+'</article>'
}
function overview(){
 const days=[...new Set(courses.map(c=>c.weekday))]
 const lo=Math.min(...courses.map(c=>mins(c.start))),hi=Math.max(...courses.map(c=>mins(c.end)))
 const pos=t=>100*(mins(t)-lo)/(hi-lo)
 const ticks=[...new Set(courses.flatMap(c=>[c.start,c.end]))].sort()
 return '<div class="overview"><h3>一周开课时段</h3><div class="axis">'+ticks.map(t=>'<span style="left:'+pos(t)+'%">'+t+'</span>').join('')+'</div>'+days.map(d=>{
  const items=courses.filter(c=>c.weekday===d)
  return '<div class="track"><b>周'+d+'</b><div>'+items.map(c=>'<button class="slot '+(has(c)?'booked':!seats(c)?'sold':'')+'" data-id="'+c.id+'" aria-label="定位'+c.title+' '+c.start+'至'+c.end+'" title="'+c.title+' '+c.start+'–'+c.end+'" onclick="locate(this.dataset.id)" style="margin-left:'+pos(c.start)+'%;width:'+(pos(c.end)-pos(c.start))+'%">'+c.title+'</button>').join('')+'</div></div>'
 }).join('')+'<p class="key"><i></i>开课 <i></i>已报 <i></i>满员</p></div>'
}
function locate(id){
 if(!$('row'+id))clearFilters()
 const row=$('row'+id)
 row.scrollIntoView({block:'center'})
 row.querySelector('.title').focus({preventScroll:true})
 row.classList.add('located')
 setTimeout(()=>row.classList.remove('located'),1200)
}
function sheet(){
 return mine().map(c=>{
 const n=done[c.id]?.size||0
 return '<section class="sheet" data-course="'+c.id+'"><h3>'+c.title+'</h3><p>'+when(c)+'</p><progress max="4" value="'+n+'" aria-label="学习进度"></progress><p>已完成 '+n+'/4　'+n*25+'%</p><div class="between">'+roomButton(c)+mainAction(c)+btn('退课','withdraw',c)+'</div></section>'
 }).join('')||'<div class="free"><p>这周晚上还没有安排。</p><p class="hint">先试听，合适再报名。选好的课会按上课时间排在这里。</p></div>'
}
function groups(rows){
 return [...new Set(rows.map(c=>c.weekday))].map(day=>{
   const list=rows.filter(c=>c.weekday===day)
   return '<section class="group"><h3 class="day">周'+day+'晚上 <span>'+list.length+' 门课</span></h3>'+list.map(row).join('')+'</section>'
 }).join('')
}
function render(){
 const active=document.activeElement
 const shown=courses.filter(c=>(!$('day').value||'周'+c.weekday===$('day').value)&&(!$('topic').value||c.topic===$('topic').value))
 $('list').innerHTML=groups(shown)||'<div class="empty">这一天还没有这个主题的课。<br><button onclick="clearFilters()">清除筛选</button></div>'
 $('num').textContent=selected.size
 $('plan').innerHTML='<div class="between"><h2>我的课表</h2><span>'+selected.size+' 门</span></div>'+sheet()+overview()
 if(active.dataset.id&&!$('modal').open)document.querySelector('#list [data-id="'+active.dataset.id+'"][data-op="'+active.dataset.op+'"]')?.focus({preventScroll:true})
}
function clearFilters(){$('day').value=$('topic').value='';render()}
$('day').onchange=$('topic').onchange=render
let origin=null
const wide=()=>matchMedia('(min-width:901px)').matches
function show(title,body){
 document.getElementById('modal').className=''
 if(!$('modal').open)origin=document.activeElement
 $('modal').innerHTML='<div class="top"><h2>'+title+'</h2><button aria-label="关闭" onclick="closePanel()">×</button></div>'+body
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
 const warning=document.querySelector('body>.recordNotice')
 if(!warning.hidden)$('modal').querySelector('.top').after(warning.cloneNode(true))
 $('modal').setAttribute('aria-label',title)
 $('modal').querySelector('.top button').focus({preventScroll:true})
}
function closePanel(){
 if(!$('modal').open)return
 $('modal').close()
 if(origin?.isConnected)origin.focus({preventScroll:true})
 else if(origin?.dataset.id)document.querySelector('#row'+origin.dataset.id+' .title')?.focus({preventScroll:true})
}
$('modal').oncancel=e=>{e.preventDefault();if($('modal').querySelector('[data-op=removeCourse]'))cancelDrop();else closePanel()}
$('modal').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('modal').querySelector('[data-op=removeCourse]')){
   e.preventDefault()
   cancelDrop()
 }
})
function schedule(note='',focusId=''){
 if(wide()){
   closePanel()
   const panel=$('plan')
   panel.scrollIntoView({block:'nearest'})
   panel.focus({preventScroll:true})
   panel.classList.add('called')
   setTimeout(()=>panel.classList.remove('called'),1300)
   if(note){
    const receipt=document.createElement('p')
    receipt.className='receipt'
    receipt.setAttribute('role','status')
    receipt.textContent=note
    panel.querySelector('.between').after(receipt)
    panel.scrollTop=0
    notify(note)
   }
 }else{
   show('我的课表 · '+selected.size+' 门',(note?'<p role="status" class="receipt">'+note+'</p>':'')+sheet()+'<button onclick="closePanel()">返回选课</button>')
 }
 const container=wide()?$('plan'):$('modal')
 if(focusId)container.querySelector('[data-id="'+focusId+'"][data-op="withdraw"]')?.focus()
}
function toggle(c){expanded=expanded===c.id?'':c.id;render();$('row'+c.id).scrollIntoView({block:'nearest'})}
function notify(msg){clearTimeout(timer);$('message').textContent=msg;timer=setTimeout(()=>$('message').textContent='',2600)}
function join(c){
 if(has(c)||!seats(c)||conflicts(c).length)return
 selected.add(c.id);saveStudy();closePanel();render();notify('已报 '+c.title+'　周'+c.weekday+' '+c.start+'–'+c.end)
 const entry=document.querySelector('#row'+c.id+' [data-op="classroom"]')
 if(entry)entry.focus({preventScroll:true})
 else{
  // 从接续建议进入的课程可能不在当前筛选结果中。
  const receipt=document.createElement('div')
  receipt.className='receipt outsideFilter'
  const link=document.createElement('button')
  link.textContent='查看我的课表'
  link.onclick=()=>schedule()
  receipt.append('已报《'+c.title+'》　周'+c.weekday+' '+c.start+'–'+c.end+'。当前筛选未显示这门课。',link)
  $('list').prepend(receipt)
  link.focus({preventScroll:true})
  receipt.scrollIntoView({block:'nearest'})
 }
}
let dropping=''
function withdraw(c){
 dropping=c.id
 show('退出《'+c.title+'》？','<p>退课后将归还一个名额。已完成的学习记录会保留，重新报名即可恢复。</p><div class="controls"><button onclick="cancelDrop()">取消</button>'+btn('确认退课','removeCourse',c,'warning')+'</div>')
 $('modal').querySelector('.controls button').focus()
}
function cancelDrop(){
 if(wide()){
   closePanel()
   $('plan').querySelector('[data-id="'+dropping+'"][data-op="withdraw"]')?.focus()
 }
 else schedule('',dropping)
}
function removeCourse(c){
 if(!selected.delete(c.id))return
 clearClass(c);saveStudy()
 render()
 const b=course(expanded)
 const n=b?conflicts(b).length:0
 const hint=b?(n?'，仍有 '+n+' 门与《'+b.title+'》冲突':'，《'+b.title+'》现可报名'):''
 schedule('已退《'+c.title+'》，已归还 1 席'+hint)
}
function confirmReset(){show('重置学习记录？','<p>将清空已选课程、课堂互动、学习进度和练习记录。</p><div class="controls"><button class="warning" onclick="resetAll()">确认重置</button><button onclick="closePanel()">取消</button></div>')}
function resetAll(){clearTimeout(timer);$('message').textContent='';clearStudy();meetings.clear();rehearsals.clear();currentRoom=null;notes.clear();selected.clear();for(const id in done)delete done[id];expanded='';closePanel();clearFilters();scrollTo(0,0)}
restoreStudy()
render()
const filters=document.querySelector('.filters')
const jump=document.createElement('button')
jump.className='jump'
jump.textContent='我的课表'
jump.onclick=()=>schedule()
filters.insertBefore(jump,filters.firstChild)
function pin(){filters.classList.toggle('pinned',filters.getBoundingClientRect().top<=0)}
window.addEventListener('scroll',pin,{passive:true})
window.addEventListener('resize',pin)
pin()




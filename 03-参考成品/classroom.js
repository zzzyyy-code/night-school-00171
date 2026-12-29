// 单机互动演示。周课表按北京时间，真实与演示分开，不改系统时间。
const classDays='日一二三四五六'
const meetings=new Map()
const rehearsals=new Map()
let currentRoom=null
function windowFor(c,now=Date.now()){
 const clock=new Date(now+8*3600000)
 const wd=clock.getUTCDay(),delta=classDays.indexOf(c.weekday)-wd
 const date=Date.UTC(clock.getUTCFullYear(),clock.getUTCMonth(),clock.getUTCDate()+delta)-8*3600000
 const start=date+mins(c.start)*60000,end=date+mins(c.end)*60000
 return {start,end,inside:start<=now&&now<end,next:now>=end?start+7*86400000:start}
}
function stamp(time){
 const t=new Date(time+28800000)
 return (t.getUTCMonth()+1)+'月'+t.getUTCDate()+'日 周'+classDays[t.getUTCDay()]+' '+t.toISOString().slice(11,16)
}
function slotFor(c){
 const sim=rehearsals.get(c.id)
 const base=windowFor(c)
 const now=sim?base[sim==='after'?'end':'start']-(sim==='before'?60000:0):Date.now()
 const slot=windowFor(c,now)
 const key=(sim?'demo:':'real:')+c.id
 let live=meetings.get(key)
 if(!live||live.start!==slot.start){
   live={start:slot.start,phase:'waiting',answer:null,pick:null,round:0,question:'',nextQuestion:'',reason:'',reply:'',draft:''}
   meetings.set(key,live)
 }
 if(now>=slot.end&&live.phase==='open')live.phase='closed'
 return {...slot,now,sim,live}
}
function clearClass(c){
 rehearsals.delete(c.id)
 for(const type of ['real:','demo:'])meetings.delete(type+c.id)
 if(currentRoom?.c===c)currentRoom=null
}
function roomLabel(c){
 const s=slotFor(c)
 if(s.sim)return '同步课堂'
 if(!s.inside)return '同步课堂'
 return s.live.phase==='open'?'参与互动':'进入课堂'
}
function roomButton(c){
 return btn(roomLabel(c),'classroom',c,'quiet roomEntry')
}
function classroom(c){
 if(!has(c))return
 currentRoom={c,role:'student'}
 page(c,'room','<div id="classPage"></div>')
 drawClass()
}
function classroomOpen(){
 return currentRoom&&$('modal').open&&$('modal').classList.contains('room')&&has(currentRoom.c)
}
function moveClock(mode){
 if(!classroomOpen()||!['real','before','during','after'].includes(mode))return
 const c=currentRoom.c
 if(mode==='real'){
  rehearsals.delete(c.id)
  currentRoom.role='student'
 }
 else{
  if(!rehearsals.has(c.id)||mode==='before')meetings.delete('demo:'+c.id)
  rehearsals.set(c.id,mode)
 }
 drawClass('clock')
}
function roomAct(action, demoQuestion){
 if(!classroomOpen())return false
 const {c,role}=currentRoom
 const {live,inside}=slotFor(c)
 if(action==='startDemo'){
  if(role!=='teacher'||inside)return false
  // Only the rehearsal clock moves. The real weekly session is untouched.
  const question=live.nextQuestion
  live.nextQuestion=''
  moveClock('during')
  return roomAct('open',question)
 }
 let accepted=false
 if(action==='switch'){
  currentRoom.role=role==='student'?'teacher':'student'
  accepted=true
 }else if(inside&&role==='teacher'&&action==='open'&&live.phase!=='open'){
  const question=(demoQuestion??live.nextQuestion).trim()||materialFor(c).question
  Object.assign(live,{question,nextQuestion:'',reason:'',phase:'open',pick:null,answer:null,round:live.round+1,reply:'',draft:''})
  accepted=true
 }else if(inside&&role==='teacher'&&action==='close'&&live.phase==='open'){
  live.phase='closed'
  accepted=true
 }else if(inside&&role==='teacher'&&action==='sendReply'&&live.phase==='open'&&live.answer!==null&&live.draft.trim()&&!live.reply){
  live.reply=live.draft.trim().slice(0,160)
  live.draft=''
  accepted=true
 }else if(inside&&role==='student'&&(action==='submit'||(action==='passToTeacher'&&rehearsals.has(c.id)))&&live.phase==='open'&&live.answer===null&&Number.isInteger(live.pick)&&trials[c.id].steps[live.pick]){
  live.answer=live.pick
  live.reason=live.reason.trim()
  if(action==='passToTeacher')currentRoom.role='teacher'
  accepted=true
 }
 drawClass(accepted?action:'rejected')
 if(!accepted&&!inside){
  $('feedback').prepend(Object.assign(document.createElement('p'),{textContent:action==='submit'||action==='passToTeacher'?'已不在上课时段，本次选择未提交。':'当前不在上课时段，本次操作未执行。'}))
 }
 return accepted
}
function roomPhase(s){
 if(!s.inside)return s.now>=s.end?'本次已下课':'还未上课'
 if(s.live.phase==='closed')return '本轮互动已收起'
 if(s.live.phase==='open')return '互动进行中'
 return '上课中，等待互动'
}
function drawClass(reason=''){
 if(!classroomOpen())return
 const {c,role}=currentRoom
 const s=slotFor(c),{live,inside,sim}=s,t={...trials[c.id],prompt:live.question||materialFor(c).question}
 const teacher=role==='teacher',active=inside&&live.phase==='open'
 const response=live.answer!==null
 const focus=document.activeElement?.id
 const root=$('classPage')
 const prompt=!inside?(teacher?'现在不在上课时段。可在本机模拟上课，立即发起一轮练习。':'老师还没有开放互动。现在可以先读讲义。'):
 active?(teacher?(response?live.reply?'点评已送达，切到学员端可查看。':'已收到学员回应，可以点评或收起互动。':'学员可以选择并提交一次。收起后将停止接收。'):response?'老师已收到你的选择，可在这里查看点评。':'试一试不同选项，选好后提交给老师。'):
 live.phase==='closed'?(response?'本轮已结束，可以回顾已提交的选择。':'本轮结束，未收到回应。'):teacher?'点击发起互动，将本课练习发给学员。':'老师发起后，互动练习会出现在这里。'
 const clockModes=[['real','北京时间'],['before','课前 1 分钟'],['during','上课时'],['after','下课时']]
 root.innerHTML='<section class="classHead"><div><p>每周同步课堂　'+when(c)+'</p><h2>'+c.title+'</h2></div>'+btn('查看讲义','learn',c,'quiet')+'</section>'+
 '<div class="classLayout"><section class="board"><div class="chalk"><p>'+(teacher?'老师端':'学员端')+'　'+(sim?'演示时间':'北京时间')+'　<span id="clockRead"></span></p><h3 role="status">'+roomPhase(s)+'</h3><p>'+prompt+'</p></div>'+
 '<div class="workArea"><div id="classTask"></div><div id="feedback" role="status"></div><div id="boardButtons"></div></div></section>'+
 '<aside class="console"><h3>本机演示</h3><p>在同一设备切换老师和学员，体验收发互动。无远程连线，刷新后课堂重置。</p>'+
 '<button id="switchRole" class="primary">切换到'+(teacher?'学员':'老师')+'端</button>'+
 '<label for="demoClock">课堂时间</label><select id="demoClock">'+clockModes.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select>'+
 '<p id="clockHelp">'+(sim?'当前为模拟时间，不改变系统时钟。回到课前会清空演示记录。从下课回到上课保留上一轮，可发起下一轮。切回北京时间后退出演示。':'按北京时间每周开课。可选「上课时」立即演示。')+'</p>'+
 '<p>老师发起后，切到学员端提交。老师可点评或收起互动。课堂回应不计入讲义进度。</p></aside></div>'
 $('demoClock').value=sim||'real'
 $('demoClock').onchange=e=>moveClock(e.target.value)
 $('clockRead').textContent=stamp(s.now)
 $('switchRole').onclick=()=>roomAct('switch')
 const task=$('classTask'),feedback=$('feedback'),actions=$('boardButtons')
 const addAction=(id,text,disabled)=>{
  const b=document.createElement('button');b.className='primary';b.id=id;b.textContent=text;b.disabled=disabled
  b.onclick=()=>roomAct(id);actions.append(b)
 }
 function line(host,text,tag='p'){const p=document.createElement(tag);p.textContent=text;host.append(p)}
 if(teacher){
   line(task,'课堂活动 · '+t.title,'h3')
   line(task,t.prompt)
   if(!active){
    const box=document.createElement('details')
    const summary=document.createElement('summary')
    summary.textContent=live.round?'设置下一轮问题':'调整本轮问题'
    const field=document.createElement('textarea')
    field.id='nextQuestion';field.rows=2;field.maxLength=200
    field.setAttribute('aria-label',summary.textContent)
    field.placeholder=materialFor(c).question
    field.value=live.nextQuestion
    field.oninput=()=>{live.nextQuestion=field.value}
    box.append(summary)
    line(box,'备课提示　'+trials[c.id].prompt)
    line(box,'沿用选项　'+t.steps.map(step=>step.name).join('、'))
    line(box,'仅本轮使用，留空采用备课原题。')
    box.append(field)
    if(live.nextQuestion)box.open=true
    actions.before(box)
   }
   if(live.round)line(feedback,'第 '+live.round+' 轮　已收到 '+(response?1:0)+' 份回应')
   if(response){
    line(feedback,'学员选择　'+t.steps[live.answer].name)
    if(live.reason)line(feedback,'选择理由　'+live.reason)
    if(live.reply)line(feedback,'已发送点评　'+live.reply)
    else if(active){
     const label=document.createElement('label')
     label.htmlFor='teacherNote'
     label.textContent='给学员的点评（选填）'
     const field=document.createElement('textarea')
     field.id='teacherNote';field.rows=2;field.maxLength=160;field.value=live.draft
     field.placeholder='写一句建议，学员可以在本轮查看。'
     field.oninput=()=>{live.draft=field.value;$('sendReply').disabled=!live.draft.trim()}
     feedback.append(label,field)
     addAction('sendReply','发送点评',!live.draft.trim())
    }
   }
   if(active)addAction('close','收起互动',false)
   else if(inside)addAction('open',live.round?'发起下一轮':'发起互动',false)
   else addAction('startDemo','模拟上课并发起互动',false)
 }else if(active&&!response){
   task.className='lesson'
   displayTrial(task,t,live.pick??0)
   task.querySelector('strong').textContent='课堂活动 · '+t.title
   const why=document.createElement('details')
   const summary=document.createElement('summary')
   summary.textContent='写下选择理由（选填）'
   const field=document.createElement('textarea')
   field.id='studentReason';field.rows=2;field.maxLength=160
   field.setAttribute('aria-label','选择理由')
   field.placeholder='和选择一起提交给老师'
   field.value=live.reason
   field.oninput=()=>{live.reason=field.value}
   why.append(summary,field)
   why.open=!!live.reason
   task.append(why)
   addAction('submit','提交选择',live.pick===null)
   if(sim)addAction('passToTeacher','提交并转到老师端',live.pick===null)
   const buttons=task.querySelectorAll('.choices button')
   buttons.forEach((b,index)=>{
    if(live.pick===null)b.setAttribute('aria-pressed','false')
    b.addEventListener('click',()=>{
     if(!slotFor(c).inside){drawClass();return}
     live.pick=index;$('submit').disabled=false
     if($('passToTeacher'))$('passToTeacher').disabled=false
    })
   })
   if(live.pick===null){task.querySelector('img').hidden=true;$('explain').textContent='请先选择一项。'}
 }else if(response){
   const choice=t.steps[live.answer]
   line(task,'第 '+live.round+' 轮 · 已提交「'+choice.name+'」','h3')
   line(task,t.prompt)
   line(feedback,live.reason?'我的理由　'+live.reason:'老师端已收到 1 份回应。')
   if(live.reply)line(feedback,'老师点评　'+live.reply)
   const image=document.createElement('img');image.src=choice.image;image.alt=choice.name;task.append(image)
   line(task,choice.answer)
 }else{
   line(task,live.phase==='closed'?'本轮已结束':'课堂互动尚未开放','h3')
   line(task,!inside&&(s.now<s.start||!sim)?'下次开课　'+stamp(s.next):live.phase==='closed'?'本轮未提交。':'老师发起后会自动显示题目和选项。')
 }
 currentRoom.state=roomPhase(s)
 // 本机角色控制靠近任务，手机与键盘不必穿过整个侧栏。
 const switcher=$('switchRole')
 if(active&&teacher||response){
  actions.append(switcher)
  switcher.className='quiet'
  if(teacher&&active&&!response)switcher.textContent='切到学员端作答'
  if(teacher&&live.reply)switcher.textContent='到学员端看点评'
 }
 if(active&&teacher&&!response)actions.prepend(switcher)
 if(teacher&&response&&active&&!live.reply)actions.append($('close'))
 const target={
  clock:$('demoClock'),
  open:switcher,
  switch:teacher?($('teacherNote')||(active?$('close'):$('open')||$('startDemo'))):task.querySelector('.choices button')||switcher,
  submit:switcher,passToTeacher:$('teacherNote'),sendReply:switcher,close:switcher
 }[reason]
 const fallback=focus&&$(focus)
 const candidate=target&&!target.disabled?target:fallback&&!fallback.disabled?fallback:switcher
 if(reason&&(reason!=='tick'||focus)){
  candidate.focus({preventScroll:true})
  candidate.scrollIntoView({block:'nearest'})
 }
 if(reason==='clock'||reason==='switch'||reason==='submit'||reason==='passToTeacher'||reason==='sendReply')$('modal').scrollTop=0
 if(document.activeElement===candidate&&candidate.getBoundingClientRect().bottom>innerHeight)candidate.scrollIntoView({block:'nearest'})
 scheduleBoundary(c,s)
}
let boundaryTimer
function scheduleBoundary(c,s){
 clearTimeout(boundaryTimer)
 if(s.sim)return
 const delta=(s.inside?s.end:s.next)-Date.now()
 boundaryTimer=setTimeout(()=>{if(classroomOpen()&&currentRoom.c===c)updateClock()},Math.max(1,delta+1))
}
function updateClock(){
 if(classroomOpen()){
   const s=slotFor(currentRoom.c)
   if(roomPhase(s)!==currentRoom.state)drawClass('tick')
   else $('clockRead').textContent=stamp(s.now)
 }
 document.querySelectorAll('.roomEntry').forEach(b=>{const label=roomLabel(course(b.dataset.id));if(b.textContent!==label)b.textContent=label})
}
setInterval(updateClock,1000)
document.addEventListener('visibilitychange',updateClock)

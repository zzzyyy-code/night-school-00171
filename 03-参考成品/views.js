// 课程介绍和练习。章节顺序与 handouts.js 一致。
const descriptions={
 A:'从一杯咖啡开始，把粉量、水量和入口的感受写在一起。下次只换一个条件，看看味道有什么变化。',
 B:'选一排熟悉的屋顶，观察天空从橙色过渡到蓝紫的过程。用几层水彩，留下傍晚亮灯的那一刻。',
 C:'沿着熟悉的街道走一小段，用手机拍下亮着的招牌、暗巷和路面反光。最后选三张，讲一个夜晚的故事。',
 D:'同一座阳台，上午和下午的光落在不同地方。试着把光照和花盆位置标在一张小图上。',
 E:'从街角的屋顶线开始，先看大的形状，再补上透视、明暗和经过的人。',
 F:'从日常录音里挑一小段，看看波形里的起伏和停顿，练习把声音剪在合适的位置。'
}
const notes=new Map()
const names=c=>c.lessons.split('|')
const parts=c=>done[c.id]?.size||0
const finished=(c,i)=>done[c.id]?.has(i)
function page(c,kind,body){
 const panel=$('modal')
 if(!panel.open)origin=document.activeElement
 panel.className='spread '+kind
 panel.setAttribute('aria-label',c.title+(kind==='reader'?' · 讲义':kind==='room'?' · 同步课堂':' · 课程详情'))
 panel.innerHTML='<nav class="bookNav"><div><button class="back" onclick="closePanel()"><span aria-hidden="true">‹</span> 返回选课</button><strong>晚间学社</strong><button onclick="schedule()">我的课表　'+selected.size+'</button></div></nav>'+body
 const warning=document.querySelector('body>.recordNotice')
 panel.querySelector('.bookNav').after(warning.cloneNode(true))
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 panel.querySelector('.back').focus({preventScroll:true})
}
function detail(c){preview(c,false)}
function preview(c,toTrial=true){
 const blocked=!has(c)&&conflicts(c).length>0
 const chapters=names(c).map((name,i)=>'<li>'+(has(c)?'<button data-chapter="'+i+'">'+name+'</button>':'<span>'+name+'</span>')+(finished(c,i)?'<em>已完成</em>':'')+'</li>').join('')
 const info='<section class="courseInfo"><div class="identity"><img src="art/'+c.id+'.svg" alt=""><div><p class="topic">'+c.topic+'课　共 '+names(c).length+' 节</p><h2>'+c.title+'</h2><div class="period">'+when(c)+'</div></div></div>'+
 '<div class="enrol"><div><strong>'+status(c)+'</strong>'+(has(c)?'<small>全班剩余名额　'+seats(c)+'</small>':'')+'</div>'+(blocked?'':mainAction(c))+'</div>'+(blocked?alertBox(c):'')+
 '<div class="classPlan"><strong>每周同步课堂 · 北京时间</strong><p>按上方时段上课。老师发起练习，学员实时回应。本机模拟师生，无远程音视频。</p>'+(has(c)?roomButton(c):'报名后可进入课堂，四节讲义随时可读。')+'</div><p class="intro">'+descriptions[c.id]+'</p><p class="outcome">结课作品　'+c.output+'</p></section>'
 const outline='<section class="outline"><h3>随课讲义 · '+(has(c)?'选择章节开始学习':'报名后可读')+'</h3><ol>'+chapters+'</ol></section>'
 page(c,'details','<div class="coursePage">'+info+'<section class="trialPanel"><div class="lesson" id="trial" tabindex="-1"></div><p class="trialHint">'+(has(c)?'这里仅展示示例。老师发起后，请到同步课堂作答。':'试听不占名额。报名后，老师会在同步课堂开放互动。')+'</p></section>'+outline+'</div>')
 displaySample($('trial'),trials[c.id],has(c))
 const infoLink=document.createElement('button')
 infoLink.textContent=has(c)?'查看课堂入口':'查看报名信息'
 infoLink.onclick=()=>{
  const block=document.querySelector(has(c)?'.courseInfo .classPlan':'.courseInfo .enrol')
  block.scrollIntoView({block:'center'})
  block.tabIndex=-1
  block.focus({preventScroll:true})
 }
 $('trial').after(infoLink)
 if(has(c)){
  document.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>learn(c,+b.dataset.chapter))
 }
 if(toTrial){
   const sample=$('trial')
   sample.focus({preventScroll:true})
   if(sample.getBoundingClientRect().bottom>innerHeight-60)sample.scrollIntoView({block:'start'})
 }
}
function learn(c,index){
 if(!has(c))return
 done[c.id]??=new Set()
 const labels=names(c)
 const next=labels.findIndex((_,i)=>!finished(c,i))
 const i=index??Math.max(0,next)
 if(!Number.isInteger(i)||i<0||i>=labels.length)return
 const count=parts(c),complete=finished(c,i)
 const links=labels.map((name,j)=>'<button class="unit" data-index="'+j+'" '+(i===j?'aria-current="step"':'')+'><span>'+(finished(c,j)?'✓':j+1)+'</span>'+name+(finished(c,j)?'<small>已完成</small>':'')+'</button>').join('')
 const left='<section class="syllabus"><div class="miniCover"><img src="art/'+c.id+'.svg" alt=""><div><h2>'+c.title+'</h2><p>已学 '+count+'/4 节　'+count*25+'%</p></div></div><progress max="4" value="'+count+'" aria-label="课程进度"></progress><div class="classPlan"><strong>每周同步课堂</strong><p>北京时区　'+when(c)+'</p>'+roomButton(c)+'</div><div class="unitList">'+links+'</div>'+btn('查看课程详情','detail',c,'toInfo')+'</section>'
 const chapter=materialFor(c).lessons[i]
 const trial='<p class="keyPoint"></p><div class="example"><strong>举个例子</strong><p></p></div>'
 const body='<section class="reading"><p class="number">课前预习与课后复习　·　第 '+(i+1)+' 节</p><h2 tabindex="-1">'+labels[i]+'</h2>'+trial+'<div class="practice"><h3>动手练习</h3><p></p></div><div class="turn"><button id="prev" '+(i?'':'disabled')+'>上一节</button><button id="mark" class="primary" '+(complete?'disabled':'')+'>'+(complete?'本节已完成':'标记本节完成')+'</button><button id="next">'+(i<3?'下一节':'我的课表')+'</button></div><div role="status" id="readStatus"></div></section>'
 page(c,'reader','<div class="learnPage">'+left+body+'</div>')
 {
   document.querySelector('.keyPoint').textContent=chapter.point
   document.querySelector('.example p').textContent=chapter.example
   document.querySelector('.practice p').textContent=chapter.task
   const key=c.id+'-'+i
   document.querySelector('.practice').insertAdjacentHTML('afterend','<div class="notebook"><label for="notes">练习记录</label><textarea id="notes" rows="4" placeholder="写下这次尝试和观察到的变化…" aria-describedby="noteHint"></textarea><small id="noteHint">可选填。仅用于本机复习，不会提交给老师。</small></div>')
   $('notes').value=notes.get(key)||''
   $('notes').oninput=e=>{notes.set(key,e.target.value);saveStudy()}
 }
 document.querySelectorAll('.unit').forEach(b=>b.onclick=()=>learn(c,+b.dataset.index))
 $('prev').onclick=()=>learn(c,i-1)
 $('next').onclick=()=>i<3?learn(c,i+1):schedule()
 $('mark').onclick=()=>finish(c,i)
 if(index!==undefined)document.querySelector('.reading h2').focus({preventScroll:true})
}
function finish(c,i){
 if(!has(c)||!Number.isInteger(i)||i<0||i>=4||finished(c,i))return
 done[c.id]??=new Set()
 done[c.id].add(i)
 saveStudy()
 render()
 if(!$('modal').classList.contains('reader'))return
 const panel=$('modal'),y=panel.scrollTop
 learn(c,i)
 $('readStatus').textContent=parts(c)===4?'四节课已全部完成。':'已记入课表，当前进度 '+parts(c)*25+'%。'
 panel.scrollTop=y
 $('next').focus()
}

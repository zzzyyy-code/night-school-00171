// 同一路径替换配置后，每次打开均重新载入本地文件。
const entry=document.currentScript.dataset.entry
const config=document.createElement('script')
config.src='trials.js?open='+Date.now()
function materialIssue(t){
 const filled=value=>typeof value==='string'&&value.trim()
 if(!t||!filled(t.title))return '请填写小节名称'
 if(!filled(t.prompt))return '请填写备课观察提示'
 if(!filled(t.label))return '请填写操作名称'
 if(t.question!==undefined&&!filled(t.question))return '请填写老师的提问'
 if(!Array.isArray(t.steps)||t.steps.length<2)return '请至少保留两档'
 if(t.sample!==undefined&&(!Number.isInteger(t.sample)||!t.steps[t.sample]))return '请重新指定试听示例'
 const names=new Set()
 for(const [i,step] of t.steps.entries()){
  const prefix='第 '+(i+1)+' 档'
  if(!filled(step?.name))return prefix+'缺少按钮文字'
  if(names.has(step.name.trim()))return prefix+'的按钮文字与前面重复'
  names.add(step.name.trim())
  if(!filled(step.answer))return prefix+'缺少选中后的解释'
  if(!filled(step.image))return prefix+'缺少图片'
 }
 if(t.lessons!==undefined){
  if(!Array.isArray(t.lessons)||t.lessons.length!==4)return '请提供四节讲义'
  for(const [i,unit] of t.lessons.entries()){
   for(const [key,label] of [['point','要点'],['example','示例'],['task','练习']]){
    if(!filled(unit?.[key]))return '讲义 '+(i+1)+' 缺少'+label
   }
  }
 }
 return ''
}
function loadError(detail){
 const error=document.createElement('p')
 error.setAttribute('role','alert')
 error.textContent=(typeof detail==='string'?detail+'。':'')+'未能载入课程。请检查同目录的 trials.js 是否完整，再重新打开。'
 document.body.prepend(error)
}
config.onerror=loadError
config.onload=()=>{
 if(typeof trials==='undefined'||!trials)return loadError()
 for(const c of courses){
  const issue=materialIssue(trials[c.id])
  if(issue)return loadError('《'+c.title+'》'+issue)
 }
 const edition=typeof trialEdition==='undefined'?'原始版':trialEdition
 document.getElementById('edition').textContent='课程配置　'+edition
 const script=document.createElement('script')
 script.src=entry==='editor'?'editor.js':'app.js'
 script.onerror=loadError
 document.body.append(script)
}
document.body.append(config)

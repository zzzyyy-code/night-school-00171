// 只保存本机学习记录，不保存课堂、演示时间或师生身份。
const recordKey='wanjian.study.v1'
let memoryOnly=false,readBlocked=false
function recordNotice(text){
 for(const host of document.querySelectorAll('.recordNotice')){
  host.textContent=text
  host.hidden=!text
 }
}
function saveStudy(){
 if(readBlocked)return
 try{
  const data={version:1,ids:[...selected],units:Object.entries(done).map(([id,values])=>[id,[...values]]),notes:[...notes]}
  localStorage.setItem(recordKey,JSON.stringify(data))
  memoryOnly=false
  recordNotice('')
 }catch{
  memoryOnly=true
  recordNotice('本次更改未能保存。可继续学习，刷新后可能恢复到上次保存的状态。')
 }
}
function restoreStudy(){
 let raw
 try{raw=localStorage.getItem(recordKey)}
 catch{
  readBlocked=memoryOnly=true
  recordNotice('无法读取本机记录。为保护旧记录，本页暂不写入，刷新后本次更改会丢失。')
  return
 }
 if(raw==null)return
 let data
 try{data=JSON.parse(raw)}catch{}
 if(!data||data.version!==1){
  recordNotice('本机存档无法识别，已从空课表开始。')
  return
 }
 let skipped=false
 function entries(list){
  if(Array.isArray(list))return list
  skipped=true
  return []
 }
 const available=id=>Number(course(id)?.remaining)>0
 const ids=new Set()
 for(const id of entries(data.ids)){
  if(!available(id)||ids.has(id)){skipped=true;continue}
  ids.add(id)
 }
 // 课表中互相冲突的报名均待重新选择，不按文件顺序替学员决定去留。
 for(const id of ids){
  const a=course(id)
  if([...ids].some(key=>{
   const b=course(key)
   return key!==id&&a.weekday===b.weekday&&a.start<b.end&&b.start<a.end
  })){skipped=true;continue}
  selected.add(id)
 }
 for(const pair of entries(data.units)){
  if(!Array.isArray(pair)||pair.length!==2||!available(pair[0])){skipped=true;continue}
  const [id,items]=pair
  done[id]??=new Set()
  for(const i of entries(items)){
   if(!Number.isInteger(i)||i<0||i>=names(course(id)).length||done[id].has(i)){skipped=true;continue}
   done[id].add(i)
  }
 }
 const keys=new Set(courses.filter(c=>available(c.id)).flatMap(c=>names(c).map((_,i)=>c.id+'-'+i)))
 for(const pair of entries(data.notes)){
  if(!Array.isArray(pair)||pair.length!==2||!keys.has(pair[0])||typeof pair[1]!=='string'||notes.has(pair[0])){skipped=true;continue}
  notes.set(pair[0],pair[1])
 }
 if(skipped)recordNotice('已恢复有效记录，跳过了异常或冲突的条目。请核对课表、进度和笔记。')
}
function clearStudy(){
 try{localStorage.removeItem(recordKey);memoryOnly=readBlocked=false;recordNotice('')}
 catch{memoryOnly=true;recordNotice('本页已重置，但无法删除本机存档。刷新后可能丢失本次更改，旧记录也可能恢复。')}
}

// 公开试听和复习只渲染一个图文示例。完整选项仅在开放的课堂及备课预览中创建。
function displaySample(root,trial,enrolled){
 const sample=trial.steps[trial.sample]||trial.steps[0]
 const title=document.createElement('strong')
 title.textContent=(enrolled?'课前回顾 · ':'试听 · ')+trial.title
 const label=document.createElement('p')
 label.textContent='讲解示例　'+trial.label+' · '+sample.name
 const picture=document.createElement('img')
 picture.id='demo'
 picture.hidden=!sample.image
 if(sample.image)picture.src=sample.image
 picture.alt=label.textContent
 const explanation=document.createElement('p')
 explanation.id='explain'
 explanation.textContent=sample.answer
 root.replaceChildren(title,label,picture,explanation)
}
function displayTrial(root, trial, initial=0) {
  root.replaceChildren()
  function add(parent,tag,text=''){
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  if(!trial?.steps?.length){add(root,'p','本节试听暂未开放。');return}
  add(root,'strong','试听 · '+trial.title)
  add(root,'p',trial.prompt)
  const group=add(root,'div')
  group.className='choices'
  group.setAttribute('role','group')
  group.setAttribute('aria-label',trial.label)
  add(group,'span',trial.label)
  const image=add(root,'img')
  image.id='demo'
  const result=add(root,'p')
  result.id='explain'
  result.setAttribute('aria-live','polite')
  const buttons=trial.steps.map((step,i)=>{
    const button=add(group,'button',step.name)
    button.type='button'
    button.onclick=()=>select(i)
    return button
  })
  function select(i){
    const step=trial.steps[i]
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===i)))
    image.hidden=!step.image
    if(step.image)image.src=step.image
    image.alt=trial.title+'，'+trial.label+'选中'+step.name
    result.textContent=step.answer
  }
  select(initial)
}

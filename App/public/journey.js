'use strict'
// A preview never changes the followed route, the pin or a lesson result.
let mapUnit=null, pathView='map', mapSearch='', mapFilter='all'
const unitName=n=>n===-1?'Starter':'Unit '+n
const unitSkills=n=>C.journey[String(n)]
// The focus path shows the units its lessons belong to; the full path shows the course's stages.
const focusUnits=()=>[...new Set(C.routes.focus.map(k=>L[k].unit))].filter(n=>unitSkills(n))
const chunk=(a,size)=>!a.length?[]:a.length<=size?[a]:Array.from({length:Math.ceil(a.length/size)},(_,i)=>a.slice(i*size,i*size+size))
const mapStages=()=>planTab==='focus'
    ?chunk(focusUnits(),10).map((units,i,all)=>({label:(C.meta.focusLabel||'Focus path')+(all.length>1?' · part '+(i+1):''),units}))
    :C.stages.filter(s=>s.units.some(n=>unitSkills(n)))
const allUnits=()=>[...new Set(C.stages.flatMap(s=>s.units))]
const unitCore=(n,route=planTab)=>C.routes[route].filter(k=>L[k].unit===n).map(k=>L[k])
const mapDone=n=>unitCore(n).length>0&&unitCore(n).every(s=>isDone(s.id))
const mapNext=()=>C.routes[planTab].includes(S.current)?L[S.current]:
    L[C.routes[planTab].find(available)]||L[C.routes[planTab].at(-1)]
const nextInUnit=n=>unitCore(n).find(s=>s.id===S.current)||unitCore(n).find(s=>available(s.id))||unitCore(n)[0]
const mapHash=n=>'#path/'+(planTab==='focus'&&focusUnits().includes(n)?'focus/':'')+n
const skillLink=(n,label)=>`<a class="link" href="#path/${n===-1||!allUnits().includes(n)?'focus/':''}${n}">${esc(label)} ${icon('ArrowRight',16)}</a>`

function readUnitHash(){
    const match=location.hash.match(/^#path\/(focus\/)?(-?\d{1,2})$/)
    if(match&&unitSkills(Number(match[2]))){
        mapUnit=Number(match[2])
        planTab=(match[1]&&focusUnits().includes(mapUnit))||!allUnits().includes(mapUnit)?'focus':'full'
        pathView='map'
    }else if(location.hash==='#path/list')pathView='list'
    else if(location.hash==='#path'){
        pathView='map';planTab=S.route;mapUnit=null
    }
}
function replaceMapHash(){
    history.replaceState(null,'',pathView==='list'?'#path/list':mapHash(mapUnit))
}
function topography(){
    const contour=(x,y,angle,scale)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${
       Array.from({length:9},(_,i)=>`<path transform="scale(${.35+i*.16})" vector-effect="non-scaling-stroke" d="M0-68C27-77 78-66 91-41S102 0 80 31 41 80 22 69-7 44-39 51-98 39-105 3-80-37-55-42-25-66 0-68Z"/>`).join('')
    }</g>`
    const fir=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-11" stroke="#668874" stroke-width="2.4"/><path d="M-8-5 0-27 8-5Z" fill="#86aa88"/><path d="M0-27 8-5H0Z" fill="#639377"/></g>`
    return `<svg aria-hidden="true" class="contours" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" fill="none">
      <path d="M-50 76Q56-2 207 70T489 37L725-12V-50H-50Z" fill="#deebd4"/>
      <path d="M640 340C516 372 595 455 396 507H680Z" fill="#d7e8cc"/>
      <g stroke="#9eb591" stroke-width="1" opacity=".35">${contour(41,384,0,1.15)}${contour(286,-60,-28,1.4)}${contour(636,169,-46,1.08)}${contour(462,494,-20,.9)}</g>
      <path d="M244 493C252 445 303 454 308 421S345 382 355 324 434 263 421 210 455 178 515 140 502 79 566-18" stroke="#a2cdd0" stroke-width="5" opacity=".6"/>
      <path d="M216 506C210 474 256 464 277 449S315 435 323 415 303 407 292 418 267 430 254 451C240 465 199 469 185 496" fill="#b7d9d9"/>
      <g opacity=".75">${[[26,217,.74],[50,219,.95],[37,231,1.2],[322,46,.7],[334,53,.85],[558,325,.8],[573,322,1],[584,334,.95],[563,339,1.1],[580,457,.7],[596,451,.9],[93,65,.78],[105,61,.6]].map(t=>fir(...t)).join('')}</g>
      <g transform="translate(560 22)"><path d="M0 45 31 0 60 42Z" fill="#9fb9a7"/><path d="M31 0 60 42 42 41Z" fill="#80a29a"/><path d="M17 20 31 0 44 19 34 15 29 20 25 16Z" fill="#fffef5"/><path d="M-20 47 5 17 28 47Z" fill="#b6c8ab"/><path d="M5 17 28 47 15 47Z" fill="#96b399"/></g>
    </svg>`
}
function trailShape(count){
    // One continuous serpentine trail. Each row reverses direction.
    const patterns={1:[1],2:[2],3:[3],4:[2,2],5:[3,2],6:[3,3],7:[2,3,2],8:[3,2,3],9:[3,3,3],10:[2,3,3,2]}
    const rows=patterns[count]||[count]
    if(rows.length===1){
        const xs=count===1?[50]:count===2?[24,76]:[16,50,84]
        return {points:xs.map((x,i)=>[x,46+(i%2===1?-6:0)]),rows:1}
    }
    const points=rows.flatMap((size,j)=>{
        let xs=size===1?[50]:size===2?[24,76]:[16,50,84]
        if(count===10&&j===0)xs=[19,65]
        if(count===10&&j===3)xs=[16,64]
        if(j%2)xs=xs.reverse()
        return xs.map((x,i)=>[x,(rows.length===2?22:12)+j*((rows.length===2?47:70)/(rows.length-1))+(i%2===1?-4:0)])
    })
    return {points,rows:rows.length}
}
function trail(stage){
    const {points,rows}=trailShape(stage.units.length)
    const done=stage.units.map(mapDone)
    const current=mapNext()?.unit
    const lines=points.slice(1).map(([x,y],i)=>{
        const [a,b]=points[i]
        const c=y-b>10?(a<50?2:98):a+(x-a)*.38
        const d=y-b>10?`M${a} ${b} C${c} ${b} ${c} ${y} ${x} ${y}`:
            `M${a} ${b} C${c} ${b-5} ${x+(a-x)*.42} ${y+3.5} ${x} ${y}`
        return `<path vector-effect="non-scaling-stroke" d="${d}" class="${done[i]?'walked':''}"/>`
    }).join('')
    return `<div class="trail rows-${rows}">
      ${topography()}
      <svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g class="road">${lines}</g><g class="dots">${lines}</g></svg>
      ${stage.units.map((n,i)=>{
         const isNext=n===current&&unitCore(n).some(s=>available(s.id))
         const point=points[i]
         return `<button data-do="unit" data-val="${n}" class="stop ${n===mapUnit?'selected':''} ${done[i]?'passed':''} ${isNext?'here':''}" style="left:${point[0]}%;top:${point[1]}%" aria-pressed="${n===mapUnit}" aria-controls="unit-info" aria-label="${unitName(n)} · ${esc(unitSkills(n).label)}${done[i]?' · complete':isNext?' · up next':''}">
           <span class="pin">${done[i]?icon('Check',21):n===-1?icon('Flag',20):unitSkills(n).rest?icon('Mountain',19):n}${isNext?'<i></i>':''}</span>
           <span class="pin-label">${esc(unitSkills(n).label)}</span></button>`
      }).join('')}
    </div>`
}
const examplesFor=n=>C.jobs.jobs.filter(j=>j.units?.includes(n))
function roleLink(n,id){
    const jobs=examplesFor(n)
    if(!jobs.length)return ''
    return `<div class="role-examples">${smallLink('jobs/'+(id||n),jobs.length+' role '+(jobs.length===1?'example':'examples'))}</div>`
}
function jobUses(n,proof=true){
    const u=unitSkills(n)
    if(u.rest)return `<p>${esc(u.proof)}</p>`
    return showRoleUses(u,proof)
}
function unitDetails(){
    const n=mapUnit,u=unitSkills(n),next=nextInUnit(n),group=unitCore(n),count=group.filter(l=>isDone(l.id)).length
    const stops=mapStages().flatMap(s=>s.units),after=stops[stops.indexOf(n)+1]
    return `<div class="line"><span class="eyebrow">${unitName(n)} · ${u.rest?'Rest':'Skill to practise'}</span>
         ${group.length?flag(`${count} / ${group.length} done`,count===group.length?'lime':''):''}</div>
      <h2>${esc(u.skill)}</h2>
      <div class="unit-go">${next?btn('lesson',isDone(next.id)?'Revisit lesson':S.status[next.id]==='partial'?'Continue lesson':'Open lesson','BookOpen','btn primary',next.id)+btn('jump','See lessons','ArrowDown','link','unit-lessons'):after!==undefined?btn('unit','Go to '+unitName(after),'ArrowRight','btn primary',after):''}</div>
      ${next?`<small class="next-hint">${esc(next.title)} · ${mins(next.minutes)}</small>`:''}
      ${jobUses(n)}${roleLink(n)}`
}
function unitLessons(){
    const n=mapUnit,u=unitSkills(n),core=unitCore(n)
    if(!core.length)return ''
    const extra=C.lessons.filter(s=>s.unit===n&&!core.some(k=>k.id===s.id))
    const makeRow=s=>row(s,0,[s.assignment?.split(' · ')[0],categories[s.kind],C.modes[s.mode][0]!==categories[s.kind]?C.modes[s.mode][0]:'',mins(s.minutes),S.status[s.id]==='partial'?'In progress':S.status[s.id]==='skipped'?'Skipped':''].filter(Boolean).join(' · '))
    const other=extra.length?`<div class="unit-extras"><h3>Also in this unit</h3><small>Optional for this path. Open any exercise without switching routes.</small>${extra.map(makeRow).join('')}</div>`:''
    return `<section class="panel unit-lessons" tabindex="-1" id="unit-lessons">
      <div class="line wrap"><h2>${unitName(n)} · ${esc(u.label)}</h2><span class="hint">${core.length} ${core.length===1?'lesson':'lessons'} · ${mins(total(core))}</span></div>
      ${rowsByTopic(n,core,makeRow)}${other}
      <div class="trail-foot">${u.skills.length?smallLink('skills/'+n,'Review skills for this unit'):''}${nextStop(n)!==undefined?btn('unit','Next unit','ArrowRight','link',nextStop(n)):''}</div></section>`
}
function nextStop(n){
    const stops=mapStages().flatMap(s=>s.units)
    return stops[stops.indexOf(n)+1]
}
function stageNav(stages,i){
    return `<div class="stage-head">
      <div class="line"><div class="eyebrow">${planTab==='focus'?'Focus path'+(stages.length>1?' · Part '+(i+1)+' of '+stages.length:''):'Full path · Stage '+(i+1)+' of '+stages.length}</div>
        ${stages.length>1?`<div class="flex">${btn('stage','','ChevronLeft','icon-btn',i-1,'aria-label="Previous stage" '+(i?'':'disabled'))}${btn('stage','','ChevronRight','icon-btn',i+1,'aria-label="Next stage" '+(i===stages.length-1?'disabled':''))}</div>`:''}</div>
      ${stages.length>1?`<div class="stage-picker">
        <span aria-hidden="true">${esc(stages[i].label)} <span>Units ${stages[i].units[0]}–${stages[i].units.at(-1)}</span></span>${icon('ChevronDown',19)}
        <select id="stage-choice" aria-label="Select stage">${stages.map((s,j)=>option(j,s.label+'  ·  '+s.units[0]+'–'+s.units.at(-1),i)).join('')}</select></div>`:`<h2>${esc(stages[0]?.label||'Your path')}</h2>`}
    </div>`
}
function jumpTo(id){
    const el=document.getElementById(id)
    if(!el)return
    for(let parent=el.closest('details');parent;parent=parent.parentElement?.closest('details'))parent.open=true
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function pickUnit(n,fromStage=false){
    if(!unitSkills(n))return
    mapUnit=n
    const goTop=window.scrollY>$('#unit-info')?.getBoundingClientRect().height
    replaceMapHash()
    paintTrail()
    if(fromStage||goTop){
        $('#map-section').scrollIntoView({block:'start'})
        if(fromStage)$('#stage-choice')?.focus({preventScroll:true})
    }else if(getComputedStyle($('.trail-layout')).gridTemplateColumns.split(' ').length===1){
        jumpTo('unit-info')
    }else $('.stop.selected')?.focus({preventScroll:true})
}
function paintTrail(){
    const stages=mapStages()
    if(!stages.length){$('#map-section').innerHTML=empty('Route','No units on this path yet','Ask your assistant to add lessons and stages to your course.');return}
    let i=stages.findIndex(s=>s.units.includes(mapUnit))
    if(i===-1){mapUnit=mapNext()?.unit??stages[0].units[0];i=stages.findIndex(s=>s.units.includes(mapUnit))}
    if(i===-1){i=0;mapUnit=stages[0].units[0]}
    $('#map-section').innerHTML=`${C.milestones.length?labRibbon():''}<div class="trail-layout"><article class="panel terrain">${stageNav(stages,i)}
          ${trail(stages[i])}
          <div class="legend"><span><i class="lg-current"></i>Up next</span><span><i class="lg-selected"></i>Selected</span><span>${icon('CircleCheck',17)}Done</span>${planTab==='focus'&&allUnits().length>focusUnits().length?btn('plan','All '+allUnits().length+' units','ArrowRight','link','full'):''}</div></article>
       <section class="panel unit-info" id="unit-info" tabindex="-1" aria-live="polite">${unitDetails()}</section></div>
       ${unitLessons()}`
    if($('#stage-choice'))$('#stage-choice').onchange=e=>pickUnit(stages[Number(e.target.value)].units[0],true)
}
function routeSearch(){
    const list=pathView==='list',q=mapSearch.trim().toLowerCase()
    const shortcuts=$('.mobile-route-start')
    if(shortcuts)shortcuts.hidden=Boolean(q)
    if(!list&&!q){
        $('#map-section').hidden=false
        $('#lookup').hidden=true
        return
    }
    $('#map-section').hidden=true
    $('#lookup').hidden=false
    const words=q.replace(/\b(task|unit|chapter|ch)[. ]*0*(\d+)\b/g,(_,type,n)=>(type==='ch'?'chapter':type)+n).split(/\s+/)
    const results=[...C.lessons,...C.certLessons].filter(s=>{
        if(list&&mapFilter!=='all'){
            if(mapFilter==='route'?!C.routes[planTab].includes(s.id):
               ['done','skipped'].includes(mapFilter)?S.status[s.id]!==mapFilter:s.kind!==mapFilter)return false
        }
        if(!q)return list&&mapFilter!=='route'||C.routes[planTab].includes(s.id)
        const text=[s.title,s.id,'unit '+s.unit,s.assignment,s.task,s.refs,s.delivery,s.intro?.topic,...(s.career||[]).flatMap(m=>[m.role,C.roles[m.role]?.name,m.proof]),...s.steps,s.provider,s.credential,unitSkills(s.unit)?.skill].join(' ').toLowerCase().replace(/\b(task|unit|chapter) (\d+)\b/g,'$1$2')
        return words.every(w=>/^(chapter|unit|task)\d+$/.test(w)?new RegExp('\\b'+w+'\\b').test(text):text.includes(w))
    })
    const blocks=new Map()
    for(const s of results){
        const label=s.credential?s.provider+' · '+credential(s.credential)?.title:unitName(s.unit)+' · '+(unitSkills(s.unit)?.label||'')
        if(!blocks.has(label))blocks.set(label,[])
        blocks.get(label).push(s)
    }
    $('#lookup').innerHTML=results.length?`<div class="path-head"><p><b>${results.length} ${results.length===1?'lesson':'lessons'}</b> · ${list&&mapFilter==='route'?'Selected path':'All learning tracks'}</p>${q?btn('clearpath','Clear search','X','link'):''}</div>
      <div id="paths">${[...blocks].map(([label,rows],i)=>`<details class="panel group" ${(q&&results.length<40)||i===0||rows.some(s=>s.id===S.current)?'open':''}>
        <summary><div class="words"><strong class="index">${esc(label)}</strong><small>${rows.length} ${rows.length===1?'lesson':'lessons'} · ${mins(total(rows))}</small></div>
        <span class="done-n">${rows.filter(s=>isDone(s.id)).length} / ${rows.length}</span>${icon('ChevronDown')}</summary>
        ${rows.map(s=>row(s,0,[s.assignment?.split(' · ')[0],categories[s.kind],C.modes[s.mode][0],mins(s.minutes),!C.routes[planTab].includes(s.id)?'Extra':''].filter(Boolean).join(' · '))).join('')}</details>`).join('')}</div>`:
        empty('Search','No matching lessons','Try a topic, “Chapter 2” or a unit number.',btn('clearpath','Clear filters','X','btn'))
}
function pathPage(){
    if(/^#path\/roles(?:\/|$)/.test(location.hash))return portfolioPage()
    if(location.hash==='#path/guide')return courseGuide()
    if(/^#path\/delivery(?:\/|$)/.test(location.hash))return deploymentOverview()
    const list=pathView==='list',ids=C.routes[planTab],complete=ids.filter(isDone).length
    view.innerHTML=`<div class="trail-controls filters">
        <div class="tabs switch-view">${btn('pathview','Map','Route',list?'':'on','map',`aria-pressed="${!list}"`)}${btn('pathview','List','List',list?'on':'','list',`aria-pressed="${list}"`)}</div>
        ${searchBox('lesson-search','Search lessons, tasks or chapters')}
        ${list?`<select id="kinds" aria-label="Type of lesson">${[['all','All lessons'],['route','On this path'],...Object.entries(categories).filter(x=>x[0]!=='other'),['skipped','Skipped'],['done','Completed']].map(([id,name])=>option(id,name,mapFilter)).join('')}</select>`:''}
        <select id="plan-select" aria-label="Preview a learning path">${option('focus','Focus path',planTab)}${option('full','Full path',planTab)}</select>
     </div>
     <div class="trail-summary"><div class="flex"><span><b>${complete} of ${ids.length}</b> lessons done</span>${meter(complete,ids.length)}<span>${mins(total(ids.filter(available).map(id=>L[id])))} left</span></div>
        <div class="guide-link">${Object.keys(C.roles).length?smallLink('path/roles','Role portfolio'):''}${smallLink('path/guide','Course review')}${planTab!==S.route?btn('follow','Follow this path','Route','btn slim',planTab):`<span class="flex">${icon('CheckCheck',17)} Your active path</span>`}</div></div>
     ${!list&&mapNext()?`<div class="mobile-route-start">${btn('lesson','Next · '+esc(mapNext().title),'BookOpen','btn slim',mapNext().id)}${btn('jump','Selected unit','ArrowDown','link','unit-info')}</div>`:''}
     <div id="map-section"></div><div id="lookup" hidden></div>`
    paintTrail()
    const input=$('#lesson-search')
    input.value=mapSearch
    input.oninput=()=>{mapSearch=input.value;routeSearch()}
    $('#plan-select').onchange=e=>switchRoutePreview(e.target.value)
    if($('#kinds'))$('#kinds').onchange=e=>{mapFilter=e.target.value;routeSearch()}
    routeSearch()
}
function switchRoutePreview(route){
    planTab=route;mapUnit=mapNext()?.unit;mapSearch='';mapFilter='all'
    replaceMapHash()
    pathPage()
}
function choosePathView(to){
    pathView=to;mapSearch='';mapFilter='all'
    replaceMapHash();pathPage()
    $('.switch-view .on').focus({preventScroll:true})
}
function courseGuide(){
    const g=C.guide
    const core=C.routes.full.map(k=>L[k]),focus=C.routes.focus.map(k=>L[k])
    const cards=g.stages?.length?g.stages:C.stages.map(st=>({from:Math.min(...st.units),to:Math.max(...st.units),title:st.label,detail:st.description||'',lesson:C.routes.full.find(k=>st.units.includes(L[k].unit))}))
    const scope=Object.values(C.resources),books=scope.filter(r=>r.kind==='Book'),videos=scope.filter(r=>r.kind==='Video'),free=scope.filter(r=>!['paid','library'].includes(r.cost))
    const weeks=S.target?`At ${hrs(S.target)}${S.target===S.stretch?'':'–'+hrs(S.stretch)} hours a week, allow ${Math.ceil(total(core)/S.stretch)}${S.target===S.stretch?'':'–'+Math.ceil(total(core)/S.target)} active weeks before extra practice.`:'Go at your own pace.'
    const intro=g.intro?.length?g.intro:['Start each new topic with a worked example. Practise with help and move to the independent task when ready.']
    view.innerHTML=`<div class="stack guide"><a class="link" href="#path">${icon('ArrowLeft',16)} Return to the map</a>
     <section class="panel guide-intro"><div class="eyebrow">Course review</div>
       <h2>${esc(g.title||'What you’ll be able to show')}</h2>
       ${intro.map(t=>`<p>${esc(t)}</p>`).join('')}
       ${Object.keys(C.roles).length?roleNavigation():''}
       <div class="actions">${C.lessons.some(t=>t.delivery)?smallLink('path/delivery/full',esc(deliveryName())):''}${C.jobs.jobs.length?smallLink('jobs','Role examples'):''}${smallLink('skills','Assess your skills')}${smallLink('voice','Voice benchmark')}</div>
     </section>
     <div class="guide-lengths">
       <section class="panel"><div class="eyebrow">Full personal path</div><h2>${mins(total(core))} · ${core.length} lessons</h2><p>${weeks} Includes ${mins(total(core.filter(s=>s.mode==='A')))} scheduled for independent practice. Work study, credentials, writing and extra practice are separate.</p>${core[0]?skillLink(core[0].unit,'Start at the beginning'):''}</section>
       <section class="panel"><div class="eyebrow">Shorter focus path</div><h2>${mins(total(focus))} · ${focus.length} lessons</h2><p>${esc(g.focus||'The quickest route to your first piece of evidence. The two paths share progress. You can preview either without switching.')}</p>${smallLink('path/focus/'+(focus[0]?.unit??0),'Preview the focus path')}</section>
     </div>
     ${cards.length?`<section class="panel guide-stages"><h2>What each stage builds</h2>
       ${cards.map(({from,to,title,detail,lesson})=>{
         const chunk=core.filter(s=>s.unit>=from&&s.unit<=to)
         return `<div class="guide-stage"><div><span>Units ${from}–${to}</span><small>${mins(total(chunk))}</small></div><div><h3>${esc(title)}</h3><p>${esc(detail)}</p><div class="actions">${unitSkills(from)?skillLink(from,'View stage'):''}${L[lesson]?btn('lesson',esc(L[lesson].title),'BookOpen','link',lesson):''}</div></div></div>`
       }).join('')}
     </section>`:''}
     ${g.gaps?.length?`<section class="panel guide-gaps"><h2>Where to go deeper</h2>
       <p>${esc(g.gapsIntro||'Use these checks before making a claim in an application.')}</p>
       ${g.gaps.map(({title,detail,ids})=>`<h3>${esc(title)}</h3><p>${esc(detail)}</p><div class="refList">${(ids||[]).filter(k=>L[k]).map(lessonButton).join('')}</div>`).join('')}
     </section>`:''}
     <section class="panel"><h2>Read and practise</h2><p>The lesson library has ${scope.length} references, ${free.length} of them free${books.length?', including '+books.length+' book assignments':''}${videos.length?' and '+videos.length+' videos':''}. They are matched to exercises.</p>
       <div class="actions">${books.length?smallLink('library/books','Find a chapter'):''}${videos.length?smallLink('library/video','Find a video'):''}${smallLink('library/assigned','All references')}${C.credentials.length?smallLink('certs','Certifications'):''}</div>
     </section></div>`
}

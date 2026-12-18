'use strict'
const courseRoute=key=>C.routes[S.route].includes(key)?C.routes[S.route]:C.routes.full.includes(key)?C.routes.full:C.routes.focus.includes(key)?C.routes.focus:[]
const stepLabel=s=>s.verification?'Run and verify':s.intro?'Learn':s.mode==='A'?'Try independently':s.mode==='H'?'Review':s.mode==='O'?'Live demo':s.mode==='C'?'Build together':''
const cardSource={local:'Local',dashboard:'Cloud dashboard',account:'Your account',publish:'Public deployment',remove:'Cloud cleanup'}
const cardIcon={local:'Laptop',dashboard:'CloudCheck',account:'UserRound',publish:'CloudCheck',remove:'CloudOff'}

function startHere(s){
    const previous=s.learnFirst||[]
    const assessment=['A','H','O','X'].includes(s.mode)
    let html=''
    if(previous.length){
        const complete=previous.filter(isDone).length
        html=`<section id="prepare" class="panel prerequisites" tabindex="-1">
             <div class="line wrap"><h2>${assessment?'Learn before you start':'Builds on'}</h2><small>${complete} of ${previous.length} completed</small></div>
             ${assessment?`<p>${s.mode==='X'?'Check your chosen provider’s requirements before booking.':s.type==='assessment'?'Review only what you tried. Untouched skills stay unassessed.':'Use the guided example first. Start the independent attempt only when you feel ready.'}</p>`:''}
             ${previous.filter(k=>L[k]).map(k=>row(L[k],0,(isDone(k)?'Completed':S.status[k]==='partial'?'Continue learning':'Guided practice')+' · '+mins(L[k].minutes))).join('')}
           </section>`
    }
    if(s.intro){
        const i=s.intro
        html+=`<section id="understand" class="panel explain-first" tabindex="-1">
            <div class="eyebrow">${icon('BookOpen',17)} Learn the idea</div>
            <h2>${esc(i.topic)}</h2>
            <p>${esc(i.idea)}</p>
            <div class="worked"><h3>Worked example</h3><p>${esc(i.example)}</p></div>
            <h3>Try it with help</h3><p>${esc(i.practice)}</p>
            <details class="reveal"><summary>Walk through the result</summary><p>${esc(i.reveal)}</p></details>
        </section>`
    }
    return html
}
const isCleanup=t=>t.title.startsWith('Remove this practice')||t.title.startsWith('Stop the local model')
function studyMaterials(s){
    const files=s.sources||[]
    const commands=s.how||[]
    let html=''
    if(files.length){
        html=`<section id="source" class="panel lab-sources" tabindex="-1">
           <h2>Source files</h2>
<p class="hint">Inspect the examples used by the commands. You can read them here without finding a folder.</p>
           ${files.map((source,i)=>`<details><summary>${icon('FileText',16)} <span>${esc(source.name)}</span></summary>
                  <pre role="group" tabindex="0" aria-label="${esc(source.name)}">${esc(source.text)}</pre>
                  ${btn('lessonCopy','Copy file contents','Copy','link','sources/'+i)}</details>`).join('')}
        </section>`
    }
    if(commands.length){
        const live=commands.some(i=>i.where==='publish')
        const cleanup=commands.findIndex(isCleanup)
        const compact=Boolean(s.commandSteps?.length)
        const tag=compact?'details':'section'
        html+=`<${tag} id="commands" class="panel lab-commands" tabindex="-1">
          ${compact?`<summary>All commands and expected results (${commands.length})</summary>`:''}
          <div class="line wrap"><h2>${live?'Run the public release':'Run it on your Mac'}</h2>${flag(live?(s.platform||'Free account'):'Terminal',live?'lime':'')}</div>
          <p class="hint">Copy one command at a time into Terminal and press Return. Copying never runs a command. ${live?'Only you sign in, publish and remove the public demo.':'Each example includes the result to look for.'}</p>
          ${live?`<div class="lab-cloud-links">${(s.platformLinks||[]).map(([t,u])=>url(u,t)).join('')}${btn('jump','Go to cleanup','CloudOff','link','cleanup')}</div><p class="hint">Use only the supplied fictional examples. Stop at any request for a card or upgrade.</p>`:''}
          ${cleanup>=0?btn('jump','Jump to cleanup','ArrowDownToLine','link','cleanup'):''}
          ${commands.map((cmd,i)=>`<article class="run-card run-${cmd.where}" id="${i===cleanup||cmd.where==='remove'?'cleanup':'command-'+i}" tabindex="-1">
             <div class="line wrap"><span class="run-area">${icon(cardIcon[cmd.where]||'Laptop',16)} ${cardSource[cmd.where]||'Local'}</span>
             ${cmd.code?btn('lessonCopy','Copy command','Copy','btn slim','how/'+i,'aria-label="Copy command '+(i+1)+'"'):''}</div>
             <h3>${i+1}. ${esc(cmd.title)}</h3>
             ${cmd.code?`<pre role="group" tabindex="0" aria-label="${esc(cmd.title)}">${esc(cmd.code)}</pre>`:''}
             <p>${esc(cmd.expect)}</p></article>`).join('')}
        </${tag}>`
    }
    return html
}
function nextInSequence(s){
    const ids=courseRoute(s.id), index=ids.indexOf(s.id)
    const next=index>=0?L[ids[index+1]]:null
    if(!next||!s.intro)return ''
    return `<div class="after-study"><div class="eyebrow">Coming up · ${esc(stepLabel(next)||C.modes[next.mode][0])}</div>
       ${row(next,0,lessonMeta(next)+' · '+mins(next.minutes))}</div>`
}
function classGroups(items){
    const groups=[]
    for(const t of items){
        const heading=C.foundationSections.find(v=>v.key===t.id)
        if(heading||!groups.length)groups.push({label:heading?.label||'Foundations',items:[]})
        groups.at(-1).items.push(t)
    }
    return groups
}
function rowsByTopic(n,core,makeRow){
    if(!core.some(t=>C.foundationSections.some(v=>v.key===t.id)))return core.map(makeRow).join('')
    return classGroups(core).map(g=>`<div class="first-group">
       <div class="line wrap"><h3>${esc(g.label)}</h3><small>${mins(total(g.items))}</small></div>
       ${g.items.map(makeRow).join('')}</div>`).join('')
}
const shipIcon={'DevOps':'Waypoints','Docker':'Layers3','Kubernetes':'Settings','CI/CD':'ListChecks','Cloud deployment':'CloudCheck','Helm':'Compass','Argo CD':'RefreshCw','Flux':'RotateCcw','Cloud service':'Database','Rollback':'History'}
const chartLabs=route=>C.routes[route].map(k=>L[k]).filter(s=>s.delivery)
const verifiedRelease=key=>isDone(key)&&S.entries.some(e=>e.key===key&&e.result==='done'&&e.verified)
function labRibbon(){
    const labs=chartLabs(planTab)
    const verified=labs.filter(t=>t.verification)
    const items=C.milestones.filter(m=>C.routes[planTab].includes(m.key))
    if(!items.length)return ''
    return `<section class="panel delivery-strip" aria-label="${esc(deliveryName())}">
     <div class="line wrap"><div class="strip-title"><b>${esc(deliveryName())}</b><small>${verified.filter(s=>verifiedRelease(s.id)).length} of ${verified.length} results confirmed</small></div>
       ${smallLink('path/delivery/'+planTab,'All labs')}</div>
     <div class="lab-ribbon count-${items.length}">
       ${items.map(m=>`<button data-do="lesson" data-val="${m.key}" class="lab-node ${isDone(m.key)?'node-done':''} ${S.current===m.key?'node-active':''}" title="${esc(m.detail)}" aria-label="${esc(m.label+' · '+m.detail)}">
          <span>${icon(isDone(m.key)?'Check':m.icon||shipIcon[m.label]||'Waypoints',17)}</span>
          <b>${esc(m.label)}</b></button>`).join('')}
     </div></section>`
}
function deploymentOverview(){
    const chosen=location.hash.split('/')[2]
    const route=chosen==='focus'||chosen==='full'?chosen:S.route
    const labs=chartLabs(route), verified=labs.filter(t=>t.verification), done=labs.filter(t=>isDone(t.id)).length
    const d=C.delivery||{}
    const sets=(d.groups?.length?d.groups:[{from:-1,to:999,title:deliveryName(),detail:''}]).map(x=>[x.from,x.to,x.title,x.detail])
    view.innerHTML=`<div class="stack delivery-overview">
      <div class="line wrap"><a href="#path/${route==='focus'?'focus/':''}0" class="link">${icon('ArrowLeft',17)} Return to the map</a>${smallLink('path/delivery/'+(route==='full'?'focus':'full'),route==='full'?'See focus labs':'See all full-path labs')}</div>
      <section class="panel delivery-head">
        <div class="eyebrow">${icon('CloudCheck',18)} ${route==='focus'?'Focus':'Full'} path · ${esc(deliveryName())}</div>
        <h2>${esc(d.headline||'From practice to a real result')}</h2>
        <p>${esc(d.intro||'These hands-on lessons are part of the course. Use fictional data only. No payment card is needed. Stop if a provider asks for one.')}</p>
        <div class="delivery-count"><b>${done} / ${labs.length} lessons</b>${meter(done,labs.length)}<b>${verified.filter(t=>verifiedRelease(t.id)).length} / ${verified.length} results confirmed</b></div>
        <small>Confirmations come from your own session logs. A preview can be saved as practice.</small>
      </section>
      ${sets.map(([start,end,title,detail],i)=>{
          const matches=labs.filter(s=>s.unit>=start&&s.unit<=end)
          return matches.length?`<section class="panel delivery-group"><div class="eyebrow">Stage ${i+1} · ${mins(total(matches))}</div><h2>${title}</h2><p>${detail}</p>
          ${matches.map(s=>row(s,0,[unitName(s.unit),s.delivery,verifiedRelease(s.id)?'Result confirmed':s.verification?'Run and verify':stepLabel(s),mins(s.minutes)].filter(Boolean).join(' · '))).join('')}</section>`:''
      }).join('')}
    </div>`
}
function reviewFor(s){
    if(s.id!==S.current||!personal(s))return ''
    const previous=[...new Set(S.entries.slice().reverse().filter(e=>e.key!==s.id&&e.result==='done'&&
        isDone(e.key)&&['personal','pilot'].includes(e.kind)&&L[e.key]?.intro).map(e=>e.key))]
    const old=previous.length>=4?previous[3]:previous[0]
    const prompt=L[old]?.recall||'Recall the example without looking. What would you change for a different customer? How would you check it?'
    if(!old&&!S.recentCoaching?.Drill)return ''
    return `<details class="review-return" ${S.recentCoaching?.Drill?'open':''}>
      <summary>Optional warm-up · 2 min</summary>
      ${nextDrill()}
      ${old?`<div><b>${esc(L[old].title)}</b><p>${esc(prompt)}</p>${btn('lesson','Check the worked example','BookOpen','link',old)}</div>`:''}
      </details>`
}

function chunkPlan(s){
    if(s.minutes<90||!['B','C'].includes(s.mode)||s.steps.length<2||s.kind==='work')return ''
    const size=Math.ceil(s.minutes/s.steps.length)
    return `<aside class="short-session">${icon('Clock3',17)}<div><b>Short on time?</b> Work on one step, then save with Continue later. A rough split is ${Math.max(5,Math.round(size/5)*5)} minutes per step. Actual time can vary.</div></aside>`
}

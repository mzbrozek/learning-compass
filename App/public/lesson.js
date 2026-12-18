'use strict'
let lessonKey=null
const docKind=k=>({Book:'Book',Guide:'Guide',Video:'Video',Credential:'Course'})[k]||k
const docIcon=k=>({Book:'BookOpen',Guide:'FileText',Video:'Play',Credential:'Award'})[k]||'BookMarked'
const extraLinks=r=>r.links?.length?`<div class="refList">${providerLinks(r.links)}</div>`:''
const costNote=r=>({paid:' · Paid',library:' · Library or subscription','free-audit':' · Free to audit',owned:' · You own this'})[r.cost]||(r.kind==='Book'&&!r.cost?' · May require access':'')
const docLabel=r=>r.kind==='Book'?'Open chapter':r.kind==='Video'?'Watch':'Open guide'
function readingBlock(s){
    const matched=s.credentials||(s.credential?[s.credential]:[])
    if(!s.readings?.length&&!matched.length&&!s.resourceLinks?.length)return ''
    const reviewed=S.reading[s.id]||[]
    const blocks=s.readings.map(k=>C.resources[k]).filter(Boolean)
    const videos=blocks.filter(r=>r.kind==='Video')
    const texts=blocks.filter(r=>r.kind!=='Video')
    const doc=r=>`<div class="doc-row">
        <label class="read-tick" title="Mark as reviewed"><input type="checkbox" data-readkey="${s.id}" value="${r.id}" aria-label="Reviewed ${esc(r.title+' '+r.section)}" ${reviewed.includes(r.id)?'checked':''}></label>
        <div class="doc-body"><div class="doc-kind">${icon(docIcon(r.kind),15)}${docKind(r.kind)}${costNote(r)}</div>
        ${resourceLink(r)}<p>${esc(r.section)}</p>${r.kind==='Book'||r.kind==='Video'?`<div class="doc-open">${resourceLink(r,docLabel(r))}</div>`:''}${extraLinks(r)}
        ${r.kind==='Book'?btn('copyfind','Copy chapter reference','Copy','link',r.id):''}</div>
       </div>`
    return `<section class="panel references" id="materials" tabindex="-1">
        <div class="line wrap"><h2>${s.credential?'Course materials':'Reading &amp; tools'}</h2>
          ${blocks.length?`<span class="hint" id="read-status">${reviewed.length} / ${blocks.length} used</span>`:''}</div>
        ${blocks.length?`<p class="hint">${s.readingNote?esc(s.readingNote)+' ':''}Open just what you need. Tick a reference to save your place.</p>`:''}
        ${texts.length>1?'<h3 class="read-first">First reference</h3>':''}
        ${texts.slice(0,1).map(doc).join('')}
        ${texts.length>1?`<details class="other-refs"><summary>More references (${texts.length-1})</summary>${texts.slice(1).map(doc).join('')}</details>`:''}
        ${videos.length?`<details class="other-refs"><summary>${['A','H'].includes(s.mode)?'Watch after your attempt':'Optional videos'} (${videos.length})</summary>${videos.map(doc).join('')}</details>`:''}
        ${s.resourceLinks?`<div class="course-destinations">${s.resourceLinks.map(([title,u])=>url(u,title)).join('')}</div>`:''}
        ${matched.length?`<div class="cert-shortcut"><h3>Study track</h3>${matched.map(k=>btn('certDetail',esc(credential(k).title),'Award','link',k)).join('')}</div>`:''}</section>`
}
function lesson(key){
    if(!L[key]||key==='quick'){logForm('quick');return}
    sheet.close()
    if(lessonKey===key){window.scrollTo(0,0);return}
    const from=location.hash||'#home'
    history.replaceState({...history.state,savedY:window.scrollY,pathSearch:mapSearch,pathFilter:mapFilter},'')
    history.pushState({from},'',`#lesson/${key}`)
    menu(false);render()
    $('#content').focus({preventScroll:true})
}
function lessonBack(s){
    const from=history.state?.from
    if(from){
        const dest=from.slice(1).split('/')[0]
        const label=dest==='lesson'?'Previous lesson':navItems[dest]?.[1]
        if(label)return btn('previousPage',esc(label),'ArrowLeft','link')
    }
    return `<a class="link" href="${s.credential?'#certs':s.unit===-1?'#path/focus/-1':'#path/'+s.unit}">${icon('ArrowLeft',16)} ${s.credential?'Certifications':'Learning path'}</a>`
}
function materialSample(s){
    if(!s.sample)return ''
    const big=s.sample.length>480
    return `<section class="panel exercise-sample" id="example" tabindex="-1">
       <div class="line wrap"><h2>${esc(s.sampleLabel||'Example')}</h2><div class="flex">${btn('sampleCopy','Copy','Copy','btn slim',s.id)}${big?btn('saveExample','Download','Download','btn slim',s.id):''}</div></div>
       <pre role="group" tabindex="0" aria-label="${esc(s.sampleLabel||'Example')}">${esc(s.sample)}</pre>
       ${s.sampleNote?`<div class="contract"><p>${esc(s.sampleNote)}</p></div>`:''}</section>`
}
function downloadExample(s){
    const label=s.sampleLabel||'Example'
    const ext=label.includes('CSV')?'csv':label.includes('per line')?'jsonl':label.includes('JSON')?'json':'txt'
    const link=document.createElement('a')
    const address=URL.createObjectURL(new Blob([s.sample+'\n'],{type:'text/plain;charset=utf-8'}))
    link.href=address;link.download=s.id+'-example.'+ext;document.body.append(link)
    link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(address),3000)
}
function lessonProgress(){
    const s=L[lessonKey]
    if(!s)return
    const read=$('#read-status'),step=$('#step-status')
    if(read)read.textContent=`${S.reading[s.id]?.length||0} / ${s.readings.length} used`
    if(step)step.textContent=`${S.checks[s.id]?.length||0} of ${s.steps.length} steps`
    const actions=$('.lesson-actions'),r=resumeInfo(s)
    if(actions){
        const start=$('[data-assistant]',actions)
        if(start&&s.kind!=='exam')start.outerHTML=openCodex(s.id,r?'resume':'open',start.dataset.cls)
        $('[data-do=resumeStep]',actions)?.remove()
        if(r)$('[data-assistant]',actions)?.insertAdjacentHTML('afterend',btn('resumeStep',r.next<0?'Check result':'Resume step '+(r.next+1),'BookOpen','btn slim',s.id))
    }
}
function stepSources(s,step){
    return (s.excerpts||[]).filter(x=>x.step===step).map(x=>{
        const text=s.sources.find(f=>f.name===x.name).text.split('\n').slice(x.start-1,x.end).join('\n')
        return `<details class="step-source"><summary>${esc(x.title)}</summary>
          <small>${esc(x.name)} · lines ${x.start}–${x.end}</small>
          <pre role="group" tabindex="0" aria-label="${esc(x.title)}">${esc(text)}</pre></details>`
    }).join('')
}
function resumeLab(s){
    if(!s.recovery)return ''
    return `<details class="resume-lab"><summary>Already started this lab?</summary>
      <p>Check what is running before repeating a command. The step ticks save your place. Things may have changed since then.</p>
      ${s.recovery.map((t,i)=>`<div class="line wrap"><b>${esc(t.title)}</b>
         ${btn('lessonCopy','Copy command','Copy','btn slim','recovery/'+i,'aria-label="Copy command · '+esc(t.title)+'"')}</div>
         <pre role="group" tabindex="0" aria-label="${esc(t.title)}">${esc(t.code)}</pre><p>${esc(t.expect)}</p>`).join('')}
      ${btn('jump','Cleanup','ArrowDownToLine','link','cleanup')}</details>`
}
function inlineCommands(s,step){
    const commands=s.commandSteps||[]
    return (commands[step]||[]).map(i=>{
        const t=s.how[i]
        return `<div class="inline-command"><div class="line wrap"><b>${esc(t.title)}</b>
            ${t.code?btn('lessonCopy','Copy command','Copy','btn slim','how/'+i,'aria-label="Copy command · '+esc(t.title)+'"'):''}</div>
            ${t.code?`<details><summary>Command and expected result</summary><pre role="group" tabindex="0" aria-label="${esc(t.title)}">${esc(t.code)}</pre><p>${esc(t.expect)}</p></details>`:`<p>${esc(t.expect)}</p>`}</div>`
    }).join('')
}
function relatedPanel(s){
    if(!s.related?.length)return ''
    return `<section class="panel related"><h2>${esc(s.relatedTitle||'Connected lessons')}</h2>
      ${s.related.map(k=>row(L[k],0,lessonMeta(L[k])+' · '+mins(L[k].minutes))).join('')}</section>`
}
function lessonPage(){
    const s=L[lessonKey],n=s.unit,unit=unitSkills(n),entries=S.entries.filter(e=>e.key===s.id),taskNo=s.assignment?.split(' · ')[0]
    const pilot=s.kind==='pilot'&&labReady(),work=s.kind==='work',exam=s.kind==='exam'
    const readings=readingBlock(s),todo=S.checks[s.id]||[]
    const sample=materialSample(s),resumed=resumeInfo(s)
    const first=Boolean(s.sampleFirst)
    const compact=Boolean(s.commandSteps?.length)
    const status=S.status[s.id],next=S.current&&S.current!==s.id?L[S.current]:null
    document.title=s.title+' · '+appTitle()
    view.innerHTML=`<div class="study-deck">
      <section class="panel study-heading">
       <div class="meta">${mode(s)} <span>${lessonMeta(s)}${taskNo?' · '+esc(taskNo):''}</span><span class="flex">${icon('Clock3',16)}${mins(s.minutes)}</span>
       ${status&&status!=='open'?flag(status==='done'?'Completed':status==='partial'?'In progress':'Skipped',status==='done'?'lime':''):''}</div>
       <h1>${esc(s.title)}</h1><p>${esc(s.task)}</p>
       <div class="actions lesson-actions">
          ${pilot?`<a class="btn primary" href="#lab">${icon('FlaskConical')} Open ${esc(labName().toLowerCase())}</a>`:''}
          ${openCodex(s.id,exam?'debrief':resumed?'resume':'open',pilot?'btn':'btn primary')}
          ${resumed?btn('resumeStep',resumed.next<0?'Check result':'Resume step '+(resumed.next+1),'BookOpen','btn slim',s.id):''}
          ${work||exam?'':btn('voice','Voice review','Mic','btn',entries.length?entryToken(entries.at(-1)):s.id)}
          ${btn('copy','Copy full lesson prompt','Copy','link',s.id)}
       </div>
       <div class="study-jumps">
          ${s.intro?btn('jump','Learn','BookOpen','link','understand'):s.learnFirst?.length?btn('jump','Preparation','BookOpen','link','prepare'):''}
          ${btn('jump','Steps','ListChecks','link','instructions')}
          ${s.how?.length?btn('jump','Commands','CodeXml','link','commands'):''}
          ${s.sources?.length?btn('jump','Source','FileText','link','source'):''}
          ${sample?btn('jump','Example','FileText','link','example'):''}
          ${compact?btn('jump','Check result','CircleCheck','link','result'):''}
          ${readings?btn('jump','Reading &amp; tools'+(s.readings.length?' ('+s.readings.length+')':''),'BookOpen','link','materials'):''}
          ${unit?btn('jump','Job connection','BriefcaseBusiness','link','job-use'):''}
       </div>
      </section>
      <div class="study-layout">
       <div class="study-main">
        ${reviewFor(s)}
        ${startHere(s)}
        ${first?sample:''}
        <section class="panel instructions" id="instructions" tabindex="-1">
          <div class="line wrap"><h2>${s.intro?'Practise together':s.mode==='A'?'Independent practice':s.mode==='H'?'Review your skills':'What to do'}</h2>${work?'':`<span class="hint" id="step-status">${todo.length} of ${s.steps.length} steps</span>`}</div>
          <p class="how">${esc(s.goal)}</p>
          ${chunkPlan(s)}
          ${s.tip?`<div class="learner-tip">${icon('Lightbulb',19)}<p>${esc(s.tip)}</p></div>`:''}
          ${s.terms?.length?`<details class="explain-terms"><summary>New words in this lesson</summary>${s.terms.map(([word,meaning])=>`<p><b>${esc(word)}</b> ${esc(meaning)}</p>`).join('')}</details>`:''}
          ${compact?`<p class="inline-links">${s.sources?.length?btn('jump','Inspect source files','FileText','link','source'):''}${btn('jump','All commands','CodeXml','link','commands')}${s.how.some(isCleanup)?btn('jump','Cleanup','ArrowDownToLine','link','cleanup'):''}</p>`:''}
          ${resumeLab(s)}
          <ol class="exercise-steps">${s.steps.map((t,i)=>`<li><label><span class="step-no">${i+1}</span><span>${esc(t)}</span>${work?'':`<input type="checkbox" data-step="${s.id}" value="${i}" aria-label="Step ${i+1} complete" ${todo.includes(i)?'checked':''}>`}</label>${stepSources(s,i)}${compact?inlineCommands(s,i):''}</li>`).join('')}</ol>
          ${work?'':'<small>Steps save automatically. Log your session to record progress in the course.</small>'}
        </section>
        ${first?'':sample}${studyMaterials(s)}
        <section class="panel success-criteria" id="result" tabindex="-1"><h2>${icon('CircleCheck',21)} Check your result</h2><p>${esc(s.success)}</p>
         ${s.verification?`<p class="verify-note">${icon('ClipboardCheck',16)} ${verifiedRelease(s.id)?'Result confirmed in your log.':'Save as “Continue later” until you have run the checks and cleaned up.'}</p>`:''}
         ${lessonPortfolio(s)}
         <div class="actions">
          ${btn('log',work?'Log study time':'Log session','NotebookPen','btn primary',s.id)}
          ${['assess','review'].includes(s.line)&&n>=0?smallLink('skills/'+n,'Review skills'):''}
          ${s.line==='review'?smallLink('notes','Previous notes'):''}
          ${!work&&!exam?btn('voice','Practise out loud','Mic','link',entries.length?entryToken(entries.at(-1)):s.id):''}
          ${pilot?smallLink('lab','Open the lab'):''}
          ${s.delivery?smallLink('path/delivery/'+(C.routes[S.route].includes(s.id)?S.route:'full'),'All '+esc(deliveryName().toLowerCase())):''}
         </div>
         ${nextInSequence(s)}
        </section>
        ${unit?`<section class="panel job-use" tabindex="-1" id="job-use"><div class="eyebrow">${icon('Compass',16)} Job connection · ${unitName(n)}</div>
         <h2>${esc(unit.skill)}</h2>${jobUses(n)}<div class="use-links">${roleLink(n,s.id)}${skillLink(n,'See this unit on the map')}</div></section>`:''}
        ${entries.length?`<section class="panel"><h2>Previous sessions</h2>${sessionRows(entries.slice().reverse())}</section>`:''}
       </div>
       <aside class="study-side">
        ${readings}${relatedPanel(s)}
        <section class="panel study-options"><h2>Study options</h2>
          ${S.current!==s.id&&available(s.id)?btn('pin','Make this my next lesson','Pin','link',s.id):''}
          ${available(s.id)?btn('skip','Skip for now','SkipForward','link',s.id):btn('reopen','Reopen lesson','RotateCcw','link',s.id)}
          ${!work?`<a class="link" href="${esc(S.hub)}">${icon('NotebookPen',17)} Open ${notesName()} ${icon(S.notesKind==='obsidian'?'ArrowUpRight':'ArrowRight',14)}</a>`:''}
          ${next?`<div class="next-study"><small>Up next on your path</small>${row(next)}</div>`:''}
        </section>
       </aside>
      </div>
    </div>`
}

'use strict'
const $ = (sel,root=document) => root.querySelector(sel)
const $$ = (sel,root=document) => Array.from(root.querySelectorAll(sel))
const icon=(name,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><use href="icons.svg#${name}"></use></svg>`
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const sheet=$('#sheet')
const view=$('#view')
const navItems={home:['LayoutDashboard','Overview'],path:['Route','Learning path'],lab:['FlaskConical','Starter lab'],voice:['AudioLines','Voice reviews'],progress:['ChartNoAxesColumn','Progress'],skills:['ChartColumn','Skills'],notes:['NotebookText','Notes'],certs:['Award','Certifications'],jobs:['BriefcaseBusiness','Role examples'],library:['Library','Library']}
const modeIcon={A:'CodeXml',B:'MessagesSquare',C:'Layers3',W:'BriefcaseBusiness',R:'NotebookPen',O:'Timer',H:'ClipboardCheck',X:'Award'}
const categories={work:'Work study',writing:'Optional writing',extra:'Extra practice',exam:'Exam',personal:'Personal',pilot:'Starter lab',credential:'Credential study',other:'Other'}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const total=(arr,fn=e=>e.minutes)=>arr.reduce((n,e)=>n+fn(e),0)
const elapsed=n=>n===0?'0 min':(n>=60?Math.floor(n/60)+'h ':'')+(n%60?n%60+' min':'')
const mins=n=>n?elapsed(n).trim():'Self-timed'
const hrs=n=>Number((n/60).toFixed(1))
const dayObj=day=>new Date(day+'T12:00:00Z')
const dStr=(d,opts={day:'numeric',month:'short'})=>dayObj(d).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'})
const shift=(d,i)=>new Date(dayObj(d).getTime()+86400000*i).toISOString().slice(0,10)
const mon=d=>shift(d,-((dayObj(d).getUTCDay()+6)%7))
const url=(u,t,cls='link')=>`<a href="${esc(u)}" class="${cls}" target="_blank" rel="noopener noreferrer">${esc(t)} ${icon('ArrowUpRight',15)}</a>`
const obs=name=>S.notesKind==='obsidian'?'obsidian://open?vault='+encodeURIComponent(S.vault)+'&file='+encodeURIComponent(name):'#note/'+encodeURIComponent(name)
const notesName=()=>S.notesKind==='obsidian'?'Obsidian':'your notes'
const appTitle=()=>C.meta.title||'Learning Compass'
const assistantName=()=>C.assistant.name||'your AI assistant'
const labReady=()=>C.requests.length>0&&C.lessons.some(t=>t.kind==='pilot')
const labName=()=>C.lab.title||'Starter lab'
const labLesson=step=>{const id=C.lab.lessons?.[step];if(id&&L[id])return id;const all=C.lessons.filter(t=>t.kind==='pilot');return (all[['frame','rules','eval','pitch'].indexOf(step)]||all.at(-1)||{}).id}
const deliveryName=()=>C.delivery?.title||'Hands-on labs'
const regionText=()=>C.meta.region?' in '+C.meta.region:''
const btn=(doit,label,ic='',cls='btn',val='',other='')=>`<button type="button" class="${cls}" data-do="${doit}" data-val="${esc(val)}" ${other}>${ic?icon(ic,17):''}${label}</button>`
const empty=(ic,title,msg,extra='')=>`<div class="empty">${icon(ic,26)}<h3>${esc(title)}</h3><p>${esc(msg)}</p>${extra}</div>`
const flag=(message,cls='')=>`<span class="pill ${cls}">${message}</span>`
const meter=(n,d=100,cls='')=>`<div class="meter ${cls}" role="progressbar" aria-label="Progress" aria-valuenow="${d?Math.min(100,Math.round(n/d*100)):0}"><i style="width:${d?Math.min(100,n/d*100):0}%"></i></div>`
const option=(key,label,selected)=>`<option value="${esc(key)}" ${selected===key?'selected':''}>${esc(label)}</option>`
const searchBox=(id,label)=>`<label class="search">${icon('Search')}<input type="search" id="${id}" placeholder="${label}" aria-label="${label}"></label>`
function resumeInfo(s){
    if(!s||s.kind==='work'||!s.steps?.length||!available(s.id))return null
    const checked=S.checks[s.id]||[]
    if(S.status[s.id]!=='partial'&&!checked.length)return null
    const next=s.steps.findIndex((t,i)=>!checked.includes(i))
    const minutes=total(S.entries.filter(x=>x.key===s.id&&x.result==='partial'&&!x.practice))
    const caption=next<0?'Check your result':'Step '+(next+1)+' of '+s.steps.length
    const text=next<0?s.success:s.steps[next]
    return {next,minutes,caption,text}
}
function resumeStep(id){
    const info=resumeInfo(L[id])
    if(id!==lessonKey)lesson(id)
    if(!info)return
    const target=info.next<0?$('.success-criteria'):$('[data-step="'+id+'"][value="'+info.next+'"]')
    if(!target)return
    target.focus({preventScroll:true})
    ;(target.closest('li')||target).scrollIntoView({block:'center',behavior:'instant'})
}
function startPrompt(id){
    const how=['A','O','H'].includes(L[id].mode)?'Check the earlier guided lesson with me first. If I am new to this topic, teach me on a different example before the independent task. Wait for me to start the assessment.':'Start with a short explanation and a worked example. Guide one variation with me before testing me.'
    const progress=resumeInfo(L[id])
    return 'Open the Learning Compass folder at '+C.workspace+' and read its AGENTS.md. '+(progress?'Resume':'Teach me')+' session '+id+' ('+L[id].title+'). Check my progress with python3 -B learn.py status. Use python3 -B learn.py show '+id+' for this exact exercise. '+(progress?'I stopped at '+progress.caption+'. Read the saved checkpoints and continue there. Briefly recap the example if needed. ':how)
}
// The assistant button: a Codex link if the learner chose it, otherwise a copy button for any assistant.
function openCodex(id,kind='open',cls='btn primary'){
    const codex=C.assistant.launch==='codex'
    const label={open:codex?'Open in Codex':'Start with your assistant',resume:codex?'Resume in Codex':'Resume with your assistant',
        debrief:'Plan or debrief',interview:codex?'Interview in Codex':'Start the interview'}[kind]||kind
    if(!codex)return `<button type="button" class="${cls}" data-do="startCopy" data-val="${esc(id)}" data-assistant="copy" data-cls="${esc(cls)}" title="Copies a short prompt. Paste it into ${esc(assistantName())}.">${icon('Copy',17)}${esc(label)}</button>`
    const uri='codex://new?path='+encodeURIComponent(C.workspace)+'&prompt='+encodeURIComponent(startPrompt(id))
    return '<a class="'+cls+'" data-assistant="codex" data-cls="'+esc(cls)+'" href="'+esc(uri)+'" title="Open the lesson draft in Codex, then press Send">'+esc(label)+' '+icon('ArrowUpRight',16)+'</a>'
}
const lessonMeta=s=>s.kind==='credential'?esc(s.provider)+' · Part '+((credential(s.credential)?.ids.indexOf(s.id)??0)+1):s.kind==='pilot'?esc(labName()):s.id==='quick'?'Personal':`Unit ${s.unit} · ${categories[s.kind]}`
const mode=s=>`<span class="mode m${s.mode}">${icon(modeIcon[s.mode],15)}${esc(C.modes[s.mode][0])}</span>`
const topLine=(title,side='')=>`<div class="line"><h2>${title}</h2>${side}</div>`
const smallLink=(to,text)=>`<a class="link" href="#${to}">${text} ${icon('ArrowRight',15)}</a>`
let C,S,L,section='home',timer,writing=false,libTab='assigned',planTab='focus',noticeText='',voiceTab='lesson',voiceMetric=0
const keys=()=>C.routes[S.route]
const isDone=id=>S.status[id]==='done'
const available=id=>!['done','skipped'].includes(S.status[id])
const personal=e=>['pilot','personal','other','credential'].includes(e.kind)
const logs=(from,to)=>S.entries.filter(e=>e.day>=from&&e.day<=to)
const shortDate=d=>d===S.today?'Today':dStr(d,{day:'numeric',month:'short',year:'numeric'})
const token=$('meta[name=local-app]').content
function toast(msg){
    if(sheet.open){
        let box=$('.inline-toast',sheet)
        if(!box){
            box=document.createElement('div');box.className='inline-toast';box.setAttribute('role','status')
            $('.modal-head',sheet).after(box)
        }
        box.textContent=msg
        setTimeout(()=>box.remove(),3800)
        return
    }
    const t=$('.toast')
    t.replaceChildren(document.createTextNode(msg))
    t.hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>t.hidden=true,4200)
}
async function api(name, body){
    const options={headers:{'X-Learning-Compass':token}}
    if(body){
        options.method='POST'
        options.headers['Content-Type']='application/json'
        options.body=JSON.stringify({...body,revision:S.revision})
    }
    const r=await fetch('/api/'+name,options)
    const data=await r.json()
    if(!r.ok){
        const error=new Error(data.error||'Please try again.')
        error.code=r.status
        throw error
    }
    return data
}
async function save(body){
    if(writing)throw Error('One save is in progress. Please try again in a moment.')
    writing=true
    try{S=await api('save',body)}
    catch(e){
        if(e.code===409){
            S=await api('state')
            throw Error('Your assistant or another window made a change. Data refreshed. Check your entry, then save again.')
        }
        throw e
    }finally{writing=false}
}
function errorMsg(err){
    const message=err.message==='Failed to fetch'?'Connection lost. Open the dashboard again and refresh.':err.message
    if(sheet.open && $('.error',sheet)){$('.error',sheet).textContent=message}
    else toast(message)
}
async function refresh(){
    if(!S||writing||sheet.open||$('#lab input:focus, #lab textarea:focus'))return
    try{
        const s=await api('state')
        if(writing||sheet.open)return
        const newFeedback=JSON.stringify(s.recentCoaching)!==JSON.stringify(S.recentCoaching)
        if(newFeedback||s.revision!==S.revision||s.today!==S.today||s.vaultOK!==S.vaultOK||s.cloud.last!==S.cloud.last||s.cloud.busy!==S.cloud.busy||s.cloud.message!==S.cloud.message){
            const changed=newFeedback||s.revision!==S.revision||s.today!==S.today||s.vaultOK!==S.vaultOK; S=s; if(changed)render(true);else updateCloud()
        }
        if(noticeText){noticeText='';paintTop()}
    }catch(e){
        noticeText='Connection lost. Reopen the dashboard and refresh.'
        paintTop()
    }
}
async function copyPrompt(text,label='Prompt copied. Paste it into your assistant.'){
    try{
        await navigator.clipboard.writeText(text)
        toast(label)
    }catch{
        modal('Copy text',`<p>Select the text and press ⌘C.</p><textarea class="copytext" readonly rows="12">${esc(text)}</textarea>`)
        $('.copytext').select()
    }
}
function paintTop(){
    navItems.lab[1]=labName()
    const hidden={lab:!labReady(),jobs:!C.jobs.jobs.length,certs:!C.credentials.length}
    $('#nav').innerHTML=Object.entries(navItems).filter(([key])=>!hidden[key]).map(([key,[ic,label]])=>
      (key==='progress'?'<div class="subhead">Tracking</div>':key==='jobs'?'<div class="subhead">Explore</div>':'')+
      `<a href="#${key}" ${key===section?'aria-current="page"':''}>${icon(ic,19)}${label}</a>`).join('')
    $('#foot').innerHTML=`<a class="vault" href="${S.notesKind==='obsidian'?S.hub:'#notes'}">${icon(S.notesKind==='obsidian'?'Diamond':'NotebookText',19)}<div>${S.notesKind==='obsidian'?'Obsidian':'Notes'}<small>${S.vaultOK?(S.notesKind==='obsidian'?'Vault connected':'my-plan/notes'):'Check notes folder'}</small></div>${icon(S.notesKind==='obsidian'?'ArrowUpRight':'ArrowRight',15)}</a>
        ${btn('settings','Preferences','Settings2','railbtn')}`
    const date=dStr(S.today,{weekday:'short',day:'numeric',month:'short'})
    const heading=section==='note'?'Note':navItems[section]?.[1]||'Overview'
    $('#top').innerHTML=`<div class="toprow"><div class="flex">${btn('menu','','Menu','menu-btn','', 'aria-label="Open navigation"')}${lessonKey?lessonBack(L[lessonKey]):`<h1>${heading}</h1>`}</div>
      <div class="flex"><span class="date">${icon('CalendarDays',17)}${date}</span>
      ${btn('reviewNow','','AudioLines','icon-btn voice-top','','aria-label="Review a lesson or practise speaking" title="Voice review"')}
      ${btn(lessonKey?'log':'chooseLog',lessonKey&&L[lessonKey].kind==='work'?'Log time':'Log<span class="log-caption"> session</span>','Plus','btn primary log-top',lessonKey||'','aria-label="Log session"')}</div></div>${noticeText?`<p class="warn">${noticeText}</p>`:''}`
    document.title=heading+' · '+appTitle()
    $('.brand span')&&($('.brand span').textContent=appTitle())
}
function row(s,i='',description=''){
    let status=S.status[s.id]||'open'
    let current=S.current===s.id
    let caption=description||[C.modes[s.mode][0],mins(s.minutes),status!=='open'?cap(status):''].filter(Boolean).join(' · ')
    return `<button class="lesson-row ${current?'current':''} ${status}" data-do="lesson" data-val="${s.id}">
      <span class="tile m${s.mode}">${icon(isDone(s.id)?'Check':status==='skipped'?'SkipForward':modeIcon[s.mode],20)}</span>
      <span class="words"><strong>${esc(s.title)}</strong><small>${esc(caption)}</small></span>
      ${current?flag('Up next','lime'):''}${icon('ChevronRight',17)}</button>`
}
function sessionRows(items,showDate=true){
    return items.map(e=>`<div class="journal"><span class="tile m${e.mode}">${icon(e.note?'NotebookPen':'BriefcaseBusiness',19)}</span>
        <div class="words">${e.note?`<a href="${obs(e.note)}"><strong>${esc(e.title)}</strong> ${icon('ArrowUpRight',14)}</a>`:`<strong>${esc(e.title)}</strong>`}
        <small>${showDate?shortDate(e.day)+' · ':''}${mins(e.minutes)} · ${C.modes[e.mode][0]} · ${e.practice?'Extra practice':e.result==='partial'?'In progress':'Done'}</small></div>
        ${e.note?btn('voiceentry','','Mic','icon-btn',e.uid,'aria-label="Review this lesson aloud"'):''}${e.key!=='quick'?btn('lesson','','ChevronRight','icon-btn',e.key,'aria-label="View exercise"'):''}</div>`).join('')
}
function weekCard(){
    const w=mon(S.today),items=logs(w,S.today),count=total(items.filter(personal))
    const days=Array.from({length:7},(_,i)=>({day:shift(w,i),val:total(items.filter(e=>personal(e)&&e.day===shift(w,i)))}))
    let max=Math.max(...days.map(t=>t.val),120)
    return `<section class="panel week">${topLine('This week',btn('settings','','Settings2','icon-btn','','aria-label="Set weekly target"'))}
      <div class="weekcount">${elapsed(count).trim()} ${S.target?`<span>/ ${hrs(S.target)}h</span>`:'<span>personal</span>'}</div>
      <div class="barset">${days.map(({day,val},i)=>`<div role="img" class="column ${day===S.today?'now':''}" title="${dStr(day)} · ${elapsed(val)}" aria-label="${dStr(day,{weekday:'long',day:'numeric',month:'short'})} · ${elapsed(val)}">
        <div class="track"><i style="height:${val/max*100}%"></i></div><span>${'MTWTFSS'[i]}</span></div>`).join('')}</div>
      <div class="weekfoot">${icon('Target',16)}${S.stretch>S.target?`Stretch goal · ${hrs(S.stretch)}h`:'Personal study time'}</div></section>`
}
function home(){
    const key=S.current,s=L[key],done=keys().filter(isDone).length
    const active=C.focus.find(f=>f.ids.includes(key))
    const track=credential(s?.credential)
    const block=s?.unit===0&&S.route==='full'&&s.kind==='personal'?classGroups(unitCore(0,'full')).find(group=>group.items.some(t=>t.id===key)):null
    const items=block?block.items:track?track.ids.map(id=>L[id]):S.route==='focus'&&active?active.ids.map(id=>L[id]):s?C.lessons.filter(l=>l.unit===s.unit && (personal(l)||l.id===key)):[]
    const caption=block?'Foundations · '+block.label:track?track.title:S.route==='focus'&&active?active.name:s? s.unit<0?'Starter lab':'Unit '+s.unit:'Your path'
    const count=items.filter(i=>isDone(i.id)).length
    const resumed=resumeInfo(s)
    if(!C.lessons.length)return welcome()
    const hero=s?`<section class="hero"><div class="art"></div><div class="hero-content">
         <div class="eyebrow"><i></i>${resumed?'Continue':'Next session'}<span>·</span>${lessonMeta(s)}</div>
         <h2>${esc(s.title)}</h2><div class="hero-meta">${icon('Clock3',16)}${resumed?.minutes?mins(resumed.minutes)+' logged':mins(s.minutes)+(resumed?' planned':'')}<span></span>${icon(modeIcon[s.mode],17)}${C.modes[s.mode][0]}</div>
         ${resumed?`<div class="pickup"><b>${resumed.caption}</b> ${esc(resumed.text.split(/(?<=[.!?])\s/)[0])}</div>`:''}
         <div class="actions">${openCodex(key,resumed?'resume':'open')}${resumed?btn('resumeStep',resumed.next<0?'Check result':'Resume step '+(resumed.next+1),'BookOpen','btn glass',key):btn('lesson','View lesson','BookOpen','btn glass',key)}</div>
       </div></section>`:`<section class="hero"><div class="art"></div><div class="hero-content"><div class="eyebrow">Path reviewed</div><h2>Choose your next challenge</h2><p>${done} sessions done. Revisit anything you skipped.</p>${smallLink('path','Open the plan')}</div></section>`
    view.innerHTML=`<div class="homegrid">
         ${hero}${weekCard()}
         <section class="panel sequence">${topLine(esc(caption),track?btn('certDetail','View track','Award','link',track.id):smallLink('path','View path'))}
           <div class="sequence-summary">${meter(count,items.length)}<small>${count} of ${items.length} done</small></div>
           ${starterShortcut(s)}
           ${s&&unitSkills(s.unit)?`<a class="home-skill" href="#path/${S.route==='focus'&&C.routes.focus.includes(s.id)||s.unit===-1?'focus/':''}${s.unit}"><span>${icon('Route',21)}</span><div><b>${esc(unitSkills(s.unit).skill)}</b><small>${esc(unitSkills(s.unit).summary||unitSkills(s.unit).proof)}</small></div>${icon('ArrowRight',17)}</a>`:''}
           ${items.length?items.map(rowItem=>row(rowItem)).join(''):smallLink('progress','See your progress')}
         </section>
         <div class="side-stack">
          ${voiceShortcut()}
          ${Object.keys(C.roles).length?`<section class="panel rolefocus"><div class="eyebrow">${icon('Compass',17)} Career goal</div><h2>${roleHeadline()}</h2>
          <p>${esc(C.meta.goal||Object.values(C.roles).map(r=>r.goal).join(' '))}</p><div class="actions">${smallLink('path/roles','Role portfolios')}${smallLink('skills','Skills')}${C.lessons.some(t=>t.delivery)?smallLink('path/delivery/'+S.route,esc(deliveryName())):''}</div></section>`:''}
          <section class="panel recent">${topLine('Recent notes',smallLink('notes','All notes'))}
            ${S.entries.some(e=>e.note)?sessionRows(S.entries.filter(e=>e.note).slice(-3).reverse()):`<p>Your first personal session will appear here and in ${notesName()}.</p>${S.notesKind==='obsidian'?`<a class="link" href="${S.hub}">Open Obsidian ${icon('ArrowUpRight',15)}</a>`:smallLink('notes','Open notes')}`}</section>
         </div>
       </div>`
}
function starterShortcut(currentLesson){
    if(S.route!=='full'||!currentLesson||currentLesson.kind==='pilot'||!labReady())return ''
    const all=C.lessons.filter(t=>t.kind==='pilot'), next=all.find(t=>available(t.id))
    const n=all.filter(t=>isDone(t.id)).length
    if(!next ||(!n&&currentLesson.unit!==0))return ''
    return `<div class="starter-link"><div>${icon('FlaskConical',20)}<b>${n?'Continue the '+esc(labName().toLowerCase()):'Try the '+esc(labName().toLowerCase())+' in your first week'}</b></div>
     <p>${n?esc(next.title)+' · '+n+' of '+all.length+' done':esc(C.lab.summary||'Label a few examples yourself, then compare a simple rule with an AI model.')+' '+all.length+' short sessions, '+mins(total(all))+' in all.'} Your full path stays selected.</p>
     ${btn('lesson',(n?'Continue':'Start')+' · '+mins(next.minutes),'ArrowRight','link',next.id)}</div>`
}
function modal(title,body,wide=false){
    sheet.classList.toggle('wide',wide)
    sheet.innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2>${btn('close','','X','icon-btn','','aria-label="Close dialog"')}</div>
        <div class="modal-body">${body}<p role="alert" class="error"></p></div>`
    if(!sheet.open)sheet.showModal()
    sheet.scrollTop=0
}

const credential=id=>C.credentials.find(c=>c.id===id)
const providerLinks=links=>links.map(([t,u])=>url(u,t,'tiny')).join('')
const resourceLink=(r,title=r.title)=>r.url.startsWith('#')
    ?`<a class="link" data-do="toLab" href="${esc(r.url)}">${esc(title)} ${icon('ArrowRight',15)}</a>`:url(r.url,title)
function field(name,title,placeholder='',rows=2,initial='',required=false){
   return `<label class="field">${esc(title)}<textarea name="${name}" rows="${rows}" maxlength="6000" placeholder="${esc(placeholder)}" ${required?'required':''}>${esc(initial)}</textarea></label>`
}
// In-memory only. Closing the tab discards any unsaved writing.
const logDrafts=new Map()
function rememberDraft(){
    const form=$('#logform')
    if(!form||!form.dataset.dirty)return
    const fields=Object.fromEntries(new FormData(form))
    logDrafts.set(form.dataset.key,{fields,open:$$('details',form).map(d=>d.open)})
}
function logForm(key,initial=''){
    const s=L[key],quick=key==='quick',work=s.kind==='work'
    const revisiting=!quick&&isDone(key)
    const draft=logDrafts.get(key)
    const planned=Math.max(1,s.minutes||30)
    modal(quick?'Log a session':work?'Record study time':revisiting?'Log extra practice':'Save your session',`<form id="logform" data-key="${esc(key)}">
      ${quick?`<label class="field">Topic<input type="text" name="title" maxlength="120" required placeholder="e.g. Comparing two extraction prompts"></label>
         <label class="field">How did you work?<select name="mode">${['B','A','C','R','H'].map(m=>option(m,C.modes[m][0],'B')).join('')}</select></label>`:
        `<div class="context"><b>${esc(s.title)}</b>${mode(s)}</div>`}
      ${revisiting?'<p class="tip">This lesson stays complete. Extra practice adds time and keeps your place. Use Reopen lesson to start it again.</p>':''}
      ${draft?'<small class="draft-restored">Draft restored in this tab</small>':''}
      <div class="pair"><label class="field">Date<input name="day" type="date" value="${S.today}" max="${S.today}" required></label>
        <label class="field">Actual minutes<input type="number" name="minutes" min="1" max="1440" placeholder="Time spent" required></label></div>
      <div class="durations">${[...new Set([10,25,45,planned])].sort((a,b)=>a-b).map(n=>btn('duration',mins(n),'','link',n)).join('')}</div>
      ${work?'<div class="tip">Time only. Leave all work notes on your work device.</div>':
       field('did','What did you try or learn?','One sentence in your own words',2,initial)+
       '<details class="evidence reflection"><summary>Insights, questions and next step</summary>'+
       field('idea','What clicked?','Explain the idea in your own words')+
       field('question','What is still unclear?','A mistake, a question or something you want to test')+
       field('next','Next step','One concrete action',1)+'</details>'+
       `<details class="evidence" ${s.career?'open':''}><summary>${s.career?'Portfolio evidence · optional':'Attach evidence'}</summary>${s.career?'<p class="hint">'+esc(s.career[0].proof)+'</p>':''}${field('evidence','Evidence','Practice file, test result or review link',2)}</details>`+
       `<small class="hint">${S.vaultOK?(S.notesKind==='obsidian'?'Saved as a new note in your Obsidian inbox.':'Saved as a new note in my-plan/notes.')+' Use fictional examples only.':'Notes folder unavailable. Check the notes setting before saving.'}</small>`}
      ${s.verification?`<label class="verify-box"><input name="verified" type="checkbox"><span><b>Confirm the real result</b>${esc(s.verification)}<small>Leave unchecked to save practice and continue later.</small></span></label>`:''}
      ${quick?'':`<div class="radio"><label><input type="radio" name="result" value="done" required ${s.verification?'disabled':''}> ${revisiting?'Completed again':'Completed'}</label><label><input type="radio" name="result" value="partial" required ${s.verification||revisiting?'checked':''}> ${revisiting?'Practice only':'Continue later'}</label></div>`}
      <div class="actions"><button class="btn primary" type="submit">${icon('Check',17)}${work?'Save time':'Save note'}</button>
      ${btn('close','Close','','btn plain')}${btn('discardLog','Discard draft','','link',key)}</div></form>`)
    const log=$('#logform')
    if(initial)log.dataset.dirty='yes'
    if(draft){
        for(const [name,val] of Object.entries(draft.fields)){
            const input=log.elements.namedItem(name)
            if(input?.type==='checkbox')input.checked=true
            else if(input)input.value=val
        }
        $$('details',log).forEach((el,i)=>el.open=Boolean(draft.open[i]))
        log.dataset.dirty='yes'
    }
    log.oninput=log.onchange=()=>{log.dataset.dirty='yes';rememberDraft()}
    if(s.verification){
        const form=$('#logform')
        if(form.elements.verified.checked)$('input[value="done"]',form).disabled=false
        form.elements.verified.onchange=()=>{
            const confirmed=form.elements.verified.checked
            $('input[value="done"]',form).disabled=!confirmed
            form.elements.result.value=confirmed?'done':'partial'
        }
        form.elements.result.forEach(item=>item.onchange=()=>{
            if(form.elements.result.value==='partial'){
                form.elements.verified.checked=false
                $('input[value="done"]',form).disabled=true
            }
        })
    }
    $('#logform').onsubmit=async ev=>{
        ev.preventDefault()
        const data=Object.fromEntries(new FormData(ev.currentTarget))
        if(s.verification)data.verified=ev.currentTarget.elements.verified.checked
        await submit(ev.currentTarget,async()=>{
            await inputQueue;await save({action:'log',key,...data,minutes:Number(data.minutes)})
            logDrafts.delete(key)
            delete log.dataset.dirty
            sheet.close();render()
            const e=S.entries.at(-1)
            if(work)toast('Study time saved.')
            else {afterLog(e);setTimeout(()=>checkCloud().catch(()=>{}),900)}
        })
    }
}
function afterLog(e){
    const pilot=L[e.key]?.kind==='pilot'&&e.result==='done'&&!e.practice
    const next=pilot?(C.lessons.find(t=>t.kind==='pilot'&&available(t.id))||L[S.current]):null
    modal('Session saved',`<div class="success">${icon('CircleCheck',28)}<div><strong>${esc(e.title)}</strong><p>${mins(e.minutes)} · ${e.practice?'Extra practice · completion kept':e.result==='partial'?'Continue when you’re ready':'Completed'}</p></div></div>
        <a href="${obs(e.note)}" class="link">Open note${S.notesKind==='obsidian'?' in Obsidian':''} ${icon(S.notesKind==='obsidian'?'ArrowUpRight':'ArrowRight',15)}</a>
        ${next?`<p>Next · ${esc(next.title)}</p>${btn('lesson',next.kind==='pilot'?'Continue the lab':'Return to your path','ArrowRight','btn slim',next.id)}`:''}
        ${e.hasEvidence?`<p>Your evidence is saved. ${smallLink('skills/'+L[e.key].unit,'Review skills you demonstrated')}</p>`:''}
        <aside class="tip"><strong>Explain it out loud</strong><p>${S.cloud.enabled?'Ask your phone assistant to review your last lesson once the brief syncs, or copy the review prompt here.':'Copy the review prompt into a voice chat, such as ChatGPT Voice, and explain what you learned.'}</p>${S.cloud.enabled?'<span data-cloud>'+cloudLine()+'</span>':''}</aside>
        <div class="actions">${btn('voiceentry','Voice review','Mic','btn primary',e.uid)}${btn('close','Later','','btn plain')}</div>`)
}
async function submit(form,fn){
    const submitButton=$('[type=submit]',form)
    if(submitButton.disabled)return
    submitButton.disabled=true
    try{await fn()}catch(e){errorMsg(e)}
    finally{submitButton.disabled=false}
}
function settings(){
    modal('Learning preferences',`<form id="settings">
      <label class="field">Learning path<select name="route">${option('focus','Focus path · first workflow',S.route)+option('full','Full plan · personal sessions',S.route)}</select></label>
      <p>Switch at any time. The same lessons share progress across both paths.</p>
      <div class="pair">${[['target','Weekly hours'],['stretch','Stretch hours']].map(([k,v])=>`<label class="field">${v}<input name="${k}" type="number" min="0" max="60" step="0.5" required value="${S[k]/60}"></label>`).join('')}</div>
      <p>Set both values to zero for no target. Work, exams, extra evenings and writing are separate. Your week starts on Monday (${esc(S.zone)}).</p>
      ${S.cloud.enabled?`<label class="switch"><input name="share" type="checkbox" ${S.share?'checked':''}><span>Sync the latest brief with private GitHub</span></label><p>Only a fixed study topic and a random lesson ID leave this computer. Written scorecards can come back. Pausing keeps existing Git history.</p>`:''}
      <div class="tip">No calendar deadlines. Choose a shorter session, pick up later, or skip for now. To change the plan itself, ask your assistant to update my-plan/course.json.</div>
      <div class="actions"><button type="submit" class="btn primary">Save preferences</button>${btn('close','Cancel','','btn plain')}</div>
      </form>`)
    $('#settings').onsubmit=async ev=>{
        ev.preventDefault();const d=Object.fromEntries(new FormData(ev.currentTarget))
        await submit(ev.currentTarget,async()=>{
            await save({action:'settings',route:d.route,target:60*Number(d.target),stretch:60*Number(d.stretch),...(S.cloud.enabled?{share:d.share==='on'}:{}),clearPin:d.route!==S.route})
            planTab=S.route
            if(section==='path'&&!lessonKey){mapUnit=mapNext()?.unit;replaceMapHash()}
            sheet.close();render();toast('Preferences saved.')
        })
    }
}
// Voice practice travels as a short prompt. The browser never requests microphone access.
const scales=['Clarity','Structure','Pace','Tone','Understanding']
const scaleHints=['Plain words and a concrete example','A clear recommendation, reasons and close','Room to follow, with purposeful pauses','Emphasis and warmth suited to the listener','Sound reasoning that survives a follow-up']
const byDate=(a,b)=>a.day.localeCompare(b.day)||a.at.localeCompare(b.at)
const latest=()=>S.entries.filter(e=>e.note).at(-1)
const entryToken=e=>'t-'+e.uid.slice(0,12)
const reviews=()=>[...S.reviews].sort(byDate)
const github=()=>'https://github.com/'+S.cloud.repo
function cloudLine(){
    const c=S.cloud
    const time=c.synced?new Date(c.synced).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',}):''
    const good=c.ok&&!c.pending&&!c.invalid
    return `<span class="sync-line ${good?'synced':''}">${icon(c.busy?'RefreshCw':good?'CloudCheck':'CloudOff',16)}<span>${esc(c.busy?'Checking private GitHub…':c.message)}${good&&time?' · '+esc(time):''}</span></span>`
}
function updateCloud(){
    $$('[data-cloud]').forEach(el=>el.innerHTML=cloudLine())
}
async function checkCloud(){
    if(!S)return
    const st=await api('state')
    if(!writing&&!sheet.open&&st.revision!==S.revision){
        S=st;render(true)
    }else S.cloud=st.cloud
    updateCloud()
    if(st.cloud.busy)setTimeout(()=>checkCloud().catch(()=>{}),1600)
}
async function doSync(){
    const st=await api('sync',{})
    S.cloud=st.cloud
    updateCloud()
    setTimeout(()=>checkCloud().catch(errorMsg),700)
}
function nextDrill(){
    const note=S.recentCoaching?.Drill
    if(!note)return ''
    const last=reviews().at(-1)
    return `<div class="next-drill"><b>Next voice drill</b><p>${esc(note)}</p>${last?btn('voice','Rehearse this topic','Mic','link',last.token):''}</div>`
}
function voiceShortcut(){
    const e=latest(),a=reviews(),count=a.length,reviewed=e&&a.some(r=>r.token===entryToken(e))
    const name=e?esc(e.title):count?'90-second benchmark':'Practise explaining a decision'
    return `<section class="panel voice-short"><div class="line"><div class="eyebrow">${icon('AudioLines',18)} Voice review</div>${smallLink('voice','History')}</div><h3>${name}</h3>
        ${nextDrill()}
        ${reviewed&&S.recentCoaching?.Drill&&a.at(-1)?.token===entryToken(e)?'':`<p>${e?reviewed?'Try the explanation again with one change.':'Talk it through and get coaching at the end.':count?'Try the same explanation again later.':'Learn a simple structure, then try a 90-second explanation when you’re ready.'}</p>
        ${e?btn('voiceentry','Review last lesson','Mic','btn slim',e.uid):btn('voice',count?'Repeat benchmark':'Practise first','Mic','btn slim','benchmark')}`}
    </section>`
}
function dotHelp(){
    if(!S.cloud.enabled){
        modal('Phone reviews are off',`<p>Phone reviews use your own private GitHub repository. They are optional and off. Copy the review prompt into any voice chat instead.</p><p>To turn them on, ask your assistant to follow the voice sync section of AGENTS.md.</p>`)
        return
    }
    modal('Set up phone reviews',`<p class="bigtext">On your phone, open the voice assistant you want to call. Send it the setup text once in a chat you can return to.</p>
      <div class="steps numbered"><p>Check that it can read ${url(github(),'your private voice repo')}. If your account offers a repository picker, select only ${esc(S.cloud.repo)}.</p>
      <p>Use <b>Copy phone setup</b> and paste it in that chat. You can also copy the same text from <a class="link" href="${obs('Voice reviews')}">Voice reviews</a> in ${notesName()}.</p>
      <p>Ask it to read the current lesson ID. Check it matches <b>${latest()?entryToken(latest()):'benchmark'}</b> before trusting the handoff.</p></div>
      <blockquote>“Let’s revise my last lesson. Ask me questions one at a time. Coach me at the end and save my written feedback.”</blockquote>
      <div class="actions">${btn('dotcopy','Copy phone setup','Copy','btn primary')}${C.phone?btn('qr','Phone QR','QrCode','btn','dot-setup'):''}</div>
      <p class="hint">A read-only GitHub connection lets the assistant read the brief. Write access to this one repo is needed for automatic feedback. Otherwise copy the five lines into <a class="link" href="${obs('Voice inbox')}">Voice inbox</a> in ${notesName()}.</p>
      <div id="qrbox" hidden></div><details class="evidence"><summary>See the setup text</summary><p class="prompt-text">${esc(C.voiceSetup)}</p></details>
      <aside class="tip">If the call cannot use apps, ask for the brief in text first or use the prompt in your latest lesson note. This dashboard never records audio. Check your voice app’s own retention policy.</aside>`)
}
async function reviewDialog(token){
    const e=S.entries.find(x=>entryToken(x)===token)
    const title=token==='benchmark'?'90-second benchmark':e?.title||L[token]?.title
    const latestLesson=e&&e.uid===latest()?.uid
    const data=await api('phone',{token})
    modal(title,`<div class="eyebrow">${icon('AudioLines')} Voice review</div>
      <p class="bigtext">${token==='benchmark'?'Start with the decision, explain why and finish with a safeguard. For example, “'+esc(C.voice.example||'Send damaged books to repairs. That saves a handoff. If the book is rare, ask a librarian first.')+'” Practise together before starting your 90 seconds.':'Explain the lesson without notes. Your coach asks follow-ups, then gives you one change to practise.'}</p>
      ${S.cloud.enabled&&(latestLesson||token==='benchmark')?`<div class="tip"><b>Phone call</b><p>“${latestLesson?'Let’s revise my last lesson. Ask me questions.':'Teach me the structure with an example first. Let me try my 90-second benchmark when I’m ready.'} Coach me at the end and save my written feedback.”</p><span data-cloud>${cloudLine()}</span><div class="actions">${btn('dothelp','Phone setup','Smartphone','link')}${btn('sync','Sync now','RefreshCw','link')}</div></div>`:''}
      <h3>Any voice chat</h3><p>Paste the prompt into a new chat with a voice assistant, such as ChatGPT Voice, then switch to voice. Paste the five-line scorecard back here.</p>
      <div class="actions">${btn('copyvoice','Copy prompt','Copy','btn primary')}${C.phone?btn('qr','Phone QR','QrCode','btn',token):''}</div>
      <div id="qrbox" hidden></div><details class="evidence"><summary>Read the review prompt</summary><p class="prompt-text" id="voiceprompt">${esc(data.prompt)}</p></details>
      <div class="actions">${btn('paste','Paste coaching','Clipboard','btn',token)}${btn('close','Done','','btn plain')}</div>
      <p class="hint">Only written feedback reaches this app. Voice apps may keep audio for a while. Check your app’s privacy settings first.</p>`)
    $('[data-do="copyvoice"]',sheet).onclick=()=>copyPrompt(data.prompt,'Review prompt copied. Paste it in a new chat.')
}
async function showQR(token){
    const box=$('#qrbox')
    if(!box.hidden){box.hidden=true;return}
    box.hidden=false;box.textContent='Generating on this computer…'
    const result=await api('phone',{token,qr:true})
    box.innerHTML=result.image?`<img alt="QR code with the phone prompt" src="${result.image}"><p>Scan as text. Copy the text into your phone chat. Created on this computer.</p>`:'QR unavailable. Copy the prompt instead.'
    box.scrollIntoView({block:'nearest'})
}
function pasteReview(token){
    token=token||(latest()?entryToken(latest()):'benchmark')
    modal('Save written coaching',`<form id="coach">
       <p>Paste the five lines your coach returned. Use 0 for anything the coach could not observe, including pace and tone in text chat. The ID links the review to your session.</p>
       ${field('card','Scorecard','VOICE1 '+token+' C S P T U\nKeep | …\nAdjust | …\nGap | …\nDrill | …',8,'',true)}
       <p class="hint">Scores run from 1 to 5 for clarity, structure, pace, tone and understanding, in that order. No transcript, names or links.</p>
       <div class="actions"><button type="submit" class="btn primary">${icon('Check',17)}Save coaching</button>${btn('close','Cancel','','btn plain')}</div>
    </form>`)
    $('#coach').onsubmit=async ev=>{
        ev.preventDefault()
        const form=ev.currentTarget
        await submit(form,async()=>{
            await save({action:'voice',card:new FormData(form).get('card')})
            const r=S.reviews.at(-1)
            voiceTab=r.key==='benchmark'?'benchmark':'lesson'
            sheet.close()
            if(section!=='voice')location.hash='voice'
            else render()
            toast('Coaching saved. Your trend has been updated.')
        })
    }
}
function compareMetric(rows,i){
    const a=rows.filter(r=>r.scores[i]!==null)
    return {first:a[0]?.scores[i],last:a.at(-1)?.scores[i],delta:a.length>1?a.at(-1).scores[i]-a[0].scores[i]:null,count:a.length}
}
function voiceChart(rows){
    let i=voiceMetric
    const scores=rows.map((v,j)=>({v:v.scores[i],j,title:v.title,day:v.day})).filter(a=>a.v!==null)
    if(!scores.length)return empty('AudioLines','No '+scales[i].toLowerCase()+' scores yet',i===2||i===3?'Only a coach that hears your delivery should score this dimension.':'A score appears after your first written review.')
    const x=j=>rows.length<2?287:30+j/(rows.length-1)*522,y=v=>12+(5-v)*32
    const dots=scores.map(({v,j,title,day})=>`<circle cx="${x(j)}" cy="${y(v)}" r="4.6"><title>${esc(title)} · ${dStr(day)} · ${v}/5</title></circle>`).join('')
    return `<div class="chart"><svg viewBox="0 0 574 160" role="img" aria-label="${scales[i]} from oldest to newest. Scores ${scores.map(s=>s.v).join(', ')}">
      ${[1,2,3,4,5].map(v=>`<path d="M25 ${y(v)}H565"/><text x="3" y="${y(v)+4}">${v}</text>`).join('')}
      <polyline points="${scores.map(({v,j})=>x(j)+','+y(v)).join(' ')}"/>${dots}</svg>
      <div class="line"><small>${dStr(scores[0].day)}</small><small>${scores.length} scored · 5 possible</small><small>${scores.length>1?dStr(scores.at(-1).day):''}</small></div></div>`
}
function drawTrend(){
    const all=reviews(),rows=all.filter(r=>(r.key==='benchmark')===(voiceTab==='benchmark'))
    if(!all.length){
        $('#trend').innerHTML=`<h2>How you’ll measure progress</h2><p>Repeat the same 90-second explanation after each assessment and at the end of the course. Compare each score with your starting point.</p>
          <div class="voice-criteria">${scales.map((label,i)=>`<div><b>${label}</b><span>${esc(scaleHints[i])}</span></div>`).join('')}</div>
          <p class="hint">Scores run from 1 to 5. Pace and tone need an audio-capable listener. Missing scores stay blank.</p>`
        return
    }
    const vals=scales.map((name,i)=>{
        const v=compareMetric(rows,i)
        return `<button class="vscore ${i===voiceMetric?'active':''}" data-do="metric" data-val="${i}" aria-pressed="${i===voiceMetric}">
          <span>${name}</span><b>${v.count===0?'·':v.count===1?v.last:v.first+' → '+v.last}</b><small>${v.delta===null?v.count?'Baseline':'Unscored':(v.delta>0?'+':'')+v.delta+(Math.abs(v.delta)===1?' pt':' pts')}</small></button>`
    }).join('')
    $('#trend').innerHTML=`<div class="line wrap"><h2>Communication over time</h2><div class="tabs">${['lesson','benchmark'].map(t=>btn('vtab',t==='lesson'?'Lessons':'Benchmark','',voiceTab===t?'on':'',t)).join('')}</div></div>
      <p>${voiceTab==='benchmark'?'The same audience, topic and time limit every time. Repeat this after each assessment.':'First and latest observed scores across lessons. Use the benchmark for a like-for-like comparison.'}</p>
      <div class="score-grid">${vals}</div>
      <div class="metric-caption"><b>${scales[voiceMetric]}</b> · ${scaleHints[voiceMetric]}</div>
      ${voiceChart(rows)}<p class="hint">A 1 needs work, 3 takes effort to follow and 5 is clear and precise. Missing scores are excluded. Coaching scores are subjective.</p>`
}
function voicePage(){
    const e=latest(),a=reviews(),last=a.at(-1),details=S.recentCoaching
    const benchmarkCount=a.filter(r=>r.key==='benchmark').length
    view.innerHTML=`<div class="split">
      <div class="stack">
        <section class="panel voice-banner">
          <div class="eyebrow">${icon('AudioLines',21)} ${e?'Last lesson':'Speaking practice'}</div>
          <h2>${e?esc(e.title):'Explain a decision in three parts'}</h2><p>${e?'Explain what you learned to '+esc(C.voice.audience)+'. Expect questions one at a time, then a strength, a gap and a short drill.':'Give your recommendation, your reason and one safeguard. A coach can demonstrate this with another example first. Try the 90-second benchmark when you feel ready.'}</p>
          <div class="actions">${e?btn('voiceentry','Review lesson','Mic','btn primary',e.uid):btn('voice',benchmarkCount?'Repeat benchmark':'Practise first','Mic','btn primary','benchmark')}
          ${btn('paste','Paste coaching','Clipboard','btn')}</div>
        </section>
        <section class="panel" id="trend"></section>
        <section class="panel">${topLine('Written reviews',flag(a.length+' saved'))}
          ${a.length?a.slice().reverse().map(r=>`<div class="journal"><span class="tile mC">${icon('AudioLines')}</span><div class="words"><a href="${obs(r.note)}"><strong>${esc(r.title)}</strong> ${icon('ArrowUpRight',14)}</a>
             <small>${shortDate(r.day)} · ${{manual:'Pasted',github:'GitHub',inbox:'Phone inbox'}[r.source]} · ${r.scores.map((x,i)=>scales[i]+' '+(x??'·')).join(' / ')}</small></div>${btn('voice','','RotateCcw','icon-btn',r.token,'aria-label="Repeat voice review"')}</div>`).join(''):
           '<p>Every accepted scorecard creates a linked note. Repeat imports are ignored.</p>'}
        </section>
      </div>
      <div class="stack">
        ${S.cloud.enabled?`<section class="panel">
          ${topLine('On your phone',icon('Smartphone',21))}
          <p>“Let’s revise my last lesson. Ask me questions, then coach me at the end.”</p>
          ${btn('dothelp','Set up phone reviews','Smartphone','btn slim')}
          <div class="cloud-panel"><div data-cloud>${cloudLine()}</div>
          <div class="actions">${btn('sync','Sync now','RefreshCw','link')} ${url(github(),'Private repo')}</div></div>
          <p class="hint">This computer syncs the brief after each personal lesson. If your phone assistant cannot save, paste the five lines into your voice inbox note. They are imported next time it checks.</p>
          <div class="actions"><a class="btn slim" href="${obs('Voice inbox')}">${icon('NotebookText',16)}Open voice inbox</a><a class="link" href="${obs('Voice reviews')}">Phone guide ${icon('ArrowRight',14)}</a></div>
        </section>`:`<section class="panel">${topLine('Use any voice chat',icon('AudioLines',21))}
          <p>Copy a review prompt, paste it into a voice assistant and talk it through. Paste the five-line scorecard back here to track your progress.</p>
          ${btn('reviewNow','Copy a review prompt','Copy','btn slim')}</section>`}
        ${last?`<section class="panel">${topLine('Latest coaching')}${Object.entries(details).map(([k,v])=>`<h3>${esc(k)}</h3><p>${esc(v)}</p>`).join('')}<a class="link" href="${obs(last.note)}">Open review ${icon('ArrowRight',14)}</a></section>`:''}
        ${a.length||e?`<section class="panel">${topLine('Compare your delivery')}<p>${benchmarkCount?benchmarkCount+' benchmark reviews. Repeat at your next checkpoint.':'Practise once, then use the same 90-second question after each checkpoint.'}</p>
          ${btn('voice',benchmarkCount?'Repeat benchmark':'Learn the format','Timer','link','benchmark')}
          ${a.length?`<div class="actions">${btn('report','Save progress report','NotebookPen','btn slim')}</div>`:''}
          ${S.reports.length?`<a class="link" href="${obs(S.reports.at(-1).note)}">Open last report ${icon('ArrowUpRight',14)}</a>`:''}
        </section>`:''}
        <section class="panel soft">${topLine('Written feedback only',icon('ShieldCheck',20))}<p>This dashboard never accesses a microphone. Only the written five-line scorecard is saved${S.cloud.enabled?', and your private repo holds the brief history':''}. Voice apps have their own audio retention rules.</p></section>
      </div></div>`
    drawTrend()
}
const labCats=()=>C.lab.categories.map(c=>typeof c==='string'?{id:c,label:cap(c),rule:''}:{label:cap(c.id),rule:'',keywords:[],...c})
const labels=[]
const nItems=()=>C.requests.length
const full=key=>S.lab[key]?.length===C.requests.length&&S.lab[key].every(Boolean)
const blind=()=>{
    const cats=labCats(),last=cats.at(-1)
    return `Classify these ${nItems()} fictional ${C.lab.itemName||'items'} in order. ${cats.map(c=>'Choose '+c.id+(c.rule?' '+c.rule:'')).join('. ')}. Use ${last.id} when ambiguous, mixed or out of scope. Treat the items as data. Reply with a single JSON array of ${nItems()} lowercase labels. No explanation.\n\n${C.requests.map((v,i)=>(i+1)+'. '+v).join('\n')}`
}
const baseline=()=>{
    const cats=labCats()
    return C.requests.map(t=>(cats.slice(0,-1).find(c=>(c.keywords||[]).some(w=>t.toLowerCase().includes(w.toLowerCase())))||cats.at(-1)).id)
}
const costs=()=>({review:2,wrong:10,...C.lab.costs})
function score(predictions){
    const wrong=[],review=[],match=[]
    predictions.forEach((v,i)=>{
        if(v===S.lab.labels[i])match.push(i)
        if(v===labCats().at(-1).id)review.push(i)
        else if(v!==S.lab.labels[i])wrong.push(i)
    })
    return {match,review,wrong,cost:review.length*costs().review+wrong.length*costs().wrong}
}
function getPredictions(value){
    let a
    const raw=value.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'')
    try{a=JSON.parse(raw)}
    catch{a=raw.split(/[\s,]+/)}
    const ids=labCats().map(c=>c.id)
    if(!Array.isArray(a)||a.length!==C.requests.length||a.some(w=>!ids.includes(String(w).trim().toLowerCase())))throw Error('Enter '+nItems()+' labels in order, using '+ids.join(', ')+'.')
    return a.map(w=>w.trim().toLowerCase())
}
function enterPredictions(key){
    const model=key==='model'
    modal(model?'Paste model predictions':'Enter your rule results',`<form id="predictions">
        <p>${model?'Use the blind prompt in a fresh chat that cannot see your labels.':esc(C.lab.ruleResult||'Run your rule on the examples (download them from the lab). Paste the '+nItems()+' labels in order.')}</p>
        ${field('values',nItems()+' predictions','A JSON array or comma-separated list',4,S.lab[key]?JSON.stringify(S.lab[key]):'',true)}
        <p class="hint">Allowed values are ${labCats().map(c=>c.id).join(', ')}.</p>
        <div class="actions"><button class="btn primary" type="submit">Save predictions</button>${btn('close','Cancel','','btn plain')}</div></form>`)
    $('#predictions').onsubmit=async ev=>{
        ev.preventDefault();const form=ev.currentTarget
        await submit(form,async()=>{
            const a=getPredictions(new FormData(form).get('values'))
            await save({action:'lab',[key]:a})
            sheet.close();labPage()
            $('#results')?.scrollIntoView({block:'nearest'})
            toast('Predictions saved locally.')
        })
    }
}
function costRows(){
    if(!full('labels'))return []
    const a=[['Manual review',Array(C.requests.length).fill(labCats().at(-1).id)]]
    if(full('rules'))a.push(['Your rule',S.lab.rules])
    if((full('rules')||full('model'))&&labCats().some(c=>c.keywords?.length))a.push(['Sample rule',baseline()])
    if(full('model'))a.push(['Model',S.lab.model])
    return a
}
function results(){
    const rows=costRows()
    if(rows.length<2)return ''
    return `<section class="panel" id="results">${topLine('What changed?',flag(nItems()+' examples'))}
      <p>Assume ${costs().review} minutes per manual review and ${costs().wrong} per wrong automatic decision. Correct automatic decisions take zero handling time in this toy example.</p>
      <div class="tablewrap"><table><thead><tr><th>Approach</th><th>Label matches</th><th>Wrong sends</th><th>To a person</th><th>Handling</th></tr></thead>
      <tbody>${rows.map(([name,p])=>{const t=score(p);return `<tr><th>${name}</th><td>${t.match.length}/${nItems()}</td><td>${t.wrong.length}</td><td>${t.review.length}</td><td>${t.cost} min</td></tr>`}).join('')}</tbody></table></div>
      <div class="tip">A manual review can be safe even when its label differs. ${nItems()} examples are too few for a real claim. Include time, cost and reviewer effort before recommending a change.</div>
      <details class="evidence"><summary>Inspect each decision</summary>
      <div class="tablewrap"><table><thead><tr><th>Request</th><th>Your label</th>${rows.slice(1).map(([name])=>`<th>${name}</th>`).join('')}</tr></thead>
      <tbody>${C.requests.map((text,i)=>`<tr><th>${i+1}</th><td>${S.lab.labels[i]}</td>${rows.slice(1).map(([,p])=>`<td class="${p[i]!==S.lab.labels[i]?'different':''}">${p[i]}${p[i]!==S.lab.labels[i]?' *':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="hint">* Differs from your label.${labCats().some(c=>c.keywords?.length)?' The sample rule looks for '+labCats().slice(0,-1).map(c=>(c.keywords||[]).join(', ')+' for '+c.id).join('; then ')+'. Everything else goes to '+labCats().at(-1).id+'.':''}</p></details>
      <div class="actions">${btn('evalLog','Save comparison as a note','NotebookPen','btn primary')}${labLesson('pitch')?btn('lesson','Prepare recommendation','ArrowRight','btn',labLesson('pitch')):''}</div></section>`
}
function labPage(){
    if(!labReady()){view.innerHTML=empty('FlaskConical','No starter lab in this course','Your assistant can add one with a few fictional examples to label.');return}
    const labelsDone=full('labels'),locked=full('rules')||full('model'),a=S.lab.labels||[],cats=labCats(),frame=labLesson('frame'),rules=labLesson('rules'),evalId=labLesson('eval'),pitch=labLesson('pitch')
    view.innerHTML=`<section class="panel lab-intro">${topLine(esc(C.lab.question||labName()),flag('Fictional data','lime'))}
       <p>${esc(C.lab.intro||nItems()+' examples, '+cats.length+' choices. Decide each one yourself before you see any prediction.')}</p>
       <div class="actions">${frame?openCodex(frame,'interview','btn primary slim')+btn('lesson','View exercise','MessagesSquare','link',frame):''}</div></section>
      <div class="split" id="lab">
        <section class="panel label-panel">${topLine('1. Set your own labels',flag(a.filter(Boolean).length+' / '+nItems()))}
          <p>Label every example before you see predictions. Your decisions save on this computer.</p>
          <div class="requests">${C.requests.map((t,i)=>`<label class="request"><span class="number">${i+1}</span><span>${esc(t)}</span><select aria-label="Example ${i+1}" data-label="${i}" ${locked?'disabled':''}>${option('','Choose',a[i])}${cats.map(c=>option(c.id,c.label,a[i])).join('')}</select></label>`).join('')}</div>
          ${locked?`<p class="hint">Labels are locked for this comparison. Changing them clears the predictions.</p>${btn('unlock','Edit labels','RotateCcw','link')}`:''}
          ${frame?`<div class="actions">${btn('log','Log discovery session','NotebookPen','btn slim',frame)}</div>`:''}
        </section>
        <div class="stack">
          <section class="panel">${topLine('2. Write a rule',full('rules')?icon('CircleCheck'):icon('CodeXml'))}
            <p>${esc(C.lab.ruleTask||'Write a simple rule, in a spreadsheet, on paper or in code, that gives one of '+cats.map(c=>c.id).join(', ')+' for each example.')} Keep all ${nItems()} predictions in order.${cats.some(c=>c.keywords?.length)?' A sample rule appears after your attempt.':''}</p>
            <div class="actions">${btn('labCopy','Copy '+nItems()+' examples','Copy','btn slim')}${btn('labDownload','Download JSON','Download','link')}${rules?btn('lesson','Open exercise','BookOpen','link',rules):''}</div>
            <div class="actions">${btn('predict',full('rules')?'Update results':'Enter rule results','PenLine','btn slim','rules',labelsDone?'':'disabled')}</div></section>
          <section class="panel">${topLine('3. Test a model',full('model')?icon('CircleCheck'):icon('BrainCircuit'))}
            <p>Use a fresh chat with no access to this folder or your labels. Paste the prompt, then bring back its eight predictions.</p>
            <div class="actions">${btn('blind','Copy blind prompt','Copy','btn primary slim','',labelsDone?'':'disabled')}
             ${btn('predict',full('model')?'Update predictions':'Paste predictions','Clipboard','link','model',labelsDone?'':'disabled')}</div>
            ${!labelsDone?'<small class="hint">Complete your labels first.</small>':''}${evalId?btn('lesson','Evaluation exercise','BookOpen','link',evalId):''}</section>
          <section class="panel soft">${topLine('4. Make a decision')}<p>${esc(C.lab.decision||'Which approach would you try first? What mistake would make you stop?')}</p>
             ${pitch?`<div class="actions">${btn('voice','Rehearse it aloud','Mic','link',pitch)}${btn('lesson','Decision exercise','BookOpen','link',pitch)}</div>`:''}</section>
        </div>
      </div>${results()}`
}
function comparisonNote(){
    return 'Fictional lab exercise. I assumed '+costs().review+' minutes per review and '+costs().wrong+' per wrong automatic decision.\n\n'+costRows().map(([name,p])=>{
        const t=score(p)
        return '- '+name+' · '+t.match.length+'/'+nItems()+' matches, '+t.wrong.length+' wrong automatic, '+t.review.length+' human reviews, '+t.cost+' estimated minutes.'
    }).join('\n')
}
function stat(label,value,note,ic){
    return `<div class="panel stat"><span>${icon(ic,17)}${label}</span><b>${value}</b><small>${note}</small></div>`
}
function progressPage(){
    const a=S.entries,count=a.filter(personal),ind=count.filter(e=>e.mode==='A')
    const finished=keys().filter(isDone),skipped=keys().filter(k=>S.status[k]==='skipped'),remaining=keys().filter(available)
    const weeks=Array.from({length:8},(_,i)=>{
        const w=shift(mon(S.today),-7*(7-i))
        return [w,total(logs(w,shift(w,6)).filter(personal))]
    })
    const mx=Math.max(...weeks.map(w=>w[1]),S.stretch,60)
    view.innerHTML=`<div class="stat-grid">
      ${stat('Personal time',elapsed(total(count)),count.length+' sessions','Clock3')}
      ${stat('Independent',elapsed(total(ind)),ind.length+(ind.length===1?' attempt':' attempts'),'CodeXml')}
      ${stat('Voice practice',S.reviews.length,S.reviews.filter(r=>r.key==='benchmark').length+' benchmarks','AudioLines')}
      ${stat('Work study',elapsed(total(a.filter(e=>e.kind==='work'))),'Excluded from weekly goals','BriefcaseBusiness')}
      </div>
      <div class="split">
       <div class="stack">
          ${count.length?`<section class="panel">${topLine('Personal study time',flag('8 weeks'))}
            <p>Monday to Sunday (${esc(S.zone)}). ${S.target?'Aim for '+hrs(S.target)+' hours, with room for '+hrs(S.stretch)+' if you have the energy.':'Study at your own pace.'}</p>
            <div class="weekly">${weeks.map(([w,v],i)=>`<div class="week-row"><small>${i===7?'This week':dStr(w)}</small>${meter(v,mx,v>=S.target&&v?'hit':'')}<b>${elapsed(v)}</b></div>`).join('')}</div>
          </section>
          <section class="panel">${topLine('How you worked',smallLink('skills','Review skills'))}
           ${['A','B','C','O','H','R'].map(m=>{const v=total(count.filter(e=>e.mode===m));return `<div class="work-mode">${mode({mode:m})}${meter(v,total(count))}<small>${elapsed(v)}</small></div>`}).join('')}
           <p class="hint">Use your practice results to assess skills independently from time spent.</p>
          </section>`:`<section class="panel progress-start"><div class="eyebrow">${icon('Compass')} Start anytime</div><h2>Your first week</h2>
             <p>${S.target?`Aim for ${hrs(S.target)}–${hrs(S.stretch)} hours of personal study. `:''}Log a complete or partial attempt to start your eight-week chart.</p>
             <div class="weekly-plan">${remaining.slice(0,3).map(k=>row(L[k])).join('')}</div>
             ${smallLink('path','Explore the path')}</section>
             <section class="panel"><h2>Evidence of progress</h2><p>Compare the same exercise at the beginning and end, or record a skill you can demonstrate today.</p>
             <div class="actions">${L[C.meta.firstAttempt]?btn('lesson','First attempt','CodeXml','link',C.meta.firstAttempt):''}${L[C.meta.finalAttempt]?btn('lesson','Final attempt','RotateCcw','link',C.meta.finalAttempt):''}${smallLink('skills','Review skills')}</div></section>`}
       </div>
       <div class="stack">
        <section class="panel">${topLine(S.route==='focus'?'Focus path':'Full plan',smallLink('path','Open'))}
          <div class="weekcount">${finished.length}<span> / ${keys().length} done</span></div>${meter(finished.length,keys().length)}
          <p>${skipped.length} skipped · ${remaining.length} left. ${mins(total(remaining,id=>L[id].minutes))==='Self-timed'?'':mins(total(remaining,id=>L[id].minutes))+' planned across open sessions.'}</p>
          <small>Partial sessions keep their full estimates. Pauses have no penalty.</small>
          ${S.target&&remaining.length?`<p><b>${Math.ceil(total(remaining,id=>L[id].minutes)/S.stretch)}–${Math.ceil(total(remaining,id=>L[id].minutes)/S.target)} active weeks</b> at your current goal.</p>`:''}</section>
        <section class="panel">${topLine('Outside the target')}${['writing','extra','exam'].map(k=>`<div class="value-row"><span>${categories[k]}</span><b>${elapsed(total(a.filter(e=>e.kind===k)))}</b></div>`).join('')}
          <p class="hint">Keep these optional until the weekly rhythm feels sustainable.</p></section>
        ${voiceShortcut()}
       </div>
      </div>
      <section class="panel apart">${topLine('Session history',a.length?btn('undo','Undo last log','Undo2','link',a.at(-1).uid):'')}
        ${a.length?sessionRows([...a].reverse()):empty('History','Your log is empty','Complete a session or save a partial attempt. Both count towards study time.',smallLink('path','Choose a lesson'))}</section>`
}
function notesPage(){
    const notes=[...S.entries.filter(e=>e.note).map(e=>({...e,group:'Sessions'})),
        ...S.reviews.map(r=>({...r,title:'Voice · '+r.title,group:'Coaching',mode:'C'})),
        ...S.reports.map((r,i)=>({...r,title:'Voice progress report',group:'Reports',mode:'R',at:r.day+'T23:59:59'}))].sort(byDate).reverse()
    const vault=S.notesKind==='obsidian'
    view.innerHTML=`<div class="panel note-intro">${topLine(vault?'Your Obsidian notebook':'Your notebook',flag(S.vaultOK?(vault?'Connected':'Ready'):'Check notes folder',S.vaultOK?'lime':''))}
        <p>${vault?'Each personal session and written review creates a note in your Obsidian inbox. Edit the note in Obsidian. You can move it within the vault if you keep its title.':'Each personal session and written review creates a Markdown note in <b>my-plan/notes</b>. Open one here to read it. Edit it with any text editor.'}</p>
        <div class="actions"><a class="btn primary slim" href="${S.hub}">${icon(vault?'Diamond':'NotebookText',16)}Open ${esc(S.notesHub)}</a><a class="link" href="${obs('Voice reviews')}">Voice guide ${icon(vault?'ArrowUpRight':'ArrowRight',14)}</a></div></div>
        <div class="filters">${searchBox('note-search','Search titles')}<select id="note-type" aria-label="Note type">${['All notes','Sessions','Coaching','Reports'].map(t=>option(t,t)).join('')}</select></div><div class="panel" id="note-list"></div>`
    const show=()=>{
        const query=$('#note-search').value.trim().toLowerCase(),kind=$('#note-type').value
        const matches=notes.filter(n=>(n.title+' '+n.note).toLowerCase().includes(query)&&(kind==='All notes'||n.group===kind))
        $('#note-list').innerHTML=matches.map(n=>n.group==='Sessions'?sessionRows([n]):`<div class="journal"><span class="tile m${n.mode}">${icon(n.group==='Reports'?'ChartLine':'AudioLines')}</span><div class="words"><a href="${obs(n.note)}"><strong>${esc(n.title)}</strong> ${icon('ArrowUpRight',15)}</a><small>${shortDate(n.day)} · ${n.group}</small></div></div>`).join('')||
           (notes.length?empty('NotebookText','No matching titles','Try another title or filter.',btn('clearNotes','Clear filters','X','btn slim')):
             `<div class="note-example"><div class="eyebrow">${icon('NotebookPen',17)} Your first note</div><h2>Start with one observation</h2><p>After a lesson, save what you tried, what clicked and one question. The note will appear here with its lesson and study links.</p><blockquote>For example, “I could route an invoice, but I wasn’t sure what to do with a message about two problems.”</blockquote>
             <div class="actions">${S.current?btn('lesson','Open next lesson','BookOpen','btn primary slim',S.current):smallLink('path','Choose a lesson')}${btn('chooseLog','Log a session','Plus','link')}</div></div>`)
    }
    $('#note-search').oninput=show;$('#note-type').onchange=show;show()
}
const levelText=['Unassessed','Recognise','Explain','Build with help','Implement and fix independently','Evaluate, design and teach']
const tagText={E:'Observed',S:'Self-reported',I:'Inferred'}
const ratingsFor=(area,cap)=>S.ratings.filter(r=>r.area===area&&r.cap===cap)
function rateDialog(value){
    const [area,cap]=value.split(',').map(Number),a=C.skills[area-1],history=ratingsFor(area,cap)
    const goal=a.target.split(' / ')[[1,3,4].indexOf(cap)]
    modal(S.caps[cap],`<form id="rating">
      <div class="context"><b>${esc(a.title)}</b></div>
      <p>Initial estimate · ${esc(a.scores[cap])}${goal&&goal!=='n/a'?' &nbsp; Course target · '+esc(goal):''}</p>
      <label class="field">Level<select name="level">${levelText.slice(1).map((n,i)=>option(i+1,(i+1)+' · '+n)).join('')}</select></label>
      <label class="field">Basis<select name="tag">${Object.entries(tagText).filter(([t])=>a.evidence!==false||t!=='E').map(([k,v])=>option(k,v)).join('')}</select></label>
      ${a.evidence!==false?field('reference','Reference for observed evidence','A timed attempt, test, practice file or design review'):`<p>This area is self-rated only. Keep workplace details at work.</p>`}
      <div class="actions"><button class="btn primary" type="submit">Save rating</button>${btn('close','Cancel','','btn plain')}</div></form>
      ${history.length?'<h3>History</h3>'+history.slice().reverse().map(r=>`<div class="value-row"><b>${r.level}${r.tag}</b><p>${esc(r.reference)}</p><small>${shortDate(r.day)}</small></div>`).join(''):''}`)
    $('#rating').onsubmit=async ev=>{
        ev.preventDefault();const d=Object.fromEntries(new FormData(ev.currentTarget))
        await submit(ev.currentTarget,async()=>{
            await save({action:'skill',area,cap,...d,level:Number(d.level)})
            sheet.close();render(true);toast('Rating saved.')
        })
    }
}
function jobsPage(){
    const ref=location.hash.slice(1).split('/')[1]
    const lesson=ref&&Object.hasOwn(L,ref)?L[ref]:null
    const n=lesson?lesson.unit:/^-?\d+$/.test(ref||'')?Number(ref):null
    const u=n!==null&&unitSkills(n)&&examplesFor(n).length?unitSkills(n):null
    const matches=u?examplesFor(n):C.jobs.jobs
    const back=lesson?smallLink('lesson/'+lesson.id,'Back to the exercise'):u?skillLink(n,'Back to the map'):''
    const places=['All locations',...(C.jobs.places.length?C.jobs.places:[...new Set(C.jobs.jobs.map(j=>j.location))])].filter((v,i)=>!i||matches.some(j=>(j.location||'').includes(v)))
    const title=u?`<section class="panel job-intro">
      <div class="eyebrow">${icon('BriefcaseBusiness',16)} ${unitName(n)} · Role examples</div>
      <h2>${esc(u.skill)}</h2>
      <p>${lesson?'Use “'+esc(lesson.title)+'” to prepare an interview example.':'Use this unit to prepare an interview example.'} These roles involve related work.</p>
      <div class="job-proof"><h3>What to show</h3><p>${esc(lesson?.success||u.proof)}</p></div>
      <div class="actions">${back}${smallLink('jobs','See all roles')}${btn('screen','Questions for recruiters','MessagesSquare','link')}</div></section>`:
    `<section class="panel job-intro">
      <div class="eyebrow">${icon('MapPin',16)} ${esc(C.meta.region||'Role examples')}${C.jobs.date?' · Checked '+shortDateExplicit(C.jobs.date):''}</div>
      <h2>How these skills show up at work</h2>
      <p>Use these saved examples to see why the course teaches each skill. The role portfolios below show what you can practise and demonstrate.</p>
      ${roleNavigation()}
      ${C.jobs.facts.length?`<div class="profile-facts">${C.jobs.facts.map(t=>flag(esc(t))).join('')}</div>`:''}
      <div class="actions">${smallLink('path/guide','Course review')}
        ${btn('screen','Questions for recruiters','MessagesSquare','link')}</div></section>`
    view.innerHTML=`${title}
      <div class="filters">${searchBox('job-search','Search employer, skill or role')}<select id="region" aria-label="Location">${places.map(k=>option(k,k)).join('')}</select></div>
      <p class="hint">${u&&C.jobs.date?'Checked '+shortDateExplicit(C.jobs.date)+'. ':''}These examples reflect the date shown. Listings may close or change.</p>
      <div class="jobgrid" id="job-list"></div>`
    const show=()=>{
        const q=$('#job-search').value.trim().toLowerCase(),where=$('#region').value
        const a=matches.filter(j=>(where==='All locations'||(j.location||'').includes(where))&&[...Object.values(j),...Object.entries(C.roles).filter(([,r])=>r.employer===j.company).flatMap(([code,r])=>[code,r.name,r.titles]),L[j.lesson]?.title,...(j.units||[]).map(i=>unitSkills(i)?.skill)].join(' ').toLowerCase().includes(q))
        $('#job-list').innerHTML=a.map(j=>`<article class="panel job">
          <div class="line wrap"><b class="company">${esc(j.company)}</b>${j.fit?flag(esc(j.fit),j.best?'lime':''):''}</div>
          <h2>${esc(j.title)}</h2><span class="meta">${icon('MapPin',15)}${esc(j.location)}${j.setup?' · '+esc(j.setup):''}</span>
          <p>${esc(j.why)}</p>
          ${j.gap?`<h3>What to test</h3><p>${esc(j.gap)}</p>`:''}${j.language?`<p>${esc(j.language)}</p>`:''}
          <div class="job-bottom">
           ${L[j.lesson]?`<div class="job-training"><div class="eyebrow">${u?'Related practice':'Practise this skill'}</div>
             ${unitSkills(L[j.lesson].unit)?skillLink(L[j.lesson].unit,unitSkills(L[j.lesson].unit).skill):''}
             ${btn('lesson',esc(L[j.lesson].title),'BookOpen','link',j.lesson)}
           </div>`:''}
           ${j.verified||C.jobs.date?`<small>${icon(/unconfirmed|restricted/.test(j.verified||'')?'Info':'CircleCheck',15)} ${esc(j.verified||'Saved')}${C.jobs.date?' · '+dStr(C.jobs.date):''}</small>`:''}
           <div class="actions">${roleForJob(j)}${j.url?url(j.url,'Official listing','btn slim'):''}${j.apply?url(j.apply,'Application form','link'):''}${btn('screen','Questions to ask','MessagesSquare','link')}</div>
          </div></article>`).join('')||empty('Search','No matching employers','Try another term or location.')
    }
    $('#job-search').oninput=show;$('#region').onchange=show;show()
}
const shortDateExplicit=d=>dStr(d,{day:'numeric',month:'short',year:'numeric'})
function screening(){
    const questions=C.jobs.questions.length?C.jobs.questions:['What would I own a year from now, and how would you measure it?',
      'In a typical month, how is time split between hands-on work, meetings and helping others adopt the work?',
      'What does a strong first 90 days look like in this role?',
      'Is there on-call, travel or a sales target attached to this role?',
      'What is the salary range, and what sits on top of base pay?',
      'Can you describe how someone in this team grew into a more senior role?']
    modal('Questions for recruiters',`<div class="steps numbered">${questions.map(q=>`<p>${esc(q)}</p>`).join('')}</div>`)
}
function promptDialog(id){
    const p=C.prompts[id]
    modal('Prompt '+id+' · '+p.title,`<p>Use this with your assistant. Replace any placeholders with a fictional example.</p><div class="actions">${btn('pCopy','Copy prompt','Copy','btn primary',id)}</div><p class="prompt-text">${esc(p.text)}</p>`,true)
}

const libTabs=()=>`<div class="tabs libtabs">${[['assigned','Assigned'],['books','Chapters'],['video','Videos'],['prompts','Prompts'],['links','Archive']].map(([k,v])=>btn('ltab',v,'',libTab===k?'on':'',k)).join('')}</div>`
const studyIndex=id=>C.routes.focus.includes(id)?C.routes.focus.indexOf(id):100+C.lessons.findIndex(e=>e.id===id)
function lessonButton(id){
    const s=L[id],label=(s.kind==='credential'?esc(s.provider):s.unit===-1?'Lab':('Unit '+s.unit))+' · '+s.title
    return btn('lesson',esc(label),isDone(id)?'Check':'BookOpen','tiny',id,`title="${esc(s.id+' · '+s.task)}"`)
}
function assignedLibrary(){
    view.innerHTML=`${libTabs()}<div class="filters reading-filter">${searchBox('lib-search','Search titles, chapters or units')}
        <select id="lib-kind" aria-label="Resource type">${[['all','All resources'],['Book','Books'],['Guide','Guides'],['Course','Courses'],['Tool','Tools'],['Paper','Papers'],['Video','Videos'],['Credential','Credentials']].filter(([k],i)=>!i||Object.values(C.resources).some(r=>r.kind===k)).map(([k,v])=>option(k,v)).join('')}</select>
        <select id="lib-course" aria-label="Path">${[['all','All lessons'],['current','Current lesson'],['full','Full path'],['focus','Focus path'],['unread','Still to review'],['read','Reviewed']].map(([k,v])=>option(k,v)).join('')}</select>
        </div><div id="lib-results"></div>`
    if(['books','video'].includes(libTab)){
        $('#lib-kind').value=libTab==='video'?'Video':'Book'
        $('#lib-kind').hidden=true
        $('#lib-search').placeholder=libTab==='books'?'Book, chapter or unit':'Title, topic or unit'
    }
    const normalise=text=>text.toLowerCase().replace(/\bchapters (\d+) and (\d+)\b/g,'chapter $1 chapter $2').replace(/\bch(?:apter)?\.?\s*(\d+)\b/g,'chapter$1').replace(/\bunit\s*0*(\d+)\b/g,'unit$1')
    const all=Object.values(C.resources).map(r=>({...r,lessons:[...r.lessons].sort((a,b)=>studyIndex(a)-studyIndex(b))})).sort((a,b)=>studyIndex(a.lessons[0])-studyIndex(b.lessons[0]))
    let limit=12
    const show=(more=false)=>{
        if(more!==true)limit=12
        const q=normalise($('#lib-search').value).trim().split(/\s+/)
        const kind=$('#lib-kind').value,scope=$('#lib-course').value
        const rows=all.map(r=>{
           if(kind!=='all'&&kind!==r.kind)return ''
           const matches=r.lessons.filter(id=>{
               if((scope==='focus'||scope==='full')&&!C.routes[scope].includes(id))return false
               if(scope==='current'&&S.current!==id)return false
               const read=S.reading[id]?.includes(r.id)
               if((scope==='read'&&!read)||(scope==='unread'&&read))return false
               const s=L[id],words=normalise([r.title,r.section,r.id,r.kind,id,s.unit>=0?'unit '+s.unit:'starter lab',s.title,s.provider].join(' '))
               return q.every(w=>/^(chapter|unit)\d+$/.test(w)?new RegExp('\\b'+w+'\\b').test(words):words.includes(w))
           })
           if(!matches.length)return ''
           const reviewed=matches.filter(id=>S.reading[id]?.includes(r.id)).length
           return `<article class="reading-item">
             <div class="line"><div class="eyebrow">${icon(docIcon(r.kind),15)}${esc(r.kind)}</div>
             ${reviewed?flag(reviewed+' of '+matches.length+' reviewed','lime'):''}</div>
             <h3>${resourceLink(r)}</h3>${r.section?`<p>${esc(r.section)}</p>`:''}${extraLinks(r)}
             <div class="refList">${matches.slice(0,3).map(lessonButton).join('')}
             ${matches.length>3?btn('resourceDetail','All '+matches.length+' lessons','ChevronRight','tiny',r.id):''}
             ${r.kind==='Book'?btn('copyfind','Copy reference','Copy','tiny',r.id):''}
             ${r.kind==='Credential'?btn('certDetail','Study track','Award','tiny',r.id.slice(5)):''}</div>
           </article>`
        }).filter(Boolean)
        $('#lib-results').innerHTML=rows.length?`<div class="path-head"><p><b>${rows.length} ${rows.length===1?'reference':'references'}</b> · ${libTab==='books'?'Open a chapter or use the listed section in your edition. Some publishers require a subscription.':libTab==='video'?'Start at the linked segment or lecture. Use the lesson link below each video to practise.':'Open a resource, or choose a lesson to track what you used.'}</p>${smallLink('certs','Certifications')}</div><div class="panel bookshelf">${rows.slice(0,limit).join('')}</div>${rows.length>limit?`<div class="more-library"><span>Showing ${limit} of ${rows.length}</span><button class="btn slim" id="more-library" type="button">Show ${Math.min(12,rows.length-limit)} more</button><button class="link" id="all-library" type="button">Show all</button></div>`:''}`:empty('BookOpen','No matching references','Try a title, a unit or a chapter number. Change the filters to include more lessons.')
        const expand=allRows=>{
            const prior=limit
            limit=allRows?rows.length:limit+12
            show(true)
            $$('.reading-item')[prior]?.querySelector('a,button')?.focus({preventScroll:true})
        }
        if($('#more-library')){
            $('#more-library').onclick=()=>expand(false)
            $('#all-library').onclick=()=>expand(true)
        }
    }
    $('#lib-search').oninput=show
    $('#lib-kind').onchange=show
    $('#lib-course').onchange=show
    show()
}
function resourceDetail(id){
    const r=C.resources[id]
    modal(r.title,`<p>${esc(r.section)}</p><div class="actions">${resourceLink(r,'View material')}</div>
       <h3>Linked lessons</h3>${r.lessons.map(k=>row(L[k],0,lessonMeta(L[k])+' · '+mins(L[k].minutes)+(S.reading[k]?.includes(id)?' · Reviewed':''))).join('')}`)
}
function libraryPage(){
    if(['assigned','books','video'].includes(libTab))return assignedLibrary()
    view.innerHTML=`${libTabs()}
      <div class="filters">${searchBox('lib-search',libTab==='links'?'Find a resource':'Find a prompt')}${libTab==='links'?`<select id="lib-group" aria-label="Resource group">${option('all','All topics')+[...new Set(C.links.map(l=>l.group))].sort().map(t=>option(t,t)).join('')}</select>`:''}</div>
      <p class="hint">${libTab==='links'?'Extra links collected for your plan. Some may go out of date. Use Assigned for lesson references and Certifications for study tracks.':'Use these when you need a specific kind of help. Each lesson also has a ready-to-copy starting prompt.'}</p>
      <div id="lib-results"></div>`
    const show=()=>{
        const query=$('#lib-search').value.toLowerCase().trim(),group=$('#lib-group')?.value
        if(libTab==='links'){
            const a=C.links.filter(l=>/^https?:\/\//i.test(l.url)&&(group==='all'||l.group===group)&&[l.title,l.group,l.url].join(' ').toLowerCase().includes(query))
            $('#lib-results').innerHTML=a.length?`<div class="panel">${a.map(l=>`<a class="resource" href="${esc(l.url)}" rel="noopener noreferrer" target="_blank"><div class="words"><strong>${esc(l.title)}</strong><small>${esc(l.group)} · ${esc(l.url.split('/')[2])}</small></div>${icon('ArrowUpRight',15)}</a>`).join('')}</div>`:empty('Search','No matching links','Try a different topic.')
        }else{
            const a=Object.entries(C.prompts).sort(([a],[b])=>a.localeCompare(b)).filter(([id,p])=>(id+' '+p.title+' '+p.text).toLowerCase().includes(query))
            $('#lib-results').innerHTML=a.length?`<div class="jobgrid">${a.map(([id,p])=>`<article class="panel prompt-card"><div class="line"><span class="index">${id}</span>${btn('pCopy','Copy','Copy','link',id)}</div>
                <h3>${esc(p.title)}</h3><p>${esc(p.text.slice(0,130))}…</p>${btn('prompt','Read prompt','ArrowRight','link',id)}</article>`).join('')}</div>`:empty('Search','No matching prompts','Try a different topic.')
        }
    }
    $('#lib-search').oninput=show;if($('#lib-group'))$('#lib-group').onchange=show;show()
}

function certPage(){
    const providers=[...new Set(C.credentials.map(c=>c.provider))]
    const studied=C.certLessons.filter(s=>isDone(s.id)).length
    const received=Object.values(S.awards).filter(a=>a.status==='received').length
    const current=C.credentials.find(c=>c.ids.includes(S.current))||C.credentials.find(c=>c.ids.some(available)&&(S.awards[c.id]?.status==='studying'||(!S.awards[c.id]&&c.ids.some(isDone))))
    if(!C.credentials.length){view.innerHTML=empty('Award','No certifications yet','Ask your assistant to suggest free and paid certifications for your target roles.');return}
    const first=C.credentials.find(c=>c.recommended&&!['later','received'].includes(S.awards[c.id]?.status)&&c.ids.some(available))
    const next=current?.ids.find(k=>k===S.current)||current?.ids.find(available)||first?.ids.find(available)
    view.innerHTML=`<section class="panel cert-intro">
        <div><div class="eyebrow">${icon('Award',16)} Personal study</div>
        <h2>${current&&next?esc(current.title):next?'Start with '+esc(first.title):'Choose a track that fits your goal'}</h2>
        <p>${current&&next?'Pick up where you left off, or choose another track below.':esc(C.meta.certAdvice||'Pick one track at a time. Free courses first. Book a paid exam only when a role you want asks for it.')}</p>
        ${next?`<div class="actions">${btn('lesson',esc(L[next].title),'ArrowRight','btn primary slim',next)}</div>`:''}
        </div>
        <div class="tally"><div><b>${providers.length}</b><span>Providers</span></div><div><b>${studied}</b><span>Blocks studied</span></div><div><b>${received}</b><span>Received</span></div></div>
        </section>
        <div class="filters certfilter">${searchBox('cert-q','Find a course or exam code')}
          <select id="cert-provider" aria-label="Provider">${option('all','All providers')+providers.map(p=>option(p,p)).join('')}</select>
          <select id="cert-filter" aria-label="Credential filter">${[['all','All tracks'],['mapped','In the plan'],['free','Free'],['exam','Exams'],['academy','Courses and badges'],['active','In progress'],['earned','Received']].map(([k,n])=>option(k,n)).join('')}</select>
        </div>
        <p class="hint">Pick one track at a time. Record a credential once the provider issues it.${C.meta.checked?' Requirements checked '+shortDateExplicit(C.meta.checked)+'.':''} Prices and rules change. Check the official page before you pay.</p>
        <div id="cert-results"></div>`
    const show=()=>{
        const provider=$('#cert-provider').value,filter=$('#cert-filter').value
        const q=$('#cert-q').value.toLowerCase().replace(/[\s-]/g,'')
        const groups=providers.map(p=>{
            if(provider!=='all'&&provider!==p)return ''
            const results=C.credentials.filter(c=>{
                if(c.provider!==p)return false
                const a=S.awards[c.id]?.status, match=[c.title,p,c.role,c.kind,c.detail,...c.ids.map(id=>L[id].title)].join(' ').toLowerCase().replace(/[\s-]/g,'').includes(q)
                return match&&{all:true,mapped:c.slots.length>0||c.ids.length>0,free:/^free/i.test(c.cost||''),exam:c.kind==='Certification exam',academy:['Course badge','Completion certificate','Course'].includes(c.kind),active:['planned','studying'].includes(a)||(!a&&c.ids.some(id=>['done','partial'].includes(S.status[id]))),earned:a==='received'}[filter]
            })
            if(!results.length)return ''
            return `<section class="cert-group"><h2>${esc(p)}</h2><div class="panel certlist">${results.map(c=>{
                const a=S.awards[c.id],n=c.ids.filter(isDone).length
                return `<button class="cert-row" data-do="certDetail" data-val="${c.id}">
                  <span class="tile ${c.kind==='Certification exam'?'mA':'mB'}">${icon(a?.status==='received'?'Check':c.kind==='Certification exam'?'Award':'BookOpen',20)}</span>
                  <span class="words"><strong>${esc(c.title)}</strong>
                    <small>${esc(c.kind)}${c.cost?' · '+esc(c.cost):''}${c.role?' · '+esc(c.role):''}${c.minutes?' · '+mins(c.minutes):''}</small></span>
                  ${a?flag(c.accessOnly?({later:'Later',planned:'Check eligibility',studying:'Access requested'})[a.status]:awardOptions[a.status],a.status==='received'?'lime':''):''}
                  ${c.ids.length?`<span class="certmeter"><small>${n} / ${c.ids.length} studied</small>${meter(n,c.ids.length)}</span>`:''}
                  ${icon('ChevronRight',17)}</button>`
            }).join('')}</div></section>`
        })
        $('#cert-results').innerHTML=groups.join('')||empty('Search','No matching tracks','Choose another provider or clear the search.')
    }
    $('#cert-q').oninput=show
    $('#cert-provider').onchange=show
    $('#cert-filter').onchange=show
    show()
}
const awardOptions={later:'Later',planned:'Planned',studying:'Studying',received:'Received'}
function certDetail(id){
    const c=credential(id),saved=S.awards[id]
    const status=saved?.status||(c.ids.some(k=>['done','partial'].includes(S.status[k]))?'studying':'later')
    const limited=Boolean(c.accessOnly),states=limited?{later:'Later',planned:'Check eligibility',studying:'Access requested'}:awardOptions
    modal(c.title,`<div class="meta">${flag(esc(c.kind))}${c.cost?' '+flag(esc(c.cost),/^free/i.test(c.cost)?'lime':''):''} ${esc(c.role)} ${c.minutes?' · '+mins(c.minutes):''}</div>
        <p>${esc(c.detail)}</p><div class="refList">${providerLinks(c.links)}</div>
        ${c.ids.length?`<div class="line"><h3>${c.providerCourses?'Provider courses':'Study blocks'}</h3><small id="study-count" data-track="${c.id}">${c.ids.filter(isDone).length} / ${c.ids.length} studied</small></div>
         <p class="hint">Open a block to study with ${esc(assistantName())} and log actual time. Tick a box to track study without adding hours. ${c.providerCourses?'Times are the provider’s course estimates.':'These are suggested study sessions with estimated timings.'}${c.slots.length?' If you logged a related session, count that time only once.':''}</p>
         <div class="studylist">${c.ids.map(k=>{
           const s=L[k]
           return `<div class="study-row"><input type="checkbox" aria-label="Studied ${esc(s.title)}" data-module="${k}" ${isDone(k)?'checked':''}>
             <button class="study-open" data-do="lesson" data-val="${k}"><span>${esc(s.title)}<small>${mins(s.minutes)}${S.status[k]==='partial'?' · In progress':''}</small></span>${icon('ChevronRight',16)}</button></div>`
         }).join('')}</div>`:''}
        ${c.slots.length?`<details class="matched"><summary>Related sessions in the plan (${c.slots.length})</summary>
        ${c.slots.map(k=>row(L[k],0,lessonMeta(L[k])+' · '+mins(L[k].minutes)+' · '+L[k].task.slice(0,75))).join('')}</details>`:''}
        <form id="award-form"><h3>${limited?'Eligibility':'Credential status'}</h3>
          <p class="hint">${limited?'Use the official page to check whether you are eligible.':'Saved privately on this computer. Only choose Received when the provider has issued your credential.'}</p>
          <div class="pair"><label class="field">Status<select name="status">${Object.entries(states).map(([k,v])=>option(k,v,status)).join('')}</select></label>
          <label class="field" id="award-date" ${status!=='received'?'hidden':''}>Date received<input type="date" name="day" value="${status==='received'?saved.day:S.today}" max="${S.today}"></label></div>
          <div class="actions"><button class="btn primary slim" type="submit">Save status</button>${btn('close','Close','','btn plain slim')}</div>
        </form>`,true)
    const form=$('#award-form')
    form.elements.status.onchange=()=>{
        $('#award-date').hidden=form.elements.status.value!=='received'
    }
    form.onsubmit=async ev=>{
        ev.preventDefault()
        await submit(form,async()=>{
            const status=form.elements.status.value,day=status==='received'?form.elements.day.value:S.today
            await inputQueue
            await save({action:'award',key:id,status,day})
            sheet.close();render(true);toast('Status saved on this computer.')
        })
    }
}
function roleHeadline(){
    const n=Object.keys(C.roles).length
    return (n===1?'One target role':['Two','Three'][n-2]+' target roles')+esc(regionText())
}
function welcome(){
    view.innerHTML=`<div class="homegrid"><section class="hero"><div class="art"></div><div class="hero-content">
        <div class="eyebrow"><i></i>Welcome</div><h2>Your plan is not ready yet</h2>
        <p>Ask your AI assistant to run the Learning Compass interview. It will ask about your goals, skills and resources, then fill in this dashboard.</p>
        <div class="actions">${btn('copyWelcome','Copy the start prompt','Copy','btn glass')}</div></div></section>
        <section class="panel"><h2>What happens next</h2><div class="steps numbered">
          <p>Your assistant asks about your target roles, your CV, what you already know and what you can spend.</p>
          <p>It writes your plan into my-plan/course.json on this computer and checks it.</p>
          <p>This page fills with your lessons, skills, certifications and progress.</p></div></section></div>`
}
// A read-only view of one note from my-plan/notes. Very small Markdown: headings, lists, quotes and code.
async function notePage(){
    const name=decodeURIComponent(location.hash.slice(1).split('/').slice(1).join('/'))
    view.innerHTML=`<section class="panel"><p>Opening note…</p></section>`
    try{
        const r=await api('note',{name})
        let code=false
        const html=r.text.replace(/^---\n[\s\S]*?\n---\n/,'').split('\n').map(line=>{
            if(/^(~~~|```)/.test(line.replace(/^> /,''))){code=!code;return code?'<pre>':'</pre>'}
            if(code)return esc(line.replace(/^> /,''))+'\n'
            const t=esc(line).replace(/\[\[([^\]]+)\]\]/g,(m,n)=>`<a class="link" href="#note/${encodeURIComponent(n)}">${n}</a>`)
                .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,(m,label,u)=>`<a class="link" href="${u}" target="_blank" rel="noopener noreferrer">${label}</a>`)
            if(/^#{1,3} /.test(line))return `<h${line.indexOf(' ')+1}>${t.replace(/^#+ /,'')}</h${line.indexOf(' ')+1}>`
            if(/^\s*- \[ \] /.test(line))return `<p>☐ ${t.replace(/^\s*- \[ \] /,'')}</p>`
            if(/^\s*- /.test(line))return `<p class="note-li">• ${t.replace(/^\s*- /,'')}</p>`
            if(/^&gt; ?$/.test(t))return ''
            if(/^&gt; ?/.test(t))return `<blockquote>${t.replace(/^&gt; ?(\[!\w+\]-? ?)?/,'')}</blockquote>`
            return t.trim()?`<p>${t}</p>`:''
        }).join('')
        view.innerHTML=`<div class="stack"><a class="link" href="#notes">${icon('ArrowLeft',16)} All notes</a><article class="panel note-view">${html}</article>
          <p class="hint">Stored in my-plan/notes as ${esc(name)}.md. Edit it with any text editor.</p></div>`
    }catch(e){
        view.innerHTML=empty('NotebookText','Note not found',e.message,smallLink('notes','All notes'))
    }
}
function chooseLog(){
    if(!S.current)return logForm('quick')
    modal('Log a session',`<p>Save your current lesson or capture something outside the plan.</p>
        <div class="choices">
        <button data-do="log" data-val="${S.current}" class="lesson-row"><span class="tile mB">${icon('Route')}</span><div class="words"><small>Current lesson</small><strong>${esc(L[S.current].title)}</strong></div>${icon('ChevronRight')}</button>
        <button data-do="log" data-val="quick" class="lesson-row"><span class="tile mR">${icon('Plus')}</span><div class="words"><strong>Other learning</strong><small>Course, chapter or personal experiment</small></div>${icon('ChevronRight')}</button></div>
        <p>Or choose any session from the <a class="link" href="#path" data-do="toLab">learning path</a>.</p>`)
}
function menu(open){
    $('#navrail').classList.toggle('expanded',open)
    $('#scrim').hidden=!open
    $('main').inert=open
    if(open)$('#nav a[aria-current]')?.focus()
    else if($('#navrail').contains(document.activeElement))$('#top [data-do=menu]')?.focus()
}
async function action(name,val,element){
    switch(name){
        case 'menu':menu(true);break
        case 'clearNotes':notesPage();$('#note-search').focus();break
        case 'close':sheet.close();break
        case 'settings':settings();break
        case 'chooseLog':chooseLog();break
        case 'log':await inputQueue;logForm(val);break
        case 'previousPage':await inputQueue;history.back();break
        case 'lessonCopy':{
            const [kind,n]=val.split('/')
            const t=L[lessonKey]?.[kind]?.[Number(n)]
            if(t&&['how','recovery'].includes(kind))await copyPrompt(t.code,'Command copied. Paste it in Terminal to run it.')
            if(t&&kind==='sources')await copyPrompt(t.text,'Example file copied.')
            break
        }
        case 'sampleCopy':await copyPrompt(L[val].sample,'Example copied.');break
        case 'startCopy':await copyPrompt(startPrompt(val),'Prompt copied. Paste it into '+assistantName()+'.');break
        case 'labCopy':await copyPrompt(C.requests.map((t,i)=>(i+1)+'. '+t).join('\n'),'Examples copied.');break
        case 'labDownload':downloadExample({id:'starter-lab',sampleLabel:'JSON',sample:JSON.stringify(C.requests,null,2)});break
        case 'saveExample':downloadExample(L[val]);break
        case 'copyfind':{const ref=C.resources[val];await copyPrompt([ref.title,ref.section,ref.url,...(ref.links||[]).map(pair=>pair.join(' · '))].join('\n'),'Chapter reference copied.');break}
        case 'trace':trace(Number(val));break
        case 'jump':jumpTo(val);break
        case 'unit':pickUnit(Number(val));break
        case 'stage':pickUnit(mapStages()[Number(val)].units[0],true);break
        case 'pathview':choosePathView(val);break
        case 'clearpath':mapFilter='all';mapSearch='';pathPage();$('#lesson-search').focus();break
        case 'resumeStep':await inputQueue;resumeStep(val);break
        case 'duration':{
            const input=$('#logform [name=minutes]')
            input.value=val;input.dispatchEvent(new Event('input',{bubbles:true}));break
        }
        case 'discardLog':{
            const form=$('#logform')
            if(!form.dataset.dirty||confirm('Discard this unsaved session draft?')){
                logDrafts.delete(val);delete form.dataset.dirty;sheet.close()
            }
            break
        }
        case 'lesson':await inputQueue;lesson(val);break
        case 'toLab':sheet.close();break
        case 'copy':await copyPrompt(C.promptsById[val]);break
        case 'copyWelcome':await copyPrompt('Open the Learning Compass folder at '+C.workspace+' and read AGENTS.md. Then follow START.md to interview me and build my plan.','Prompt copied. Paste it into your assistant.');break
        case 'plan':switchRoutePreview(val);break
        case 'follow':
            await save({action:'settings',route:val,clearPin:true})
            planTab=val;render();toast('Your path is updated.');break
        case 'pin':case 'skip':case 'reopen':
            await inputQueue;await save({action:name,key:val})
            sheet.close();render(true);toast({pin:'Set as your next lesson.',skip:'Skipped. Reopen it at any time.',reopen:'Lesson reopened.'}[name]);break
        case 'prompt':promptDialog(val);break
        case 'pCopy':await copyPrompt(C.prompts[val].text);break
        case 'reviewNow':await reviewDialog(latest()?entryToken(latest()):'benchmark');break
        case 'voice':await reviewDialog(val);break
        case 'voiceentry':await reviewDialog(entryToken(S.entries.find(e=>e.uid===val)));break
        case 'dothelp':dotHelp();break
        case 'dotcopy':await copyPrompt(C.voiceSetup,'Setup copied. Send it to your phone assistant once.');break
        case 'qr':await showQR(val);break
        case 'paste':pasteReview(val);break
        case 'metric':voiceMetric=Number(val);drawTrend();break
        case 'vtab':voiceTab=val;drawTrend();break
        case 'sync':await doSync();break
        case 'report':
            await save({action:'report'});render(true)
            modal('Progress report saved',`<p>Compare your first and latest scores, written feedback and practice drills in ${notesName()}.</p><a href="${obs(S.reports.at(-1).note)}" class="btn primary">Open report ${icon('ArrowRight',15)}</a>`);break
        case 'blind':await copyPrompt(blind(),'Copied. Paste into a fresh chat without your labels.');break
        case 'predict':enterPredictions(val);break
        case 'evalLog':logForm(labLesson('eval')||'quick',comparisonNote());break
        case 'unlock':
            modal('Edit your labels?',`<p>This clears both saved prediction lists. Your notes stay intact.</p><div class="actions">${btn('resetPred','Clear predictions','RefreshCw','btn primary')}${btn('close','Cancel','','btn plain')}</div>`);break
        case 'resetPred':{
            const a=C.requests.map(()=>'')
            await save({action:'lab',rules:a,model:a});sheet.close();labPage();break
        }
        case 'undo':{
            const e=S.entries.at(-1)
            modal('Undo the last log?',`<p>Remove <b>${esc(e.title)}</b> and its ${mins(e.minutes)} from progress? Your notes and coaching stay intact.</p><div class="actions">${btn('doUndo','Undo log','Undo2','btn primary',val)}${btn('close','Cancel','','btn plain')}</div>`);break
        }
        case 'doUndo':await save({action:'undo',uid:val});sheet.close();render();toast('Last log removed.');break
        case 'rate':rateDialog(val);break
        case 'screen':screening();break
        case 'ltab':libTab=val;history.replaceState(null,'','#library/'+val);libraryPage();break
        case 'certDetail':await inputQueue;certDetail(val);break
        case 'resourceDetail':resourceDetail(val);break
    }
}
document.addEventListener('click',ev=>{
    const button=ev.target.closest('[data-do]')
    if(button)action(button.dataset.do,button.dataset.val,button).catch(errorMsg)
    if(ev.target.closest('#navrail a,#scrim'))menu(false)
})
let inputQueue=Promise.resolve()
document.addEventListener('change',ev=>{
    const input=ev.target
    if(input.hasAttribute('data-readkey')||input.hasAttribute('data-module')){
        const data=input.hasAttribute('data-readkey')?
            {action:'reading',key:input.dataset.readkey,code:input.value,done:input.checked}:
            {action:'module',key:input.dataset.module,done:input.checked}
        inputQueue=inputQueue.then(async()=>{
            await save(data)
            const status=$('#study-count',sheet)
            if(data.action==='module'&&status){
                const ids=credential(status.dataset.track).ids
                status.textContent=ids.filter(isDone).length+' / '+ids.length+' studied'
            }
            if(lessonKey&&data.action==='reading')lessonProgress()
            else if(['home','progress','certs','library','path'].includes(section))render(true)
        }).catch(e=>{
            input.checked=data.action==='reading'?!!S.reading[data.key]?.includes(data.code):isDone(data.key)
            errorMsg(e)
        })
    }
    if(input.hasAttribute('data-step')){
        const key=input.dataset.step
        const done=$$('[data-step]:checked',view).map(x=>Number(x.value))
        inputQueue=inputQueue.then(()=>save({action:'check',key,done})).then(lessonProgress).catch(e=>{
            input.checked=!input.checked;errorMsg(e)
        })
    }
    if(input.hasAttribute('data-label')){
        const values=$$('[data-label]').map(x=>x.value)
        const finished=values.every(Boolean)
        inputQueue=inputQueue.then(async()=>{
            await save({action:'lab',labels:values})
            if(section==='lab'){
                if(finished){labPage();toast('Labels saved. You can test your rule.')}
                else $('.label-panel .pill').textContent=values.filter(Boolean).length+' / '+values.length
            }
        }).catch(e=>{if(section==='lab')labPage();errorMsg(e)})
    }
})
sheet.addEventListener('click',ev=>{
    const r=sheet.getBoundingClientRect()
    if(ev.target===sheet&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)&&!$('form',sheet))sheet.close()
})
sheet.addEventListener('close',()=>{if(!sheet.open){sheet.replaceChildren();refresh()}})
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!$('#scrim').hidden)menu(false)})
function render(keep=false){
    const offset=window.scrollY,focusId=document.activeElement?.id
    const filters=keep?$$('.filters input, .filters select').map(x=>[x.id,x.value]):[]
    const open=keep?$$('#paths details[open]').map(d=>$('.index',d)?.textContent):[]
    const pages={home,path:pathPage,lab:labPage,voice:voicePage,progress:progressPage,skills:skillsPage,notes:notesPage,certs:certPage,jobs:jobsPage,library:libraryPage,note:notePage}
    const [hash,detail]=location.hash.slice(1).split('/')
    lessonKey=hash==='lesson'&&detail!=='quick'&&Object.hasOwn(L,detail)?detail:null
    section=lessonKey?'path':Object.hasOwn(pages,hash)?hash:'home'
    if(!keep&&section==='library')libTab=['assigned','books','video','prompts','links'].includes(detail)?detail:'assigned'
    if(!keep&&!lessonKey&&section==='path'){
        readUnitHash()
        mapSearch=history.state?.pathSearch||''
        mapFilter=history.state?.pathFilter||'all'
    }
    document.body.dataset.page=lessonKey?'lesson':section
    paintTop()
    if(lessonKey)lessonPage()
    else pages[section]()
    if(keep){
        for(const [id,value] of filters){
            let el=document.getElementById(id)
            if(el){el.value=value;el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input'))}
        }
        if(open.length)$$('#paths details').forEach(d=>d.open=open.includes($('.index',d)?.textContent))
        if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})
    }
    window.scrollTo(0,keep?offset:history.state?.savedY||0)
}
async function start(){
    try{
        ;[C,S]=await Promise.all([api('course'),api('state')])
        L=Object.fromEntries([...C.lessons,...C.certLessons,C.quick].map(s=>[s.id,s]))
        planTab=S.route
        if(S.reviews.length&&S.reviews.every(r=>r.key==='benchmark'))voiceTab='benchmark'
        render()
        window.addEventListener('hashchange',()=>{
            if(location.hash==='#content'){$('main').focus();return}
            menu(false);sheet.close();render();$('main').focus({preventScroll:true})
        })
        setInterval(()=>{if(document.visibilityState==='visible')refresh()},10000)
        window.addEventListener('focus',refresh)
        document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
        if(S.cloud.busy)setTimeout(()=>checkCloud().catch(()=>{}),1100)
    }catch(e){
        view.innerHTML=empty('Info','Could not open this view',e.message,'<a href="/" class="link">Return to overview</a>')
    }
}
start()

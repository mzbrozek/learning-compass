'use strict'
// All counts are derived from actual session logs. No inference of professional experience.
const rolePath=(id=Object.keys(C.roles)[0])=>'path/roles/'+id
const roleTone=id=>Math.max(0,Object.keys(C.roles).indexOf(id))%3
function roleNavigation(current){
    return `<nav aria-label="Role portfolios" class="role-tabs">${Object.entries(C.roles).map(([id,r])=>
        `<a href="#${rolePath(id)}" data-role="${id}" data-tone="${roleTone(id)}" ${id===current?'aria-current="page"':''}>${icon(r.icon,18)}<span>${esc(r.name)}</span></a>`).join('')}</nav>`
}
function showRoleUses(u,proof){
    return `<div class="uses">${Object.entries(C.roles).map(([id,r])=>{
        const text=u.uses?.[id]
        return text?`<div class="use" data-role="${id}" data-tone="${roleTone(id)}"><span>${icon(r.icon,18)}</span>
           <div><h3><a href="#${rolePath(id)}" title="See the portfolio for this role">${esc(r.name)} ${icon('ArrowUpRight',14)}</a></h3><p>${esc(text)}</p></div></div>`:''
    }).join('')}${proof?`<div class="use role-proof"><span>${icon('ClipboardCheck',18)}</span><div><h3>Evidence to keep</h3><p>${esc(u.proof)}</p></div></div>`:''}</div>`
}
function roleForJob(j){
    const id=Object.keys(C.roles).find(k=>C.roles[k].employer===j.company)
    return id?smallLink(rolePath(id),'Role portfolio'):''
}
function lessonPortfolio(s){
    return (s.career||[]).map(m=>`<div class="portfolio-target" data-role="${m.role}" data-tone="${roleTone(m.role)}">
        <a href="#${rolePath(m.role)}">${icon(C.roles[m.role]?.icon||'BriefcaseBusiness',17)} ${esc(C.roles[m.role]?.name||m.role)} portfolio ${icon('ArrowRight',15)}</a>
        <p>${esc(m.proof)} Add a concrete result under Portfolio evidence when logging this exercise.</p></div>`).join('')
}
function portfolioPage(){
    const key=location.hash.split('/')[2]
    if(!Object.keys(C.roles).length){view.innerHTML=empty('BriefcaseBusiness','No target roles yet','Your assistant adds them after the interview.');return}
    const which=Object.hasOwn(C.roles,key)?key:Object.keys(C.roles)[0]
    const r=C.roles[which],job=C.jobs.jobs.find(j=>r.employer&&j.company===r.employer)
    const cv=C.meta.cvLesson&&L[C.meta.cvLesson]?C.meta.cvLesson:null
    const points=r.milestones.filter(item=>L[item.key]).map(item=>{
        const notes=S.entries.filter(e=>e.key===item.key&&e.note).reverse()
        const evidence=notes.find(e=>e.hasEvidence)
        return {...item,session:L[item.key],done:isDone(item.key),note:evidence||notes[0],evidence}
    })
    const done=points.filter(p=>p.done).length,proof=points.filter(p=>p.evidence).length
    const next=points.find(p=>!p.done)
    const start=next?.session.learnFirst?.find(k=>!isDone(k))||next?.key
    view.innerHTML=`<div class="stack portfolios" data-role="${which}" data-tone="${roleTone(which)}">
      <div class="line wrap portfolio-links"><a href="#path" class="link">${icon('ArrowLeft',16)} Learning map</a>${C.jobs.jobs.length?smallLink('jobs','Role examples'):''}</div>
      ${roleNavigation(which)}
      <section class="panel role-head"><div class="role-story">
        <div class="eyebrow">Role portfolio · Full path</div>
        <h2>${esc(r.goal)}</h2><p>${esc(r.history)}</p>
        <div class="actions">${start?btn('lesson',start===next.key?'View next milestone':'Review the preparation','BookOpen','btn primary slim',start):cv?btn('lesson','Prepare application drafts','FileText','btn primary slim',cv):''}
          ${smallLink('skills','Skill evidence')}</div></div>
        <div class="role-counts"><b>${done} <span>/ ${points.length}</span></b>
          <strong>Milestones completed</strong>${meter(done,points.length)}
          <p>${proof} of ${points.length} have evidence in a session note.</p></div>
      </section>
      <div class="role-columns">
       <section class="panel evidence-path">
        <h2>What to take into the interview</h2>
        <p>Keep a specific observation in the evidence field when you log each lesson. Open the note here to review it or rehearse aloud.</p>
        <ol>${points.map((m,i)=>`<li class="${m.done?'achieved':''}" data-proof="${m.key}">
           <span class="role-stop">${m.done?icon('Check',17):i+1}</span><div>
           <div class="line wrap"><h3>${esc(m.label)}</h3><small>${unitName(m.session.unit)} · ${mins(m.session.minutes)}</small></div>
           <p>${esc(m.proof)}</p>
           <div class="actions">${btn('lesson',esc(m.session.title),'BookOpen','link',m.key)}
              ${m.note?`<a class="link" href="${obs(m.note.note)}">${icon('Diamond',15)} ${m.evidence?'Open evidence':'Session note'}</a>
               ${btn('voiceentry','Rehearse','Mic','link',m.note.uid)}`:''}</div>
           </div></li>`).join('')}</ol>
       </section>
       <aside class="role-aside">
        <section class="panel">
          <div class="eyebrow">Skills to demonstrate</div><h2>${esc(r.name)}</h2>
          <p>${esc(r.gap)}</p>${job?`<div class="actions">${url(job.url,job.company+' · '+job.title)}</div>`:''}
          <h3>Related role titles</h3><p>${esc(r.titles)}</p>
        </section>
        <section class="panel"><h2>Build your application</h2>
          <p>Distinguish what you led, what you built and what you tested. Label practice data and estimates. These counts track study and saved notes, without judging the quality of a claim.</p>
          <div class="actions">${cv?btn('lesson','Draft your CV','FileText','link',cv):''}${smallLink('voice','Voice progress')}</div>
        </section>
       </aside>
      </div>
    </div>`
}

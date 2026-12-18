'use strict'
function practiceUnits(id){
    const area=C.skills.find(s=>s.id===id)
    if(area?.units?.length)return area.units
    return Object.entries(C.journey).filter(([,unit])=>unit.skills.includes(id)).map(([k])=>Number(k)).sort((a,b)=>a-b)
}
function skillPractice(id,unit){
    if(unit!==null&&unit!==undefined){
        const key=C.lessons.find(l=>l.unit===unit&&(l.practises||[]).includes(id))?.id
        if(key)return btn('lesson',esc(L[key].title),'BookOpen','link practice',key)
        return `<a class="link practice" href="#path/${unit===-1?'focus/':''}${unit}">${icon('Route',15)} ${unitName(unit)} · ${esc(unitSkills(unit).label)}</a>`
    }
    const units=practiceUnits(id)
    const key=C.skills.find(s=>s.id===id)?.practice
    if(key&&L[key])return btn('lesson','Practise · '+unitName(L[key].unit),'BookOpen','link practice',key)
    const n=units.find(i=>i===L[S.current]?.unit)??units.find(i=>unitCore(i,i<0?'focus':'full').some(s=>available(s.id)))??units[0]
    return n!==undefined?`<a class="link practice" href="#path/${n<0?'focus/':''}${n}">${icon('Route',15)} ${unitName(n)} · ${esc(unitSkills(n).label)}</a>`:''
}
function skillRating(s,i){
    const init=s.scores[i],hist=ratingsFor(s.id,i),last=hist.filter(v=>v.tag==='E').at(-1)||hist.at(-1)
    const mark=last?last.level+last.tag:init==='0'?'·':init
    const name=mark==='·'?'Unassessed':levelText[Number(mark[0])]+' · '+tagText[mark.at(-1)]
    const cap=esc(S.caps[i])
    if(init==='n/a')return `<td class="na"><span class="cap-label">${cap}</span><span role="img" aria-label="Not applicable">—</span></td>`
    return `<td><button class="cap-button" data-do="rate" data-val="${s.id},${i}" title="${esc(S.caps[i]+' · '+name)}" aria-label="${esc(S.caps[i]+(mark==='·'?'':' '+mark)+' · '+s.title+' · '+name)}">
      <span class="cap-label">${cap}</span> ${mark==='·'?'<span class="tag unrated" aria-hidden="true"></span>':`<span class="tag badge${mark.slice(-1)}">${esc(mark)}</span>`}</button></td>`
}
function skillsPage(){
    const filter=location.hash.match(/^#skills\/(-?\d+)$/)
    const n=filter?Number(filter[1]):null,unit=unitSkills(n)
    const observed=new Set(S.ratings.filter(r=>r.tag==='E').map(r=>r.area))
    const linked=s=>!unit||unit.skills.includes(s.id)
    const areas=C.skills.filter(linked)
    const totalProof=areas.filter(s=>s.evidence!==false).length
    view.innerHTML=`<div class="panel skill-intro">
      <div class="line wrap"><h2>${unit?unitName(n)+' · '+esc(unit.label):'Skills matrix'}</h2>
      ${flag(areas.filter(s=>s.evidence!==false&&observed.has(s.id)).length+' / '+totalProof+' with evidence','lime')}</div>
      <p>Choose a score to record what you demonstrated. The starting estimates are provisional. The latest observed result takes priority.</p>
      <div class="skill-key">${Object.entries(tagText).map(([k,v])=>`<span><b class="tag badge${k}">${k}</b> ${v}</span>`).join('')}<span>· Unassessed</span><span>— Not applicable</span></div>
      <details class="rating-scale"><summary>How the 1–5 scale works</summary>
          <ol>${levelText.slice(1).map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
          <p>For example, 4E means you built and fixed something independently and recorded the evidence.${C.skills.some(s=>s.evidence===false)?' Areas marked self-rated only are excluded from the evidence count.':''}</p></details>
      ${unit?`<div class="actions">${skillLink(n,'Back to unit')}${smallLink('skills','All '+C.skills.length+' skill areas')}</div>`:''}
      ${C.skills.length?'':empty('ChartColumn','No skill areas yet','Your assistant adds them from the interview.')}
      </div>
      <div class="filters skill-filters">${searchBox('skill-search','Find a skill or technology')}<select id="cap-filter" aria-label="Capability">${option('all','All capabilities')+S.caps.map((name,i)=>option(i,name)).join('')}</select></div>
      <div class="panel matrix"><div id="skills-table" class="tablewrap"></div></div>`
    const show=()=>{
        const query=$('#skill-search').value.trim().toLowerCase(),which=$('#cap-filter').value
        const caps=[0,1,2,3,4].filter(i=>which==='all'||Number(which)===i)
        const rows=areas.filter(s=>s.title.toLowerCase().includes(query)&&caps.some(i=>s.scores[i]!=='n/a'))
        $('#skills-table').innerHTML=rows.length?`<table><thead><tr><th scope="col">Skill &amp; practice</th>${caps.map(i=>`<th scope="col">${S.caps[i]}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(s=>`<tr><th scope="row"><div><small>${s.id}</small> ${esc(s.title)}</div>${skillPractice(s.id,unit?n:null)}</th>${caps.map(i=>skillRating(s,i)).join('')}</tr>`).join('')}</tbody></table>`:empty('Search','No matching skills','Try another term or capability.',unit?smallLink('skills','Show all areas'):'')
    }
    $('#skill-search').oninput=show;$('#cap-filter').onchange=show;show()
}

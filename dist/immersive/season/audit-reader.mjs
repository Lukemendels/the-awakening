import {sources,rows,rowById,describe} from './archive-audit.mjs';
import {node,button} from './evidence.mjs';

export function showAudit(c,visit,flags,save,submit,initial,feedback){
  const available=sources.filter(s=>!s.private||flags.crystal_ink);
  const pins=visit.auditPins??={};
  let page=available.find(s=>s.id===initial)||available[0];
  const prompt=node('p','Which shipment was condemned for its fork even though its original crystal could still send a message?','audit-question');
  const nav=node('nav','','audit-tabs');nav.setAttribute('aria-label','Archive documents');
  const note=node('p','','audit-note'),entries=node('div','','audit-rows');
  const evidence=node('section','','audit-pins'),status=node('p',feedback,'feedback');status.setAttribute('role','status');
  const file=button('Enter finding in my notes',()=>submit({...pins}));
  const slots=[['lot','Shipment'],['link','Transfer'],['test','Test result']];
  const dock=node('div','','audit-dock');
  const review=button('',()=>{
    evidence.hidden=!evidence.hidden;
    review.setAttribute('aria-expanded',String(!evidence.hidden));
    if(!evidence.hidden)evidence.scrollIntoView({block:'center'});
  });
  evidence.hidden=true;review.setAttribute('aria-expanded','false');dock.append(review,file);
  function updatePins(){
    evidence.replaceChildren();
    for(const [slot,title] of slots){
      const row=rowById.get(pins[slot]);
      if(!row){evidence.append(node('span',title+' · unpinned'));continue;}
      const [titleLine,meta,body]=describe(row),card=node('div');
      card.append(node('small',title),node('strong',titleLine));
      if(meta)card.append(node('span',meta));card.append(node('span',body));
      if(!flags.compared){
        const b=button('Unpin',()=>{delete pins[slot];status.textContent='';save();draw();review.focus();});
        b.setAttribute('aria-label','Unpin '+title+' · '+titleLine);card.append(b);
      }
      evidence.append(card);
    }
    review.textContent='Review pins · '+slots.filter(([slot])=>rowById.has(pins[slot])).length+'/3';
    file.disabled=flags.compared||slots.some(([slot])=>!rowById.has(pins[slot]));
  }
  function draw(){
    nav.replaceChildren();entries.replaceChildren();note.textContent=page.note;
    for(const source of available){
      const b=button(source.title,()=>{page=source;visit.auditPage=page.id;save();draw();nav.querySelector('[aria-current]').focus({preventScroll:true});});
      if(source===page)b.setAttribute('aria-current','page');nav.append(b);
    }
    for(const row of rows.filter(r=>r.source===page.id)){
      const [title,meta,body]=describe(row);
      const b=button('',()=>{
        if(pins[page.slot]===row.id)delete pins[page.slot];else pins[page.slot]=row.id;
        status.textContent='';save();draw();entries.querySelector('[data-row="'+row.id+'"]').focus({preventScroll:true});
      });
      b.disabled=!!flags.compared;b.dataset.row=row.id;b.setAttribute('aria-pressed',String(pins[page.slot]===row.id));
      b.append(node('strong',title));if(meta)b.append(node('small',meta));b.append(node('span',body));entries.append(b);
    }
    updatePins();
  }
  c.append(prompt,node('p','Pin three entries that can stand together. You can start with any document.'),nav,note,entries,evidence,status,dock);
  if(flags.compared){status.textContent=(feedback||'Kaelan has filed his evidence.')+' '+(flags.key?'The keeper’s key opens shelf forty-seven.':'The public roll gives no author for the grading rule. The keeper is still at her desk.');file.textContent='Finding recorded';}
  draw();
  if(feedback&&initial!=='index'){status.tabIndex=-1;status.focus({preventScroll:true});status.scrollIntoView({block:'nearest'});}
}

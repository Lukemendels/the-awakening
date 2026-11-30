import {sources,rows,rowById,describe} from './archive-audit.mjs';
import {node,button} from './evidence.mjs';

const slots=[['lot','Shipment'],['link','Transfer'],['test','Test result']];
const question='Which shipment was condemned for its fork even though its original crystal could still send a message?';
const art=new URL('../../assets/generated/season/',import.meta.url);
const offices={guild:'Western archive · Guild register',quay:'Harbor master’s office',watch:'Western lock · Watch ledger',index:'Shelf forty-seven · Old hand',assay:'Shelf forty-seven · Receiving clerk'};

function slipPhoto(){
  const image=node('img');image.src=new URL('sealed-slip.webp',art).href;image.alt='Father’s folded receipt with the red ship seal';
  return image;
}
function inkAction(text,fn){
  const b=button(text,fn);b.className='ink-action';return b;
}

export function showAudit(c,visit,flags,save,submit,initial,feedback,rustle){
  const available=sources.filter(s=>!s.private||flags.crystal_ink);
  const pins=visit.auditPins??={};
  const count=()=>slots.filter(([slot])=>rowById.has(pins[slot])).length;
  let page=['slip','notes',...available.map(s=>s.id)].includes(initial)?initial:'guild';
  const index=node('aside','','folio-index'),menu=node('nav','','folio-menu');
  menu.id='archive-sources';menu.setAttribute('aria-label','Leaves in the archive binding');
  const indexHead=node('h3','Index','index-heading');
  const toggle=inkAction('Index',()=>{
    const opening=!index.classList.contains('unfolded');
    index.classList.toggle('unfolded',opening);toggle.setAttribute('aria-expanded',String(opening));
    if(opening)menu.querySelector('[aria-current],button')?.focus({preventScroll:true});
  });
  toggle.classList.add('index-toggle');toggle.setAttribute('aria-label','Index');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',menu.id);
  const notebook=inkAction('',()=>turn('notes'));notebook.classList.add('notes-ribbon');
  const loose=button('',()=>turn('slip'));loose.className='slip-thumb';loose.setAttribute('aria-label','Read Father’s hold slip');
  loose.append(slipPhoto(),node('span','Father’s slip'));
  index.append(toggle,indexHead,menu,loose,notebook);
  const pane=node('div','','leaf-scroll'),leaf=node('article','','folio-leaf');
  pane.append(leaf);c.append(index,pane);
  const status=node('p','','pen-feedback');status.setAttribute('role','status');
  const registry=new Map();
  for(const [id,title] of [['slip','Father’s slip'],...available.map(s=>[s.id,s.title])]){
    const b=inkAction(title,()=>turn(id));b.dataset.source=id;b.setAttribute('aria-label',title);registry.set(id,b);menu.append(b);
  }
  function turn(next){
    if(next!==page)rustle();
    page=visit.auditPage=next;save();
    index.classList.remove('unfolded');toggle.setAttribute('aria-expanded','false');
    feedback='';draw();
    pane.classList.remove('turning');void pane.offsetWidth;pane.classList.add('turning');
    leaf.querySelector('h3').focus({preventScroll:true});
  }
  function sync(){
    notebook.textContent=(count()===3&&!flags.compared?'Compare notes':'My notes')+' · '+count()+'/3';
    for(const [id,b] of [...registry,['notes',notebook]]){
      if(page===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
  }
  function heading(label,title){
    const h=node('h3',title,'leaf-title');h.tabIndex=-1;
    leaf.append(node('p',label,'leaf-origin'),h);
  }
  function entries(source){
    heading(offices[source.id],source.title);
    leaf.append(node('p',flags.compared?'Copied into my notes.':'Mark a line to copy it into my notes.','leaf-rubric'));
    const list=node('div','','ruled-lines');
    function paint(){
      for(const line of list.children)line.setAttribute('aria-pressed',String(pins[source.slot]===line.dataset.row));
      sync();
    }
    for(const row of rows.filter(r=>r.source===source.id)){
      const [title,meta,body]=describe(row);
      const line=button('',()=>{
        if(pins[source.slot]===row.id)delete pins[source.slot];else pins[source.slot]=row.id;
        save();rustle();paint();
        status.textContent=pins[source.slot]===row.id?'Marked in my notes.':'Mark lifted.';
      });
      line.dataset.row=row.id;line.disabled=!!flags.compared;
      const reference=node('span','','line-ref');reference.append(node('span',title));
      if(meta)reference.append(node('small',meta));
      line.append(reference,node('span',body,'line-body'));list.append(line);
    }
    leaf.append(list,node('p',source.note,'marginalia'),status);paint();
  }
  function receipt(){
    heading('Western quay · Collection office','Hold receipt');
    const fields=node('dl','','receipt-fields');
    for(const [label,value] of [['Shipment','Lot VII'],['Collar seal','Heron · flood tide'],['Disposition','One crate retained']]){
      fields.append(node('dt',label),node('dd',value));
    }
    leaf.append(fields,node('p','Fork in body. Held from collection.','receipt-endorsement'),
      node('p','Father signed here.','signature-note'),
      inkAction('Compare with the disposal roll',()=>turn('guild')));
  }
  function notes(){
    heading('Kaelan’s notebook','Father’s inquiry');
    leaf.append(node('p',question,'notebook-question'));
    for(const [slot,label] of slots){
      if(flags.compared&&!rowById.has(pins[slot]))continue;
      const row=rowById.get(pins[slot]),entry=node('section','','copied-entry');
      entry.append(node('small',label));
      if(row){
        const [title,meta,body]=describe(row);
        entry.append(node('h4',title),node('p',[meta,body].filter(Boolean).join(' — ')));
        if(!flags.compared){
          const unmark=inkAction('Lift mark',()=>{delete pins[slot];save();rustle();draw();leaf.querySelector('[data-slot="'+slot+'"]').focus();});
          unmark.setAttribute('aria-label','Unpin '+label+' · '+title);entry.append(unmark);
        }
      }else{
        const field=inkAction('Find an entry',()=>turn(available.find(s=>s.slot===slot).id));
        field.dataset.slot=slot;field.setAttribute('aria-label','Find a '+label.toLowerCase()+' entry');entry.append(field);
      }
      leaf.append(entry);
    }
    if(!flags.compared){
      const file=inkAction('Enter finding in my notes',()=>submit({...pins}));file.classList.add('file-finding');file.disabled=count()!==3;
      leaf.append(file);
    }
    status.textContent=feedback||visit.proof||(flags.compared?'Approved prices tripled while ten times as much crystal went for disposal.':'');
    leaf.append(status);
    if(flags.compared)leaf.append(node('p',flags.key?'The keeper’s key opens shelf forty-seven.':'Who signed the grading rule? The keeper is still at her desk.','marginalia'));
  }
  function draw(){
    leaf.replaceChildren();status.textContent='';leaf.dataset.leaf=page;
    if(page==='slip')receipt();else if(page==='notes')notes();else entries(available.find(s=>s.id===page));
    if(feedback&&page!=='notes'){status.textContent=feedback;leaf.append(status);}
    sync();pane.scrollTop=0;
    if(feedback&&page==='notes')status.scrollIntoView({block:'nearest'});
  }
  draw();
}

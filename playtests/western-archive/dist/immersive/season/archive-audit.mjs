// An accession mark is reused each tide. A proof has to identify the original
// stone, follow it into an instrument, and distinguish a reply from local light.
export const sources=[
  {id:'guild',title:'Disposal roll',slot:'lot',note:'The price of approved crystal has tripled. Ten times last spring’s weight went for disposal. Father wants to know whether any of it still worked.'},
  {id:'quay',title:'Quay receipts',slot:'link',note:'Before loading, the quay lends stones to the signal office. The clerk records broken seals and substitutions.'},
  {id:'watch',title:'Signal watch',slot:'test',note:'The operator writes what happened at each end of the line. A local lamp can light even if the far end receives nothing.'},
  {id:'index',title:'Assay index',slot:'link',private:true,note:'In the under-writing, the examiner identifies each sample by its seal and tide. Bench names recur from one watch to the next.'},
  {id:'assay',title:'Bench trials',slot:'test',private:true,note:'The far bench is in a separate room. The receiving clerk signs only when she hears the pulses and sends them back.'}
];
export const dockets=[
  {id:'g14',title:'Lot IV',stamp:'Gull',tide:'ebb',reason:'fork',line:'Fork in body. Collar sound. Condemned.'},
  {id:'g22',title:'Lot VII · Father’s slip',stamp:'Heron',tide:'flood',reason:'hold',line:'Fork in body. One crate held from collection. Signed by Father.'},
  {id:'g31',title:'Lot IX',stamp:'Reed',tide:'flood',reason:'fork',line:'Fork in body. No other fault entered. Condemned.'},
  {id:'g42',title:'Lot XI',stamp:'Reed',tide:'ebb',reason:'fracture',line:'Cracked through the contact foot. Condemned.'},
  {id:'g56',title:'Lot XIII',stamp:'Gull',tide:'flood',reason:'fork',line:'Fork in body. No other fault entered. Condemned.'}
];
const links=[
  ['q16','quay','Gull','flood','Sluice','late',false,'Seal cut. A shop spare went into the socket.'],
  ['q27','quay','Reed','ebb','Narrows','late',true,'Original collar passed to the operator unopened.'],
  ['q38','quay','Gull','ebb','Sluice','early',true,'Wax seal intact on delivery.'],
  ['q49','quay','Reed','flood','Narrows','early',true,'The operator signed for the sealed collar.'],
  ['a13','index','Reed','flood','South bench','late',true,'Specimen tested in its original collar.'],
  ['a24','index','Gull','ebb','North bench','late',true,'Guild wax unbroken.'],
  ['a35','index','Gull','flood','South bench','early',false,'Original too loose. Master stone substituted.'],
  ['a46','index','Reed','ebb','North bench','early',true,'Seal intact. Foot chipped before mounting.']
].map(([id,source,stamp,tide,site,watch,original,line])=>({id,source,stamp,tide,site,watch,original,line}));
const trials=[
  ['w12','watch','Sluice','early',false,'Near lamp lit. Far clerk waited until the bell. No answer.'],
  ['w23','watch','Narrows','late',false,'Neither contact stirred. Line cleared with a reference stone.'],
  ['w34','watch','Sluice','late',true,'West lock returned both pulses. Receipt countersigned.'],
  ['w45','watch','Narrows','early',true,'Three pulses sent. West lock tapped all three back.'],
  ['t15','assay','North bench','early',false,'Socket could not take a load.'],
  ['t26','assay','South bench','early',true,'Two knocks returned from the far bench.'],
  ['t37','assay','South bench','late',true,'Far clerk repeated the long and short call in order.'],
  ['t48','assay','North bench','late',false,'Steady light in the room. No audible pulse at the far bench.']
].map(([id,source,site,watch,reply,line])=>({id,source,site,watch,reply,line}));
export const rows=[...dockets.map(r=>({...r,source:'guild'})),...links,...trials];
export const rowById=new Map(rows.map(r=>[r.id,r]));
export function describe(r){
  if(r.source==='guild')return [r.title,r.stamp+' seal · '+r.tide+' tide',r.line];
  const station=r.site+' · '+r.watch+' watch';
  return r.stamp?[r.stamp+' seal · '+r.tide+' tide',station,r.line]:[station,'',r.line];
}
export function checkProof(pins,underInk=false){
  const lot=rowById.get(pins?.lot),link=rowById.get(pins?.link),trial=rowById.get(pins?.test);
  const fail=message=>({ok:false,message});
  if(lot?.source!=='guild'||!links.includes(link)||!trials.includes(trial))return fail('Pin a disposal entry, a transfer, and a test result.');
  if(!underInk&&(link.source==='index'||trial.source==='assay'))return fail('The private assay sheets are still hidden in the ink.');
  if(lot.reason==='hold')return fail('Father kept that crate. His signature cannot establish what happened to a shipment sent for disposal.');
  if(lot.reason!=='fork')return fail('The clerk lists damage to the contact foot. This entry cannot isolate the fork as the reason for disposal.');
  if(lot.stamp!==link.stamp||lot.tide!==link.tide)return fail('The quay reused its seals. Both the seal and the tide must identify the same shipment.');
  if((link.source==='quay')!==(trial.source==='watch')||link.site!==trial.site||link.watch!==trial.watch)return fail('The test belongs to another instrument or watch. Trace where the clerk sent this collar.');
  if(!link.original)return fail('The answer is real, but whose crystal was in the socket when it came back? Read the transfer note.');
  if(!trial.reply)return fail('Kaelan needs a witness at the far end. Light at the sending station only proves the lamp had power.');
  return {ok:true,message:lot.title+' was condemned for its fork. The '+(link.source==='quay'?'west lock':'far bench')+' answered while the original stone was still in its collar.'};
}

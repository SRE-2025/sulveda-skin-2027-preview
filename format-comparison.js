'use strict';
(() => {
 const source=document.getElementById('format-comparison-data');
 if(!source)return;
 let formats;
 try{formats=JSON.parse(source.textContent);}catch{return;}
 const map=new Map(formats.map(format=>[format.id,format]));
 const inputs=[document.getElementById('compare-left'),document.getElementById('compare-right')];
 const details=document.getElementById('format-comparison');
 const status=document.getElementById('comparison-status');
 const permalink=document.getElementById('comparison-permalink');
 const copy=document.getElementById('comparison-copy');
 const fallback=document.getElementById('comparison-copy-fallback');
 const urlInput=document.getElementById('comparison-url');
 let selected=['gel','cream'];
 let revision=0;
 const requested=new URLSearchParams(location.search).get('compare')?.split(',');
 if(requested?.length===2&&requested[0]!==requested[1]&&requested.every(id=>map.has(id)))selected=requested;
 const urlForSelection=()=>{const url=new URL(location.href);url.searchParams.set('compare',selected.join(','));url.hash='compare';return url;};
 const render=(announce=false)=>{
  revision++;
  for(const [index,side] of ['left','right'].entries()){
   const item=map.get(selected[index]);inputs[index].value=item.id;
   const image=document.getElementById(`compare-${side}-image`);image.src=`assets/sulveda-${item.id}-concept.webp`;
   const link=document.getElementById(`compare-${side}-link`);link.href=item.id+'.html';link.textContent=item.name;
   for(const field of ['feel','role','phage','stage'])document.getElementById(`compare-${side}-${field}`).textContent=item[field];
  }
  const url=urlForSelection();permalink.href=url.pathname+url.search+url.hash;
  fallback.hidden=true;
  if(announce)status.textContent=`Comparing ${map.get(selected[0]).name} with ${map.get(selected[1]).name}.`;
 };
 inputs.forEach((input,index)=>input.addEventListener('change',()=>{
  const next=input.value;if(!map.has(next))return;
  const previous=selected[index];selected[index]=next;
  if(selected[1-index]===next)selected[1-index]=previous;
  render(true);const url=urlForSelection();history.replaceState(null,'',url.pathname+url.search+url.hash);
 }));
 copy.addEventListener('click',async()=>{
  const requestRevision=++revision;
  const url=urlForSelection().href;
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
   await navigator.clipboard.writeText(url);
   if(requestRevision!==revision)return;
   fallback.hidden=true;status.textContent='Comparison link copied.';
  }catch{
   if(requestRevision!==revision)return;
   fallback.hidden=false;urlInput.value=url;urlInput.focus();urlInput.select();status.textContent='Select and copy the link below.';
  }
 });
 const openLinkedComparison=()=>{if(location.hash==='#compare')details.open=true;};
 render();document.getElementById('comparison-selectors').hidden=false;copy.hidden=false;
 if(requested?.length===2&&requested[0]!==requested[1]&&requested.every(id=>map.has(id)))details.open=true;
 openLinkedComparison();window.addEventListener('hashchange',openLinkedComparison);
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');if(!link)return;
  const url=new URL(link.getAttribute('href'),location.href);
  if(url.origin===location.origin&&url.pathname===location.pathname&&url.hash==='#compare')details.open=true;
 });
})();

(()=>{
"use strict";
const target=document.getElementById("gift-index"),root=document.documentElement;
if(!target||document.getElementById("objects-of-interest")||["finder-view","collection-view","zodiac-view"].some(c=>root.classList.contains(c)))return;
const data=JSON.parse(document.getElementById("gift-data").textContent);
const editions=[
 {tag:"art-of-gifting-2027",number:5,title:"New Year. Old Traditions.",count:10},
 {tag:"unique-rare-watches-2026-12-14",number:4,title:"Unique & Rare Watches",count:10},
 {tag:"objects-of-interest-couples-2026-12-11",number:3,title:"Gifts for couples who don’t need another candle",cover:"/objects-of-interest-03/couples-cover.webp",alt:"Gifts for couples who don’t need another candle",count:10,couples:true},
 {tag:"objects-of-interest-men-part-two-2026-12-09",number:2,title:"Gifts for the guy who has everything — Part Two",cover:"/objects-of-interest-03/part-two-cover.webp",alt:"Gifts for the guy who has everything — Part Two",count:10},
 {tag:"objects-of-interest-wine-2026-12-06",number:1,title:"Wine, but make it sculpture",cover:"/objects-of-interest-wine/cover-hd-v2.webp",alt:"Wine, but make it sculpture — VYRDICT cover, burgundy and ivory lace",count:10,wine:true}
];
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const picture=(src,alt,cls)=>{const img=el("img",cls);img.src=src;img.alt=alt;img.loading="lazy";img.decoding="async";return img};
// Merchandise photos own their fallback lifecycle; never let the generic handler hide their grid slot.
function productPicture(p,cls,onMissing){
 const img=el("img",cls);img.alt=p.brand+" "+p.name;img.loading="lazy";img.decoding="async";
 img.dataset.vyrdictFallbackBound="2";
 const sources=[...new Set([p.image,...(p.imageAlternates||[])].filter(Boolean))];let i=0;
 function next(){if(++i<sources.length){img.src=sources[i];return;}img.hidden=true;onMissing?.();}
 img.addEventListener("error",next);img.src=sources[0]||"";return img;
}
const section=el("section","section");section.id="objects-of-interest";
section.innerHTML='<div class="section-head"><div><p class="eyebrow" style="margin:0 0 8px;color:var(--wine);font-size:10px;letter-spacing:.19em;text-transform:uppercase;font-weight:700">The Weekly Edit</p><h2>Seen It. Shop It.</h2></div></div>';
const fmt=n=>String(n).padStart(2,"0");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function mount(config){
 const products=data.filter(p=>p.edition===config.tag),total=products.length;
 if(total!==config.count)return;
 const n=fmt(config.number),label=el("p","ooi-edition-label ooi-edition"+n+"-label","Edition "+n);
 label.hidden=true;
 const cover=el("button","ooi-cover ooi-edition"+n+(config.wine?" ooi-wine-cover":config.couples?" ooi-couples-cover":""));
 cover.type="button";cover.setAttribute("aria-label","Open "+config.title);
 const fallbackTitle=()=>{const title=el("span","ooi-part-two-cover",config.title);title.style.cssText="display:flex;align-items:center;justify-content:center;width:100%;min-width:0;min-height:0;aspect-ratio:9/16;background:"+(config.couples?"#ae5c49":"#536050")+";color:#fff8eb;font:600 clamp(17px,3vw,42px)/1.15 Georgia,serif;text-align:center;padding:12%;box-sizing:border-box";return title;};
 if(config.cover){const coverImg=picture(config.cover,config.alt);coverImg.width=config.wine?160:864;coverImg.height=config.wine?200:1536;if(config.wine)coverImg.loading="eager";if(config.couples||config.tag==="objects-of-interest-men-part-two-2026-12-09")coverImg.addEventListener("error",()=>coverImg.replaceWith(fallbackTitle()),{once:true});cover.append(coverImg);}else{cover.append(fallbackTitle());}
 const preview=el("span","ooi-desktop-preview");preview.setAttribute("aria-hidden","true");
 const previews=config.wine?[products[2],products[9]]:config.couples?[products[6],products[2]]:products.slice(0,2);
 previews.forEach(p=>{const slot=el("span","ooi-preview-media");const img=productPicture(p,"",()=>slot.classList.add("ooi-image-missing"));img.alt="";slot.append(img);preview.append(slot);});
 cover.append(preview);section.append(label,cover);
 const dialog=el("dialog","ooi-dialog"+(config.wine?" ooi-wine-dialog":config.couples?" ooi-couples-dialog":""));
 dialog.setAttribute("aria-label",config.title);
 const countText=i=>fmt(i+1)+" / "+fmt(total);
 const bar=el("header","ooi-bar"),close=el("button","ooi-close","Close ×"),count=el("span","ooi-count",countText(0)),record=el("button","ooi-record","Recording mode");
 close.type=record.type="button";close.setAttribute("aria-label","Close board");count.setAttribute("aria-live","polite");record.hidden=new URLSearchParams(location.search).get("recording")!=="1";record.setAttribute("aria-pressed","false");
 bar.append(close,count,record);
 const track=el("div","ooi-track");track.tabIndex=0;track.setAttribute("aria-label","Swipe upwards to discover "+total+" products");
 dialog.append(bar,track);document.body.append(dialog);
 let index=0,oldOverflow="";
 const go=i=>{index=Math.max(0,Math.min(total-1,i));track.children[index].scrollIntoView({block:"start",behavior:reduced.matches?"instant":"smooth"});count.textContent=countText(index)};
 products.forEach((p,i)=>{
  const slide=el("article","ooi-slide");slide.setAttribute("aria-label",(i+1)+" of "+total+": "+p.brand+" "+p.name);
  const media=el("div","ooi-media");const img=productPicture(p,"ooi-art",()=>{media.classList.add("ooi-image-missing");media.append(el("span","ooi-image-status","Product photo temporarily unavailable"));});media.append(img);
  const meta=el("div","ooi-meta");
  meta.append(el("div","ooi-brand",p.brand),el("h3","ooi-name",p.name),el("p","ooi-description",p.note));

  p.links.forEach((l,j)=>{
   const special=l.url==="https://sovrn.co/ypx9ms9";
   const link=el("a","ooi-shop"+(j===0?" vyrdict-shop-cta":""),j===0?"Shop the find ↗"+(l.paid?" (affiliate)":""):l.label+(l.paid?" (affiliate)":""));if(j===0){link.title=l.label;link.setAttribute("aria-label","Shop "+p.name+(l.paid?" (affiliate link)":"")+" — opens retailer in a new tab");}
   link.href=l.url;link.target="_blank";link.rel=special?"sponsored noopener":l.paid?"sponsored noopener noreferrer":"noopener noreferrer";
   if(special)link.referrerPolicy="origin";
   link.dataset.vyrdictProduct=p.id;link.dataset.productSlug=p.id;link.dataset.vyrdictRetailerSource="seen_it_shop_it";
   meta.append(link,el("div"));
  });
  if(p.infoUrl){const info=el("a","ooi-design-info"+(!p.links.length?" vyrdict-shop-cta vyrdict-design-cta":""),"Discover the design ↗");info.href=p.infoUrl;info.target="_blank";info.rel="noopener noreferrer";if(p.links.length)info.style.cssText="font:600 12px Arial,sans-serif;color:inherit;text-decoration:underline";meta.append(info);}
  const nav=el("div","ooi-desktop-nav"),prev=el("button","","←"),next=el("button","","→");prev.type=next.type="button";prev.disabled=i===0;next.disabled=i===total-1;prev.setAttribute("aria-label","Previous object");next.setAttribute("aria-label","Next object");prev.onclick=()=>go(i-1);next.onclick=()=>go(i+1);nav.append(prev,next);meta.append(nav);
  slide.append(media,meta,el("div","ooi-hint",i===total-1?fmt(total)+" / "+fmt(total)+" · Swipe down to revisit":"↑ Swipe up for the next find"));track.append(slide);
 });
 function updateProductCount(){
  if(!dialog.open)return;
  if(matchMedia("(max-width:900px)").matches&&!dialog.classList.contains("recording")){
   const bounds=track.getBoundingClientRect();
   const visible=Array.from(track.children).map((slide,i)=>{const rect=slide.getBoundingClientRect();return {i,overlap:Math.max(0,Math.min(rect.bottom,bounds.bottom)-Math.max(rect.top,bounds.top)),height:rect.height}}).filter(x=>x.overlap>0);
   if(!visible.length)return;
   const substantial=visible.filter(x=>x.overlap>=Math.min(x.height,bounds.height)*.45),shown=substantial.length?substantial:visible;
   index=shown[0].i;count.textContent=fmt(index+1)+(shown.length>1?"–"+fmt(shown[shown.length-1].i+1):"")+" / "+fmt(total);
  }else{
   index=Math.max(0,Math.min(total-1,Math.round(track.scrollTop/Math.max(track.clientHeight,1))));count.textContent=countText(index);
  }
 }
 cover.onclick=()=>{oldOverflow=document.body.style.overflow;document.body.style.overflow="hidden";dialog.showModal();index=0;track.scrollTop=0;count.textContent=countText(0);track.focus({preventScroll:true});requestAnimationFrame(updateProductCount)};
 close.onclick=()=>dialog.close();
 dialog.addEventListener("close",()=>{document.body.style.overflow=oldOverflow;dialog.classList.remove("recording");record.textContent="Recording mode";record.setAttribute("aria-pressed","false");cover.focus({preventScroll:true})});
 record.onclick=()=>{const on=dialog.classList.toggle("recording");record.textContent=on?"Exit recording":"Recording mode";record.setAttribute("aria-pressed",String(on));requestAnimationFrame(()=>{track.children[index].scrollIntoView({block:"start",behavior:"instant"});updateProductCount()})};
 track.addEventListener("scroll",updateProductCount,{passive:true});window.addEventListener("resize",updateProductCount);
 dialog.addEventListener("keydown",e=>{if(["ArrowDown","ArrowUp","PageDown","PageUp"].includes(e.key)){e.preventDefault();go(index+(["ArrowDown","PageDown"].includes(e.key)?1:-1))}});
}
editions.forEach(mount);
if(section.querySelector(".ooi-cover"))target.before(section);

// The dessert reel is editorial: recipes and creator links are not retailer clicks.
// Reuse the published Art of Hosting article so credits/photos stay in sync.
function mountDessertEdit(){
 const cycles=[...section.querySelectorAll(".ooi-ticker-cycle")];
 if(cycles.length!==2||section.dataset.dessertEditMounted)return false;
 section.dataset.dessertEditMounted="true";
 const articleUrl="/editorial/hosting-desserts.html";
 function cover(copy){
  const a=el("a","ooi-ticker-cover-copy");
  a.href=articleUrl;a.setAttribute("aria-label","Open Desserts Almost Too Beautiful to Eat");
  a.style.textDecoration="none";if(copy)a.tabIndex=-1;
  const title=el("span","ooi-part-two-cover","Desserts Almost Too Beautiful to Eat.");
  title.style.cssText="display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-width:0;min-height:0;background:#722d42;color:#fff8eb;font:600 clamp(17px,3vw,34px)/1.15 Georgia,serif;text-align:center;padding:12%;box-sizing:border-box";
  a.append(title);return a;
 }
 function dessertCard(item,copy){
  const card=el("article","ooi-ticker-product ooi-dessert-card"),view=el("a","ooi-ticker-view");
  view.href=articleUrl;view.style.textDecoration="none";view.setAttribute("aria-label","Explore "+item.name+" in the dessert edit");if(copy)view.tabIndex=-1;
  const photo=el("span","ooi-ticker-photo"),img=el("img");
  img.alt=item.name;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.dataset.vyrdictFallbackBound="2";
  const sources=[...new Set(item.images.filter(Boolean))];let i=0;
  function missing(){if(++i<sources.length){img.src=sources[i];return}img.hidden=true;photo.append(el("span","ooi-image-status","View dessert in the editorial"))}
  img.addEventListener("error",missing);if(sources.length)img.src=sources[0];else missing();
  photo.append(img);
  const caption=el("span","ooi-ticker-caption");caption.append(el("span","ooi-ticker-brand",item.credit),el("span","ooi-ticker-name",item.name));view.append(photo,caption);
  const link=el("a","ooi-ticker-shop",item.url?item.label:"View dessert edit ↗");
  link.href=item.url||articleUrl;
  link.style.cssText="box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;min-height:44px;padding:10px 8px;border:1px solid #722d42;border-radius:2px;color:#722d42;font:600 12px/1.2 Arial,sans-serif;text-decoration:none";
  if(item.url){link.target="_blank";link.rel="noopener noreferrer"}if(copy)link.tabIndex=-1;
  card.append(view,link);return card;
 }
 const covers=cycles.map((cycle,index)=>{
  const a=cover(index>0);
  const newest=[...cycle.querySelectorAll('[data-ticker-edition="art-of-gifting-2027"]')];
  if(newest.length)newest[newest.length-1].after(a);else cycle.prepend(a);
  return a;
 });
 fetch(articleUrl,{credentials:"same-origin"}).then(response=>{if(!response.ok)throw new Error("Dessert edit unavailable");return response.text()}).then(html=>{
  const doc=new DOMParser().parseFromString(html,"text/html");
  const items=[...doc.querySelectorAll(".dessert-grid > .dessert")].map(node=>{
   const image=node.querySelector("img.food-photo"),source=node.querySelector("a.read"),name=node.querySelector("h2")?.textContent.trim();
   const credit=node.querySelector(".credit")?.textContent.trim()||"The Art of Hosting";
   const images=[image?.getAttribute("src"),image?.dataset.backup,image?.dataset.alternate,image?.dataset.fallback,image?.dataset.fallbackProxy];
   const url=source?.getAttribute("href")||"";
   return {name,credit,images,url:/^https:\/\//i.test(url)?url:"",label:source?.textContent.trim()||"View dessert edit ↗"};
  }).filter(item=>item.name);
  if(items.length!==10)throw new Error("Dessert edit must contain ten entries");
  cycles.forEach((cycle,index)=>{const fragment=document.createDocumentFragment();items.forEach(item=>fragment.append(dessertCard(item,index>0)));covers[index].after(fragment);});
 }).catch(()=>{/* The leading editorial link remains available if the detail fetch fails. */});
 return true;
}
function startDessertEdit(){
 if(mountDessertEdit())return;
 const observer=new MutationObserver(()=>{if(mountDessertEdit())observer.disconnect()});
 observer.observe(section,{childList:true,subtree:true});
 setTimeout(()=>observer.disconnect(),10000);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",startDessertEdit,{once:true});else startDessertEdit();

})();
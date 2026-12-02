/* LISA gallery — shared engine. Page config comes from window.LISA. */
(function(){
"use strict";
var C=window.LISA||{}, $=function(s,r){return (r||document).querySelector(s)};
var ICON={
 play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
 prev:'<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6L18 18V6z"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
 lt:'<svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>',
 gt:'<svg viewBox="0 0 24 24"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"/></svg>',
 note:'<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/></svg>',
 rnd:'<svg viewBox="0 0 24 24"><path d="M10.6 9.2 8 6.6 6.6 8l2.6 2.6zM14.5 4l2.5 2.5L4 19.5 5.5 21 18.5 8l2.5 2.5V4zm.5 11.4-1.4 1.4 2.6 2.6L19 20.9l-2.5-2.5z"/></svg>',
 film:'<svg viewBox="0 0 24 24"><path d="M18 4v1h-2V4H8v1H6V4H4v16h2v-1h2v1h8v-1h2v1h2V4zM8 17H6v-2h2zm0-4H6v-2h2zm0-4H6V7h2zm10 8h-2v-2h2zm0-4h-2v-2h2zm0-4h-2V7h2z"/></svg>'
};
function h(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

/* accent per weekday on the hub */
if(C.hub){var wd=new Date().getDay();var AC=["#ff6b9d","#00e5a0","#ff8a3d","#2bd4f0","#b794ff","#ffd23d","#4be3a8"];document.documentElement.style.setProperty("--a",AC[wd])}
else if(C.accent)document.documentElement.style.setProperty("--a",C.accent);

/* ---------------- music (lazy: nothing downloaded until first play) ---------------- */
var Music=(function(){
  var resumeT=0,tracks=(typeof EXTERNAL_TRACKS!=="undefined"?EXTERNAL_TRACKS:[]),audio=null,idx=0,playing=false,wantResume=false,panel,btn,tn,bar,list;
  if(!tracks.length)return{play:function(){},mount:function(){}};
  try{var s=JSON.parse(sessionStorage.lisaM||"null");if(s){idx=Math.min(s.i|0,tracks.length-1);wantResume=!!s.p;resumeT=s.t||0}}catch(e){}
  function name(t){return t.replace(/\.mp3$/i,"").replace(/_/g," ")}
  function ensure(){
    if(audio)return;audio=new Audio();audio.preload="none";audio.volume=.6;
    audio.addEventListener("ended",function(){go(idx+1)});
    audio.addEventListener("timeupdate",function(){if(audio.duration)bar.style.width=(audio.currentTime/audio.duration*100)+"%"});
    audio.addEventListener("play",function(){playing=true;ui()});audio.addEventListener("pause",function(){playing=false;ui()});
    audio.src="music/"+encodeURIComponent(tracks[idx]);
    if(resumeT){audio.addEventListener("loadedmetadata",function f(){try{audio.currentTime=resumeT}catch(e){}resumeT=0;audio.removeEventListener("loadedmetadata",f)})}
  }
  function ui(){
    if(!panel)return;tn.textContent=name(tracks[idx]);
    $(".pp",panel).innerHTML=playing?ICON.pause:ICON.play;
    if(btn)btn.classList.toggle("on",playing);
    [].forEach.call(list.children,function(li,i){li.classList.toggle("act",i===idx)});
  }
  function go(i){idx=(i+tracks.length)%tracks.length;ensure();audio.src="music/"+encodeURIComponent(tracks[idx]);audio.play().catch(function(){});ui()}
  function toggle(){ensure();if(audio.paused){audio.play().catch(function(){})}else audio.pause()}
  function mount(dock){
    panel=h("div","mp",'<div class="now">Now playing</div><div class="tn"></div><div class="ct"><button class="pv" aria-label="Previous">'+ICON.prev+'</button><button class="pp" aria-label="Play/Pause"></button><button class="nx" aria-label="Next">'+ICON.next+'</button></div><div class="bar2"><i></i></div><ol></ol>');
    tn=$(".tn",panel);bar=$(".bar2 i",panel);list=$("ol",panel);
    tracks.forEach(function(t,i){var li=h("li",null,String(i+1).padStart(2,"0")+" · "+esc(name(t)));li.onclick=function(){go(i)};list.appendChild(li)});
    $(".pv",panel).onclick=function(){go(idx-1)};$(".nx",panel).onclick=function(){go(idx+1)};$(".pp",panel).onclick=toggle;
    document.body.appendChild(panel);
    btn=h("button",null,ICON.note+"<span>Music</span>");btn.setAttribute("aria-label","Music");
    btn.onclick=function(){panel.classList.toggle("open")};dock.appendChild(btn);
    document.addEventListener("click",function(e){if(panel.classList.contains("open")&&!panel.contains(e.target)&&!btn.contains(e.target))panel.classList.remove("open")});
    ui();
    /* continue music across pages: browsers need a gesture, so resume on first interaction */
    if(wantResume){var r=function(){removeEventListener("pointerdown",r);removeEventListener("keydown",r);ensure();audio.play().catch(function(){})};addEventListener("pointerdown",r,{once:true});addEventListener("keydown",r,{once:true})}
    addEventListener("pagehide",function(){try{sessionStorage.lisaM=JSON.stringify({i:idx,p:playing,t:audio?audio.currentTime:0})}catch(e){}});
  }
  return{mount:mount,play:function(){ensure();if(audio.paused)audio.play().catch(function(){})}}
})();

/* ---------------- data ---------------- */
function loadPhotos(){
  var k="lisaP2";
  try{var c=JSON.parse(sessionStorage[k]||"null");if(c&&c.k&&c.d)return Promise.resolve(c.d)}catch(e){}
  return fetch("images/photos.json").then(function(r){return r.json()}).then(function(d){try{sessionStorage[k]=JSON.stringify({k:1,d:d})}catch(e){}return d});
}

/* ---------------- hub (index.html) ---------------- */
function buildHub(){
  var g=$("#hub");var f=document.createDocumentFragment();
  (C.items||[]).forEach(function(it,i){
    var a=h(it.soon?"div":"a","card"+(it.soon?" soon":""));
    if(!it.soon)a.href=it.href;
    a.style.setProperty("--c",it.color||"var(--a)");
    var im=new Image();im.alt="";im.decoding="async";im.loading=i<4?"eager":"lazy";if(i<2)im.fetchPriority="high";
    if(it.img&&!it.soon){im.src=it.img;im.onerror=function(){im.remove()}}
    a.appendChild(im);
    a.insertAdjacentHTML("beforeend",'<span class="no">'+String(i+1).padStart(2,"0")+'</span><span class="nm">'+esc(it.name)+'<small>'+esc(it.sub||"")+'</small></span>');
    f.appendChild(a);
  });
  g.appendChild(f);
  Music.mount($(".dock"));
}

/* ---------------- gallery ---------------- */
function buildGallery(data){
  var list=(data[C.key]||[]).slice(),dir="images/"+C.dir+"/";
  var grid=$("#grid"),n=list.length,cnt=$("#count");
  if(cnt)cnt.textContent=n+" PHOTOS";
  if(!n){grid.outerHTML='<p class="empty">NO PHOTOS YET</p>';return}
  var src=function(i){return dir+encodeURIComponent(list[i])};
  var io="IntersectionObserver" in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -4% 0px"}):null;
  var f=document.createDocumentFragment();
  list.forEach(function(name,i){
    var fig=h("figure");fig.dataset.n=String(i+1).padStart(2,"0");fig.dataset.i=i;
    var im=new Image();im.alt=C.title+" "+(i+1);im.decoding="async";im.loading="lazy";
    im.onload=function(){fig.classList.add("ready");if(!io)fig.classList.add("in")};
    im.onerror=function(){fig.remove()};
    im.src=src(i);fig.appendChild(im);f.appendChild(fig);
    if(io)io.observe(fig);else fig.classList.add("in");
  });
  grid.appendChild(f);
  /* figures must be visible to be "in", but aspect ratio only collapses after load: keep placeholder until then */
  grid.addEventListener("click",function(e){var fg=e.target.closest("figure");if(fg)LB.open(+fg.dataset.i)});

  /* view toggle */
  var seg=$("#seg");if(seg){seg.onclick=function(e){var b=e.target.closest("button");if(!b)return;
    [].forEach.call(seg.children,function(x){x.setAttribute("aria-pressed",x===b)});grid.classList.toggle("uni",b.dataset.v==="uni")}}

  /* lightbox */
  var LB=(function(){
    var el=h("div","lb");el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
    el.innerHTML='<div class="hd"><span class="cnt"></span><span style="display:flex;gap:8px"><button class="ib play" aria-label="Slideshow">'+ICON.play+'</button><button class="ib cl" aria-label="Close">'+ICON.x+'</button></span></div><div class="stage"></div><button class="ib nv pv" aria-label="Prev">'+ICON.lt+'</button><button class="ib nv nx" aria-label="Next">'+ICON.gt+'</button><i class="tm"></i>';
    document.body.appendChild(el);
    var st=$(".stage",el),ct=$(".cnt",el),pb=$(".play",el),tm=$(".tm",el),cur=0,timer=0,isVid=false,vids=C.videos||[];
    function show(i){
      cur=(i+n)%n;isVid=false;st.innerHTML="";
      var im=new Image();im.decoding="async";im.alt="";im.src=src(cur);st.appendChild(im);
      ct.textContent=String(cur+1).padStart(2,"0")+" / "+String(n).padStart(2,"0");
      /* preload neighbours only */
      [1,-1].forEach(function(d){var p=new Image();p.src=src((cur+d+n)%n)});
      if(timer)arm();
    }
    function showVid(u){
      stop();isVid=true;st.innerHTML="";
      var v=document.createElement("video");v.src=u;v.controls=true;v.autoplay=true;v.playsInline=true;st.appendChild(v);ct.textContent="FILM";
    }
    function arm(){clearTimeout(timer);tm.classList.remove("run");void tm.offsetWidth;tm.classList.add("run");timer=setTimeout(function(){show(cur+1)},3800)}
    function stop(){clearTimeout(timer);timer=0;tm.classList.remove("run");pb.classList.remove("on");pb.innerHTML=ICON.play}
    function toggleShow(){if(timer){stop()}else{pb.classList.add("on");pb.innerHTML=ICON.pause;arm()}}
    function open(i,opt){el.classList.add("open");document.body.classList.add("lock");history.replaceState(null,"","#v");Music.play();
      if(opt&&opt.video)showVid(opt.video);else show(i);if(opt&&opt.slide)toggleShow()}
    function close(){stop();el.classList.remove("open");document.body.classList.remove("lock");st.innerHTML="";history.replaceState(null,"",location.pathname+location.search)}
    $(".cl",el).onclick=close;$(".pv",el).onclick=function(){show(cur-1)};$(".nx",el).onclick=function(){show(cur+1)};pb.onclick=toggleShow;
    el.addEventListener("click",function(e){if(e.target===el||e.target===st)close()});
    addEventListener("keydown",function(e){if(!el.classList.contains("open"))return;
      if(e.key==="Escape")close();else if(e.key==="ArrowRight")show(cur+1);else if(e.key==="ArrowLeft")show(cur-1);else if(e.key===" "&&!isVid){e.preventDefault();toggleShow()}});
    /* swipe */
    var sx=0,sy=0,t0=0;
    el.addEventListener("touchstart",function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY;t0=Date.now()},{passive:true});
    el.addEventListener("touchend",function(e){if(isVid)return;var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)show(cur+(dx<0?1:-1));else if(dy>90&&Math.abs(dy)>Math.abs(dx)*1.4)close()},{passive:true});
    addEventListener("popstate",function(){if(el.classList.contains("open")&&location.hash!=="#v")close()});
    return{open:open,rand:function(){open(Math.floor(Math.random()*n))},vids:vids};
  })();

  /* dock */
  var dock=$(".dock");
  var b1=h("button",null,ICON.rnd+"<span>Random</span>");b1.setAttribute("aria-label","Random");b1.onclick=function(){LB.rand()};dock.appendChild(b1);
  var b2=h("button",null,ICON.play+"<span>Runway</span>");b2.setAttribute("aria-label","Slideshow");b2.onclick=function(){LB.open(0,{slide:1})};dock.appendChild(b2);
  if(C.videos&&C.videos.length){var b3=h("button",null,ICON.film+"<span>Film</span>");b3.setAttribute("aria-label","Film");b3.onclick=function(){LB.open(0,{video:C.videos[Math.floor(Math.random()*C.videos.length)]})};dock.appendChild(b3)}
  Music.mount(dock);
}

/* ---------------- boot ---------------- */
function boot(){
  if(C.hub){buildHub();return}
  loadPhotos().then(buildGallery).catch(function(){var g=$("#grid");if(g)g.outerHTML='<p class="empty">PHOTO LIST NOT AVAILABLE</p>'});
}
/* hero cover: fall back to first thumb if the configured cover is missing */
var cv=$("#cover");if(cv)cv.onerror=function(){cv.onerror=null;loadPhotos().then(function(d){var l=d[C.key]||[];if(l[0])cv.src="images/"+C.dir+"/"+encodeURIComponent(l[0])}).catch(function(){})};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();

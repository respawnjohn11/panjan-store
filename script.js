// menu
const toggle=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");
function menu(open){nav.classList.toggle("open",open);toggle.setAttribute("aria-expanded",open);toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");toggle.textContent=open?"×":"☰"}
toggle.addEventListener("click",()=>menu(!nav.classList.contains("open")));
nav.addEventListener("click",e=>{if(e.target.closest("a"))menu(false)});
document.getElementById("year").textContent=new Date().getFullYear();

// clips play by themselves while they are on screen; the button stops and starts them
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".film").forEach(f=>{
  const v=f.querySelector("video"),b=f.querySelector(".play");let held=calm;
  const show=()=>{b.textContent=v.paused?"▶":"❚❚";b.setAttribute("aria-label",v.paused?"Play the clip":"Pause the clip");f.classList.toggle("on",!v.paused)};
  v.addEventListener("play",show);v.addEventListener("pause",show);
  const go=()=>v.play().catch(show);
  b.addEventListener("click",()=>{if(v.paused){held=false;go()}else{held=true;v.pause()}});
  new IntersectionObserver(e=>{if(e[0].isIntersecting){if(!held)go()}else v.pause()},{threshold:.35}).observe(v);
});

// pictures open large
const viewer=document.querySelector(".viewer"),big=viewer.querySelector("img");
document.querySelectorAll(".shot").forEach(s=>s.addEventListener("click",()=>{big.src=s.dataset.full;big.alt=s.querySelector("img").alt;viewer.showModal()}));
viewer.addEventListener("click",()=>viewer.close());

// the voxel ground between sections: columns of blocks with a lighter top, drawn once per width
const lands={
  grass:{top:["#7ed957","#6cc94a","#8be566"],edge:"#4c9d33",body:["#7a5a44","#6c4f3c","#856450","#73543f"],bits:["#ff8fc7","#ffd84d","#ffffff"]},
  sand:{top:["#ffd98a","#f8cb72","#ffe3a3"],edge:"#d39b45",body:["#b9733f","#a96638","#c67e49"],bits:["#59d3c2","#ff8a5c"]}
};
function ground(c){
  const L=lands[c.dataset.land],w=c.clientWidth,h=c.clientHeight,B=w<600?18:28,d=Math.min(devicePixelRatio||1,2);if(!w)return;
  c.width=w*d;c.height=h*d;const g=c.getContext("2d");g.scale(d,d);let seed=c.dataset.land.length*97;
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
  const n=Math.ceil(w/B),rows=Math.ceil(h/B);let up=2;
  for(let x=0;x<n;x++){
    if(rnd()<.45)up=Math.max(1,Math.min(rows-2,up+(rnd()<.5?1:-1)));
    const y0=h-up*B;
    for(let y=0;y<up;y++){const py=y0+y*B,t=y===0;g.fillStyle=t?pick(L.top):pick(L.body);g.fillRect(x*B,py,B+1,B+1);
      g.fillStyle="rgba(255,255,255,.16)";g.fillRect(x*B,py,B,3);g.fillRect(x*B,py,3,B);g.fillStyle="rgba(0,0,0,.16)";g.fillRect(x*B,py+B-3,B,3);g.fillRect(x*B+B-3,py,3,B);
      if(t){g.fillStyle=L.edge;g.fillRect(x*B,py+B*.62,B,B*.14)}}
    if(rnd()<.2){const s=B/4;g.fillStyle=L.edge;g.fillRect(x*B+B/2-s/2,y0-s*1.6,s,s*1.6);g.fillStyle=pick(L.bits);g.fillRect(x*B+B/2-s*1.2,y0-s*3.4,s*2.4,s*2)}
  }
}
const grounds=[...document.querySelectorAll(".terrain")];const draw=()=>grounds.forEach(ground);draw();
let lastW=innerWidth;addEventListener("resize",()=>{if(innerWidth!==lastW){lastW=innerWidth;requestAnimationFrame(draw)}});

// news sign-up: the age answer stays in this browser and is never sent. Under 13 nothing is sent at all, and the form stays closed until the tab is closed
const news=document.querySelector(".signup-form");
if(news){
  const age=document.getElementById("signup-age"),says=news.querySelector(".signup-says");
  const close=()=>{news.querySelector("#signup-email").value="";news.querySelectorAll("input,select,button").forEach(e=>e.disabled=true);says.textContent="Thanks for your interest! We can’t add you to the email list, but you’ll find all the news on this page."};
  let shut=false;try{shut=sessionStorage.getItem("news")==="closed"}catch{}
  if(shut)close();
  news.addEventListener("submit",e=>{
    if(age.value==="b"||age.value==="c"){news.action=news.dataset.to;return}
    e.preventDefault();if(age.value==="a"){try{sessionStorage.setItem("news","closed")}catch{}close()}
  });
}

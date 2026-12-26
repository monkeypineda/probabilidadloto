let draws = []; // se cargan de datos.json, del más nuevo al más viejo

const $ = id => document.getElementById(id);
const ballHTML = n => `<span class="ball">${String(n).padStart(2,"0")}</span>`;

function renderLatest(){
  $("latestBalls").innerHTML = draws[0].numbers.map(ballHTML).join("");
  $("latestDate").textContent = `Sorteo del ${draws[0].date}`;
}

function renderResults(){
  $("resultsGrid").innerHTML = draws.slice(0,12).map(d => `
    <article class="result-card">
      <div class="result-date">${d.date}</div>
      <div class="balls">${d.numbers.map(ballHTML).join("")}</div>
    </article>
  `).join("");
}

function frequencies(){
  const f = Array(34).fill(0);
  draws.forEach(d => d.numbers.forEach(n => f[n]++));
  return f;
}

function lastSeen(){
  const seen = Array(34).fill(draws.length + 2);
  for(let n=1;n<=33;n++){
    const idx = draws.findIndex(d => d.numbers.includes(n));
    seen[n] = idx === -1 ? draws.length + 1 : idx;
  }
  return seen;
}

function renderStats(){
  const f = frequencies();
  const max = Math.max(...f.slice(1));
  const ordered = Array.from({length:33},(_,i)=>i+1).sort((a,b)=>f[b]-f[a] || a-b);

  function rank(nums){
    return nums.map(n=>`
      <div class="rank-row">
        <div class="rank-number">${String(n).padStart(2,"0")}</div>
        <div class="rank-track"><div class="rank-fill" style="width:${(f[n]/max)*100}%"></div></div>
        <div class="rank-count">${f[n]}×</div>
      </div>`).join("");
  }

  $("hotNumbers").innerHTML = rank(ordered.slice(0,6));
  $("coldNumbers").innerHTML = rank([...ordered].reverse().slice(0,6));

  $("frequencyChart").innerHTML = Array.from({length:33},(_,i)=>i+1).map(n=>{
    const h = Math.max(4,(f[n]/max)*225);
    return `<div class="bar-column" title="Número ${n}: ${f[n]} apariciones">
      <div class="bar-value">${f[n]}</div>
      <div class="bar" style="height:${h}px"></div>
      <div class="bar-label">${String(n).padStart(2,"0")}</div>
    </div>`;
  }).join("");

  $("drawCountBadge").textContent = `${draws.length} sorteos`;
}

function scoreNumber(n,strategy){
  const f = frequencies();
  const seen = lastSeen();
  const maxF = Math.max(...f.slice(1));
  const freq = maxF ? f[n]/maxF : 0;
  const overdue = Math.min(seen[n]/10,1);

  if(strategy==="hot") return freq*.72 + overdue*.18 + Math.random()*.10;
  if(strategy==="cold") return overdue*.62 + (1-freq)*.28 + Math.random()*.10;
  if(strategy==="random") return Math.random();
  return freq*.40 + overdue*.25 + Math.random()*.35;
}

function distributionScore(nums){
  const ranges=[
    nums.filter(n=>n<=11).length,
    nums.filter(n=>n>=12&&n<=22).length,
    nums.filter(n=>n>=23).length
  ];
  const odd=nums.filter(n=>n%2).length;
  const rangePenalty=ranges.reduce((a,v)=>a+Math.abs(v-2),0);
  const parityPenalty=Math.abs(odd-3);
  const spread=Math.max(...nums)-Math.min(...nums);
  let score=100-rangePenalty*10-parityPenalty*8;
  if(spread<18) score-=10;
  return Math.max(45,Math.min(99,Math.round(score)));
}

function generatePrediction(){
  const strategy=$("strategy").value;
  const candidates=Array.from({length:33},(_,i)=>i+1)
    .map(n=>({n,score:scoreNumber(n,strategy)}))
    .sort((a,b)=>b.score-a.score);

  let selected=[];

  if(strategy==="random"){
    selected=candidates.slice(0,6).map(x=>x.n).sort((a,b)=>a-b);
  }else{
    let best=null;
    for(let t=0;t<180;t++){
      const candidate=candidates
        .map(x=>({n:x.n,score:x.score+Math.random()*.28}))
        .sort((a,b)=>b.score-a.score)
        .slice(0,6).map(x=>x.n).sort((a,b)=>a-b);

      const bal=distributionScore(candidate);
      const model=candidate.reduce((s,n)=>s+scoreNumber(n,strategy),0);
      const total=bal+model*18;

      if(!best||total>best.total) best={nums:candidate,total,balance:bal};
    }
    selected=best.nums;
  }

  const f=frequencies();
  const seen=lastSeen();
  const odd=selected.filter(n=>n%2).length;
  const ranges=[
    selected.filter(n=>n<=11).length,
    selected.filter(n=>n>=12&&n<=22).length,
    selected.filter(n=>n>=23).length
  ];
  const hot=[...selected].sort((a,b)=>f[b]-f[a])[0];
  const overdue=[...selected].sort((a,b)=>seen[b]-seen[a])[0];
  const balance=distributionScore(selected);

  $("predictionBalls").innerHTML=selected.map(ballHTML).join("");
  $("balanceScore").innerHTML=`${balance}%<small>balance</small>`;

  const reasons=[
    `Balance: ${odd} impares / ${6-odd} pares.`,
    `Rangos: ${ranges[0]} bajos, ${ranges[1]} medios, ${ranges[2]} altos.`,
    `El ${String(hot).padStart(2,"0")} aparece ${f[hot]} veces en la muestra.`,
    `El ${String(overdue).padStart(2,"0")} aporta factor de recencia.`,
    `La selección evita concentrarse demasiado en un solo rango.`,
    `Todas las combinaciones exactas tienen la misma probabilidad teórica.`
  ];

  $("predictionReasons").innerHTML=reasons.map(r=>`<div class="reason">${r}</div>`).join("");
}

const MESES=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const DIAS=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const fecha=f=>{const [a,m,d]=f.split("-");return `${d} ${MESES[m-1]} ${a}`;};
const L=n=>"L\u00a0"+Math.round(n).toLocaleString("en-US");

function renderPrize(s,d){
  for(const [k,x] of [["s",Modelo.neto(s)],["d",Modelo.neto(d)]]){
    const v={bruto:L(x.bruto),imp:"−"+L(x.impuesto),neto:L(x.neto)};
    for(const c in v) document.querySelectorAll(`[data-v="${k}-${c}"]`).forEach(e=>e.textContent=v[c]);
  }
}

function nextDraw(){ // miércoles y sábado, 9 p. m. de Honduras (UTC-6)
  const h=new Date(Date.now()-6*36e5);
  if(h.getUTCHours()>=21) h.setUTCDate(h.getUTCDate()+1);
  while(![3,6].includes(h.getUTCDay())) h.setUTCDate(h.getUTCDate()+1);
  return `${DIAS[h.getUTCDay()]} ${fecha(h.toISOString().slice(0,10))}`;
}

function start(datos){
  const {sorteos,premio}=datos;
  draws=sorteos.map(s=>({date:fecha(s.fecha),numbers:s.numeros}));
  renderLatest();
  renderResults();
  renderStats();
  generatePrediction();

  $("nextDate").textContent=nextDraw();
  const picks=Modelo.sugerir(sorteos);
  $("heroSuggestion").innerHTML=picks[0].map(ballHTML).join("");
  $("picks").innerHTML=picks.map(p=>`<div class="balls">${p.map(ballHTML).join("")}</div>`).join("");

  renderPrize(premio.sencillo,premio.doble);
  document.querySelectorAll(".prizeDate").forEach(e=>e.innerHTML=`Premio publicado el ${fecha(premio.fecha)}. <a href="https://loto.hn/?pag=super_premio" target="_blank" rel="noopener">Ver el actual en loto.hn</a>`);
  $("otherPrize").addEventListener("input",e=>{
    const n=Number(e.target.value.replace(/\D/g,""));
    e.target.value=n?n.toLocaleString("en-US"):"";
    n?renderPrize(n,n*2):renderPrize(premio.sencillo,premio.doble);
  });

  $("generateBtn").addEventListener("click",generatePrediction);
  $("strategy").addEventListener("change",generatePrediction);

  setTimeout(()=>{
    const p=Modelo.prueba(sorteos);
    $("backtest").textContent=`Prueba con los últimos ${p.sorteos} sorteos: estas jugadas habrían acertado en promedio ${p.promedio.toFixed(2)} números de 6. Al azar se esperan ${p.azar.toFixed(2)}.`;
  },50);
}

const leer=u=>fetch(u,{cache:"no-cache"}).then(r=>{if(!r.ok) throw new Error(r.status);return r.json();});
async function cargar(){
  const m=(window.REPO||"").match(/github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  if(m) try{return await leer(`https://raw.githubusercontent.com/${m[1]}/${m[2]}/${window.RAMA||"main"}/public/datos.json`);}catch{}
  return leer("datos.json");
}
cargar().then(start).catch(()=>{$("latestDate").textContent="No se pudieron cargar los datos. Recargá la página.";});

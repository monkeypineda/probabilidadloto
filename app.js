const draws = [
  {date:"24 Oct 2026", numbers:[2,5,8,23,25,30]},
  {date:"03 Oct 2026", numbers:[4,7,11,17,20,22]},
  {date:"30 Sep 2026", numbers:[5,9,11,20,31,33]},
  {date:"26 Sep 2026", numbers:[9,10,20,30,31,32]},
  {date:"23 Sep 2026", numbers:[10,12,15,22,23,28]},
  {date:"19 Sep 2026", numbers:[3,9,10,13,18,29]},
  {date:"16 Sep 2026", numbers:[3,7,12,13,15,18]},
  {date:"12 Sep 2026", numbers:[6,13,14,21,25,33]},
  {date:"09 Sep 2026", numbers:[1,2,8,23,24,25]},
  {date:"05 Sep 2026", numbers:[9,12,18,20,23,26]},
  {date:"02 Sep 2026", numbers:[3,7,14,18,25,31]},
  {date:"29 Ago 2026", numbers:[7,10,18,21,26,30]},
  {date:"26 Ago 2026", numbers:[3,9,14,16,18,19]},
  {date:"22 Ago 2026", numbers:[10,13,16,19,21,26]},
  {date:"19 Ago 2026", numbers:[16,20,27,29,30,33]},
  {date:"15 Ago 2026", numbers:[5,8,16,25,26,30]},
  {date:"12 Ago 2026", numbers:[8,9,13,15,24,27]},
  {date:"08 Ago 2026", numbers:[1,4,5,10,20,28]},
  {date:"05 Ago 2026", numbers:[5,10,20,21,30,32]},
  {date:"01 Ago 2026", numbers:[2,5,7,8,14,22]},
  {date:"29 Jul 2026", numbers:[7,10,22,23,25,30]},
  {date:"25 Jul 2026", numbers:[13,17,20,30,31,33]},
  {date:"22 Jul 2026", numbers:[8,10,12,21,22,30]},
  {date:"18 Jul 2026", numbers:[5,11,15,22,27,29]},
  {date:"15 Jul 2026", numbers:[8,11,15,18,19,29]},
  {date:"11 Jul 2026", numbers:[1,4,13,19,21,33]},
  {date:"08 Jul 2026", numbers:[6,8,13,17,24,26]},
  {date:"04 Jul 2026", numbers:[4,5,11,15,20,33]},
  {date:"01 Jul 2026", numbers:[1,4,6,18,19,20]}
];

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
  $("balanceScore").textContent=`${balance}%`;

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

$("generateBtn").addEventListener("click",generatePrediction);
$("strategy").addEventListener("change",generatePrediction);

renderLatest();
renderResults();
renderStats();
generatePrediction();

// Modelo estadístico: frecuencia bayesiana con peso a lo reciente + Monte Carlo.
(function (g) {
  const N = 33, K = 6;
  function azar(semilla) { // generador fijo: mismo historial, mismas sugerencias
    let a = 2166136261;
    for (const c of semilla) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function pesos(s) { // s: del más nuevo al más viejo
    const w = Array(N + 1).fill(3); w[0] = 0; // previa de Dirichlet
    s.forEach((x, i) => { const p = Math.pow(.5, i / 30); x.numeros.forEach(n => w[n] += p); });
    const t = w.reduce((a, b) => a + b, 0);
    return w.map(x => x / t);
  }
  function sugerir(s, cuantas = 5, intentos = 3000) {
    const w = pesos(s), r = azar(s[0].fecha + s[0].numeros), ya = new Set(s.map(x => x.numeros.join())), c = new Map();
    for (let i = 0; i < intentos; i++) {
      const e = new Set();
      while (e.size < K) { let u = r(), n = 1; while (n < N && (u -= w[n]) > 0) n++; e.add(n); }
      const a = [...e].sort((x, y) => x - y), k = a.join();
      const suma = a.reduce((x, y) => x + y, 0), imp = a.filter(x => x % 2).length;
      if (suma < 75 || suma > 129 || imp < 2 || imp > 4 || ya.has(k)) continue;
      c.set(k, { numeros: a, p: a.reduce((x, n) => x + Math.log(w[n]), 0) });
    }
    const l = [...c.values()].sort((a, b) => b.p - a.p), out = [];
    for (const x of l) {
      if (out.every(o => o.numeros.filter(n => x.numeros.includes(n)).length <= 2)) out.push(x);
      if (out.length === cuantas) break;
    }
    return out.map(o => o.numeros);
  }
  function prueba(s, m = 40) { // ¿qué habría pasado usando el modelo antes de cada sorteo?
    let ac = 0, j = 0; m = Math.min(m, s.length - 30);
    for (let i = 0; i < m; i++) for (const c of sugerir(s.slice(i + 1), 5, 800)) { j++; ac += c.filter(n => s[i].numeros.includes(n)).length; }
    return { sorteos: m, jugadas: j, promedio: ac / j, azar: K * K / N };
  }
  function conteo(s) { const c = Array(N + 1).fill(0); s.forEach(x => x.numeros.forEach(n => c[n]++)); return c; }
  function neto(b) { const imp = b >= 30000 ? b * .10 : 0; return { bruto: b, impuesto: imp, neto: b - imp }; }
  g.Modelo = { pesos, sugerir, prueba, conteo, neto };
})(globalThis);

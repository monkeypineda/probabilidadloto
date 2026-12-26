// Lee los últimos sorteos y actualiza public/datos.json.
// El premio no se lee solo (loto.hn no admite visitas automáticas): se escribe al
// ejecutar el flujo a mano y llega en la variable PREMIO.
// Lo ejecuta GitHub Actions; si nada cambió, no toca el archivo.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const ARCHIVO = new URL('../public/datos.json', import.meta.url);
const FUENTE = 'https://www.yelu.hn/lottery/results/super-premio-loto';
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

export function valida(n) {
  return n.length === 6 && new Set(n).size === 6 && n.every(x => Number.isInteger(x) && x >= 1 && x <= 33);
}
const orden = n => [...n].sort((a, b) => a - b);

export function leerSorteos(texto) {
  const re = new RegExp(`(\\d{1,2}) de (${MESES.join('|')}) (?:de )?(\\d{4})`, 'gi');
  const f = [...texto.matchAll(re)], out = [];
  f.forEach((m, i) => {
    const trozo = texto.slice(m.index + m[0].length, f[i + 1]?.index ?? m.index + 300);
    const s = trozo.match(/(?<!\d)\d{2}(?:\s+\d{2}){5}(?!\d)/);
    if (!s) return;
    const numeros = orden(s[0].split(/\s+/).map(Number));
    const fecha = `${m[3]}-${String(MESES.indexOf(m[2].toLowerCase()) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (valida(numeros)) out.push({ fecha, numeros });
  });
  return out;
}

export function leerPremio(t = '') {
  if (!t.trim()) return null;
  const n = Number(t.replace(/[^\d]/g, ''));
  if (n < 100000 || n > 500000000) throw new Error('El premio debe ser la jugada sencilla completa, por ejemplo 1500000.');
  return n;
}

export function combinar(datos, leidos, sencillo = null, ahora = new Date()) {
  const mapa = new Map(datos.sorteos.map(s => [s.fecha, s.numeros]));
  for (const r of leidos) mapa.set(r.fecha, r.numeros);
  const sorteos = [...mapa].map(([fecha, numeros]) => ({ fecha, numeros })).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const hoy = new Date(ahora.getTime() - 6 * 3600e3).toISOString().slice(0, 10);
  const premio = sencillo ? { sencillo, doble: sencillo * 2, fecha: hoy } : datos.premio;
  if (JSON.stringify([sorteos, premio]) === JSON.stringify([datos.sorteos, datos.premio])) return null;
  return { actualizado: ahora.toISOString(), premio, sorteos };
}

async function principal() {
  const sencillo = leerPremio(process.env.PREMIO);
  const { chromium } = await import('playwright');
  const nav = await chromium.launch();
  let leidos = [];
  try {
    const p = await nav.newPage();
    const r = await p.goto(FUENTE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!r?.ok()) throw new Error('HTTP ' + r?.status());
    leidos = leerSorteos(await p.innerText('body'));
  } catch (e) { console.error(`No se pudo leer ${FUENTE}: ${e.message}`); }
  await nav.close();
  console.log('Sorteos leídos:', leidos.length, leidos[0] ?? '');
  const nuevo = combinar(JSON.parse(await readFile(ARCHIVO, 'utf8')), leidos, sencillo);
  if (nuevo) {
    await writeFile(ARCHIVO, JSON.stringify(nuevo, null, 1) + '\n');
    console.log('Actualizado:', nuevo.sorteos[0], nuevo.premio);
  } else console.log('Sin cambios.');
  if (!leidos.length) process.exitCode = 1; // GitHub avisa por correo
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await principal();

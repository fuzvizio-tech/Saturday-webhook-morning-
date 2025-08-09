import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');

const tradesPath = path.join(DATA_DIR, 'trades.json');
const balancePath = path.join(DATA_DIR, 'balance.json');
const positionsPath = path.join(DATA_DIR, 'positions.json');

function readJson(p, fallback){
  try { return JSON.parse(fs.readFileSync(p, 'utf-8')); }
  catch { return fallback; }
}
function writeJson(p, data){
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

export function initStorage(startingBalance){
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, {recursive:true});
  if (!fs.existsSync(tradesPath)) writeJson(tradesPath, []);
  if (!fs.existsSync(balancePath)) writeJson(balancePath, { balance: startingBalance, currency: 'USD' });
  if (!fs.existsSync(positionsPath)) writeJson(positionsPath, {});
}

export function getTrades(){ return readJson(tradesPath, []); }
export function saveTrades(trades){ writeJson(tradesPath, trades); }

export function getBalance(){ return readJson(balancePath, { balance: 0, currency: 'USD' }); }
export function saveBalance(bal){ writeJson(balancePath, bal); }

export function getPositions(){ return readJson(positionsPath, {}); }
export function savePositions(pos){ writeJson(positionsPath, pos); }

import { v4 as uuidv4 } from 'uuid';
import { CONFIG } from './config.js';
import { getBalance, saveBalance, getTrades, saveTrades, getPositions, savePositions } from './storage.js';

/**
 * PAPER TRADING ENGINE
 * - Simple market execution at provided price
 * - Tracks positions per symbol, average cost, realized PnL, balance
 */

export function executePaperOrder({symbol, side, qty, price, meta={}}){
  let bal = getBalance();
  let trades = getTrades();
  let positions = getPositions();

  if(!positions[symbol]) positions[symbol] = { qty: 0, avg: 0 };

  const before = { ...positions[symbol] };
  const cost = qty * price;
  const id = uuidv4();
  const ts = new Date().toISOString();
  let tradeType = 'OPEN'; // OPEN or CLOSE or CLOSE_ALL
  let realized = null;

  if(side === 'buy'){
    // Increase/establish long
    const newQty = positions[symbol].qty + qty;
    const newAvg = newQty === 0 ? 0 : (positions[symbol].qty*positions[symbol].avg + cost)/newQty;
    positions[symbol] = { qty: newQty, avg: newAvg };
    bal.balance -= cost;
    tradeType = 'OPEN';
    trades.push({ id, ts, symbol, side, type: tradeType, qty, price, cost: -cost, mode:'paper', position_after: positions[symbol], ...meta });
  }else if(side === 'sell'){
    if(positions[symbol].qty <= 0 || positions[symbol].qty < qty){
      throw new Error(`Insufficient position to SELL: have ${positions[symbol].qty}, tried ${qty}`);
    }
    // Close part/all of a long
    const pnl = (price - positions[symbol].avg) * qty;
    positions[symbol].qty -= qty;
    if (positions[symbol].qty === 0) {
      positions[symbol].avg = 0;
      tradeType = 'CLOSE_ALL';
    } else {
      tradeType = 'CLOSE';
    }
    bal.balance += qty * price;
    realized = pnl;
    trades.push({ id, ts, symbol, side, type: tradeType, qty, price, pnl, proceeds: qty*price, mode:'paper', position_after: positions[symbol], ...meta });
  }else{
    throw new Error('Invalid side');
  }

  savePositions(positions);
  saveBalance(bal);
  saveTrades(trades);

  return { id, type: tradeType, balance: bal.balance, position_before: before, position_after: positions[symbol], realized_pnl: realized };
}

/**
 * LIVE TRADING (stub)
 * For true live mode, you can integrate Coinbase Advanced Trade API here.
 * To keep this repo edit-free for paper trading, live mode is off by default.
 * If MODE=live, we still accept webhooks but throw a clear error unless the user
 * has added credentials AND implemented the actual order callout.
 */
export async function executeLiveOrder(params){
  // Placeholder: you can swap this with real Coinbase Advanced Trade API calls.
  // This protects from accidental live orders without explicit setup.
  throw new Error('Live trading is locked. Set MODE=paper (default). If you truly want live: set MODE=live and integrate Coinbase API in exchange.js (executeLiveOrder).');
}

export async function executeOrder(params){
  if(CONFIG.MODE === 'paper') return executePaperOrder(params);
  return executeLiveOrder(params);
}

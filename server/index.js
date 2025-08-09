import express from 'express';
import bodyParser from 'body-parser';
import morgan from 'morgan';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { CONFIG } from './config.js';
import { initStorage, getTrades, getBalance, getPositions } from './storage.js';
import { executeOrder } from './exchange.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initStorage(CONFIG.STARTING_BALANCE);

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '1mb' }));
app.use(morgan('tiny'));
app.use(express.static(path.join(__dirname, 'public')));

// Health
app.get('/healthz', (req, res)=> res.json({ ok: true, mode: CONFIG.MODE }));

// Webhook endpoint
app.post('/webhook', async (req, res)=>{
  try{
    const pass = req.query.p || req.headers['x-passphrase'] || req.body.passphrase || '';
    if(CONFIG.PASS_PHRASE && pass !== CONFIG.PASS_PHRASE){
      return res.status(401).json({ error: 'Unauthorized (bad passphrase)' });
    }

    const payload = req.body;

    // Expecting JSON from TradingView alert
    // {
    //   "symbol": "{{ticker}}",
    //   "side": "buy" | "sell",
    //   "qty": 0.01,
    //   "price": {{close}},
    //   "order_id": "{{strategy.order.id}}",
    //   "strategy": "{{strategy.position_size}}|{{strategy.order.comment}}"
    // }
    const symbol = String(payload.symbol || '').toUpperCase();
    const side = String(payload.side || '').toLowerCase();
    const qty = Number(payload.qty);
    const price = Number(payload.price);
    if(!symbol || !['buy','sell'].includes(side) || !(qty>0) || !(price>0)){
      return res.status(400).json({ error: 'Invalid payload. Need symbol, side, qty, price.' });
    }

    const result = await executeOrder({ symbol, side, qty, price, meta: { order_id: payload.order_id || null, raw: payload }});
    return res.json({ ok: true, result });
  }catch(e){
    console.error(e);
    return res.status(500).json({ error: e.message || 'Webhook error' });
  }
});

// API: data for dashboard
app.get('/api/summary', (req,res)=>{
  const bal = getBalance();
  const pos = getPositions();
  res.json({ balance: bal.balance, currency: bal.currency, positions: pos });
});

app.get('/api/trades', (req,res)=>{
  res.json(getTrades());
});

// Serve dashboard
app.get('/', (req,res)=>{
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(CONFIG.PORT, ()=>{
  console.log(`Server running on port ${CONFIG.PORT} in ${CONFIG.MODE} mode`);
});

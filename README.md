# Coinbase Webhook — Final (No Edits Needed)

**TradingView → Webhook (Render) → Paper Trading + Dashboard**

- One-click deploy steps below.
- Paper trading works out of the box.
- Tracks open positions, balance, trade history (saved to files).
- Visual dashboard at `/`.
- Live mode is **locked** to avoid accidental real orders. (You can enable later.)

---

## 1) Files

```
/server
  index.js
  config.js
  exchange.js
  storage.js
  /public
    index.html
    style.css
    dashboard.js
  /data (auto-created)
package.json
.env.example
/pinescript
  strategy.pine
README.md
```

## 2) Deploy to Render

1. Create a new **Web Service** on Render.
2. Connect your repo or upload this zip.
3. **Build Command**: (none required)
4. **Start Command**: `npm start`
5. **Node**: use Node 20+
6. Add **Environment** variables:
   - `MODE=paper` (default)
   - `PASS_PHRASE=your-secret-here`
   - (optional) `STARTING_BALANCE=10000`
7. Render will expose a URL like `https://your-app.onrender.com/`.

Health check: `GET /healthz` → `{ ok: true }`

## 3) TradingView Pine Strategy & Alert

1. Open TradingView → Pine Editor → paste `pinescript/strategy.pine`.
2. Add to chart (1-minute if you want scalping).
3. **Create Alert** on `strategy()` with **Webhook URL**:
   - `https://your-app.onrender.com/webhook?p=your-secret-here`
4. **Alert Message (JSON)** — use exactly this:
```json
{
  "passphrase": "your-secret-here",
  "symbol": "{{ticker}}",
  "side": "{{strategy.order.action}}",
  "qty": 0.01,
  "price": {{close}},
  "order_id": "{{strategy.order.id}}",
  "note": "{{interval}}|{{exchange}}|{{ticker}}"
}
```
- `qty`: fixed for simplicity and no edits needed. Change via TradingView alert when desired.
- `side`: comes from strategy order (BUY/SELL). We lowercase in the server.

## 4) Dashboard

Visit `https://your-app.onrender.com/` to see:
- **Balance** (paper USD)
- **Open positions** per symbol with average
- **Trades** table (auto-refreshes every 5 seconds)

Data files:
- `server/data/balance.json`
- `server/data/positions.json`
- `server/data/trades.json`

## 5) Live Mode (Optional later)

Live mode is purposely locked to prevent accidental real orders.
If you decide to go live later:
- Set `MODE=live`
- Add `COINBASE_API_KEY`, `COINBASE_API_SECRET`, `COINBASE_API_PASSPHRASE`
- Implement `executeLiveOrder` in `server/exchange.js` to call Coinbase Advanced Trade API.

> This keeps your current setup **no-edits-needed for paper trading** and safe for testing.

## 6) Security Notes

- Keep a strong `PASS_PHRASE`. The server verifies it.
- Use HTTPS (Render provides it).

## 7) Local Run (optional)

```bash
npm install
cp .env.example .env
# edit PASS_PHRASE in .env
npm start
# open http://localhost:3000
```

---

**That’s it.** Upload, set your env vars, paste the Pine file, and you’re trading on paper with a dashboard and saved history — no edits needed.

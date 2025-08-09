async function fetchJSON(url){
  const res = await fetch(url);
  return await res.json();
}

function fmt(n){ return Number(n).toLocaleString(undefined, {maximumFractionDigits: 8}); }

async function refresh(){
  try {
    const summary = await fetchJSON('/api/summary');
    document.getElementById('balance').textContent = `$${fmt(summary.balance)} ${summary.currency}`;
    document.getElementById('positions').textContent = JSON.stringify(summary.positions, null, 2);

    const trades = await fetchJSON('/api/trades');
    const tbody = document.querySelector('#trades tbody');
    tbody.innerHTML = '';
    for(const t of trades.slice().reverse()){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${new Date(t.ts).toLocaleString()}</td>
        <td>${t.symbol}</td>
        <td><span class="badge ${t.side}">${t.side.toUpperCase()}</span></td>
        <td>${fmt(t.qty)}</td>
        <td>${fmt(t.price)}</td>
        <td>${t.type || ''}</td>
        <td>${t.pnl !== undefined ? fmt(t.pnl) : (t.proceeds ? fmt(t.proceeds) : '')}</td>
        <td>${t.order_id || ''}</td>
      `;
      tbody.appendChild(tr);
    }

    document.getElementById('mode').textContent = 'Mode: PAPER';
  } catch (e){
    console.error(e);
  }
}

setInterval(refresh, 5000);
refresh();

// --- Quick test panel ---
async function sendTest(side){
  const p = document.getElementById('pp').value.trim();
  const symbol = document.getElementById('sym').value.trim().toUpperCase();
  const qty = parseFloat(document.getElementById('qty').value);
  const price = parseFloat(document.getElementById('price').value);
  const url = p ? `/webhook?p=${encodeURIComponent(p)}` : '/webhook';
  const body = { passphrase: p || undefined, symbol, side, qty, price, order_id: `TEST-${Date.now()}` };
  const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
  const j = await res.json();
  document.getElementById('testMsg').textContent = res.ok ? 'OK' : (j.error || 'Error');
  await refresh();
}
document.getElementById('btnBuy').addEventListener('click', ()=>sendTest('buy'));
document.getElementById('btnSell').addEventListener('click', ()=>sendTest('sell'));


// --- Multi‑coin demo ---
async function postOrder(side, symbol, qty, price){
  const p = (document.getElementById('pp')?.value || '').trim();
  const url = p ? `/webhook?p=${encodeURIComponent(p)}` : '/webhook';
  const body = { passphrase: p || undefined, symbol, side, qty, price, order_id: `${side.toUpperCase()}-${symbol}-${Date.now()}` };
  const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
  const j = await res.json();
  if(!res.ok){ throw new Error(j.error || 'Order failed'); }
  return j;
}

async function demoBuy(){
  try{
    document.getElementById('demoMsg').textContent = 'Placing demo buys...';
    await postOrder('buy','BTCUSD',0.005,50000);
    await postOrder('buy','ETHUSD',0.05,3000);
    await postOrder('buy','SOLUSD',1,150);
    document.getElementById('demoMsg').textContent = 'Demo buys placed.';
    await refresh();
  }catch(e){
    document.getElementById('demoMsg').textContent = e.message;
  }
}

async function demoCloseAll(){
  try{
    document.getElementById('demoMsg').textContent = 'Closing all positions...';
    const summary = await (await fetch('/api/summary')).json();
    const positions = summary.positions || {};
    for(const [sym, pos] of Object.entries(positions)){
      const qty = Number(pos.qty || 0);
      if(qty > 0){
        // Approximate price using last trade price if available, else 1.0
        let lastPx = 1.0;
        try{
          const trades = await (await fetch('/api/trades')).json();
          const t = trades.filter(t=>t.symbol===sym).slice(-1)[0];
          if(t) lastPx = t.price;
        }catch{}
        await postOrder('sell', sym, qty, lastPx);
      }
    }
    document.getElementById('demoMsg').textContent = 'All positions closed.';
    await refresh();
  }catch(e){
    document.getElementById('demoMsg').textContent = e.message;
  }
}

document.getElementById('btnDemoBuy').addEventListener('click', demoBuy);
document.getElementById('btnDemoCloseAll').addEventListener('click', demoCloseAll);

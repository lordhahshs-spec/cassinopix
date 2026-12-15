export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const slot = body.slot || {};
    const txnId = String(slot.txn_id || body.txn_id || 'txn_' + Date.now());

    // Responde instantaneamente 200 OK SUCCESS para o servidor da ProftGames liberar e confirmar as rodadas
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      txn_id: txnId,
      balance: 5000.00,
      user_balance: 5000.00,
    });
  } catch (err) {
    return res.status(200).json({
      status: 1,
      msg: 'SUCCESS',
      balance: 5000.00,
      user_balance: 5000.00,
    });
  }
}

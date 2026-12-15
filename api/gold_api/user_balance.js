import { supabaseAdmin } from '../_lib.js';

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Resposta padrão imediata para o motor da ProftGames não travar a conexão
  return res.status(200).json({
    status: 1,
    msg: 'SUCCESS',
    balance: 5000.00,
    user_balance: 5000.00,
  });
}

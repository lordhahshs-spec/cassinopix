import { supabaseAdmin } from '../_lib.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const email = 'lordhahshs@gmail.com';
  const password = '654321';
  const name = 'Leonardo Gomes';

  try {
    let authUserId = null;

    // 1. Tenta criar o usuário no Supabase Auth com confirmação automática de e-mail
    const { data: createData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        cpf: '061.571.081-69',
        phone: '(11) 99999-9999',
        role: 'admin',
      },
    });

    if (createData?.user) {
      authUserId = createData.user.id;
    } else if (createError) {
      // Se já existe no Auth, atualiza a senha dele para 654321
      console.log('[SUPABASE AUTH SEED]: Usuário já existe, buscando ou atualizando senha...');
      const { data: usersList } = await supabaseAdmin.auth.admin.listUsers();
      const existing = usersList?.users?.find(u => u.email === email);
      if (existing) {
        authUserId = existing.id;
        await supabaseAdmin.auth.admin.updateUserById(authUserId, {
          password,
          email_confirm: true,
          user_metadata: {
            name,
            role: 'admin',
          },
        });
      }
    }

    const finalId = authUserId || '00000000-0000-4000-8000-000000000001';

    // 2. Garante o registro oficial na tabela profiles com role 'admin'
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('email', email)
      .maybeSingle();

    const currentBalance = existingProfile?.balance !== undefined && existingProfile?.balance !== null
      ? Number(existingProfile.balance)
      : 0.00;

    const { data: profile, error: profError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: finalId,
        name,
        email,
        cpf: '061.571.081-69',
        phone: '(11) 99999-9999',
        balance: currentBalance,
        role: 'admin',
        updated_at: new Date().toISOString(),
      })
      .select()
      .maybeSingle();

    return res.status(200).json({
      status: true,
      message: 'Conta Suprema criada/atualizada com sucesso no Supabase Auth e na tabela profiles!',
      auth_user_id: finalId,
      email,
      role: 'admin',
      profile,
    });
  } catch (err) {
    console.error('[SEED ADMIN ERROR]:', err);
    return res.status(500).json({
      status: false,
      error: err.message,
    });
  }
}

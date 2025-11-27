import { createClient } from '@supabase/supabase-js';

// Variáveis de ambiente públicas (NEXT_PUBLIC_...)
// No seu ambiente, estas variáveis devem ser carregadas automaticamente.
// Se estiver usando Vite, o prefixo é VITE_...
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("As variáveis de ambiente do Supabase (URL e ANON_KEY) não estão configuradas.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Para uso server-side (em endpoints serverless, se aplicável)
// Note que o backend em Python usará a chave de serviço diretamente.
export const createServerClient = (req, res) => {
  return createClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE, // Chave de serviço (privada)
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
};

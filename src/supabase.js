import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\s/g, '')
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.replace(/\s/g, '')

console.log('Supabase URL length:', supabaseUrl?.length)
console.log('Supabase Key length:', supabaseKey?.length)

const supabase = createClient(
  supabaseUrl,
  supabaseKey
)

export default supabase

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Project = {
  id: string
  title: string
  client_name: string
  deadline: string
  created_at?: string  
}

export type Task = {
  id: string
  project_id: string
  task_name: string
  status: 'todo' | 'in-progress' | 'done'
  created_at?: string   
}

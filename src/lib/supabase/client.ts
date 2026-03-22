import { createBrowserClient } from '@supabase/ssr'

let browserClient: any = null;

export function createClient() {
  if (typeof window === 'undefined') {
    // Return a dummy client on the server during SSG to prevent cookie errors
    return {
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        signInWithPassword: async () => ({ data: null, error: null }),
        signUp: async () => ({ data: null, error: null }),
        signOut: async () => ({ error: null }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: null, error: null }),
            limit: async () => ({ data: null, error: null }),
            or: async () => ({ data: null, error: null }),
          }),
          neq: () => ({
            eq: () => ({
              limit: async () => ({ data: null, error: null })
            })
          })
        }),
        insert: async () => ({ error: null, data: null }),
        update: () => ({ eq: async () => ({ error: null, data: null }) }),
      })
    } as any;
  }

  if (browserClient) return browserClient;

  console.log('Supabase Client Init', { 
    hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL, 
    hasKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY 
  });

  browserClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  
  return browserClient;
}

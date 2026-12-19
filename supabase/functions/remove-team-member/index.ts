// Removes a team member completely: membership + login account.
// Quotes belong to the company and are NOT deleted.
// Verify JWT stays ON. Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } },
    })
    const { data: userData } = await userClient.auth.getUser()
    const user = userData?.user
    if (!user) return json({ error: 'not signed in' }, 401)

    const { memberUserId } = await request.json()
    if (!memberUserId || memberUserId === user.id) return json({ error: 'invalid member' }, 400)

    const { data: mine } = await admin.from('company_members')
      .select('company_id, role, permissions').eq('user_id', user.id)
    const { data: theirs } = await admin.from('company_members')
      .select('company_id, role').eq('user_id', memberUserId)
    // Hierarchy: owner removes anyone but the owner; admin with the toggle
    // removes manager/member; manager with the toggle removes members only;
    // simple users never remove anyone.
    const canRemoveRole = (myRole: string, myPerms: any, targetRole: string) => {
      if (targetRole === 'owner') return false
      if (myRole === 'owner') return true
      if (myPerms?.removeMembers !== true) return false
      if (myRole === 'admin') return targetRole === 'manager' || targetRole === 'member'
      if (myRole === 'manager') return targetRole === 'member'
      return false
    }
    const shared = (mine ?? []).find((row: any) =>
      (theirs ?? []).some((other: any) =>
        other.company_id === row.company_id && canRemoveRole(row.role, row.permissions, other.role)))
    if (!shared) return json({ error: 'no permission to remove this member' }, 403)

    await admin.from('company_members').delete()
      .eq('company_id', shared.company_id).eq('user_id', memberUserId)
    // Only delete the login account when it belongs to no other company;
    // otherwise removing them here would lock them out everywhere.
    const { count: remaining } = await admin.from('company_members')
      .select('*', { count: 'exact', head: true }).eq('user_id', memberUserId)
    if ((remaining ?? 0) === 0) {
      const { error } = await admin.auth.admin.deleteUser(memberUserId)
      if (error) return json({ error: error.message }, 500)
    }
    return json({ ok: true })
  } catch (error) {
    return json({ error: String(error) }, 500)
  }
})

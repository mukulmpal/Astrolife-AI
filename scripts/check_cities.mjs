async function run() {
  const dotenv = await import('dotenv');
  dotenv.config({ path: '.env.local' });
  const { createClient } = await import('@supabase/supabase-js');
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) throw new Error('Supabase URL and service role key are required.');
  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data } = await supabase.from('cities').select('name, admin1_code').in('name', ['Kanpur', 'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata']);
  console.log(data);
}
run().catch((error) => {
  console.error('City check failed:', error);
  process.exitCode = 1;
});

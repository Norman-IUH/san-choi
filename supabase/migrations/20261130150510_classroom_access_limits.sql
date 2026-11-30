-- Apply the shared admission budgets before creating per-code rows.
create function public.consume_classroom_entry(p_scopes text[]) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  caps integer[] := array[180,240,180,8]; -- network, classroom, room/assignment, code
  minute_start timestamptz := date_trunc('minute', clock_timestamp());
begin
  if array_ndims(p_scopes) is distinct from 1 or cardinality(p_scopes) <> 4
    or array_lower(p_scopes,1) <> 1
    or exists (select 1 from unnest(p_scopes) as scope where scope is null or scope !~ '^[0-9a-f]{64}$') then
    return false;
  end if;
  for i in 1..4 loop
    insert into private.attempt_rate_limits as bucket (operation, scope, window_start, hits)
    values ('student-code', p_scopes[i], minute_start, 1)
    on conflict (operation, scope) do update set
      window_start = greatest(bucket.window_start, excluded.window_start),
      hits = case when excluded.window_start > bucket.window_start then 1 else bucket.hits + 1 end
    where excluded.window_start > bucket.window_start or bucket.hits < caps[i];
    if not found then return false; end if;
  end loop;
  return true;
end;
$$;

revoke all on function public.consume_classroom_entry(text[]) from public, anon, authenticated;
grant execute on function public.consume_classroom_entry(text[]) to service_role;

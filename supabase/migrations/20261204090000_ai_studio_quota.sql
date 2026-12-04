create table private.ai_studio_quota (
  singleton boolean primary key default true check (singleton),
  minute_start timestamptz not null,
  minute_requests integer not null check (minute_requests between 1 and 2),
  day_start date not null,
  day_requests integer not null check (day_requests between 1 and 12),
  day_tokens integer not null check (day_tokens between 1 and 72000)
);

alter table private.ai_studio_quota enable row level security;
revoke all on private.ai_studio_quota from public, anon, authenticated;
grant select, insert, update on private.ai_studio_quota to service_role;

create function public.consume_ai_studio_quota(p_tokens integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  instant timestamptz := clock_timestamp();
  minute_now timestamptz := date_trunc('minute', instant);
  pacific_day date := (instant at time zone 'America/Los_Angeles')::date;
begin
  if p_tokens is null or p_tokens < 1 or p_tokens > 12000 then return false; end if;
  insert into private.ai_studio_quota as bucket (singleton, minute_start, minute_requests, day_start, day_requests, day_tokens)
  values (true, minute_now, 1, pacific_day, 1, p_tokens)
  on conflict (singleton) do update set
    minute_start = greatest(bucket.minute_start, excluded.minute_start),
    minute_requests = case when excluded.minute_start > bucket.minute_start then 1 else bucket.minute_requests + 1 end,
    day_start = greatest(bucket.day_start, excluded.day_start),
    day_requests = case when excluded.day_start > bucket.day_start then 1 else bucket.day_requests + 1 end,
    day_tokens = case when excluded.day_start > bucket.day_start then p_tokens else bucket.day_tokens + p_tokens end
  where (excluded.minute_start > bucket.minute_start or bucket.minute_requests < 2)
    and (excluded.day_start > bucket.day_start or (bucket.day_requests < 12 and bucket.day_tokens + p_tokens <= 72000));
  return found;
end;
$$;

revoke all on function public.consume_ai_studio_quota(integer) from public, anon, authenticated;
grant execute on function public.consume_ai_studio_quota(integer) to service_role;

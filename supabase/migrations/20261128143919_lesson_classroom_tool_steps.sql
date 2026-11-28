create or replace function private.check_lesson_plan() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare step jsonb;
begin
  if new.plan is null then return new; end if;
  if jsonb_typeof(new.plan) is distinct from 'object' or new.plan->>'version' is distinct from '1'
    or jsonb_typeof(new.plan->'steps') is distinct from 'array' then
    raise exception 'invalid lesson plan' using errcode = '23514';
  end if;
  if jsonb_array_length(new.plan->'steps') > 30 then
    raise exception 'too many lesson steps' using errcode = '23514';
  end if;
  for step in select value from jsonb_array_elements(new.plan->'steps') loop
    if step->>'kind' = 'activity' then
      if not exists (select 1 from public.activities a
        where a.owner_id = new.owner_id and a.id = (step->>'source')::uuid and a.deleted_at is null) then
        raise exception 'lesson activity outside owner workspace' using errcode = '23503';
      end if;
    elsif step->>'kind' = 'tool' then
      if coalesce(step->>'source','') not in ('timer','wheel','picker','dice','scoreboard','poll')
        or (step->>'source' = 'poll' and coalesce(step->>'pollId','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$')
        or (step->>'source' <> 'poll' and step ? 'pollId') then
        raise exception 'invalid classroom tool step' using errcode = '23514';
      end if;
    elsif step->>'kind' is distinct from 'sample' then
      raise exception 'invalid lesson step' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

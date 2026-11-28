create table public.classroom_polls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  classroom_id uuid,
  code text not null unique check (code ~ '^[A-F0-9]{12}$'),
  question text not null check (length(btrim(question)) between 1 and 160),
  options text[] not null check (cardinality(options) between 2 and 8 and array_position(options, null) is null),
  kind text not null check (kind in ('single','multiple','yes_no')),
  phase text not null default 'closed' check (phase in ('closed','open','published')),
  guest_topic uuid not null default gen_random_uuid(),
  host_topic uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '4 hours',
  check (kind <> 'yes_no' or options = array['Có','Không']::text[]),
  foreign key (owner_id,classroom_id) references public.classrooms(owner_id,id) on delete cascade
);
create index classroom_polls_owner_created on public.classroom_polls(owner_id, created_at desc);
create index classroom_polls_classroom on public.classroom_polls(classroom_id) where classroom_id is not null;

create table public.classroom_poll_voters (
  poll_id uuid not null references public.classroom_polls(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  token_hash text not null check (token_hash ~ '^[a-f0-9]{64}$'),
  student_id uuid references public.students(id) on delete cascade,
  code_version uuid,
  choices smallint[],
  primary key (poll_id, id),
  unique (poll_id, token_hash),
  unique (poll_id, student_id)
);
create index classroom_poll_voters_student on public.classroom_poll_voters(student_id) where student_id is not null;

alter table public.classroom_polls enable row level security;
alter table public.classroom_poll_voters enable row level security;
revoke all on public.classroom_polls, public.classroom_poll_voters from public, anon, authenticated;
grant all on public.classroom_polls, public.classroom_poll_voters to service_role;

create function public.poll_voter_valid(p_poll uuid,p_voter uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select exists (
    select 1 from public.classroom_poll_voters v
    join public.classroom_polls p on p.id=v.poll_id
    where v.poll_id=p_poll and v.id=p_voter
      and ((p.classroom_id is null and v.student_id is null) or exists (
        select 1 from public.students s
        join public.classroom_members m on m.student_id=s.id and m.owner_id=s.owner_id
        join public.classrooms c on c.id=m.classroom_id and c.owner_id=m.owner_id
        where s.id=v.student_id and s.owner_id=p.owner_id and s.archived_at is null
          and s.code_hash is not null and s.code_version=v.code_version
          and c.id=p.classroom_id and c.archived_at is null and m.removed_at is null
      ))
  );
$$;

create function public.join_classroom_poll(p_poll uuid,p_hash text,p_code text) returns text
language plpgsql security invoker set search_path='' as $$
declare
  room public.classroom_polls%rowtype;
  learner public.students%rowtype;
  existing uuid;
begin
  select * into room from public.classroom_polls where id=p_poll for update;
  if not found or room.expires_at<=now() then return 'closed'; end if;
  select id into existing from public.classroom_poll_voters where poll_id=p_poll and token_hash=p_hash;
  if found and public.poll_voter_valid(p_poll,existing) then return 'ok'; end if;
  if room.classroom_id is not null then
    select s.* into learner from public.students s
    join public.classroom_members m on m.student_id=s.id and m.owner_id=s.owner_id
    join public.classrooms c on c.id=m.classroom_id and c.owner_id=m.owner_id
    where c.id=room.classroom_id and s.owner_id=room.owner_id and s.code_hash=p_code
      and s.archived_at is null and m.removed_at is null and c.archived_at is null for share of s,m,c;
    if not found then return 'code'; end if;
    update public.classroom_poll_voters set token_hash=p_hash, code_version=learner.code_version
      where poll_id=p_poll and student_id=learner.id;
    if found then return 'ok'; end if;
  end if;
  if room.phase<>'open' then return 'closed'; end if;
  if (select count(*) from public.classroom_poll_voters where poll_id=p_poll)>=50 then return 'full'; end if;
  insert into public.classroom_poll_voters(poll_id,token_hash,student_id,code_version)
    values(p_poll,p_hash,learner.id,learner.code_version);
  return 'ok';
end;
$$;

create function public.vote_classroom_poll(p_poll uuid,p_hash text,p_choices smallint[]) returns text
language plpgsql security invoker set search_path='' as $$
declare
  room public.classroom_polls%rowtype;
  voter public.classroom_poll_voters%rowtype;
begin
  select * into room from public.classroom_polls where id=p_poll for share;
  if not found or room.expires_at<=now() then return 'closed'; end if;
  select * into voter from public.classroom_poll_voters where poll_id=p_poll and token_hash=p_hash for update;
  if not found or not public.poll_voter_valid(p_poll,voter.id) then return 'denied'; end if;
  if voter.choices is not null then return 'already'; end if;
  if room.phase<>'open' then return 'closed'; end if;
  if p_choices is null or cardinality(p_choices) not between 1 and cardinality(room.options)
    or (room.kind<>'multiple' and cardinality(p_choices)<>1)
    or (select count(distinct choice) from unnest(p_choices) choice)<>cardinality(p_choices)
    or exists(select 1 from unnest(p_choices) choice where choice<0 or choice>=cardinality(room.options))
    then return 'invalid';
  end if;
  update public.classroom_poll_voters set choices=p_choices where poll_id=p_poll and id=voter.id;
  return 'ok';
end;
$$;

create function private.notify_classroom_poll() returns trigger language plpgsql security invoker set search_path='' as $$
declare
  target uuid;
begin
  if tg_table_name='classroom_polls' then
    perform realtime.send('{}'::jsonb,'refresh',new.guest_topic::text,false);
    target := new.host_topic;
  else
    select host_topic into target from public.classroom_polls where id=new.poll_id;
  end if;
  if target is not null then perform realtime.send('{}'::jsonb,'refresh',target::text,false); end if;
  return new;
end;
$$;
create trigger classroom_poll_phase_signal after update of phase on public.classroom_polls
  for each row execute function private.notify_classroom_poll();
create trigger classroom_poll_vote_signal after update of choices on public.classroom_poll_voters
  for each row execute function private.notify_classroom_poll();

revoke all on function private.notify_classroom_poll() from public,anon,authenticated;
revoke all on function public.poll_voter_valid(uuid,uuid), public.join_classroom_poll(uuid,text,text),
  public.vote_classroom_poll(uuid,text,smallint[]) from public,anon,authenticated;
grant execute on function public.poll_voter_valid(uuid,uuid), public.join_classroom_poll(uuid,text,text),
  public.vote_classroom_poll(uuid,text,smallint[]) to service_role;

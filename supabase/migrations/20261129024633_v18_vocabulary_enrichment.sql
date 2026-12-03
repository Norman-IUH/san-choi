alter table public.vocabulary_entries
  add column ipa_us text not null default '' check (length(ipa_us) <= 100),
  add column example_vi text not null default '' check (length(example_vi) <= 400),
  drop constraint vocabulary_entries_check,
  drop constraint vocabulary_entries_check1,
  drop constraint vocabulary_entries_check2,
  add constraint vocabulary_entries_image_check check (image is null
    or image ~ ('^' || owner_id::text || '/[0-9a-f-]{36}\.(png|jpg|webp)$')
    or image ~ '^/illustrations/(puzzles/(classroom|book|pencil|bag)|practice/[a-f0-9]{12}|(?:starters|movers|flyers)/[a-z0-9-]+)\.webp$'
    or image = '/illustrations/practice/book.png'),
  add constraint vocabulary_entries_uk_check check (uk is null
    or uk ~ ('^' || owner_id::text || '/[0-9a-f-]{36}\.(mp3|wav|ogg)$')
    or uk ~ '^/audio/vocabulary/(?:[a-z]+-uk\.wav|v18/(?:kids|starters|movers|flyers)/[a-z0-9]+(?:-[a-z0-9]+)*-word-uk\.mp3)$'),
  add constraint vocabulary_entries_us_check check (us is null
    or us ~ ('^' || owner_id::text || '/[0-9a-f-]{36}\.(mp3|wav|ogg)$')
    or us ~ '^/audio/vocabulary/(?:[a-z]+-us\.wav|v18/(?:kids|starters|movers|flyers)/[a-z0-9]+(?:-[a-z0-9]+)*-word-us\.mp3)$');

create or replace function private.invalidate_word_review() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if row(old.word, old.meaning, old.level, old.topic, old.part, old.ipa, old.example, old.related, old.image, old.uk, old.us, old.ipa_us, old.example_vi)
    is distinct from row(new.word, new.meaning, new.level, new.topic, new.part, new.ipa, new.example, new.related, new.image, new.uk, new.us, new.ipa_us, new.example_vi) then
    update public.vocabulary_reviews set state = 'pending', reviewed_at = null, reviewer_id = null
      where owner_id = new.owner_id and entry_key = new.id::text;
  end if;
  return new;
end;
$$;

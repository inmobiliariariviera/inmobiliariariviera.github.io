alter table public.properties
  add column if not exists sort_order integer not null default 0,
  add column if not exists cover_fit text not null default 'cover',
  add column if not exists cover_position text not null default '50% 50%';

alter table public.properties
  drop constraint if exists properties_cover_fit_check;

alter table public.properties
  add constraint properties_cover_fit_check check (cover_fit in ('cover', 'contain'));

update public.properties
set sort_order = ranked.position
from (
  select id, row_number() over (order by created_at asc, id asc) - 1 as position
  from public.properties
) as ranked
where public.properties.id = ranked.id
  and public.properties.sort_order = 0;

create index if not exists properties_status_order_idx on public.properties(status, sort_order asc, created_at desc);

begin;
create table public.sci_catalog (
 owner uuid primary key references auth.users(id) on delete cascade,
 catalog jsonb not null check (jsonb_typeof(catalog)='array' and octet_length(catalog::text)<10000000)
);
alter table public.sci_catalog enable row level security;
revoke all on public.sci_catalog from public, anon, authenticated;
grant select,insert,update on public.sci_catalog to authenticated;
create policy own_catalog on public.sci_catalog for all to authenticated
 using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
-- Managed by the project owner only. An authenticated account is not enough to spend API quota.
create table public.sci_ai_access (
 owner uuid primary key references auth.users(id) on delete cascade,
 remaining integer not null default 0 check (remaining>=0)
);
alter table public.sci_ai_access enable row level security;
revoke all on public.sci_ai_access from public, anon, authenticated;
create function public.sci_use_credit() returns boolean
 language plpgsql security definer set search_path = '' as $$
begin
 update public.sci_ai_access set remaining=remaining-1
 where owner=auth.uid() and remaining>0;
 return found;
end
$$;
revoke all on function public.sci_use_credit() from public,anon;
grant execute on function public.sci_use_credit() to authenticated;
commit;

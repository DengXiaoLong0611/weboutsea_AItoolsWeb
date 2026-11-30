begin;
create table public.portrait_wallets (
 owner text primary key check(owner ~ '^[uv]:[a-f0-9-]{36}$'), credits integer not null default 0 check(credits>=0)
);
create table public.portrait_rounds (
 id uuid primary key, root uuid not null, previous uuid not null unique,
 owner text not null references public.portrait_wallets(owner), created_at timestamptz not null default now()
);
create index on public.portrait_rounds(root,created_at);
create table public.portrait_credit_receipts (
 checkout text primary key, owner text not null references public.portrait_wallets(owner), payment_intent text not null,
 revoked boolean not null default false, created_at timestamptz not null default now()
);
alter table public.portrait_wallets enable row level security;
alter table public.portrait_rounds enable row level security;
alter table public.portrait_credit_receipts enable row level security;
revoke all on public.portrait_wallets,public.portrait_rounds,public.portrait_credit_receipts from public,anon,authenticated;
grant select,insert,update,delete on public.portrait_wallets,public.portrait_rounds,public.portrait_credit_receipts to service_role;
create function public.start_portrait_round(p_root uuid,p_previous uuid,p_owner text,p_id uuid)
returns uuid language plpgsql set search_path='' as $$
declare v_id uuid;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_root::text,73));
 if exists(select 1 from public.pet_portrait_deleted_visitors where visitor in(p_root,p_previous)) then return null; end if;
 if p_previous<>p_root and not exists(select 1 from public.portrait_rounds where id=p_previous and root=p_root) then return null;end if;
 select id into v_id from public.portrait_rounds where previous=p_previous and root=p_root;
 if found then return v_id;end if;
 if exists(select 1 from public.pet_portrait_jobs where visitor=p_previous and status in('uploading','queued','processing')) then return null;end if;
 -- One credit is a new batch of up to three previews. Lock and debit atomically.
 update public.portrait_wallets set credits=credits-1 where owner=p_owner and credits>0;
 if not found then return null;end if;
 insert into public.portrait_rounds(id,root,previous,owner) values(p_id,p_root,p_previous,p_owner);
 return p_id;
end;$$;
create function public.settle_portrait_credits(p_checkout text,p_owner text,p_intent text)
returns void language plpgsql set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_checkout,91));
 if exists(select 1 from public.pet_portrait_refunds where payment_intent=p_intent) then return;end if;
 insert into public.portrait_wallets(owner) values(p_owner) on conflict do nothing;
 insert into public.portrait_credit_receipts(checkout,owner,payment_intent) values(p_checkout,p_owner,p_intent) on conflict do nothing;
 if found then update public.portrait_wallets set credits=credits+1 where owner=p_owner;end if;
end;$$;
revoke all on function public.start_portrait_round(uuid,uuid,text,uuid),public.settle_portrait_credits(text,text,text) from public,anon,authenticated;
grant execute on function public.start_portrait_round(uuid,uuid,text,uuid),public.settle_portrait_credits(text,text,text) to service_role;
create function public.refund_portrait_credits(p_intent text)
returns void language plpgsql set search_path='' as $$
declare r record;
begin
 for r in update public.portrait_credit_receipts set revoked=true where payment_intent=p_intent and not revoked returning owner loop
  update public.portrait_wallets set credits=greatest(0,credits-1) where owner=r.owner;
 end loop;
end;$$;
revoke all on function public.refund_portrait_credits(text) from public,anon,authenticated;
grant execute on function public.refund_portrait_credits(text) to service_role;
commit;

create or replace function public.start_portrait_round(p_root uuid,p_previous uuid,p_owner text,p_id uuid)
returns uuid language plpgsql set search_path='' as $$
declare v_id uuid; v_owner text:=p_owner;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_root::text,73));
 if exists(select 1 from public.pet_portrait_deleted_visitors where visitor in(p_root,p_previous)) then return null; end if;
 if p_previous<>p_root and not exists(select 1 from public.portrait_rounds where id=p_previous and root=p_root) then return null;end if;
 select id into v_id from public.portrait_rounds where previous=p_previous and root=p_root;
 if found then return v_id;end if;
 if exists(select 1 from public.pet_portrait_jobs where visitor=p_previous and status in('uploading','queued','processing')) then return null;end if;
 -- One credit is a new batch of up to three previews. Lock and debit atomically.
 update public.portrait_wallets set credits=credits-1 where owner=p_owner and credits>0;
 if not found then
  v_owner:='v:'||p_root::text;
  update public.portrait_wallets set credits=credits-1 where owner=v_owner and credits>0;
  if not found then return null;end if;
 end if;
 insert into public.portrait_rounds(id,root,previous,owner) values(p_id,p_root,p_previous,v_owner);
 return p_id;
end;$$;

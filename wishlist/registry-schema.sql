-- Additive, isolated registry data model. No existing tables changed.
begin;
create table public.vyrdict_wishlists (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 share_id uuid unique not null default gen_random_uuid(),
 title text not null check(char_length(trim(title)) between 1 and 100),
 occasion text not null check(occasion in ('Wedding','Birthday','Baby','New Home','Holiday','Just Because')),
 description text not null default '' check(char_length(description)<=500),
 privacy text not null default 'link' check(privacy in ('link','private')),
 surprise boolean not null default true,
 created_at timestamptz not null default now()
);
create index vyrdict_wishlists_owner_idx on public.vyrdict_wishlists(owner_id);
create table public.vyrdict_wishlist_items (
 id uuid primary key default gen_random_uuid(),
 wishlist_id uuid not null references public.vyrdict_wishlists(id) on delete cascade,
 title text not null check(char_length(trim(title)) between 1 and 160),
 retailer_url text not null check(retailer_url ~* '^https?://' and char_length(retailer_url)<=2048),
 price_label text check(char_length(price_label)<=45),
 created_at timestamptz not null default now()
);
create index vyrdict_wishlist_items_list_idx on public.vyrdict_wishlist_items(wishlist_id);
create table public.vyrdict_wishlist_claims (
 item_id uuid primary key references public.vyrdict_wishlist_items(id) on delete cascade,
 token_hash text unique not null check(token_hash ~ '^[0-9a-f]{64}$'),
 giver_name text not null check(char_length(trim(giver_name)) between 1 and 100),
 giver_email text not null check(char_length(giver_email)<=254),
 state text not null default 'claimed' check(state in ('claimed','purchased')),
 claimed_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '72 hours',
 confirmed_at timestamptz,
 reminder_sent_at timestamptz
);
alter table public.vyrdict_wishlists enable row level security;
alter table public.vyrdict_wishlist_items enable row level security;
alter table public.vyrdict_wishlist_claims enable row level security;
revoke all on public.vyrdict_wishlists,public.vyrdict_wishlist_items,public.vyrdict_wishlist_claims from public,anon,authenticated;
grant select,insert,update,delete on public.vyrdict_wishlists,public.vyrdict_wishlist_items,public.vyrdict_wishlist_claims to service_role;
grant select,insert,update,delete on public.vyrdict_wishlists,public.vyrdict_wishlist_items to authenticated;
create policy wishlist_owner_access on public.vyrdict_wishlists for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy wishlist_item_owner_access on public.vyrdict_wishlist_items for all to authenticated using(exists(select 1 from public.vyrdict_wishlists w where w.id=wishlist_id and w.owner_id=(select auth.uid()))) with check(exists(select 1 from public.vyrdict_wishlists w where w.id=wishlist_id and w.owner_id=(select auth.uid())));
-- Only a trusted, validated server can reserve. Lock the wishlist and item
-- to serialize privacy changes and simultaneous claims.
create function public.vyrdict_wishlist_reserve(p_share uuid,p_item uuid,p_hash text,p_name text,p_email text) returns boolean language plpgsql security invoker set search_path='' as $$
declare v_list uuid; v_item uuid;
begin
 select id into v_list from public.vyrdict_wishlists where share_id=p_share and privacy='link' for update;
 if v_list is null then return false; end if;
 select id into v_item from public.vyrdict_wishlist_items where id=p_item and wishlist_id=v_list for update;
 if v_item is null then return false; end if;
 insert into public.vyrdict_wishlist_claims(item_id,token_hash,giver_name,giver_email) values(p_item,p_hash,p_name,p_email)
 on conflict(item_id) do update set token_hash=excluded.token_hash,giver_name=excluded.giver_name,giver_email=excluded.giver_email,state='claimed',claimed_at=now(),expires_at=now()+interval '72 hours',confirmed_at=null,reminder_sent_at=null
 where public.vyrdict_wishlist_claims.state='claimed' and public.vyrdict_wishlist_claims.expires_at<=now();
 return found;
end $$;
create function public.vyrdict_wishlist_finish(p_hash text,p_confirm boolean) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_confirm then
 update public.vyrdict_wishlist_claims set state='purchased',confirmed_at=now() where token_hash=p_hash and state='claimed' and expires_at>now();
 else
 delete from public.vyrdict_wishlist_claims where token_hash=p_hash and state='claimed' and expires_at>now();
 end if;
 return found;
end $$;
revoke all on function public.vyrdict_wishlist_reserve(uuid,uuid,text,text,text),function public.vyrdict_wishlist_finish(text,boolean) from public,anon,authenticated;
grant execute on function public.vyrdict_wishlist_reserve(uuid,uuid,text,text,text),function public.vyrdict_wishlist_finish(text,boolean) to service_role;
commit;
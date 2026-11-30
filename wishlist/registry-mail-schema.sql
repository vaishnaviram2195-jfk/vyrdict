begin;
alter table public.vyrdict_wishlist_claims add column if not exists verification_hash text, add column if not exists email_verified_at timestamptz;
alter table public.vyrdict_email_outbox drop constraint vyrdict_email_outbox_kind_check;
alter table public.vyrdict_email_outbox add constraint vyrdict_email_outbox_kind_check check(kind in ('newsletter_welcome','product_request_added','weekly_digest','product_watch_update','product_request_status','studio_inquiry','wishlist_claim_verify','wishlist_claim_reminder'));
create table public.vyrdict_wishlist_rate_limits(bucket text not null,window_start timestamptz not null,n integer not null default 1,primary key(bucket,window_start));
alter table public.vyrdict_wishlist_rate_limits enable row level security;
revoke all on public.vyrdict_wishlist_rate_limits from public,anon,authenticated;
grant select,insert,update,delete on public.vyrdict_wishlist_rate_limits to service_role;
create function public.vyrdict_wishlist_reserve_mail(p_share uuid,p_item uuid,p_hash text,p_name text,p_email text,p_verify_hash text,p_token text,p_verify_token text,p_ip_hash text,p_send boolean) returns text language plpgsql security invoker set search_path='' as $$
declare v_count integer; v_bucket text; win timestamptz:=date_trunc('hour',now()); link text;
begin
foreach v_bucket in array array['ip:'||p_ip_hash,'email:'||encode(extensions.digest(lower(p_email),'sha256'),'hex')] loop
 insert into public.vyrdict_wishlist_rate_limits as r(bucket,window_start,n) values(v_bucket,win,1) on conflict (bucket,window_start) do update set n=r.n+1 returning r.n into v_count;
 if v_count>(case when v_bucket like 'ip:%' then 15 else 6 end) then return 'limited';end if;
end loop;
if not public.vyrdict_wishlist_reserve(p_share,p_item,p_hash,p_name,p_email) then return 'unavailable';end if;
update public.vyrdict_wishlist_claims set verification_hash=p_verify_hash,email_verified_at=null where item_id=p_item and token_hash=p_hash;
if p_send then
 link:='https://vyrdict.com/wishlist/?registry='||p_share::text||'#item='||p_item::text||'&claim='||p_token||'&verify='||p_verify_token;
 insert into public.vyrdict_email_outbox(kind,to_email,subject,text_body,html_body,unique_key) values('wishlist_claim_verify',p_email,'Your VYRDICT gift reservation','You reserved a gift. Verify your email and keep this link to manage the reservation: '||link||' . If this was not you, ignore this message.','<p>You reserved a gift with VYRDICT.</p><p><a href="'||replace(link,'&','&amp;')||'">Verify email &amp; manage reservation</a></p><p>If this was not you, ignore this message.</p>','wishlist-verify-'||p_hash) on conflict(unique_key) do nothing;
end if;
return 'ok';
end $$;
create function public.vyrdict_wishlist_verify(p_hash text,p_verify_hash text) returns boolean language plpgsql security invoker set search_path='' as $$
begin update public.vyrdict_wishlist_claims set email_verified_at=coalesce(email_verified_at,now()) where token_hash=p_hash and verification_hash=p_verify_hash and state='claimed' and expires_at>now();return found;end $$;
create function public.vyrdict_wishlist_reminders() returns void language plpgsql security invoker set search_path='' as $$
declare r record; link text;
begin
for r in select c.item_id,c.token_hash,c.giver_email,w.share_id from public.vyrdict_wishlist_claims c join public.vyrdict_wishlist_items i on i.id=c.item_id join public.vyrdict_wishlists w on w.id=i.wishlist_id where c.state='claimed' and c.email_verified_at is not null and c.reminder_sent_at is null and c.claimed_at<=now()-interval '48 hours' and c.expires_at>now() and w.privacy='link' for update of c skip locked loop
link:='https://vyrdict.com/wishlist/?registry='||r.share_id::text;
insert into public.vyrdict_email_outbox(kind,to_email,subject,text_body,html_body,unique_key) values('wishlist_claim_reminder',r.giver_email,'A little reminder from The Wishlist','Your gift reservation expires after 72 hours. Return to the registry to confirm or release: '||link,'<p>Your gift reservation expires after 72 hours.</p><p><a href="'||link||'">Return to The Wishlist</a></p>','wishlist-reminder-'||r.token_hash) on conflict(unique_key) do nothing;
update public.vyrdict_wishlist_claims set reminder_sent_at=now() where item_id=r.item_id;
end loop;
delete from public.vyrdict_wishlist_rate_limits where window_start<now()-interval '2 days';
end $$;
revoke all on function public.vyrdict_wishlist_reserve_mail(uuid,uuid,text,text,text,text,text,text,text,boolean),public.vyrdict_wishlist_verify(text,text),public.vyrdict_wishlist_reminders() from public,anon,authenticated;
grant execute on function public.vyrdict_wishlist_reserve_mail(uuid,uuid,text,text,text,text,text,text,text,boolean),public.vyrdict_wishlist_verify(text,text),public.vyrdict_wishlist_reminders() to service_role;
select cron.schedule('vyrdict_wishlist_reminders','*/15 * * * *','select public.vyrdict_wishlist_reminders()');
commit;
-- Media Centre: videos shown at /watch and managed at /admin/media.
--
-- Additive only: creates one new table, its policies and four new functions. No
-- existing table, column, policy, function or row is changed. To undo:
--   drop function public.save_media_item(uuid, text, text, text, text, text, boolean, boolean, boolean, boolean, text);
--   drop function public.set_media_published(uuid, boolean);
--   drop function public.move_media_item(uuid, boolean);
--   drop function public.delete_media_item(uuid);
--   drop table public.media_items;
--
-- Reuses the announcements:manage capability (content_admin, super_admin) and the
-- existing announcement-images bucket for thumbnails, so no storage rule changes.

create table public.media_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  -- Tidied by src/lib/media/providers.ts before saving, and checked again here.
  source_url text not null unique check (
    char_length(source_url) <= 500 and (
      source_url ~ '^https://www\.(youtube|tiktok|instagram|facebook)\.com/[^\s<>"'']+$'
      or source_url ~* '^https://([a-z0-9-]+\.)+[a-z]{2,}/[^\s<>"''?#]+\.(mp4|m4v|webm)(\?[^\s<>"''#]*)?$'
    )
  ),
  category text not null check (category in ('sermons', 'services', 'worship', 'testimonies', 'events', 'clips')),
  orientation text not null default 'landscape' check (orientation in ('landscape', 'portrait')),
  image_path text check (image_path ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'),
  featured boolean not null default false,
  on_homepage boolean not null default false,
  published boolean not null default false,
  published_at timestamptz,
  position integer not null default 0, -- lowest first
  created_by uuid references public.people (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_published_has_time check (not published or published_at is not null)
);
create index media_items_feed_idx on public.media_items (position, created_at desc) where published;
create index media_items_created_by_idx on public.media_items (created_by);
create trigger media_items_updated_at before update on public.media_items for each row execute function private.set_updated_at();

alter table public.media_items enable row level security;
create policy "Published media is public" on public.media_items for select to anon, authenticated using (published);
create policy "announcements:manage reads all media" on public.media_items for select to authenticated
  using ((select private.has_capability('announcements:manage')));

-- Reads only, and not who added it. Every write goes through the functions below.
revoke all on public.media_items from public, anon, authenticated;
grant select (id, title, description, source_url, category, orientation, image_path, featured, on_homepage, published,
  published_at, position, created_at, updated_at) on public.media_items to anon, authenticated;

-- Creates a video (p_id null) or updates one. New videos go to the front.
create function public.save_media_item(
  p_id uuid, p_title text, p_description text, p_source_url text, p_category text, p_orientation text,
  p_featured boolean, p_on_homepage boolean, p_published boolean, p_change_image boolean default false, p_image_path text default null
) returns public.media_items language plpgsql security definer set search_path = '' as $$
declare v public.media_items;
begin
  perform private.require_capability('announcements:manage');
  perform pg_advisory_xact_lock(hashtext('dominion.media_items'));
  if exists (select 1 from public.media_items where source_url = p_source_url and id is distinct from p_id) then
    raise exception 'That video is already in the Media Centre.' using errcode = 'PT409';
  end if;
  if p_id is null then
    insert into public.media_items (title, description, source_url, category, orientation, featured, on_homepage, published,
      published_at, image_path, position, created_by)
    values (p_title, p_description, p_source_url, p_category, p_orientation, p_featured, p_on_homepage, p_published,
      case when p_published then now() end, p_image_path,
      (select coalesce(min(m.position), 1) - 1 from public.media_items m), (select auth.uid()))
    returning * into v;
    perform private.audit('media.created', 'media', v.id, format('Added video "%s"', v.title));
  else
    update public.media_items set title = p_title, description = p_description, source_url = p_source_url, category = p_category,
      orientation = p_orientation, featured = p_featured, on_homepage = p_on_homepage, published = p_published,
      published_at = case when p_published then coalesce(published_at, now()) else published_at end,
      image_path = case when p_change_image then p_image_path else image_path end
    where id = p_id returning * into v;
    if v.id is null then raise exception 'Video not found.' using errcode = 'PT404'; end if;
    perform private.audit('media.updated', 'media', v.id, format('Updated video "%s"', v.title));
  end if;
  return v;
end $$;

create function public.set_media_published(p_id uuid, p_published boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.media_items;
begin
  perform private.require_capability('announcements:manage');
  update public.media_items set published = p_published,
    published_at = case when p_published then coalesce(published_at, now()) else published_at end
  where id = p_id returning * into v;
  if v.id is null then raise exception 'Video not found.' using errcode = 'PT404'; end if;
  perform private.audit('media.status', 'media', p_id, format('%s video "%s"', case when p_published then 'Published' else 'Unpublished' end, v.title));
end $$;

-- Swaps a video with its neighbour. Does nothing at the end of the list.
create function public.move_media_item(p_id uuid, p_up boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_ids uuid[]; v_from integer; v_to integer;
begin
  perform private.require_capability('announcements:manage');
  perform pg_advisory_xact_lock(hashtext('dominion.media_items'));
  select array_agg(m.id order by m.position, m.created_at desc, m.id) into v_ids from public.media_items m;
  v_from := array_position(v_ids, p_id);
  if v_from is null then raise exception 'Video not found.' using errcode = 'PT404'; end if;
  v_to := v_from + case when p_up then -1 else 1 end;
  if v_to < 1 or v_to > cardinality(v_ids) then return; end if;
  v_ids[v_from] := v_ids[v_to];
  v_ids[v_to] := p_id;
  update public.media_items m set position = o.n
  from unnest(v_ids) with ordinality as o (id, n) where m.id = o.id and m.position <> o.n;
  perform private.audit('media.moved', 'media', p_id, 'Changed the video order');
end $$;

-- Returns the thumbnail's file name so the app can remove the file.
create function public.delete_media_item(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v public.media_items;
begin
  perform private.require_capability('announcements:manage');
  delete from public.media_items where id = p_id returning * into v;
  if v.id is null then raise exception 'Video not found.' using errcode = 'PT404'; end if;
  perform private.audit('media.deleted', 'media', p_id, format('Deleted video "%s"', v.title));
  return v.image_path;
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p
           where p.pronamespace = 'public'::regnamespace
             and p.proname in ('save_media_item', 'set_media_published', 'move_media_item', 'delete_media_item')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

create table if not exists public.baby_care_checklists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checklist_date date not null,
  checked_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, checklist_date)
);

create table if not exists public.mpasi_recipes (
  id text primary key,
  title text not null,
  baby_age text not null,
  ingredients jsonb not null default '[]'::jsonb,
  spices jsonb not null default '[]'::jsonb,
  fruits jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  tips text,
  allergy_notes text,
  created_at timestamptz not null default now()
);

alter table public.baby_care_checklists enable row level security;
alter table public.mpasi_recipes enable row level security;

drop policy if exists "Users can read their own baby care checklist" on public.baby_care_checklists;
create policy "Users can read their own baby care checklist"
on public.baby_care_checklists for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own baby care checklist" on public.baby_care_checklists;
create policy "Users can insert their own baby care checklist"
on public.baby_care_checklists for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own baby care checklist" on public.baby_care_checklists;
create policy "Users can update their own baby care checklist"
on public.baby_care_checklists for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Public recipes are readable" on public.mpasi_recipes;
create policy "Public recipes are readable"
on public.mpasi_recipes for select
to anon, authenticated
using (true);

insert into public.mpasi_recipes (id, title, baby_age, ingredients, spices, fruits, steps, tips, allergy_notes)
values
  (
    'bubur-ayam-wortel',
    'Bubur Ayam Wortel',
    '6+ bulan',
    '["2 sdm beras", "30 g ayam cincang", "1/2 wortel kecil", "250 ml air kaldu"]',
    '["1 siung bawang putih kecil", "Sedikit bawang merah"]',
    '["Pepaya matang sebagai selingan"]',
    '["Masak beras dengan kaldu hingga lembut.", "Tambahkan ayam dan wortel, masak sampai matang.", "Saring atau blender sesuai tekstur bayi."]',
    'Tambahkan ASI atau air matang untuk mengatur kekentalan.',
    'Perkenalkan ayam bertahap dan amati reaksi kulit atau pencernaan.'
  ),
  (
    'puree-kentang-telur',
    'Puree Kentang Telur',
    '7+ bulan',
    '["1 kentang kecil", "1 kuning telur matang", "1 sdt minyak zaitun", "Air matang secukupnya"]',
    '["Tidak perlu garam", "Daun seledri sedikit untuk aroma"]',
    '["Pisang ambon lumat"]',
    '["Kukus kentang hingga empuk.", "Lumatkan bersama kuning telur matang.", "Tambahkan minyak zaitun dan air sampai teksturnya lembut."]',
    'Pastikan telur benar-benar matang.',
    'Telur termasuk alergen umum. Berikan sedikit dahulu dan pantau 24 jam.'
  ),
  (
    'nasi-tim-ikan-bayam',
    'Nasi Tim Ikan Bayam',
    '9+ bulan',
    '["3 sdm nasi", "35 g ikan fillet", "Segenggam bayam", "300 ml air"]',
    '["Bawang putih geprek", "Daun salam kecil"]',
    '["Alpukat lumat"]',
    '["Masak nasi dengan air hingga menjadi tim.", "Masukkan ikan dan bumbu aroma, masak matang.", "Tambahkan bayam di akhir agar warnanya tetap segar."]',
    'Pisahkan duri ikan dengan teliti sebelum disajikan.',
    'Uji jenis ikan baru secara bertahap.'
  )
on conflict (id) do nothing;

create table if not exists public.care_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  position integer not null default 0,
  label_name text not null default '',
  label_color text not null default '#d60056',
  due_date date,
  member_count integer not null default 1,
  comments_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.care_checklists (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.care_cards(id) on delete cascade,
  title text not null default 'Checklist',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.care_checklist_items (
  id uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references public.care_checklists(id) on delete cascade,
  text text not null,
  is_checked boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.care_card_comments (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.care_cards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.care_card_labels (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.care_cards(id) on delete cascade,
  label_name text not null,
  color text not null default '#d60056',
  created_at timestamptz not null default now()
);

create index if not exists care_cards_user_position_idx on public.care_cards (user_id, position);
create index if not exists care_checklists_card_idx on public.care_checklists (card_id);
create index if not exists care_checklist_items_checklist_position_idx on public.care_checklist_items (checklist_id, position);

alter table public.care_cards enable row level security;
alter table public.care_checklists enable row level security;
alter table public.care_checklist_items enable row level security;
alter table public.care_card_comments enable row level security;
alter table public.care_card_labels enable row level security;

drop policy if exists "Users can read their own care cards" on public.care_cards;
create policy "Users can read their own care cards"
on public.care_cards for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own care cards" on public.care_cards;
create policy "Users can insert their own care cards"
on public.care_cards for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own care cards" on public.care_cards;
create policy "Users can update their own care cards"
on public.care_cards for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own care cards" on public.care_cards;
create policy "Users can delete their own care cards"
on public.care_cards for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can read checklists from own cards" on public.care_checklists;
create policy "Users can read checklists from own cards"
on public.care_checklists for select
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_checklists.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can insert checklists to own cards" on public.care_checklists;
create policy "Users can insert checklists to own cards"
on public.care_checklists for insert
to authenticated
with check (exists (select 1 from public.care_cards where care_cards.id = care_checklists.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can update checklists from own cards" on public.care_checklists;
create policy "Users can update checklists from own cards"
on public.care_checklists for update
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_checklists.card_id and care_cards.user_id = auth.uid()))
with check (exists (select 1 from public.care_cards where care_cards.id = care_checklists.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can delete checklists from own cards" on public.care_checklists;
create policy "Users can delete checklists from own cards"
on public.care_checklists for delete
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_checklists.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can read checklist items from own cards" on public.care_checklist_items;
create policy "Users can read checklist items from own cards"
on public.care_checklist_items for select
to authenticated
using (
  exists (
    select 1
    from public.care_checklists
    join public.care_cards on care_cards.id = care_checklists.card_id
    where care_checklists.id = care_checklist_items.checklist_id
      and care_cards.user_id = auth.uid()
  )
);

drop policy if exists "Users can insert checklist items to own cards" on public.care_checklist_items;
create policy "Users can insert checklist items to own cards"
on public.care_checklist_items for insert
to authenticated
with check (
  exists (
    select 1
    from public.care_checklists
    join public.care_cards on care_cards.id = care_checklists.card_id
    where care_checklists.id = care_checklist_items.checklist_id
      and care_cards.user_id = auth.uid()
  )
);

drop policy if exists "Users can update checklist items from own cards" on public.care_checklist_items;
create policy "Users can update checklist items from own cards"
on public.care_checklist_items for update
to authenticated
using (
  exists (
    select 1
    from public.care_checklists
    join public.care_cards on care_cards.id = care_checklists.card_id
    where care_checklists.id = care_checklist_items.checklist_id
      and care_cards.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.care_checklists
    join public.care_cards on care_cards.id = care_checklists.card_id
    where care_checklists.id = care_checklist_items.checklist_id
      and care_cards.user_id = auth.uid()
  )
);

drop policy if exists "Users can delete checklist items from own cards" on public.care_checklist_items;
create policy "Users can delete checklist items from own cards"
on public.care_checklist_items for delete
to authenticated
using (
  exists (
    select 1
    from public.care_checklists
    join public.care_cards on care_cards.id = care_checklists.card_id
    where care_checklists.id = care_checklist_items.checklist_id
      and care_cards.user_id = auth.uid()
  )
);

drop policy if exists "Users can read comments from own cards" on public.care_card_comments;
create policy "Users can read comments from own cards"
on public.care_card_comments for select
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_card_comments.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can insert comments to own cards" on public.care_card_comments;
create policy "Users can insert comments to own cards"
on public.care_card_comments for insert
to authenticated
with check (auth.uid() = user_id and exists (select 1 from public.care_cards where care_cards.id = care_card_comments.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can read labels from own cards" on public.care_card_labels;
create policy "Users can read labels from own cards"
on public.care_card_labels for select
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_card_labels.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can insert labels to own cards" on public.care_card_labels;
create policy "Users can insert labels to own cards"
on public.care_card_labels for insert
to authenticated
with check (exists (select 1 from public.care_cards where care_cards.id = care_card_labels.card_id and care_cards.user_id = auth.uid()));

drop policy if exists "Users can update labels from own cards" on public.care_card_labels;
create policy "Users can update labels from own cards"
on public.care_card_labels for update
to authenticated
using (exists (select 1 from public.care_cards where care_cards.id = care_card_labels.card_id and care_cards.user_id = auth.uid()))
with check (exists (select 1 from public.care_cards where care_cards.id = care_card_labels.card_id and care_cards.user_id = auth.uid()));

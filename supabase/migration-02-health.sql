-- ============================================================
-- Fettle — migration 02: health profiles + nutrition catalog
-- Run AFTER schema.sql, in Supabase → SQL Editor.
-- ============================================================

-- Health / medical profile lives on the existing profiles row
alter table public.profiles
  add column if not exists health jsonb not null default '{}'::jsonb;

-- Nutrition & supplement catalog (read-only reference data)
create table if not exists public.nutrition_items (
  id       text primary key,
  kind     text not null check (kind in ('food', 'supplement')),
  name     text not null,
  category text,
  benefit  text not null,
  timing   text,
  dose     text,
  caution  text,
  goals    text[] default '{}',
  avoid_conditions text[] default '{}'
);

alter table public.nutrition_items enable row level security;

drop policy if exists "nutrition readable by everyone" on public.nutrition_items;
create policy "nutrition readable by everyone"
  on public.nutrition_items for select
  using (true);

-- Seed data (evidence-based: ISSN position stands, PMC sports-nutrition
-- reviews, Cleveland Clinic / Mount Sinai creatine guidance)
insert into public.nutrition_items (id, kind, name, category, benefit, timing, dose, caution, goals, avoid_conditions) values
  ('eggs',        'food', 'Whole eggs',            'protein',  'Complete protein plus leucine to trigger muscle protein synthesis.', 'Breakfast or post-workout', null, null, '{muscle,fitness,fatloss}', '{}'),
  ('chicken',     'food', 'Chicken breast',        'protein',  '~31g lean protein per 100g — the cheapest path to your daily target.', 'Lunch / dinner', null, null, '{muscle,fatloss,fitness}', '{}'),
  ('salmon',      'food', 'Salmon',                'protein',  'Protein plus omega-3s that blunt exercise-induced inflammation.', '2–3 dinners a week', null, null, '{muscle,fitness}', '{}'),
  ('greekyogurt', 'food', 'Greek yogurt',          'protein',  'Slow-digesting casein — feeds muscles overnight.', 'Before bed', null, null, '{muscle,fatloss,fitness}', '{lactose}'),
  ('cottage',     'food', 'Cottage cheese',        'protein',  'Casein-rich; pairs with fruit for a recovery snack.', 'Evening snack', null, null, '{muscle}', '{lactose}'),
  ('oats',        'food', 'Oats',                  'carb',     'Low-GI carbs that refill glycogen without a sugar spike.', 'Breakfast / pre-workout', null, null, '{muscle,fatloss,fitness}', '{}'),
  ('rice',        'food', 'White rice',            'carb',     'Fast, easy glycogen after hard sessions — gentle on the gut.', 'Post-workout meal', null, null, '{muscle,fitness}', '{}'),
  ('sweetpotato', 'food', 'Sweet potato',          'carb',     'Steady carbs plus potassium for muscle function.', 'Dinner on training days', null, null, '{muscle,fatloss,fitness}', '{}'),
  ('banana',      'food', 'Banana',                'carb',     'Quick carbs + potassium; the original pre-workout.', '30–60 min before training', null, null, '{muscle,fitness,fatloss}', '{}'),
  ('tartcherry',  'food', 'Tart cherry juice',     'recovery', 'Shown to reduce soreness and speed strength recovery after hard sessions.', 'Evening after intense days', null, null, '{muscle,fitness}', '{diabetes}'),
  ('watermelon',  'food', 'Watermelon',            'recovery', 'Citrulline and fluids — helps soreness and rehydration.', 'Post-workout', null, null, '{fitness,muscle}', '{}'),
  ('blueberries', 'food', 'Blueberries',           'micro',    'Polyphenols that fight exercise-induced oxidative stress.', 'Any time — great in yogurt', null, null, '{muscle,fatloss,fitness}', '{}'),
  ('spinach',     'food', 'Spinach & leafy greens','micro',    'Magnesium and nitrates — muscle function and blood flow.', 'Daily', null, null, '{muscle,fatloss,fitness}', '{}'),
  ('almonds',     'food', 'Almonds & walnuts',     'micro',    'Vitamin E, magnesium and omega-3s (walnuts) for recovery.', 'Snack', null, null, '{muscle,fitness}', '{}'),
  ('whey',        'supplement', 'Whey protein',          null, 'Fastest way to reach 1.6–2.2 g protein per kg bodyweight daily.', 'Post-workout or to hit daily protein', '20–40 g', 'Use isolate or plant protein if lactose intolerant.', '{}', '{}'),
  ('creatine',    'supplement', 'Creatine monohydrate',  null, 'The most-studied supplement in sport: more strength, more lean mass.', 'Any time, every day (consistency > timing)', '3–5 g daily', 'Check with your doctor if you have kidney issues. Drink plenty of water.', '{}', '{}'),
  ('omega3',      'supplement', 'Omega-3 (fish oil)',    null, 'Reduces inflammation and supports joint + heart health.', 'With meals', '1–3 g EPA+DHA', null, '{}', '{}'),
  ('vitd',        'supplement', 'Vitamin D3',            null, 'Supports muscle function, bone health and testosterone; most lifters are low.', 'Morning, with fat', '1000–2000 IU', null, '{}', '{}'),
  ('magnesium',   'supplement', 'Magnesium glycinate',   null, 'Better sleep quality — and sleep is where recovery actually happens.', 'Before bed', '200–400 mg', null, '{}', '{}'),
  ('caffeine',    'supplement', 'Caffeine',              null, 'Proven strength and endurance boost.', '30–45 min pre-workout', '3–6 mg/kg', 'Skip if you have high blood pressure or a heart condition; avoid within 8h of bed.', '{}', '{}'),
  ('preworkout',  'supplement', 'Pre-workout blends',    null, 'Convenient caffeine + citrulline combo for hard sessions.', '20–30 min before training', 'Per label — start half', 'Not recommended with blood-pressure or heart conditions.', '{}', '{}'),
  ('electrolytes','supplement', 'Electrolytes',          null, 'Sodium, potassium and magnesium lost in sweat — cramps'' worst enemy.', 'During long / sweaty sessions', 'Per label', null, '{}', '{}')
on conflict (id) do update set
  benefit = excluded.benefit,
  timing = excluded.timing,
  dose = excluded.dose,
  caution = excluded.caution;

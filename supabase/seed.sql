-- =============================================================================
-- AutoNest: starter data
-- =============================================================================
-- Run AFTER migrations/20261207000001_initial_schema.sql:
--   Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Safe to run more than once: existing rows are left alone.
--
-- Package and plan prices are starting suggestions. Change them later in the
-- admin panel (Stage 10) or in Table Editor.
-- =============================================================================

-- Cities ---------------------------------------------------------------------
insert into public.cities (name, province, is_major, sort_order) values
  ('Karachi',        'Sindh',                  true,  1),
  ('Lahore',         'Punjab',                 true,  2),
  ('Islamabad',      'Islamabad Capital Territory', true, 3),
  ('Rawalpindi',     'Punjab',                 true,  4),
  ('Faisalabad',     'Punjab',                 true,  5),
  ('Multan',         'Punjab',                 true,  6),
  ('Peshawar',       'Khyber Pakhtunkhwa',     true,  7),
  ('Quetta',         'Balochistan',            true,  8),
  ('Gujranwala',     'Punjab',                 true,  9),
  ('Sialkot',        'Punjab',                 true, 10),
  ('Hyderabad',      'Sindh',                  true, 11),
  ('Abbottabad',     'Khyber Pakhtunkhwa',     false, 20),
  ('Bahawalpur',     'Punjab',                 false, 20),
  ('Sargodha',       'Punjab',                 false, 20),
  ('Sahiwal',        'Punjab',                 false, 20),
  ('Sheikhupura',    'Punjab',                 false, 20),
  ('Gujrat',         'Punjab',                 false, 20),
  ('Jhelum',         'Punjab',                 false, 20),
  ('Rahim Yar Khan', 'Punjab',                 false, 20),
  ('Dera Ghazi Khan','Punjab',                 false, 20),
  ('Okara',          'Punjab',                 false, 20),
  ('Kasur',          'Punjab',                 false, 20),
  ('Mardan',         'Khyber Pakhtunkhwa',     false, 20),
  ('Swat',           'Khyber Pakhtunkhwa',     false, 20),
  ('Mansehra',       'Khyber Pakhtunkhwa',     false, 20),
  ('Sukkur',         'Sindh',                  false, 20),
  ('Larkana',        'Sindh',                  false, 20),
  ('Nawabshah',      'Sindh',                  false, 20),
  ('Mirpur',         'Azad Kashmir',           false, 20),
  ('Muzaffarabad',   'Azad Kashmir',           false, 20),
  ('Gilgit',         'Gilgit-Baltistan',       false, 20)
on conflict (name) do nothing;

-- Categories -----------------------------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Hatchback', 'hatchback', 1),
  ('Sedan',     'sedan',     2),
  ('SUV',       'suv',       3),
  ('Crossover', 'crossover', 4),
  ('Pickup',    'pickup',    5),
  ('Van',       'van',       6),
  ('MPV',       'mpv',       7),
  ('Coupe',     'coupe',     8)
on conflict (slug) do nothing;

-- Brands ---------------------------------------------------------------------
insert into public.brands (name, slug, is_popular, sort_order) values
  ('Toyota',        'toyota',        true,  1),
  ('Suzuki',        'suzuki',        true,  2),
  ('Honda',         'honda',         true,  3),
  ('Kia',           'kia',           true,  4),
  ('Hyundai',       'hyundai',       true,  5),
  ('Changan',       'changan',       true,  6),
  ('MG',            'mg',            true,  7),
  ('Haval',         'haval',         true,  8),
  ('Daihatsu',      'daihatsu',      false, 20),
  ('Nissan',        'nissan',        false, 20),
  ('Mitsubishi',    'mitsubishi',    false, 20),
  ('Proton',        'proton',        false, 20),
  ('Peugeot',       'peugeot',       false, 20),
  ('BAIC',          'baic',          false, 20),
  ('Chery',         'chery',         false, 20),
  ('BYD',           'byd',           false, 20),
  ('DFSK',          'dfsk',          false, 20),
  ('FAW',           'faw',           false, 20),
  ('Prince',        'prince',        false, 20),
  ('United',        'united',        false, 20),
  ('Mercedes-Benz', 'mercedes-benz', false, 20),
  ('BMW',           'bmw',           false, 20),
  ('Audi',          'audi',          false, 20),
  ('Lexus',         'lexus',         false, 20)
on conflict (slug) do nothing;

-- Models ---------------------------------------------------------------------
insert into public.models (brand_id, category_id, name, slug)
select b.id, c.id, m.name, m.slug
from (values
  ('toyota',   'sedan',     'Corolla',        'corolla'),
  ('toyota',   'sedan',     'Yaris',          'yaris'),
  ('toyota',   'crossover', 'Corolla Cross',  'corolla-cross'),
  ('toyota',   'suv',       'Fortuner',       'fortuner'),
  ('toyota',   'pickup',    'Hilux',          'hilux'),
  ('toyota',   'suv',       'Land Cruiser',   'land-cruiser'),
  ('toyota',   'suv',       'Prado',          'prado'),
  ('toyota',   'hatchback', 'Vitz',           'vitz'),
  ('toyota',   'hatchback', 'Passo',          'passo'),
  ('toyota',   'hatchback', 'Aqua',           'aqua'),
  ('toyota',   'hatchback', 'Prius',          'prius'),
  ('toyota',   'sedan',     'Camry',          'camry'),
  ('toyota',   'van',       'HiAce',          'hiace'),
  ('suzuki',   'hatchback', 'Alto',           'alto'),
  ('suzuki',   'hatchback', 'Cultus',         'cultus'),
  ('suzuki',   'hatchback', 'Wagon R',        'wagon-r'),
  ('suzuki',   'hatchback', 'Swift',          'swift'),
  ('suzuki',   'van',       'Every',          'every'),
  ('suzuki',   'van',       'Bolan',          'bolan'),
  ('suzuki',   'suv',       'Jimny',          'jimny'),
  ('suzuki',   'pickup',    'Ravi',           'ravi'),
  ('suzuki',   'hatchback', 'Mehran',         'mehran'),
  ('suzuki',   'sedan',     'Ciaz',           'ciaz'),
  ('honda',    'sedan',     'Civic',          'civic'),
  ('honda',    'sedan',     'City',           'city'),
  ('honda',    'crossover', 'HR-V',           'hr-v'),
  ('honda',    'crossover', 'BR-V',           'br-v'),
  ('honda',    'hatchback', 'N-WGN',          'n-wgn'),
  ('honda',    'hatchback', 'Vezel',          'vezel'),
  ('honda',    'sedan',     'Accord',         'accord'),
  ('kia',      'suv',       'Sportage',       'sportage'),
  ('kia',      'suv',       'Sorento',        'sorento'),
  ('kia',      'hatchback', 'Picanto',        'picanto'),
  ('kia',      'crossover', 'Stonic',         'stonic'),
  ('kia',      'mpv',       'Carnival',       'carnival'),
  ('hyundai',  'suv',       'Tucson',         'tucson'),
  ('hyundai',  'sedan',     'Elantra',        'elantra'),
  ('hyundai',  'sedan',     'Sonata',         'sonata'),
  ('hyundai',  'van',       'Staria',         'staria'),
  ('changan',  'sedan',     'Alsvin',         'alsvin'),
  ('changan',  'crossover', 'Oshan X7',       'oshan-x7'),
  ('changan',  'van',       'Karvaan',        'karvaan'),
  ('mg',       'suv',       'HS',             'hs'),
  ('mg',       'crossover', 'ZS',             'zs'),
  ('mg',       'sedan',     'MG 5',           'mg-5'),
  ('haval',    'suv',       'H6',             'h6'),
  ('haval',    'crossover', 'Jolion',         'jolion'),
  ('daihatsu', 'hatchback', 'Mira',           'mira'),
  ('daihatsu', 'hatchback', 'Cuore',          'cuore'),
  ('daihatsu', 'hatchback', 'Move',           'move'),
  ('nissan',   'hatchback', 'Dayz',           'dayz'),
  ('nissan',   'hatchback', 'Note',           'note'),
  ('mitsubishi','hatchback','eK Wagon',       'ek-wagon'),
  ('mitsubishi','suv',      'Pajero',         'pajero'),
  ('proton',   'sedan',     'Saga',           'saga'),
  ('proton',   'suv',       'X70',            'x70'),
  ('peugeot',  'suv',       '2008',           '2008'),
  ('baic',     'suv',       'BJ40 Plus',      'bj40-plus'),
  ('chery',    'suv',       'Tiggo 8 Pro',    'tiggo-8-pro'),
  ('chery',    'suv',       'Tiggo 4 Pro',    'tiggo-4-pro'),
  ('byd',      'sedan',     'Seal',           'seal'),
  ('byd',      'suv',       'Atto 3',         'atto-3'),
  ('dfsk',     'suv',       'Glory 580',      'glory-580'),
  ('faw',      'van',       'X-PV',           'x-pv'),
  ('prince',   'hatchback', 'Pearl',          'pearl'),
  ('united',   'hatchback', 'Bravo',          'bravo'),
  ('mercedes-benz','sedan', 'C Class',        'c-class'),
  ('mercedes-benz','sedan', 'E Class',        'e-class'),
  ('bmw',      'sedan',     '3 Series',       '3-series'),
  ('bmw',      'sedan',     '5 Series',       '5-series'),
  ('audi',     'sedan',     'A4',             'a4'),
  ('audi',     'suv',       'Q7',             'q7'),
  ('lexus',    'suv',       'LX',             'lx')
) as m(brand_slug, category_slug, name, slug)
join public.brands b on b.slug = m.brand_slug
left join public.categories c on c.slug = m.category_slug
on conflict (brand_id, slug) do nothing;

-- Buyer communication packages (prices in PKR) ---------------------------------
insert into public.communication_packages
  (code, name, description, price, contact_unlocks, messaging_enabled, validity_days, sort_order)
values
  ('basic',    'Basic',    'See the phone number of 1 seller.',                               299,  1,    false, 7,  1),
  ('standard', 'Standard', 'See the phone numbers of 5 sellers and chat with them.',          999,  5,    true,  30, 2),
  ('premium',  'Premium',  'Unlimited seller phone numbers and chat for 30 days.',           2499, null, true,  30, 3)
on conflict (code) do nothing;

-- Seller plans (prices in PKR) -------------------------------------------------
insert into public.subscription_plans
  (code, name, description, price, max_active_ads, featured_credits, validity_days, sort_order)
values
  ('free',     'Free',     'Up to 2 active advertisements.',                         0,    2,    0, 365, 1),
  ('pro',      'Pro',      'Up to 10 active advertisements and 2 featured ads.',     1999, 10,   2, 30,  2),
  ('business', 'Business', 'Unlimited advertisements and 10 featured ads for dealers.', 7999, null, 10, 30,  3)
on conflict (code) do nothing;

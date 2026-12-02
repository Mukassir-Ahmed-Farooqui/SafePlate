-- TG SAFE bakery drive, 1 Dec 2026: nine FSSAI licences suspended (The South First, The Hindu, Siasat, Telangana Today).
-- Coordinates are locality-level. Trust tier is derived by trigger from linked sources (authority left null).
insert into public.areas (slug, name, centroid) values
 ('shivarampally','Shivarampally', extensions.st_setsrid(extensions.st_makepoint(78.4300,17.3330),4326)::extensions.geography),
 ('thumkunta','Thumkunta', extensions.st_setsrid(extensions.st_makepoint(78.5850,17.5650),4326)::extensions.geography),
 ('alwal','Alwal', extensions.st_setsrid(extensions.st_makepoint(78.5060,17.5020),4326)::extensions.geography),
 ('ramanthapur','Ramanthapur', extensions.st_setsrid(extensions.st_makepoint(78.5410,17.3980),4326)::extensions.geography),
 ('miyapur','Miyapur', extensions.st_setsrid(extensions.st_makepoint(78.3570,17.4960),4326)::extensions.geography),
 ('dommara-pochampally','Dommara Pochampally', extensions.st_setsrid(extensions.st_makepoint(78.4330,17.5740),4326)::extensions.geography)
on conflict (slug) do nothing;

insert into public.sources (kind, publisher, url, title, published_at) values
 ('news','The South First','https://thesouthfirst.com/telangana/hyderabad-nimrah-cafe-eight-other-bakeries-lose-fssai-licences-after-inspections-find-widespread-violations/','Hyderabad: Nimrah Cafe, eight other bakeries lose FSSAI licences after inspections find widespread violations','2026-12-01'),
 ('news','The Hindu','https://www.thehindu.com/news/national/telangana/fssai-licences-of-nine-bakery-and-food-units-suspended-in-hyderabad/article71766415.ece','FSSAI licences of nine bakery and food units suspended in Hyderabad','2026-12-01'),
 ('news','Siasat','https://www.siasat.com/nimrah-cafe-closed-after-tg-safe-raids-bakeries-across-hyderabad-3591304/','Nimrah Cafe closed after TG SAFE raids bakeries across Hyderabad','2026-12-01'),
 ('news','Telangana Today','https://telanganatoday.com/licenses-of-bakeries-suspended','Hyderabad: FSSAI licences of nine bakeries suspended by TG SAFE','2026-12-01'),
 ('news','The Hindu','https://www.thehindu.com/news/cities/Hyderabad/fssai-licence-of-iconic-hyderabad-hotel-shadab-suspended-over-food-safety-violations/article71420763.ece','FSSAI licence of iconic Hyderabad hotel Shadab suspended over food safety violations','2026-09-02')
on conflict do nothing;

with r(slug,name,area,cuisine,lng,lat) as (values
 ('nimrah-cafe-bakery-charminar','Nimrah Cafe and Bakery','charminar','Irani cafe & bakery',78.4741,17.3614),
 ('sunny-bakers-shivarampally','SB Food Products (Sunny Bakers)','shivarampally','Bakery',78.4300,17.3330),
 ('midland-bakers-kukatpally','Midland Bakers and Confectioneries','kukatpally','Bakery',78.4000,17.4940),
 ('united-bakers-kukatpally','United Bakers Cooperative Society','kukatpally','Bakery',78.4020,17.4920),
 ('sri-lakshmi-foods-thumkunta','Sri Lakshmi Foods (ghee unit)','thumkunta','Ghee manufacturer',78.5850,17.5650),
 ('monginis-central-kitchen-alwal','Lihas Hospitality (Monginis Bakery Central Kitchen)','alwal','Bakery central kitchen',78.5060,17.5020),
 ('swiss-castle-bakery-ramanthapur','Swiss Castle Bakery','ramanthapur','Bakery',78.5410,17.3980),
 ('parampara-mithai-miyapur','Parampara The Mithai Shop','miyapur','Sweets',78.3570,17.4960),
 ('fb-cakes-dommara-pochampally','F.B Cakes','dommara-pochampally','Bakery',78.4330,17.5740))
insert into public.restaurants (slug,name,area_id,cuisine,location,location_precision,is_caterer,is_demo)
select r.slug,r.name,a.id,r.cuisine,extensions.st_setsrid(extensions.st_makepoint(r.lng,r.lat),4326)::extensions.geography,'locality',false,false
from r join public.areas a on a.slug=r.area on conflict (slug) do nothing;

with s(slug,cat,obs,summary) as (values
 ('nimrah-cafe-bakery-charminar','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('nimrah-cafe-bakery-charminar','pests','2026-12-01','Cockroach infestation; open drain and uneven floor in wash area; off smell near tea preparation area; poor food-handler hygiene.'),
 ('nimrah-cafe-bakery-charminar','records','2026-12-01','Requisite records not maintained.'),
 ('nimrah-cafe-bakery-charminar','notice','2026-09-02','Improvement notice issued by TG SAFE; re-inspection to check compliance.'),
 ('sunny-bakers-shivarampally','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('sunny-bakers-shivarampally','pests','2026-12-01','Active rodent infestation in storage; rat-bitten flour bags; rusted greasy trays; black frying oil not replaced.'),
 ('midland-bakers-kukatpally','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('midland-bakers-kukatpally','expired','2026-12-01','Pest-infested pumpkin seeds and expired food articles found.'),
 ('united-bakers-kukatpally','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('united-bakers-kukatpally','rotten','2026-12-01','About 110 broken eggs and ~2 kg unbilled raw beef discarded.'),
 ('sri-lakshmi-foods-thumkunta','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('sri-lakshmi-foods-thumkunta','pests','2026-12-01','Rodent infestation, unhygienic storage; 1,446 kg incl. ghee seized on suspicion of adulteration.'),
 ('monginis-central-kitchen-alwal','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('swiss-castle-bakery-ramanthapur','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('swiss-castle-bakery-ramanthapur','pests','2026-12-01','Extensive rat droppings in storage; flies in packing; expired and mislabelled items; sprouted potatoes used for chips.'),
 ('parampara-mithai-miyapur','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('parampara-mithai-miyapur','rotten','2026-12-01','Fungal-infested coconuts and mango leather; infested besan used for laddoos; live caterpillars in discarded laddoos.'),
 ('fb-cakes-dommara-pochampally','licence_suspended','2026-12-01','FSSAI licence suspended by TG SAFE.'),
 ('fb-cakes-dommara-pochampally','pests','2026-12-01','Houseflies and rat faeces; cats inside premises; broken eggs handled bare-handed; algae in cooking water bottles.')),
ins as (
 insert into public.signals (restaurant_id,category,trust_tier,observed_on,summary,status,is_demo)
 select r.id,s.cat::public.violation_category,'alleged',s.obs::date,s.summary,'active',false
 from s join public.restaurants r on r.slug=s.slug
 where not exists (select 1 from public.signals x where x.restaurant_id=r.id and x.category=s.cat::public.violation_category and x.observed_on=s.obs::date)
 returning id, observed_on, restaurant_id)
insert into public.signal_sources (signal_id, source_id)
select ins.id, so.id from ins join public.restaurants r on r.id=ins.restaurant_id join public.sources so on
 (ins.observed_on='2026-12-01' and so.url in ('https://thesouthfirst.com/telangana/hyderabad-nimrah-cafe-eight-other-bakeries-lose-fssai-licences-after-inspections-find-widespread-violations/','https://www.thehindu.com/news/national/telangana/fssai-licences-of-nine-bakery-and-food-units-suspended-in-hyderabad/article71766415.ece','https://telanganatoday.com/licenses-of-bakeries-suspended'))
 or (ins.observed_on='2026-12-01' and r.slug='nimrah-cafe-bakery-charminar' and so.url='https://www.siasat.com/nimrah-cafe-closed-after-tg-safe-raids-bakeries-across-hyderabad-3591304/')
 or (ins.observed_on='2026-09-02' and so.url='https://www.thehindu.com/news/cities/Hyderabad/fssai-licence-of-iconic-hyderabad-hotel-shadab-suspended-over-food-safety-violations/article71420763.ece')
on conflict do nothing;

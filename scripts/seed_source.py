"""
Hand-curated seed data for SafePlate Hyderabad.

RULES FOLLOWED
- Every signal against a REAL named business is taken only from what the cited source states.
  Nothing is inferred beyond the article. Where a source lists an outlet among a group action
  without itemising that outlet's findings, the signal category is `licence_suspended` or `notice`
  and the summary says the findings were not itemised per outlet.
- Pins for real businesses are LOCALITY-level (location_precision = "locality"): they mark the
  neighbourhood named in the source, not a verified street address.
- Every fictional business is prefixed "[Demo]" and flagged is_demo = true. All citizen reports,
  business responses and allegation examples are on fictional businesses only.
- FSSAI licence numbers of real businesses are unknown and left null (owners supply them when claiming).
"""

# ---------------------------------------------------------------- localities
AREAS = {
    "lakdikapul": ("Lakdikapul", 17.4036, 78.4637),
    "narayanaguda": ("Narayanaguda", 17.3960, 78.4870),
    "jubilee-hills": ("Jubilee Hills", 17.4310, 78.4070),
    "turkayamjal": ("Turkayamjal", 17.2869, 78.6081),
    "madhapur": ("Madhapur", 17.4483, 78.3915),
    "kavuri-hills": ("Kavuri Hills", 17.4400, 78.3970),
    "gachibowli": ("Gachibowli", 17.4401, 78.3489),
    "kondapur": ("Kondapur", 17.4600, 78.3600),
    "banjara-hills": ("Banjara Hills", 17.4156, 78.4347),
    "medipally": ("Medipally", 17.4060, 78.6040),
    "inorbit": ("Inorbit Mall, Madhapur", 17.4344, 78.3866),
    "as-rao-nagar": ("A.S. Rao Nagar", 17.4790, 78.5550),
    "hitec-city": ("Hitec City", 17.4474, 78.3762),
    "shahalibanda": ("Shahalibanda", 17.3560, 78.4700),
    "nayapool": ("Nayapool", 17.3700, 78.4780),
    "rethibowli": ("Rethibowli", 17.3930, 78.4310),
    "gudimalkapur": ("Gudimalkapur", 17.3790, 78.4370),
    "dilsukhnagar": ("Dilsukhnagar", 17.3687, 78.5247),
    "santosh-nagar": ("Santosh Nagar", 17.3470, 78.5100),
    "tolichowki": ("Tolichowki", 17.3990, 78.4130),
    "malakpet": ("Malakpet", 17.3720, 78.4980),
    "masab-tank": ("Masab Tank", 17.3990, 78.4510),
    "falaknuma": ("Falaknuma", 17.3313, 78.4674),
    "ayyappa-society": ("Ayyappa Society, Madhapur", 17.4530, 78.3940),
    "kukatpally": ("Kukatpally", 17.4948, 78.3996),
    "chandanagar": ("Chandanagar", 17.4950, 78.3270),
    "balkampet": ("Balkampet", 17.4440, 78.4470),
    "shilpakala-vedika": ("Shilpakala Vedika, Madhapur", 17.4510, 78.3800),
    "financial-district": ("Financial District", 17.4140, 78.3420),
    "khajaguda": ("Khajaguda", 17.4170, 78.3770),
    "bachupally": ("Bachupally", 17.5440, 78.3640),
    "ameerpet": ("Ameerpet", 17.4375, 78.4482),
    "secunderabad": ("Secunderabad", 17.4399, 78.4983),
    "charminar": ("Charminar", 17.3616, 78.4747),
}

# ---------------------------------------------------------------- sources
S = {
    "ndtv_ashoka": ("news", "NDTV Food", "https://www.ndtv.com/food/hyderabad-restaurant-raids-food-safety-violations-found-at-narayanaguda-and-lakdikapul-areas-7630093",
                    "Cockroaches, Expired Food Found In Two Restaurants In Hyderabad", "2025-02-04"),
    "x_ashoka": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1886436888258736629",
                 "Task force inspection post, 03.02.2025", "2025-02-03"),
    "x_durbar": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1886437489340297392",
                 "Task force inspection post, Narayanaguda 03.02.2025", "2025-02-03"),
    "ndtv_jubilee": ("news", "NDTV Food", "https://www.ndtv.com/food/hyderabad-restaurant-raids-food-safety-violations-found-at-kake-di-hatti-and-poshnosh-lounge-in-jubilee-hills-7622008",
                     "Expired Food And Other Violations Found At Kake Di Hatti And PoshNosh Lounge In Hyderabad", "2025-02-03"),
    "x_poshnosh": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1885962128051576899",
                   "Task force inspection post, Jubilee Hills 01.02.2025", "2025-02-02"),
    "x_kishkinda": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1885963432375296042",
                    "Task force inspection post, Kishkinda Kitchen 01.02.2025", "2025-02-02"),
    "ndtv_madhapur": ("news", "NDTV Food", "https://www.ndtv.com/food/food-safety-issues-flagged-at-restaurants-in-madhapur-and-gachibowli-areas-of-hyderabad-7996931",
                      "Serious Unhygienic Conditions, Unsafe Food Flagged At These Hyderabad Restaurants", "2025-03-24"),
    "x_kshatriya": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1903103452219425059",
                    "Task force inspection post, Kshatriya Foods 21.03.2025", "2025-03-21"),
    "x_varalakshmi": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1903103915509657663",
                      "Task force inspection post, Varalaxmi Tiffins 21.03.2025", "2025-03-21"),
    "x_subbayya": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1902937750678147228",
                   "Task force inspection post, Subbayya Gari Hotel 20.03.2025", "2025-03-21"),
    "ndtv_tulips": ("news", "NDTV Food", "https://www.ndtv.com/food/hyderabad-restaurant-raid-96-kilos-of-spoiled-meat-found-at-hotel-tulips-grand-8022322",
                    "96 Kilos Of Spoiled Meat Found At Hyderabad Restaurant, Unhygienic Conditions Observed", "2025-03-27"),
    "x_tulips": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1903119303920193639",
                 "State task force inspection post, Hotel Tulips Grand 21.03.2025", "2025-03-21"),
    "dc_ab": ("news", "Deccan Chronicle", "https://www.deccanchronicle.com/southern-states/telangana/from-rotten-fruits-to-pest-infestation-absolute-barbeque-outlets-under-food-safety-scanner-1902710",
              "From Rotten Fruits to Pest Infestation: Absolute Barbeque Outlets Under Food Safety Scanner", "2025-09-10"),
    "x_ab": ("official", "Commissioner of Food Safety, Telangana (@cfs_telangana)", "https://twitter.com/cfs_telangana/status/1965441690770297120",
             "Food Safety Task Force & FSOs inspected 10 Absolute Barbeque outlets on 09.09.25", "2025-09-09"),
    "tt_11": ("news", "Telangana Today", "https://telanganatoday.com/cockroaches-rat-faeces-found-as-tg-safe-acts-against-11-hyderabad-eateries",
              "Cockroaches, rat faeces found as TG SAFE acts against 11 Hyderabad eateries", "2026-09-26"),
    "sf_14": ("news", "The South First", "https://thesouthfirst.com/telangana/shah-ghouse-hotel-nayaab-among-14-hyderabad-restaurants-suspended-taj-falaknuma-palace-served-notice-over-food-safety-violations",
              "Shah Ghouse, Hotel Nayaab among 14 Hyderabad restaurants suspended; Taj Falaknuma Palace served notice", "2026-11-01"),
    "dc_nov": ("news", "Deccan Chronicle", "https://www.deccanchronicle.com/southern-states/telangana/housefly-cockroach-infestations-found-in-raids-at-9-hyderabad-hotels-2006556",
               "Housefly, Cockroach Infestations Found in Raids at 9 Hyderabad Hotels", "2026-11-21"),
    "dc_cmc_jul6": ("news", "Deccan Chronicle", "https://www.deccanchronicle.com/southern-states/telangana/cmc-and-mmc-conduct-food-safety-drives-on-monday-1968865",
                    "CMC And MMC Conduct Food Safety Drives On Monday", "2026-07-06"),
    "hm_cmc_jun": ("news", "Hyderabad Mail", "https://hyderabadmail.com/cyberabad-food-safety-raids-platform65-zepto-hotel-svm-grand-rameshwaram-cafe",
                   "The Hygiene Violations Detected During Cyberabad's Latest Food Safety Drive", "2026-06-24"),
    "dc_mehfil": ("news", "Deccan Chronicle", "https://www.deccanchronicle.com/southern-states/telangana/eatery-in-hi-tech-city-installs-live-kitchen-screen-after-food-safety-inspection-1969246",
                  "Eatery in Hi Tech City Installs Live Kitchen Screen after Food Safety Inspection", "2026-07-08"),
}

# Authority names
CFS = "Commissioner of Food Safety, Telangana (Task Force)"
TGSAFE = "TG SAFE (Telangana Standards Authority for Food and Essential Drugs)"
CMC = "Cyberabad Municipal Corporation food safety team"

# ---------------------------------------------------------------- real restaurants
# (slug, name, area_key, cuisine, is_caterer, [signals])
# signal: (category, observed_on, authority, summary, [source_keys], hygiene_score_pct or None)
R = [
    ("hotel-ashoka-lakdikapul", "Hotel Ashoka", "lakdikapul", "Multi-cuisine", False, [
        ("pests", "2025-02-03", CFS, "Cockroach infestation observed in the kitchen.", ["x_ashoka", "ndtv_ashoka"], None),
        ("expired", "2025-02-03", CFS, "Expired food discarded, including rosemary (expired Sep 2023) and kilos of cut chicken (expired Jan 2025).", ["x_ashoka", "ndtv_ashoka"], None),
        ("rotten", "2025-02-03", CFS, "Rotten brinjal and cauliflower discarded.", ["x_ashoka", "ndtv_ashoka"], None),
        ("dirty_storage", "2025-02-03", CFS, "Untidy kitchen walls and floor, foul smell, rusty vessels; synthetic food colours in use.", ["x_ashoka", "ndtv_ashoka"], None),
    ]),
    ("indian-durbar-narayanaguda", "Indian Durbar Restaurant", "narayanaguda", "North Indian", False, [
        ("pests", "2025-02-03", CFS, "Severe cockroach infestation in the kitchen.", ["x_durbar", "ndtv_ashoka"], None),
        ("expired", "2025-02-03", CFS, "Expired masala powder, cumin powder, flavoured syrups and chilli flakes discarded.", ["x_durbar", "ndtv_ashoka"], None),
        ("rotten", "2025-02-03", CFS, "Rotten tomatoes, green chillies and carrots with fungal infestation discarded.", ["x_durbar", "ndtv_ashoka"], None),
        ("records", "2025-02-03", CFS, "Pest control records and medical fitness certificates unavailable.", ["x_durbar", "ndtv_ashoka"], None),
    ]),
    ("poshnosh-lounge-jubilee-hills", "PoshNosh Lounge & Bar", "jubilee-hills", "Bar & lounge", False, [
        ("no_licence", "2025-02-01", CFS, "Operating with an FSSAI licence that expired on 20.12.2024.", ["x_poshnosh", "ndtv_jubilee"], None),
        ("expired", "2025-02-01", CFS, "Expired articles discarded incl. soy sauce, papad, rasam powder, mushrooms; expired/misbranded Sichuan pepper seized.", ["x_poshnosh", "ndtv_jubilee"], None),
        ("pests", "2025-02-01", CFS, "Loose split cashew nuts found infested with insects.", ["x_poshnosh", "ndtv_jubilee"], None),
        ("dirty_storage", "2025-02-01", CFS, "Veg/non-veg and food/non-food stored together; food on the ground; fridges not defrosted or cleaned.", ["x_poshnosh", "ndtv_jubilee"], None),
    ]),
    ("kishkinda-kitchen-kake-di-hatti-jubilee-hills", "Kishkinda Kitchen (Kake Di Hatti)", "jubilee-hills", "North Indian", False, [
        ("pests", "2025-02-01", CFS, "Rat faeces at several places in storage and live cockroach infestation in the kitchen.", ["x_kishkinda", "ndtv_jubilee"], None),
        ("expired", "2025-02-01", CFS, "Expired orange juice, button mushrooms, sunflower and mustard seeds discarded.", ["x_kishkinda", "ndtv_jubilee"], None),
        ("rotten", "2025-02-01", CFS, "Spoiled vegetables such as lemons and potatoes found.", ["x_kishkinda", "ndtv_jubilee"], None),
        ("dirty_storage", "2025-02-01", CFS, "Food waste in refrigerators; drains blocked by food waste.", ["x_kishkinda", "ndtv_jubilee"], None),
    ]),
    ("hotel-tulips-grand-turkayamjal", "Hotel Tulips Grand", "turkayamjal", "Multi-cuisine", False, [
        ("rotten", "2025-03-21", CFS, "96 kg of spoiled meat discarded; 'completely rotten' meat in the cold room.", ["x_tulips", "ndtv_tulips"], None),
        ("expired", "2025-03-21", CFS, "Expired mushrooms found in the store room.", ["x_tulips", "ndtv_tulips"], None),
        ("pests", "2025-03-21", CFS, "Insect-infested ice creams and poppy seeds in the store room.", ["x_tulips", "ndtv_tulips"], None),
        ("dirty_storage", "2025-03-21", CFS, "Unhygienic cooking and storage areas; no proper drainage; open dustbins; oil used repeatedly.", ["x_tulips", "ndtv_tulips"], None),
    ]),
    ("kshatriya-foods-kavuri-hills", "Kshatriya Foods", "kavuri-hills", "Andhra", False, [
        ("pests", "2025-03-21", CFS, "Many houseflies in the vegetable-cutting area.", ["x_kshatriya", "ndtv_madhapur"], None),
        ("dirty_storage", "2025-03-21", CFS, "Unhygienic fridges, veg/non-veg stored together, unlabelled meat; greasy chimneys, clogged drains; synthetic colours used.", ["x_kshatriya", "ndtv_madhapur"], None),
    ]),
    ("varalakshmi-tiffins-gachibowli", "Varalakshmi Tiffins", "gachibowli", "South Indian tiffins", False, [
        ("pests", "2025-03-21", CFS, "Rats seen outside the kitchen area with no rodent traps.", ["x_varalakshmi", "ndtv_madhapur"], None),
        ("dirty_storage", "2025-03-21", CFS, "Raw ingredients on the floor, clogged drains, open dustbins, greasy exhaust, unhygienic grinding area.", ["x_varalakshmi", "ndtv_madhapur"], None),
    ]),
    ("subbayya-gari-hotel-kondapur", "Subbayya Gari Hotel", "kondapur", "Andhra meals", False, [
        ("dirty_storage", "2025-03-20", CFS, "Kitchen 'very unhygienic': broken flooring, oil-dripping exhaust, clogged drains; store room poorly maintained.", ["x_subbayya", "ndtv_madhapur"], None),
        ("records", "2025-03-20", CFS, "FSSAI licence not displayed; water analysis, pest control and medical records unavailable; used oil sampled for TPC testing.", ["x_subbayya", "ndtv_madhapur"], None),
    ]),
    ("absolute-barbeque-banjara-hills", "Absolute Barbeque (Banjara Hills)", "banjara-hills", "Barbecue buffet", False, [
        ("pests", "2025-09-09", CFS, "Cockroaches and houseflies detected (one of 10 outlets inspected after a complaint).", ["x_ab", "dc_ab"], None),
    ]),
    ("absolute-barbeque-gachibowli", "Absolute Barbeque (Gachibowli)", "gachibowli", "Barbecue buffet", False, [
        ("pests", "2025-09-09", CFS, "Cockroaches and houseflies detected (one of 10 outlets inspected after a complaint).", ["x_ab", "dc_ab"], None),
    ]),
    ("absolute-barbeque-medipally", "Absolute Barbeque (Medipally)", "medipally", "Barbecue buffet", False, [
        ("expired", "2025-09-09", CFS, "Expired food items found.", ["x_ab", "dc_ab"], None),
    ]),
    ("absolute-barbeque-inorbit", "Absolute Barbeque (Inorbit Mall)", "inorbit", "Barbecue buffet", False, [
        ("rotten", "2025-09-09", CFS, "Rotten fruits with fungal growth stored.", ["x_ab", "dc_ab"], None),
    ]),
    ("absolute-barbeque-as-rao-nagar", "Absolute Barbeque (A.S. Rao Nagar)", "as-rao-nagar", "Barbecue buffet", False, [
        ("pests", "2025-09-09", CFS, "Beetle-infested flour seized.", ["x_ab", "dc_ab"], None),
    ]),
]

TT11_NOTE = ("FSSAI licence suspended and operations stopped by TG SAFE after the 26 Sep 2026 special drive. "
             "The report lists violations across the 11 outlets collectively (pest/rodent infestation, expired/spoiled food, "
             "unhygienic kitchens) without itemising this outlet's findings.")
for slug, name, area, cuisine in [
    ("monastery-hitec-city", "Monastery", "hitec-city", "Bar & kitchen"),
    ("shivani-restaurant-bar-gachibowli", "Shivani The Restaurant and Bar", "gachibowli", "Multi-cuisine"),
    ("al-saba-restaurant-gachibowli", "Al Saba Restaurant (Gachibowli)", "gachibowli", "Arabian / Mandi"),
    ("lucky-multicuisine-madhapur", "Lucky Multicuisine Restaurant (Madhapur)", "madhapur", "Multi-cuisine"),
    ("sai-ram-mess-madhapur", "Sai Ram Mess", "madhapur", "Andhra meals"),
    ("udupis-upahar-gachibowli", "Udupi's Upahar", "gachibowli", "South Indian vegetarian"),
    ("coal-spark-hitec-city", "Coal Spark Multi Cuisine Restaurant", "hitec-city", "Multi-cuisine"),
    ("kanchi-cafe-hitec-city", "Kanchi Cafe (Hitec City)", "hitec-city", "Cafe"),
    ("antera-kitchen-bar-gachibowli", "Antera Kitchen and Bar", "gachibowli", "Bar & kitchen"),
    ("am-aha-telugu-kitchen-inorbit", "Am Aha Telugu Kitchen and Bar", "inorbit", "Telugu"),
    ("fusion-9-amnesia-sky-bar-inorbit", "Fusion 9 / Amnesia Sky Bar", "inorbit", "Bar & kitchen"),
]:
    R.append((slug, name, area, cuisine, False, [("licence_suspended", "2026-09-26", TGSAFE, TT11_NOTE, ["tt_11"], None)]))

R += [
    ("rameshwaram-cafe-madhapur", "Rameshwaram Cafe (Madhapur)", "madhapur", "South Indian vegetarian", False, [
        ("inspection_pass", "2026-06-24", CMC, "CMC hygiene score 95/102 (93%), highest in that drive. Minor issues: butter thawed near a drain, some uncovered dustbins.", ["hm_cmc_jun"], 93),
        ("notice", "2026-09-26", TGSAFE, "Improvement notice to be issued after the 26 Sep 2026 TG SAFE drive (outlet named as 'Rameshwaram Cafe at Madhapur'; findings not itemised; matched to this outlet by locality).", ["tt_11"], None),
    ]),
    ("hotel-shadab-gachibowli", "Hotel Shadab (Gachibowli)", "gachibowli", "Hyderabadi", False, [
        ("notice", "2026-09-26", TGSAFE, "Improvement notice to be issued after the 26 Sep 2026 TG SAFE drive; outlet-level findings not itemised.", ["tt_11"], None),
    ]),
    ("shah-ghouse-gachibowli", "Shah Ghouse Hotel and Restaurant (Gachibowli)", "gachibowli", "Hyderabadi", False, [
        ("notice", "2026-09-26", TGSAFE, "Improvement notice to be issued after the 26 Sep 2026 TG SAFE drive; outlet-level findings not itemised.", ["tt_11"], None),
    ]),
    ("hotel-avasa-hitec-city", "Hotel Avasa", "hitec-city", "Hotel", False, [
        ("notice", "2026-09-26", TGSAFE, "Show-cause notice to be served after the 26 Sep 2026 TG SAFE drive, with further action including penalties to follow; findings not itemised.", ["tt_11"], None),
    ]),
    # ---- South First, inspections 31 Oct 2026 (Golconda & Charminar zones)
    ("shah-ghouse-cafe-shahalibanda", "Shah Ghouse Cafe (Shahalibanda)", "shahalibanda", "Hyderabadi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("rotten", "2026-10-31", TGSAFE, "Rotten fruits and lemons found.", ["sf_14"], None),
        ("expired", "2026-10-31", TGSAFE, "Expired food articles found.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Houseflies; food articles with pest infestation and fungal contamination.", ["sf_14"], None),
    ]),
    ("hotel-nayaab-nayapool", "Hotel Nayaab", "nayapool", "Hyderabadi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("dirty_storage", "2026-10-31", TGSAFE, "Unhygienic fridges, rusty containers, stagnant water in biryani prep area; gravies and raw meat stored together; newspapers used to cover food.", ["sf_14"], None),
    ]),
    ("aeezebo-royal-arabian-rethibowli", "Aeezebo The Royal Arabian Restaurant", "rethibowli", "Arabian / Mandi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Live cockroaches in the kitchen, on freezer doors and inside the drinking-water storage tank.", ["sf_14"], None),
        ("rotten", "2026-10-31", TGSAFE, "Fungal contamination of vegetables; mayonnaise made from raw eggs (banned in Telangana).", ["sf_14"], None),
    ]),
    ("siddique-kabab-central-kitchen-gudimalkapur", "Siddique Kabab Central Kitchen", "gudimalkapur", "Kababs", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Heavy housefly infestation, rat droppings, live cats inside the kitchen.", ["sf_14"], None),
        ("dirty_storage", "2026-10-31", TGSAFE, "Gravies stored in buckets next to broomsticks and slippers; open drainage inside kitchen.", ["sf_14"], None),
    ]),
    ("mehfil-dilsukhnagar", "Mehfil Restaurant (Dilsukhnagar)", "dilsukhnagar", "Hyderabadi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; 10 kg of used cooking oil discarded on suspicion of repeated reuse.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Housefly infestation; open garbage bags, damaged drainage lines.", ["sf_14"], None),
    ]),
    ("lucky-restaurant-santosh-nagar", "Lucky Restaurant (Santosh Nagar)", "santosh-nagar", "Hyderabadi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("rotten", "2026-10-31", TGSAFE, "Spoiled vegetables found.", ["sf_14"], None),
        ("expired", "2026-10-31", TGSAFE, "Expired food items found.", ["sf_14"], None),
    ]),
    ("sri-raghavendra-udupi-tolichowki", "Hotel Sri Raghavendra Udupi Veg (Tolichowki)", "tolichowki", "South Indian vegetarian", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Rat droppings, houseflies and cockroaches; open drains clogged with food waste.", ["sf_14"], None),
    ]),
    ("sri-raghavendra-udupi-santosh-nagar", "Hotel Sri Raghavendra Udupi Veg (Santosh Nagar)", "santosh-nagar", "South Indian vegetarian", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Heavy cockroach infestation.", ["sf_14"], None),
        ("rotten", "2026-10-31", TGSAFE, "Rotten fruits; overflowing dustbins with foul odour.", ["sf_14"], None),
    ]),
    ("hotel-akshaya-tiffins-malakpet", "Hotel Akshaya Tiffins", "malakpet", "South Indian tiffins", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("rotten", "2026-10-31", TGSAFE, "Rotten potatoes and fungus-infested ginger; waterlogging in kitchen.", ["sf_14"], None),
    ]),
    ("al-saba-restaurant-tolichowki", "Al Saba Restaurant (Tolichowki)", "tolichowki", "Arabian / Mandi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; industrial-grade citric acid in use.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Housefly infestation; greasy chimneys, rusty refrigerators.", ["sf_14"], None),
    ]),
    ("dine-hill-restaurant-masab-tank", "Dine Hill Restaurant", "masab-tank", "Multi-cuisine", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Live cockroaches and pest-infested food items.", ["sf_14"], None),
        ("dirty_storage", "2026-10-31", TGSAFE, "Unhygienic fridges, unlabelled containers, veg/non-veg not segregated.", ["sf_14"], None),
    ]),
    ("sohail-restaurant-malakpet", "Sohail Restaurant", "malakpet", "Hyderabadi", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "FSSAI licence suspended; ordered to stop operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Cockroach infestation; highly unhygienic kitchen.", ["sf_14"], None),
    ]),
    ("sri-balaji-family-dhaba-gudimalkapur", "Sri Balaji Family Dhaba", "gudimalkapur", "Dhaba", False, [
        ("licence_suspended", "2026-10-31", TGSAFE, "Ordered to suspend operations.", ["sf_14"], None),
        ("pests", "2026-10-31", TGSAFE, "Live cockroaches and rat droppings.", ["sf_14"], None),
        ("expired", "2026-10-31", TGSAFE, "Expired soft drinks; spoiled vegetables.", ["sf_14"], None),
    ]),
    ("taj-falaknuma-palace", "Taj Falaknuma Palace", "falaknuma", "Luxury hotel", False, [
        ("notice", "2026-10-31", TGSAFE, "Served a show-cause notice after the 31 Oct 2026 drive. The press note did not specify the individual violations.", ["sf_14"], None),
    ]),
    # ---- Deccan Chronicle 21 Nov 2026 (CURE region, consumer grievances)
    ("madhapur-bawarchi-ayyappa-society", "Madhapur Bawarchi", "ayyappa-society", "Biryani", False, [
        ("licence_suspended", "2026-11-21", TGSAFE, "FSSAI licence suspended (reported 21 Nov 2026); details shared with Swiggy/Zomato for delisting.", ["dc_nov"], None),
        ("pests", "2026-11-21", TGSAFE, "Cockroach infestation.", ["dc_nov"], None),
        ("dirty_storage", "2026-11-21", TGSAFE, "Greasy floor, walls and chimney, gutka stains, unhygienic refrigerator.", ["dc_nov"], None),
    ]),
    ("the-spice-kitchen-kukatpally", "The Spice Kitchen", "kukatpally", "Multi-cuisine", False, [
        ("licence_suspended", "2026-11-21", TGSAFE, "FSSAI licence suspended (reported 21 Nov 2026).", ["dc_nov"], None),
        ("pests", "2026-11-21", TGSAFE, "Rat faeces in the store room; cockroach infestation.", ["dc_nov"], None),
        ("rotten", "2026-11-21", TGSAFE, "Degraded cashew in use.", ["dc_nov"], None),
    ]),
    ("mataam-al-yamani-tolichowki", "Mataam Al Yamani Arabian Restaurant", "tolichowki", "Arabian / Mandi", False, [
        ("licence_suspended", "2026-11-21", TGSAFE, "FSSAI licence suspended (reported 21 Nov 2026); synthetic colours in prepared food.", ["dc_nov"], None),
        ("pests", "2026-11-21", TGSAFE, "Heavy cockroach infestation; pest infestation in food articles.", ["dc_nov"], None),
    ]),
    ("annapurna-caterers-chandanagar", "Annapurna Caterers", "chandanagar", "Catering", True, [
        ("licence_suspended", "2026-11-21", TGSAFE, "FSSAI licence suspended (reported 21 Nov 2026).", ["dc_nov"], None),
        ("pests", "2026-11-21", TGSAFE, "Pest activity and cobwebs; unhygienic ice-cream boxes.", ["dc_nov"], None),
        ("records", "2026-11-21", TGSAFE, "No medical, food-testing, water-testing or pest-control records.", ["dc_nov"], None),
    ]),
    ("al-kareem-bakers-tolichowki", "Al Kareem Bakers", "tolichowki", "Bakery", False, [
        ("no_licence", "2026-11-21", TGSAFE, "Closed for operating without an FSSAI licence in unhygienic conditions (reported 21 Nov 2026).", ["dc_nov"], None),
    ]),
    ("mehfil-balkampet", "Mehfil Restaurant (Balkampet)", "balkampet", "Hyderabadi", False, [
        ("notice", "2026-11-21", TGSAFE, "Improvement notice to be issued; outlet will be re-inspected to verify compliance.", ["dc_nov"], None),
    ]),
    # ---- CMC hygiene scoring (Cyberabad)
    ("kfc-shilpakala-vedika", "KFC (Shilpakala Vedika)", "shilpakala-vedika", "Fast food", False, [
        ("inspection_pass", "2026-07-06", CMC, "CMC hygiene score 96% — top of the day's ratings; minor maintenance issues only.", ["dc_cmc_jul6"], 96),
    ]),
    ("roast-24x7-gachibowli", "Roast 24x7", "gachibowli", "Cafe", False, [
        ("inspection_pass", "2026-07-06", CMC, "CMC hygiene score 95%; minor maintenance issues only.", ["dc_cmc_jul6"], 95),
    ]),
    ("pista-house-fine-dining-preston", "Pista House Fine Dining (Preston Mall)", "gachibowli", "Hyderabadi", False, [
        ("inspection_pass", "2026-07-06", CMC, "CMC hygiene score 90%.", ["dc_cmc_jul6"], 90),
        ("records", "2026-07-06", CMC, "Asked to provide water testing reports and improve storage arrangements.", ["dc_cmc_jul6"], None),
    ]),
    ("itlu-veg-diner-financial-district", "ITLU - A Veg Diner", "financial-district", "South Indian vegetarian", False, [
        ("inspection_pass", "2026-07-06", CMC, "CMC hygiene score 82%.", ["dc_cmc_jul6"], 82),
        ("dirty_storage", "2026-07-06", CMC, "Unlabelled food discarded; water stagnation and dust in store room; improvement notice to be issued.", ["dc_cmc_jul6"], None),
    ]),
    ("iguru-restaurant-khajaguda", "Iguru Restaurant", "khajaguda", "Telugu", False, [
        ("inspection_pass", "2026-06-24", CMC, "CMC hygiene score 63/104 (61%); improvement notice served.", ["hm_cmc_jun"], 61),
        ("pests", "2026-06-24", CMC, "Houseflies observed.", ["hm_cmc_jun"], None),
        ("rotten", "2026-06-24", CMC, "Mouldy vegetables found; clogged drains; no pest-control records.", ["hm_cmc_jun"], None),
    ]),
    ("hotel-svm-grand-bachupally", "Hotel SVM Grand", "bachupally", "Multi-cuisine", False, [
        ("inspection_pass", "2026-06-24", CMC, "CMC hygiene score 83/116 (72%); improvement notice issued.", ["hm_cmc_jun"], 72),
        ("pests", "2026-06-24", CMC, "Cockroaches; broken floor tiles and slippery surfaces.", ["hm_cmc_jun"], None),
    ]),
    ("mehfil-hitec-city", "Mehfil Restaurant (Hitec City)", "hitec-city", "Hyderabadi", False, [
        ("inspection_pass", "2026-06-27", CMC, "CMC hygiene assessment 68/102; improvement notice initiated.", ["dc_mehfil"], 67),
        ("dirty_storage", "2026-06-27", CMC, "Inadequate kitchen space, wet floors, food accumulation; roomali rotis prepared in a construction area (stopped).", ["dc_mehfil"], None),
    ]),
]

# Real, publicly reported corrective action (Deccan Chronicle 8 Jul 2026)
REAL_CORRECTIVE = {
    ("mehfil-hitec-city", "dirty_storage"): {
        "description": "Installed live kitchen display screens so diners can watch food preparation (reported by Deccan Chronicle, 8 Jul 2026).",
        "status": "approved",
        "source_key": "dc_mehfil",
        "created_at": "2026-07-08",
    }
}

# ---------------------------------------------------------------- FICTIONAL demo data
DEMO = [
    # slug, name, area, cuisine, caterer
    ("demo-charminar-spice-house", "[Demo] Charminar Spice House", "charminar", "Hyderabadi", False),
    ("demo-kondapur-kitchen-co", "[Demo] Kondapur Kitchen Co.", "kondapur", "Multi-cuisine", False),
    ("demo-ameerpet-tiffin-point", "[Demo] Ameerpet Tiffin Point", "ameerpet", "South Indian tiffins", False),
    ("demo-ameerpet-biryani-corner", "[Demo] Ameerpet Biryani Corner", "ameerpet", "Biryani", False),
    ("demo-royal-feast-caterers", "[Demo] Royal Feast Caterers", "secunderabad", "Catering", True),
    ("demo-shaadi-bites-catering", "[Demo] Shaadi Bites Catering", "banjara-hills", "Catering", True),
    ("demo-green-leaf-caterers", "[Demo] Green Leaf Pure Veg Caterers", "kukatpally", "Catering (vegetarian)", True),
]

DEMO_SOURCES = {
    "demo_review": ("review", "Example review site (fictional)", "https://example.org/demo/reviews/charminar-spice-house-1", "Demo review: 'found a hair and the kitchen looked dirty'", "2026-11-20"),
    "demo_social": ("social", "Example social post (fictional)", "https://example.org/demo/social/kondapur-kitchen-post", "Demo social post: cockroach near the counter", "2026-11-22"),
    "demo_blog": ("review", "Example food blog (fictional)", "https://example.org/demo/blog/shaadi-bites", "Demo blog: guests complained of stale desserts", "2026-10-15"),
}

# (restaurant_slug, category, observed_on, summary, source_keys, tier_override)
DEMO_SIGNALS = [
    ("demo-charminar-spice-house", "dirty_storage", "2026-11-20", "DEMO allegation from a single online review: dirty kitchen visible from counter. Unverified.", ["demo_review"], None),
    ("demo-kondapur-kitchen-co", "pests", "2026-11-22", "DEMO: social post alleged a cockroach near the counter; a citizen photo report with matching GPS (EXIF within 200 m) corroborates it.", ["demo_social"], "corroborated"),
    ("demo-shaadi-bites-catering", "rotten", "2026-10-15", "DEMO allegation from a single blog post: stale desserts served at a function. Unverified.", ["demo_blog"], None),
]

DEMO_RESPONSES = [
    ("demo-charminar-spice-house", "dirty_storage", "DEMO response from owner: We deep-cleaned the kitchen on 22 Nov and have booked a third-party pest-control audit. Photos attached.", "2026-11-23"),
]
DEMO_CORRECTIVE = [
    ("demo-charminar-spice-house", "dirty_storage", "DEMO: Deep clean + new stainless-steel storage racks; pest-control certificate uploaded.", "submitted", "2026-11-23"),
]

# Citizen reports (all on fictional businesses). hours_ago resolved at load/seed time.
DEMO_REPORTS = [
    # slug, category, description, geo_check, is_sickness, hours_ago, lat_off, lng_off, reporter_display, status
    ("demo-kondapur-kitchen-co", "pests", "DEMO: Saw a cockroach on the billing counter around 8pm.", "pass", False, 140, 0.0004, 0.0003, "Anonymous", "approved"),
    ("demo-ameerpet-tiffin-point", "sickness", "DEMO: Stomach upset and vomiting a few hours after breakfast here.", "pass", True, 30, 0.0003, -0.0002, "Anonymous", "approved"),
    ("demo-ameerpet-tiffin-point", "sickness", "DEMO: Two of us had food poisoning symptoms after idli and chutney.", "no_exif", True, 20, 0.0, 0.0, "Ravi K. (demo)", "approved"),
    ("demo-ameerpet-biryani-corner", "sickness", "DEMO: Diarrhoea after eating chicken biryani for lunch.", "pass", True, 9, 0.0005, 0.0004, "Anonymous", "approved"),
    ("demo-charminar-spice-house", "dirty_storage", "DEMO: Raw meat left uncovered on the floor near the back entrance.", "fail", False, 50, 0.02, 0.02, "Anonymous", "pending"),
]

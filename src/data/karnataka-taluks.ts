/**
 * Karnataka taluk names from the attached LGD Sub-Districts CSV.
 * The source rows carry last_updated=2024-10-07. LGD district Ramanagara
 * is provisionally crosswalked to the current Bengaluru South catalog ID;
 * verify this mapping against the latest district notification when updating.
 * Local-language CSV fields were not used because they decode incorrectly.
 */
export const karnatakaTaluks: Record<string, string[]> = {
  "bagalkote": ["Badami", "Bagalkot", "Bilgi", "Guledgudda", "Hungund", "Ilkal", "Jamkhandi", "Mudhol", "Rabakavi Banahatti", "Terdal"],
  "ballari": ["Ballari", "Kampli", "Kurugodu", "Sandur", "Siruguppa"],
  "belagavi": ["Athni", "Bailahongala", "Belagavi", "Chikodi", "Gokak", "Hukeri", "Kagwad", "Khanapur", "Kittur", "Mudalgi", "Nippani", "Ramdurg", "Raybag", "Savadatti", "Yaragatti"],
  "bengaluru-rural": ["Devanahalli", "Dodda Ballapur", "Hosakote", "Nelamangala"],
  "bengaluru-south": ["Channapatna", "Harohalli", "Kanakapura", "Magadi", "Ramanagara"],
  "bengaluru-urban": ["Anekal", "Bengaluru East", "Bengaluru North", "Bengaluru South", "Yelahanka"],
  "bidar": ["Aurad", "Basavakalyan", "Bhalki", "Bidar", "Chitaguppa", "Homnabad", "Hulsoor", "Kamalnagar"],
  "chamarajanagar": ["Chamarajanagar", "Gundlupet", "Hanur", "Kollegal", "Yelandur"],
  "chikkaballapur": ["Bagepalli", "Chelur", "Chikkaballapura", "Chintamani", "Gauribidanur", "Gudibanda", "Manchenahalli", "Sidlaghatta"],
  "chikkamagaluru": ["Ajjampura", "Chikkamagaluru", "Kadur", "Kalasa", "Koppa", "Mudigere", "Narasimharajapura", "Sringeri", "Tarikere"],
  "chitradurga": ["Challakere", "Chitradurga", "Hiriyur", "Holalkere", "Hosdurga", "Molakalmuru"],
  "dakshina-kannada": ["Bantval", "Beltangadi", "Kadaba", "Mangaluru", "Moodubidire", "Mulki", "Puttur", "Sulya", "Ullala"],
  "davanagere": ["Channagiri", "Davanagere", "Harihar", "Honnali", "Jagalur", "Nyamathi"],
  "dharwad": ["Alnavar", "Annigeri", "Dharwad", "Hubballi", "Hubballi Urban", "Kalghatgi", "Kundgol", "Navalgund"],
  "gadag": ["Gadag", "Gajendragad", "Laxmeshwar", "Mundargi", "Nargund", "Ron", "Shirhatti"],
  "hassan": ["Alur", "Arkalgud", "Arsikere", "Belur", "Channarayapatna", "Hassan", "Hole Narsipur", "Sakleshpur"],
  "haveri": ["Byadgi", "Hangal", "Haveri", "Hirekerur", "Ranibennur", "Rattihalli", "Savanur", "Shiggaon"],
  "kalaburagi": ["Afzalpur", "Aland", "Chincholi", "Chittapur", "Jevargi", "Kalaburagi", "Kalagi", "Kamalapur", "Sedam", "Shahabad", "Yadrami"],
  "kodagu": ["Kushalanagar", "Madikeri", "Ponnampet", "Somvarpet", "Virajpet"],
  "kolar": ["Bangarapet", "Kolar", "Kolar Gold Field", "Malur", "Mulbagal", "Srinivaspur"],
  "koppal": ["Gangawati", "Kanakagiri", "Karatagi", "Koppal", "Kukunoor", "Kushtagi", "Yelbarga"],
  "mandya": ["Krishnarajpet", "Maddur", "Malavalli", "Mandya", "Nagamangala", "Pandavapura", "Shrirangapattana"],
  "mysuru": ["Heggadadevankote", "Hunsur", "Krishnarajanagara", "Mysuru", "Nanjangud", "Piriyapatna", "Saligrama", "Saraguru", "Tirumakudal - Narsipur"],
  "raichur": ["Arakera", "Devadurga", "Lingsugur", "Manvi", "Maski", "Raichur", "Sindhnur", "Sirwar"],
  "shivamogga": ["Bhadravati", "Hosanagara", "Sagar", "Shikarpur", "Shivamogga", "Sorab", "Tirthahalli"],
  "tumakuru": ["Chiknayakanhalli", "Gubbi", "Koratagere", "Kunigal", "Madhugiri", "Pavagada", "Sira", "Tiptur", "Tumakuru", "Turuvekere"],
  "udupi": ["Bainduru", "Brahmavara", "Hebri", "Kapu", "Karkal", "Kundapura", "Udupi"],
  "uttara-kannada": ["Ankola", "Bhatkal", "Dandeli", "Haliyal", "Honavar", "Karwar", "Kumta", "Mundgod", "Siddapur", "Sirsi", "Supa", "Yellapur"],
  "vijayanagara": ["Hadagalli", "Hagaribommanahalli", "Harapanahalli", "Hosapete", "Kotturu", "Kudligi"],
  "vijayapura": ["Almel", "Babaleshwar", "Basavana Bagevadi", "Chadachan", "Devara Hipparagi", "Indi", "Kolhar", "Muddebihal", "Nidagundi", "Sindgi", "Talikoti", "Tikota", "Vijayapura"],
  "yadgiri": ["Gurumitkal", "Hunasagi", "Shahpur", "Shorapur", "Wadagera", "Yadgir"],
};

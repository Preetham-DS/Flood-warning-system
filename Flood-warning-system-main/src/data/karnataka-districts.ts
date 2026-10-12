/**
 * Geography-only Karnataka district catalog, based on the Government of
 * Karnataka district portal. This is separate from demonstration risk records.
 *
 * Source-name issue: the portal lists Bengaluru Rural, while a state-linked
 * report uses Bengaluru North. This catalog preserves the portal name and
 * does not resolve that discrepancy.
 */
export interface KarnatakaDistrict {
  id: string;
  name: string;
  /** Present only where an existing project source provides Kannada text. */
  nameKn?: string;
}

export const karnatakaDistricts: KarnatakaDistrict[] = [
  { id: "bagalkote", name: "Bagalkote" },
  { id: "ballari", name: "Ballari" },
  {
    id: "belagavi",
    name: "Belagavi",
    nameKn: "ಬೆಳಗಾವಿ",
  },
  {
    id: "bengaluru-rural",
    name: "Bengaluru Rural",
    nameKn: "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
  },
  { id: "bengaluru-south", name: "Bengaluru South" },
  {
    id: "bengaluru-urban",
    name: "Bengaluru Urban",
    nameKn: "ಬೆಂಗಳೂರು ನಗರ",
  },
  { id: "bidar", name: "Bidar" },
  { id: "chamarajanagar", name: "Chamarajanagar" },
  { id: "chikkaballapur", name: "Chikkaballapur" },
  {
    id: "chikkamagaluru",
    name: "Chikkamagaluru",
    nameKn: "ಚಿಕ್ಕಮಗಳೂರು",
  },
  {
    id: "chitradurga",
    name: "Chitradurga",
    nameKn: "ಚಿತ್ರದುರ್ಗ",
  },
  {
    id: "dakshina-kannada",
    name: "Dakshina Kannada",
    nameKn: "ದಕ್ಷಿಣ ಕನ್ನಡ",
  },
  { id: "davanagere", name: "Davanagere" },
  { id: "dharwad", name: "Dharwad" },
  { id: "gadag", name: "Gadag" },
  { id: "hassan", name: "Hassan", nameKn: "ಹಾಸನ" },
  { id: "haveri", name: "Haveri" },
  {
    id: "kalaburagi",
    name: "Kalaburagi",
    nameKn: "ಕಲಬುರಗಿ",
  },
  { id: "kodagu", name: "Kodagu", nameKn: "ಕೊಡಗು" },
  { id: "kolar", name: "Kolar", nameKn: "ಕೋಲಾರ" },
  { id: "koppal", name: "Koppal" },
  { id: "mandya", name: "Mandya" },
  { id: "mysuru", name: "Mysuru", nameKn: "ಮೈಸೂರು" },
  { id: "raichur", name: "Raichur", nameKn: "ರಾಯಚೂರು" },
  {
    id: "shivamogga",
    name: "Shivamogga",
    nameKn: "ಶಿವಮೊಗ್ಗ",
  },
  { id: "tumakuru", name: "Tumakuru", nameKn: "ತುಮಕೂರು" },
  { id: "udupi", name: "Udupi", nameKn: "ಉಡುಪಿ" },
  { id: "uttara-kannada", name: "Uttara Kannada" },
  { id: "vijayanagara", name: "Vijayanagara" },
  { id: "vijayapura", name: "Vijayapura" },
  { id: "yadgiri", name: "Yadgiri" },
];

export const getKarnatakaDistrict = (id: string) =>
  karnatakaDistricts.find((district) => district.id === id);

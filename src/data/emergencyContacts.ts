// Emergency numbers and embassies: shown on /emergency and printed in the offline trip pack.

export interface EmbassyContact {
  country: string
  code: string // ISO country code, as saved in the visitor's profile
  flag: string
  address: string
  phone: string
  emergencyPhone: string
}

// Main emergency numbers, displayed prominently at the top of /emergency
export const emergencyNumbers = [
  { number: '1155', label: 'Tourist Police', note: 'English-speaking, 24/7', color: 'red' },
  { number: '191', label: 'Police', note: 'General emergencies', color: 'red' },
  { number: '1669', label: 'Ambulance', note: 'Medical emergencies', color: 'red' },
  { number: '199', label: 'Fire', note: 'Fire department', color: 'orange' },
  { number: '1178', label: 'Immigration', note: 'Visa & immigration', color: 'blue' },
  { number: '1193', label: 'Highway Police', note: 'Road accidents', color: 'blue' },
]

// Embassy directory: top 15 nationalities
export const embassyDirectory: EmbassyContact[] = [
  {
    country: 'USA',
    code: 'US',
    flag: '🇺🇸',
    address: '95 Wireless Road, Lumpini, Bangkok',
    phone: '02-205-4000',
    emergencyPhone: '02-205-4000',
  },
  {
    country: 'UK',
    code: 'GB',
    flag: '🇬🇧',
    address: 'AIA Sathorn Tower, Floor 12A, 11/1 South Sathorn Road, Bangkok',
    phone: '02-305-8333',
    emergencyPhone: '02-305-8333',
  },
  {
    country: 'Australia',
    code: 'AU',
    flag: '🇦🇺',
    address: '181 Wireless Road, Lumpini, Bangkok',
    phone: '02-344-6300',
    emergencyPhone: '02-344-6300',
  },
  {
    country: 'Canada',
    code: 'CA',
    flag: '🇨🇦',
    address: 'Abdulrahim Place, 990 Rama IV Rd, Silom',
    phone: '02-646-4300',
    emergencyPhone: '02-646-4300',
  },
  {
    country: 'Germany',
    code: 'DE',
    flag: '🇩🇪',
    address: '9 South Sathorn Road, Yanawa, Bangkok',
    phone: '02-287-9000',
    emergencyPhone: '02-287-9000',
  },
  {
    country: 'France',
    code: 'FR',
    flag: '🇫🇷',
    address: '35 Charoenkrung Road 36, Bangrak, Bangkok',
    phone: '02-657-5100',
    emergencyPhone: '02-657-5100',
  },
  {
    country: 'Netherlands',
    code: 'NL',
    flag: '🇳🇱',
    address: 'Central Park Offices, 22nd Floor, 92 Rama IV Road, Silom, Bangkok', // moved Aug 2026 (netherlandsworldwide.nl)
    phone: '02-309-5200',
    emergencyPhone: '02-309-5200',
  },
  {
    country: 'Japan',
    code: 'JP',
    flag: '🇯🇵',
    address: '177 Witthayu Road, Lumpini, Bangkok',
    phone: '02-207-8500',
    emergencyPhone: '02-207-8500',
  },
  {
    country: 'South Korea',
    code: 'KR',
    flag: '🇰🇷',
    address: '23 Thiam-Ruammit Road, Huai Khwang, Bangkok',
    phone: '02-481-6000', // main line per the Korean MOFA embassy page (02-247-7537 is the old number)
    emergencyPhone: '02-481-6000',
  },
  {
    country: 'China',
    code: 'CN',
    flag: '🇨🇳',
    address: '57 Ratchadaphisek Road, Din Daeng, Bangkok',
    phone: '02-245-7010', // Consular Assistance and Protection (th.china-embassy.gov.cn); 02-245-7032 is its fax
    emergencyPhone: '02-245-7010',
  },
  {
    country: 'India',
    code: 'IN',
    flag: '🇮🇳',
    address: '46 Soi Prasarnmit, Sukhumvit 23, Bangkok',
    phone: '02-258-0300',
    emergencyPhone: '02-258-0300',
  },
  {
    country: 'Sweden',
    code: 'SE',
    flag: '🇸🇪',
    address: '8th Floor, One Pacific Place, 140 Sukhumvit Rd (Soi 4-6)', // swedenabroad.se contact page
    phone: '02-263-7200',
    emergencyPhone: '02-263-7200',
  },
  {
    country: 'New Zealand',
    code: 'NZ',
    flag: '🇳🇿',
    address: 'M Thai Tower, 14th Floor, All Seasons Place',
    phone: '02-254-2530',
    emergencyPhone: '02-254-2530',
  },
  {
    country: 'Russia',
    code: 'RU',
    flag: '🇷🇺',
    address: '78 Sap Road, Bangrak, Bangkok',
    phone: '02-234-9824',
    emergencyPhone: '02-234-9824',
  },
  {
    country: 'Israel',
    code: 'IL',
    flag: '🇮🇱',
    address: '25th Floor, Ocean Tower 2, 75/6 Sukhumvit 19',
    phone: '02-204-9200',
    emergencyPhone: '02-204-9200',
  },
]

export type ProductCategoryFilter =
  | 'All'
  | '4-Channel DVR Combo Kit'
  | '4-Channel Guard+ Combo Kit'
  | '4-Channel HD Combo Set'
  | 'Standalone 4G Wireless Camera';

export interface CatalogProduct {
  id: string;
  sno: number;
  name: string;
  shortName: string;
  modelCode: string;
  category: Exclude<ProductCategoryFilter, 'All'>;
  categoryChip: string;
  merchant: string;
  price: number;
  priceFormatted: string;
  priceRangeNote?: string;
  cameraConfiguration: string;
  storageAndCable: string;
  keyFeatures: string[];
  rawFeatures: string;
  referenceUrl: string;
  image: string;
  unit: string;
}

export const PRODUCT_CATEGORY_CHIPS: Array<{
  id: ProductCategoryFilter;
  label: string;
}> = [
  { id: 'All', label: 'All' },
  { id: '4-Channel DVR Combo Kit', label: 'DVR Combo' },
  { id: '4-Channel Guard+ Combo Kit', label: 'Guard+ Kit' },
  { id: '4-Channel HD Combo Set', label: 'HD Combo' },
  { id: 'Standalone 4G Wireless Camera', label: '4G Camera' },
];

export const CP_PLUS_PRODUCTS: CatalogProduct[] = [
  {
    id: 'cp-4chdvr-3b-1d-35',
    sno: 1,
    name: 'CP Plus 2.4MP White & Black 3 Pcs Bullet, 1 Pc Dome Camera & 4 Channel DVR Kit with All Accessories (4CHDVR-3B-1D-35)',
    shortName: 'CP Plus 4CH DVR Kit (3B + 1D)',
    modelCode: '4CHDVR-3B-1D-35',
    category: '4-Channel DVR Combo Kit',
    categoryChip: 'DVR Combo',
    merchant: 'Moglix',
    price: 12679,
    priceFormatted: '₹12,679.00',
    cameraConfiguration: '3 Bullet + 1 Dome (2.4MP 1080p)',
    storageAndCable: 'Verify HDD inclusion; includes cables & SMPS',
    keyFeatures: [
      '1080p weatherproof cameras',
      'Night vision',
      '4-channel DVR with HDMI output',
      'SMPS power supply',
      'Mounting hardware',
      'BNC/DC connectors',
    ],
    rawFeatures:
      '1080p weatherproof cameras, night vision, 4-channel DVR with HDMI output, SMPS power supply, mounting hardware, BNC/DC connectors',
    referenceUrl:
      'https://www.moglix.com/brands/cp-plus/security/cctv-cameras-and-accessories/116142500',
    image: '/images/cpplus_3b1d_kit.jpg',
    unit: 'Kit',
  },
  {
    id: 'cp-guard-plus-3d-1b',
    sno: 2,
    name: 'CP PLUS H.265, 2.4 MP Guard+ Colorful View in Dark 4 Camera Combo Kit (4Ch DVR, 3 Dome, 1 Bullet, 1TB HDD, 90Mtr Cable, Audio)',
    shortName: 'CP PLUS Guard+ Kit (3D + 1B)',
    modelCode: 'Guard+ H.265 (3D+1B)',
    category: '4-Channel Guard+ Combo Kit',
    categoryChip: 'Guard+ Kit',
    merchant: 'Amazon India',
    price: 14829,
    priceFormatted: '₹14,829.00',
    cameraConfiguration: '3 Dome + 1 Bullet (2.4MP Guard+)',
    storageAndCable: '1TB HDD + 90m Cable Included',
    keyFeatures: [
      'Guard+ colorful low-light vision',
      'H.265 video compression',
      'Built-in audio support',
      '1TB hard disk',
      '90m wire roll',
      'Power supply & connectors',
    ],
    rawFeatures:
      'Guard+ colorful low-light vision, H.265 video compression, built-in audio support, 1TB hard disk, 90m wire roll, power supply & connectors',
    referenceUrl:
      'https://www.amazon.in/CP-Plus-Colorful-Connectors-Security/dp/B07Z86CFGM',
    image: '/images/cpplus_guard_3d1b.jpg',
    unit: 'Kit',
  },
  {
    id: 'cp-guard-plus-2d-2b',
    sno: 3,
    name: 'CP Plus H.265, 2.4 MP Guard+ Colorful View in Dark 4 Camera Combo Kit (4Ch DVR, 2 Dome, 2 Bullet, 1TB HDD, 90Mtr Cable, Audio)',
    shortName: 'CP Plus Guard+ Kit (2D + 2B)',
    modelCode: 'Guard+ H.265 (2D+2B)',
    category: '4-Channel Guard+ Combo Kit',
    categoryChip: 'Guard+ Kit',
    merchant: 'Amazon India',
    price: 19099,
    priceFormatted: '₹19,099.00',
    cameraConfiguration: '2 Dome + 2 Bullet (2.4MP Guard+)',
    storageAndCable: '1TB HDD + 90m Cable Included',
    keyFeatures: [
      'Balanced indoor/outdoor coverage (2 dome + 2 bullet)',
      'Guard+ full-color night view',
      'Built-in audio mic',
      'Smart motion detection',
      'H.265 compression',
      '1TB HDD & 90m cable',
    ],
    rawFeatures:
      'Balanced indoor/outdoor coverage (2 dome + 2 bullet), Guard+ full-color night view, built-in audio mic, smart motion detection, H.265, 1TB HDD, 90m cable',
    referenceUrl:
      'https://www.amazon.in/CP-Plus-Colorful-Connectors-Security/dp/B07Z85XR1F',
    image: '/images/cpplus_guard_2d2b.jpg',
    unit: 'Kit',
  },
  {
    id: 'cp-4ch-hd-usewell-combo',
    sno: 4,
    name: 'CP Plus 4 Channel HD DVR 1080p 1Pcs, Outdoor Wired Camera 2.4 MP 2Pcs, Indoor Camera 2.4 MP 2Pcs, 1 TB Hard Disk with USEWELL BNC/DC Full Combo Set',
    shortName: 'CP Plus HD Combo Set (2+2)',
    modelCode: 'HD DVR + USEWELL Set',
    category: '4-Channel HD Combo Set',
    categoryChip: 'HD Combo',
    merchant: 'Amazon India',
    price: 13227,
    priceFormatted: '₹13,227.00',
    cameraConfiguration: '2 Outdoor Bullet + 2 Indoor Dome (2.4MP)',
    storageAndCable: '1TB HDD + USEWELL BNC/DC Combo',
    keyFeatures: [
      '4-channel 1080p HD DVR',
      '2 outdoor & 2 indoor 2.4MP wired cameras',
      '1TB hard disk drive',
      'USEWELL BNC/DC connectors and power supply',
    ],
    rawFeatures:
      '4-channel 1080p HD DVR, 2 outdoor & 2 indoor 2.4MP wired cameras, 1TB hard disk drive, USEWELL BNC/DC connectors and power supply',
    referenceUrl:
      'https://www.amazon.in/Channal-Outdoor-Camera-Indoor-USEWELL/dp/B09HXTYW9H',
    image: '/images/cpplus_hd_combo.jpg',
    unit: 'Set',
  },
  {
    id: 'cp-ez-m32t-4g',
    sno: 5,
    name: 'CP PLUS EZ-M32T 3MP 4G SIM-Based Wireless Outdoor Camera',
    shortName: 'CP PLUS EZ-M32T 3MP 4G',
    modelCode: 'EZ-M32T',
    category: 'Standalone 4G Wireless Camera',
    categoryChip: '4G Camera',
    merchant: 'Green Apple Compunet / Amazon India',
    price: 2289,
    priceFormatted: '₹2,289.00',
    priceRangeNote: '₹2,289–₹2,899',
    cameraConfiguration: '1 Standalone Outdoor PT/Bullet (3MP)',
    storageAndCable: 'Wireless (4G SIM; microSD / Cloud Storage)',
    keyFeatures: [
      '3MP resolution',
      '4G SIM connectivity (no Wi-Fi or DVR required)',
      'Up to 30m night vision',
      'Two-way audio talk',
      'Motion detection',
      'microSD & cloud support (₹2,289–₹2,899)',
    ],
    rawFeatures:
      '3MP resolution, 4G SIM connectivity (no Wi-Fi or DVR required), up to 30m night vision, two-way audio talk, motion detection, microSD & cloud support (₹2,289–₹2,899)',
    referenceUrl:
      'https://www.amazon.in/CP-PLUS-Outdoor-Detection-EZ-M32T/dp/B0FK5G8GLG',
    image: '/images/cpplus_4g_camera.jpg',
    unit: 'Pcs',
  },
];

export function formatShortINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

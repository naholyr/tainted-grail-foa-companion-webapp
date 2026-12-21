import { JOURNAL_DATA } from './journalData.js';
import { JOURNAL_DATA_LK } from './journalDataLk.js';
import { JOURNAL_DATA_AOL } from './journalDataAol.js';
import { JOURNAL_DATA_RD } from './journalDataRd.js';
import type { CampaignId, JournalData } from '../types/journal';

export interface CampaignConfig {
  id: CampaignId;
  name: string;
  shortName: string;
  headerTitle: string;
  pageTitleShort: string;
  urlPrefix: string;
  storageKey: string;
  exportFilenamePrefix: string;
  audioBasePath: string;
  locationRangeLabel: string;
  secretRangeLabel: string;
  locationPlaceholders: string;
  secretPlaceholders: string;
  wideBannerLocationIds: string[];
  data: JournalData;
}

export const CAMPAIGNS: Record<CampaignId, CampaignConfig> = {
  avalon: {
    id: 'avalon',
    name: 'La Chute d’Avalon',
    shortName: 'Chute d’Avalon',
    headerTitle: "Tainted Grail - Chute d'Avalon - Compagnon",
    pageTitleShort: "Tainted Grail - Chute d'Avalon",
    urlPrefix: '',
    storageKey: 'tainted-grail-companion-v1',
    exportFilenamePrefix: 'tainted-grail-avalon-sauvegarde',
    audioBasePath: 'journal-assets/audio',
    locationRangeLabel: '101–199',
    secretRangeLabel: '1–801',
    locationPlaceholders: '101, 153, 199',
    secretPlaceholders: '507, 696',
    wideBannerLocationIds: ['199'],
    data: JOURNAL_DATA,
  },
  lk: {
    id: 'lk',
    name: 'Le Dernier Chevalier',
    shortName: 'Dernier Chevalier',
    headerTitle: 'Tainted Grail - Le Dernier Chevalier - Compagnon',
    pageTitleShort: 'Tainted Grail - Le Dernier Chevalier',
    urlPrefix: '/lk',
    storageKey: 'tainted-grail-companion-lk-v1',
    exportFilenamePrefix: 'tainted-grail-dernier-chevalier-sauvegarde',
    audioBasePath: 'journal-assets/lk/audio',
    locationRangeLabel: '201–296',
    secretRangeLabel: '1–901',
    locationPlaceholders: '201, 253, 296',
    secretPlaceholders: '31, 671',
    wideBannerLocationIds: [],
    data: JOURNAL_DATA_LK,
  },
  aol: {
    id: 'aol',
    name: 'L’Âge des Légendes',
    shortName: 'Âge des Légendes',
    headerTitle: 'Tainted Grail - L’Âge des Légendes - Compagnon',
    pageTitleShort: 'Tainted Grail - L’Âge des Légendes',
    urlPrefix: '/aol',
    storageKey: 'tainted-grail-companion-aol-v1',
    exportFilenamePrefix: 'tainted-grail-age-des-legendes-sauvegarde',
    audioBasePath: 'journal-assets/aol/audio',
    locationRangeLabel: '301–398',
    secretRangeLabel: '1–901',
    locationPlaceholders: '301, 354, 398',
    secretPlaceholders: '10, 625',
    wideBannerLocationIds: [],
    data: JOURNAL_DATA_AOL,
  },
  rd: {
    id: 'rd',
    name: 'La Mort Rouge',
    shortName: 'Mort Rouge',
    headerTitle: 'Tainted Grail - La Mort Rouge - Compagnon',
    pageTitleShort: 'Tainted Grail - La Mort Rouge',
    urlPrefix: '/rd',
    storageKey: 'tainted-grail-companion-rd-v1',
    exportFilenamePrefix: 'tainted-grail-mort-rouge-sauvegarde',
    audioBasePath: 'journal-assets/rd/audio',
    locationRangeLabel: '401–495',
    secretRangeLabel: '4–901',
    locationPlaceholders: '401, 434, 490',
    secretPlaceholders: '117, 513',
    wideBannerLocationIds: [],
    data: JOURNAL_DATA_RD,
  },
};

export const CAMPAIGN_LIST: CampaignConfig[] = [
  CAMPAIGNS.avalon,
  CAMPAIGNS.lk,
  CAMPAIGNS.aol,
  CAMPAIGNS.rd,
];

export function isValidCampaignId(value: unknown): value is CampaignId {
  return value === 'avalon' || value === 'lk' || value === 'aol' || value === 'rd';
}

export function getCampaignConfig(id: CampaignId): CampaignConfig {
  return CAMPAIGNS[id] || CAMPAIGNS.avalon;
}

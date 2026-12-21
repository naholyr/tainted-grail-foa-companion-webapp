export type CampaignId = 'avalon' | 'lk' | 'aol' | 'rd';

export type IconDef =
  | {
      kind: 'img';
      src: string;
      label: string;
    }
  | {
      kind: 'svg';
      viewBox: string;
      paths: Array<{ d: string }>;
      label: string;
    };

export type TextRun =
  | {
      t: 'text';
      v: string;
      bold?: boolean;
      italic?: boolean;
    }
  | {
      t: 'icon';
      id: string;
      label: string;
    };

export interface DialBlock {
  type: 'dial';
  src: string;
  alt: string;
}

export interface EncounterBlock {
  type: 'encounter';
  src: string;
}

export interface TableRow {
  label: string;
  cells: Array<string | TextRun[]>;
}

export interface TableBlock {
  type: 'table';
  title: string;
  rowHeaderLabel?: string;
  interactive?: boolean;
  headers: string[];
  rows: TableRow[];
  footerRow?: {
    label: string;
    text: string;
  };
}

export interface ChoiceSubitem {
  runs: TextRun[];
  dial?: DialBlock;
}

export interface ChoiceItem {
  runs: TextRun[];
  subitems?: ChoiceSubitem[];
  dial?: DialBlock;
}

export type JournalBlock =
  | {
      type: 'paragraph';
      runs: TextRun[];
    }
  | {
      type: 'choices';
      items: ChoiceItem[];
    }
  | {
      type: 'subheading';
      text: string;
    }
  | DialBlock
  | EncounterBlock
  | TableBlock;

export interface LocationSection {
  id: string;
  blocks: JournalBlock[];
}

export interface SpecialBox {
  type: 'RÊVE' | 'CAUCHEMAR' | 'RÊVE_ET_CAUCHEMAR' | 'MENHIR' | 'DANSE_MACABRE';
  blocks: JournalBlock[];
}

export interface JournalLocation {
  id: string;
  name: string;
  pageStart: number;
  pageEnd: number;
  bannerSrc: string;
  intro: JournalBlock[];
  sections: Record<string, LocationSection>;
  specialBoxes: SpecialBox[];
}

export interface JournalSecret {
  id: string;
  page: number;
  blocks: JournalBlock[];
}

export interface StatusDefinition {
  name: string;
  parts: number;
}

export interface JournalData {
  icons: Record<string, IconDef>;
  statuses: StatusDefinition[];
  locations: Record<string, JournalLocation>;
  secrets: Record<string, JournalSecret>;
}

export type NavTarget =
  | { kind: 'location'; locationId: string; sectionId: string | null }
  | { kind: 'secret'; secretId: string };

export interface PlayerNote {
  id: string;
  title: string;
  body: string;
  locationId: string | null;
  updatedAt: number;
}

export interface CompanionSaveState {
  version?: number;
  campaignId?: CampaignId;
  current: NavTarget | null;
  history: NavTarget[];
  checkedStatuses: Record<string, number[]>;
  customStatuses: StatusDefinition[];
  notes: PlayerNote[];
  discoveredLocations: string[];
  narrationAutoPlay: boolean;
  narrationSpeed: number;
}

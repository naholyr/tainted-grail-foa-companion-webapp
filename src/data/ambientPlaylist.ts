export interface AmbientTrack {
  id: string;
  title: string;
  artist: string;
}

export interface AmbientPreset {
  id: string;
  label: string;
  subtitle: string;
  tracks: AmbientTrack[];
  legacySourceIds?: string[];
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  { id: 'tvvu12rRLIM', title: 'Valiant Defeat', artist: 'Tainted Grail Conquest OST' },
  { id: '-8swcbM1WRU', title: 'Blodfest', artist: 'Tainted Grail Conquest OST' },
  { id: 'AG9qswTlm7Q', title: 'Reida', artist: 'Tainted Grail Conquest OST' },
  { id: 'cbP_uNDJdZo', title: 'Eye of the Storm', artist: 'Tainted Grail Conquest OST' },
  { id: '7wwKuFESols', title: 'Temple of Odin', artist: 'Danheim' },
  { id: 'MWKi7mVMbfQ', title: 'Hefna', artist: 'Danheim' },
  { id: 'Le6-gZNCvNE', title: 'Blodfest', artist: 'Danheim & Heldom' },
  { id: 'C3T5AC2mdYM', title: 'Valravn', artist: 'Danheim' },
  { id: 'Qj1RS9vHcsw', title: 'Berserkir', artist: 'Danheim' },
  { id: 'kaFDHmvLr_g', title: 'Nóatún', artist: 'Danheim' },
  { id: 'M13jJqBG6SE', title: 'Blotjarl', artist: 'Danheim' },
  { id: 'V6me8wZ0whg', title: 'Reign of the Dark', artist: 'Adrian von Ziegler' },
  { id: '9SbT71beG0Q', title: 'Mists of Avalon', artist: 'Adrian von Ziegler' },
  { id: 'k70NxLgoRdo', title: 'Dark Overture', artist: 'Adrian von Ziegler' },
  { id: 'HliBHzbkx1E', title: "Midnight's Tale", artist: 'Adrian von Ziegler' },
  { id: '_iF7lkXKHlA', title: 'Goëtia — Dark Magic', artist: 'Peter Gundry' },
  { id: '4q3RNOLmdVE', title: "The Necromancer's Chamber", artist: 'Michael Ghelfi Studios' },
  { id: 'hI9hfh6q9I4', title: 'Hearts of Stone', artist: 'Marcin Przybyłowicz' },
  { id: 'kKGmZN06lBI', title: "Gaunter O'Dimm Theme", artist: 'The Witcher 3 OST' },
  { id: 'UfY2AVQRbZM', title: "Gilead — Vatt'ghern", artist: 'The Witcher OST' },
  { id: 'LDKjvYs39rk', title: 'Morgott, the Omen King', artist: 'Tsukasa Saitoh' },
  { id: '56cnOkQFRwo', title: 'The Politics & The Life', artist: 'Daniel Pemberton' },
  { id: 'IifQbu_MkvE', title: 'Map 2', artist: 'King Arthur RPG OST' },
  { id: 'EwrC4yflRuA', title: 'Map 4', artist: 'King Arthur RPG OST' },
  { id: 'muRr8WqrU48', title: 'Gnaal (Bowed Lyre)', artist: 'ELDRIM' },
  { id: 'dHRVsGum014', title: 'Runddans', artist: 'Bjarla' },
  { id: '-MuKK9lZdWA', title: 'I Vargmanens Tid', artist: 'Ulf Söderberg' },
  { id: 'zLxzZxkW8ek', title: 'Dol Guldur', artist: 'Derek & Brandon Fiechter' },
  { id: '3g59-3qpbnw', title: 'Land of the Gods', artist: 'Slavic Affairs' },
  { id: '9dreCAMnfWY', title: 'Ingame 5', artist: 'Disciples 2 OST' },
  { id: '8jgIJgBFocY', title: 'Ingame 3', artist: 'Disciples 2 OST' },
  { id: 'BIW7B4VOB5c', title: 'Ingame 7', artist: 'Disciples 2 OST' },
  { id: 'KFzhL48Lt1E', title: 'Elf Track 1', artist: 'Disciples 2 OST' },
  { id: 'A66pQIkpEOs', title: 'Battle 3', artist: 'Disciples 2 OST' },
  { id: 'bot2iXEMN7M', title: 'Battle 1', artist: 'Disciples 2 OST' },
  { id: 'N_NdE1RexEI', title: 'Empire Ambience 2', artist: 'Disciples 3 OST' },
  { id: '0DxVg3l5LzE', title: 'Empire Ambience 4', artist: 'Disciples 3 OST' },
  { id: '1eF2gOBC848', title: 'Distant Horizons', artist: 'Jeremy Soule' },
];

export const FALL_OF_AVALON_TRACKS: AmbientTrack[] = [
  {
    "id": "X4FHrVMVFqg",
    "title": "The Vacant Throne",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "JXEdulm_vyc",
    "title": "Bonebreakers",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "6_SexcSqU9A",
    "title": "Menhir Rites",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "4-oL6SF6qfg",
    "title": "Skull Drum Ritual",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "kPaiDE7bbJQ",
    "title": "Submission",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "KNGk6TFEANY",
    "title": "All-Mother's Theme (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "YQNxsrTbBhc",
    "title": "The Last March",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "UkEV3mt17H4",
    "title": "Heavy Is The Crown (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "mRtO2L2AGSU",
    "title": "Hollow Victories (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "PKSuHAOrO2I",
    "title": "Left Behind (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "ybmjjilHLSY",
    "title": "Wyrdness",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "33Cn4RGOBpw",
    "title": "No One Walks That Way Twice (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "53aI0jpm7VA",
    "title": "War Chant",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "xrxVcAB7JeQ",
    "title": "What We Lost",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "PM_3Ibh6I0I",
    "title": "Moon Over The Horned Castle",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "EotPE9CZyhM",
    "title": "Sir Lancelot's Tomb (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  }
];

export const SANCTUARY_OF_SARRAS_TRACKS: AmbientTrack[] = [
  {
    "id": "xHskpt8mE_M",
    "title": "Desolation",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "aRFdfy3iLu8",
    "title": "Only Carcass Remains",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "eL9py5AuPtM",
    "title": "The Surface",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "FCdQ3BAa6kI",
    "title": "Tales We Drowned",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "jjjmU0mezMg",
    "title": "Sky of Roots",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "NONg6FjjSR4",
    "title": "Island In-Between",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "xwYRUyuS9jY",
    "title": "The Bilged Souls’ Requiem",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "ZOuCPM9j_Yc",
    "title": "Lies Within Lies Within...",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "y09k9RaPdyU",
    "title": "Condemned",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "Q4VroAGIKHg",
    "title": "Melody of the Deep",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "7HZcdlaXNTc",
    "title": "Roots",
    "artist": "Andrzej Janicki"
  }
];

export const AVALON_MIX_TRACKS: AmbientTrack[] = [
  {
    "id": "X4FHrVMVFqg",
    "title": "The Vacant Throne",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "JXEdulm_vyc",
    "title": "Bonebreakers",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "6_SexcSqU9A",
    "title": "Menhir Rites",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "4-oL6SF6qfg",
    "title": "Skull Drum Ritual",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "kPaiDE7bbJQ",
    "title": "Submission",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "KNGk6TFEANY",
    "title": "All-Mother's Theme (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "YQNxsrTbBhc",
    "title": "The Last March",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "UkEV3mt17H4",
    "title": "Heavy Is The Crown (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "mRtO2L2AGSU",
    "title": "Hollow Victories (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "PKSuHAOrO2I",
    "title": "Left Behind (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "ybmjjilHLSY",
    "title": "Wyrdness",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "33Cn4RGOBpw",
    "title": "No One Walks That Way Twice (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "53aI0jpm7VA",
    "title": "War Chant",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "xrxVcAB7JeQ",
    "title": "What We Lost",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "PM_3Ibh6I0I",
    "title": "Moon Over The Horned Castle",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "EotPE9CZyhM",
    "title": "Sir Lancelot's Tomb (feat. Death Verified)",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "1jIQQANQHEY",
    "title": "Main Menu Soundtrack",
    "artist": "xGarbett"
  },
  {
    "id": "WrOegzy_KZY",
    "title": "Black Cauldron",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "hfkEmI0cpLg",
    "title": "Conquest Techno",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "gD7aPL2xJ9E",
    "title": "Corrupted Temple",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "tfc11gEZnQQ",
    "title": "Sarras Archive",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "0YwiKPAauhU",
    "title": "Sarras Organs",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "azBnE6Kj3ug",
    "title": "Conquest Dark Choirs",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "dbijyU0wr0s",
    "title": "Ymir Boss",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "twdb5y8W4Zg",
    "title": "Dragonet Drums",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "Qe1EMiBF5rw",
    "title": "Sarras Nimue",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "DAEbDPRdQag",
    "title": "Gawain",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "CLlg2Wyh5_o",
    "title": "Red Priest",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "IsuefA6Hse0",
    "title": "Exploration",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "MxzXru9agFE",
    "title": "Sad Theme",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "sKdPDD_7ZLo",
    "title": "Conquest Cuanacht",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "FSr6NgGRtas",
    "title": "Charred Conclave",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "EPsfr6r_bKg",
    "title": "Sarras Afterimage",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "dSPcmoHuSOA",
    "title": "Sagremor Exterior",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "5BKNhgPpBf0",
    "title": "Danheim Reida",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "Tl2a4-V3wjc",
    "title": "Sagremon Claire",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "sylN4Xq_6XQ",
    "title": "Eye Of Storm",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "r-m24QgAiM0",
    "title": "Archspire",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "4Xy87eWGK-c",
    "title": "Prologue Wyrdness",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "kiaC1hRntds",
    "title": "Jail",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "N2pf9uBiAUY",
    "title": "King's Threat",
    "artist": "GLACIAL GAMING"
  },
  {
    "id": "nugiDjvyf-4",
    "title": "The Witcher 3: Wild Hunt OST - Ard Skellige General Combat",
    "artist": "King of Nekkers"
  },
  {
    "id": "odtFT8JL4Yw",
    "title": "Ymir",
    "artist": "Danheim"
  },
  {
    "id": "Ni3CazygOh4",
    "title": "Disposal Unit (Imperium Mix)",
    "artist": "Jesper Kyd"
  },
  {
    "id": "1W_wX3i6anY",
    "title": "Framganga",
    "artist": "Danheim"
  },
  {
    "id": "h5CwbYfkV64",
    "title": "Firelink Shrine",
    "artist": "Yuki Kitamura"
  },
  {
    "id": "WQO5e0zVMfg",
    "title": "Corrupted Temple",
    "artist": "Andrzej Janicki"
  },
  {
    "id": "B4zcJwpc_9c",
    "title": "Hunter's Dream",
    "artist": "SIE Sound Team"
  },
  {
    "id": "BjLcRTkyw5k",
    "title": "Einherjar",
    "artist": "Danheim"
  },
  {
    "id": "JH4BiUCFYq0",
    "title": "Vikingur",
    "artist": "Munknörr"
  },
  {
    "id": "S-JHwF_MKX8",
    "title": "Hail to Caranthir | The Witcher 3: Wild Hunt Soundtrack (Unreleased)",
    "artist": "Journey to Atlantis"
  },
  {
    "id": "9uf5XjxTDis",
    "title": "\"Crimson\" - Super Metroid: Red Brinstar (Remix)",
    "artist": "nokbient"
  },
  {
    "id": "u28LoHi47LA",
    "title": "Heimferd",
    "artist": "Danheim"
  },
  {
    "id": "Te-u9Be3lVw",
    "title": "Uppsala",
    "artist": "Munknörr"
  },
  {
    "id": "Rv2Rv6K-8Bc",
    "title": "Valkyrjur",
    "artist": "Bjorth"
  }
];

export const CONQUEST_TRACKS: AmbientTrack[] = [
  {
    id: '_QGSf01SjZk',
    title: 'Tainted Grail: Conquest — Soundtrack (Album complet)',
    artist: 'Awaken Realms',
  },
];

export const DARK_SOULS_3_TRACKS: AmbientTrack[] = [
  {
    "id": "uqseWaBtd8o",
    "title": "Premonition",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "H1nuguFvvuQ",
    "title": "DARK SOULS III",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "Kpk6T8Niu1o",
    "title": "Prologue",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "Cnhf41Um4YY",
    "title": "Firelink Shrine",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "9MYdofbTOVQ",
    "title": "Iudex Gundyr",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "ZKVJ3xEwAAE",
    "title": "Vordt of the Boreal Valley",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "NS-28ji-fzY",
    "title": "Curse rotted Greatwood",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "jk_tbR7aqu8",
    "title": "Crystal Sages",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "A9GfGEWwXfA",
    "title": "Deacons of the Deep",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "A4Bi4GdmykY",
    "title": "High Lord Wolnir",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "ARD2KMEgHY8",
    "title": "Pontiff Sulyvahn",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "7j_ei-QPYNc",
    "title": "Dancer of the Boreal Valley",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "UzXmM_wVkw4",
    "title": "Dragonslayer Armour",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "CGTqX3Zmoro",
    "title": "Old Demon King",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "dE-q63c83jE",
    "title": "Oceiros, the Consumed King",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "14kXOCZ92Jw",
    "title": "Ancient Wyvern",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "7AP0xzlioGk",
    "title": "Nameless King",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "BE3_a_aLY2M",
    "title": "Abyss Watchers",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "6OV3DsbCvGg",
    "title": "Yhorm the Giant",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "tBfzA-yOu9k",
    "title": "Aldritch, Devourer of Gods",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "i9OTkRgeTY4",
    "title": "Lorian, Elder Prince - Lothric, Younger Prince",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "EnrxaP6B00Y",
    "title": "Soul of Cinder",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "XP1Z203SXsQ",
    "title": "Secret Betrayal",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "eWq5NCRPQZI",
    "title": "Sister Friede - Father Ariandel and Friede - Blackflame Friede",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "IknHCx1iqj0",
    "title": "Champion's Graventender - Graventender Greatwolf",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "HBWndtOCaqs",
    "title": "Demon from Below - Demon in Pain - Demon Prince",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "Ojkt1PqSv90",
    "title": "Spear of the Church",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "4koUEYAlQeI",
    "title": "Darkeater Midir",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "sm5xIlPXssY",
    "title": "Slave Knight Gael",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "J7n0NQoBCVk",
    "title": "Epilogue",
    "artist": "Dark Souls III OST"
  },
  {
    "id": "jPfyvxWQh-w",
    "title": "E3 2015 Debut Trailer",
    "artist": "Dark Souls III OST"
  }
];

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: 'curated',
    label: 'Sélection Tainted Grail',
    subtitle: '38 pistes choisies · défaut',
    tracks: AMBIENT_TRACKS,
  },
  {
    id: 'fall-of-avalon',
    label: 'Tainted Grail : Fall of Avalon (OST)',
    subtitle: '16 pistes · Andrzej Janicki',
    tracks: FALL_OF_AVALON_TRACKS,
    legacySourceIds: ['OLAK5uy_k4OGIaMPoip-JdMUhxJhsUwtjS5ToWsUA', 'OLAK5uy_k4DFgJn_nRLJzn4JcNSOyNqLdkT2czxcw'],
  },
  {
    id: 'sanctuary-of-sarras',
    label: 'Tainted Grail : Sanctuary of Sarras (OST)',
    subtitle: '11 pistes · Andrzej Janicki (extension)',
    tracks: SANCTUARY_OF_SARRAS_TRACKS,
    legacySourceIds: ['OLAK5uy_mxdI-pKdpQBVHwS1B5cvr6Z5abURCW6bI'],
  },
  {
    id: 'avalon-mix',
    label: 'Tainted Grail : Avalon & Nordique',
    subtitle: '55 pistes · OST & ambiance sombre',
    tracks: AVALON_MIX_TRACKS,
    legacySourceIds: ['PLRjTW_st7kozGWLWH4mSmtKR_9sxRuRER'],
  },
  {
    id: 'conquest',
    label: 'Tainted Grail : Conquest (OST)',
    subtitle: 'Album complet · Awaken Realms',
    tracks: CONQUEST_TRACKS,
    legacySourceIds: ['_QGSf01SjZk'],
  },
  {
    id: 'dark-souls-3',
    label: 'Dark Souls III (OST)',
    subtitle: '31 pistes · Yuka Kitamura & Motoi Sakuraba',
    tracks: DARK_SOULS_3_TRACKS,
    legacySourceIds: ['PLn9UBcuEYE2KnTN1h6v7xDjDtwf91t2Pv'],
  },
];

// Liens réels entre les fiches de pédicurie (oral UEM 2-3) et les cours de la fac.
// Uniquement quand le même contenu sert aux deux examens : réviser l'un fait avancer l'autre.

export interface PediLink {
  ueId: string;
  ueCode: string;
  sheetId: string;
  label: string;
  why: string;
}

const DERMATO = { ueId: 'uecp-27', ueCode: 'UECP 27' };
const PHARMA = { ueId: 'uec-4', ueCode: 'UEC 4' };
const NEURO = { ueId: 'uecp-15', ueCode: 'UECP 15' };

export const PEDI_LINKS: Record<string, PediLink[]> = {
  onychomycoses: [
    { ...DERMATO, sheetId: 'dermato-dermatophytes', label: 'Dermatophytes', why: 'Onychomycose à dermatophytes : début distal/latéral, prélèvement d’ongle' },
    { ...DERMATO, sheetId: 'dermato-candida', label: 'Candidoses', why: 'Onyxis à Candida : périonyxis d’abord (≠ dermatophyte)' },
    { ...DERMATO, sheetId: 'dermato-annales-hors-moodle', label: 'Annales dermato', why: 'Pathologie unguéale et onychomycoses tombent aux annales 2024-2026' },
  ],
  mycoses: [
    { ...DERMATO, sheetId: 'dermato-dermatophytes', label: 'Dermatophytes', why: 'Intertrigo inter-orteils (3e-4e espace), pied d’athlète' },
    { ...DERMATO, sheetId: 'dermato-candida', label: 'Candidoses', why: 'Comparaison dermatophyte / Candida' },
  ],
  antifongiques: [
    { ...DERMATO, sheetId: 'dermato-dermatophytes', label: 'Dermatophytes', why: 'Le traitement des dermatophytoses et onychomycoses' },
    { ...PHARMA, sheetId: 'uec4-galenique', label: 'Formes galéniques', why: 'Topique antifongique : action locale, absorption ↑ sous occlusion' },
    { ...PHARMA, sheetId: 'uec4-dev-prescription', label: 'Règles de prescription', why: 'Le pédicure peut prescrire les antifongiques à usage externe' },
  ],
  antiseptiques: [
    { ...PHARMA, sheetId: 'uec4-dev-prescription', label: 'Règles de prescription', why: 'Droit de prescription du pédicure : antiseptiques à usage externe' },
  ],
  ains: [
    { ...PHARMA, sheetId: 'uec4-galenique', label: 'Formes galéniques', why: 'AINS en gel : voie locale mais passage systémique possible' },
  ],
  eczema: [
    { ...DERMATO, sheetId: 'dermato-psoriasis-da', label: 'Psoriasis & dermatite atopique', why: 'Même pathologie, même cours' },
  ],
  psoriasis: [
    { ...DERMATO, sheetId: 'dermato-psoriasis-da', label: 'Psoriasis & dermatite atopique', why: 'Formes cliniques, ongle psoriasique (dé à coudre, onycholyse)' },
  ],
  onychodys: [
    { ...DERMATO, sheetId: 'dermato-psoriasis-da', label: 'Psoriasis', why: 'Ongle psoriasique : dé à coudre, onycholyse, hémorragies' },
    { ...DERMATO, sheetId: 'dermato-annales-hors-moodle', label: 'Annales dermato', why: 'Pathologie unguéale : croissance de l’ongle, leuconychie…' },
  ],
  dyschromies: [
    { ...DERMATO, sheetId: 'dermato-annales-hors-moodle', label: 'Annales dermato', why: 'Leuconychie microtraumatique, mélanonychie isolée → éliminer un mélanome' },
  ],
  smp: [
    { ...DERMATO, sheetId: 'dermato-annales-hors-moodle', label: 'Annales dermato', why: 'Le syndrome mains-pieds tombe aux annales' },
  ],
  tumeurs: [
    { ...DERMATO, sheetId: 'dermato-annales-hors-moodle', label: 'Annales dermato', why: 'Mélanome : facteurs de risque, mélanonychie' },
    { ...DERMATO, sheetId: 'dermato-semiologie', label: 'Lésions élémentaires', why: 'Décrire une lésion : macule, papule, nodule…' },
  ],
  mpp: [
    { ...NEURO, sheetId: 'neuro-neuropathies-myasthenie', label: 'Neuropathies', why: 'Polyneuropathie diabétique : la cause du mal perforant' },
  ],
  onychogryphose: [
    { ...DERMATO, sheetId: 'dermato-dermatophytes', label: 'Dermatophytes', why: 'Diagnostic différentiel : l’onychomycose (prélèvement)' },
  ],
};

/** Sens inverse : pour un cours de fac, les fiches de pédi qui en parlent. */
export function pediFichesForSheet(ueId: string, sheetId: string): string[] {
  return Object.entries(PEDI_LINKS)
    .filter(([, links]) => links.some((l) => l.ueId === ueId && l.sheetId === sheetId))
    .map(([id]) => id);
}

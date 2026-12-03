import { UEData } from '../types/revision';

const ORDER = [
  'uem-2-3',
  'uem-1-3',
  'uec-4',
  'uecp-10',
  'uec-24',
  'uec-9',
  'uec-10',
  'uec-13',
  'uecp-15',
  'uecp-31',
  'uecp-27',
];

const modules = import.meta.glob<{ default: UEData }>('./ue/*.json', { eager: true });

export const ALL_UES: UEData[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => {
    const ia = ORDER.indexOf(a.id);
    const ib = ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

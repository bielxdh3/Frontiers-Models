// The twenty tool icons, drawn in the same style as the other icons.

import type { ToolId } from '../sandbox/tools/types';

const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const TOOL_ICONS: Record<ToolId, string> = {
  hand: svg('<path d="M8 11.5V6.6a1.4 1.4 0 0 1 2.8 0v4.2"/><path d="M10.8 10.8V5.1a1.4 1.4 0 0 1 2.8 0v5.7"/><path d="M13.6 10.8V6.2a1.4 1.4 0 0 1 2.8 0v5.6"/><path d="M16.4 11.8V8.9a1.4 1.4 0 0 1 2.8 0v5.4a6.2 6.2 0 0 1-6.2 6.2h-.3a6 6 0 0 1-4.9-2.6L4.4 13a1.4 1.4 0 0 1 2.2-1.7L8 12.8"/>'),
  launch: svg('<circle cx="15.5" cy="8.5" r="4.5"/><path d="m4 20 5.8-5.8"/><path d="m4 15 3.2-3.2"/><path d="m9 20 3.2-3.2"/>'),
  pull: svg('<path d="M6 3.5V11a6 6 0 0 0 12 0V3.5h-3.6V11a2.4 2.4 0 0 1-4.8 0V3.5Z"/><path d="M6 7.3h3.6M14.4 7.3H18M8.5 20l-1 1.2M12 20.5v1.3M15.5 20l1 1.2"/>'),
  spin: svg('<circle cx="12" cy="12" r="3.2"/><path d="M19.6 12a7.6 7.6 0 0 1-13.2 5.2"/><path d="M4.4 12a7.6 7.6 0 0 1 13.2-5.2"/><path d="M17.9 3.6v3.5h-3.5"/><path d="M6.1 20.4v-3.5h3.5"/>'),
  bodies: svg('<circle cx="10" cy="14" r="6.5"/><path d="M4 11.8c3.6 1.8 8.4 1.8 12 0"/><path d="M18.5 3v7M15 6.5h7"/>'),
  swarm: svg('<circle cx="7" cy="8" r="2.4"/><circle cx="15.2" cy="5.6" r="1.4"/><circle cx="17" cy="13" r="3"/><circle cx="9" cy="16" r="1.8"/><circle cx="13.5" cy="20" r="1"/><circle cx="4" cy="19" r="1"/>'),
  ring: svg('<circle cx="12" cy="12" r="4.2"/><path d="M7.9 11.3c-3.6 1.2-5.8 2.8-5.3 4.1.7 1.9 6 1.4 11.6-.6s9.500-4.800 8.800-6.700c-.5-1.3-3.200-1.400-6.900-.8"/>'),
  sculpt: svg('<path d="M15.2 3.8a2.2 2.2 0 0 1 3.1 0l1.9 1.9a2.2 2.2 0 0 1 0 3.1L12 17l-5-5Z"/><path d="m7 12-2.4 2.4c-.9.9-.4 2.400-1.600 4.100-.5.700.2 1.600 1 1.3 2.400-.8 3.700-.2 4.800-1.300L12 17"/>'),
  laser: svg('<path d="m3 3 7.6 7.6"/><circle cx="15" cy="15" r="6.2"/><path d="m11 13.600-2.200-.6M13.600 11l-.6-2.200"/>'),
  slice: svg('<path d="M4 20 20 4"/><path d="M4.6 15.4a8 8 0 0 1 10.8-10.8"/><path d="M19.400 8.600A8 8 0 0 1 8.600 19.400"/>'),
  bomb: svg('<circle cx="10.500" cy="14" r="6.500"/><path d="m15 9.500 2-2"/><path d="M17 7.500c.800-1.600 2.400-2 3.600-.8"/><path d="M18.600 2.800v1.400M22 9h-1.4M21.400 3.800l-.9.900"/>'),
  blackhole: svg('<circle cx="12" cy="12" r="3.400" fill="currentColor"/><path d="M3 14.500c3.500 3 14.500 2 18-3"/><path d="M21 9.500c-3.500-3-14.500-2-18 3"/>'),
  mass: svg('<path d="M8.200 9h7.600L19 20H5Z"/><circle cx="12" cy="6.200" r="2.800"/>'),
  heat: svg('<path d="M12 3c.8 3.6 5.800 5.800 5.800 10.800a5.800 5.800 0 0 1-11.6 0c0-2.100 1-3.800 2.300-4.900.3 1.500 1 2.300 1.900 2.300C9.900 8.500 10.500 5.600 12 3Z"/>'),
  material: svg('<path d="m12 3.500 8.500 4.3L12 12 3.500 7.800Z"/><path d="m3.500 12 8.500 4.300 8.500-4.300"/><path d="m3.500 16.2 8.500 4.3 8.500-4.300"/>'),
  clone: svg('<circle cx="9.200" cy="9.200" r="5.700"/><path d="M14.900 9.100a5.700 5.700 0 1 1-5.800 5.800" stroke-dasharray="2.600 2.400"/>'),
  gravity: svg('<circle cx="12" cy="12" r="2.600"/><path d="M12 2.500v5M9.800 5.500 12 7.700l2.2-2.2M12 21.500v-5M9.800 18.500l2.2-2.2 2.2 2.2M2.500 12h5M5.500 9.800 7.700 12l-2.200 2.200M21.500 12h-5M18.500 9.800 16.300 12l2.2 2.200"/>'),
  supernova: svg('<circle cx="12" cy="12" r="3.200"/><path d="M12 2v4.500M12 17.500V22M2 12h4.500M17.500 12H22M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'),
  antimatter: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17Z" fill="currentColor"/><path d="M6.500 12h3.500"/>'),
  xray: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7a5 5 0 0 1 0 10"/><path d="M12 10a2 2 0 0 1 0 4"/>'),
};

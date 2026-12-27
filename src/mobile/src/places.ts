/** Stable pilot UUIDs from docs/api/landmark-card.md. */
export const PILOT_PLACES = [
  { id: '3d7b0c6f-bd88-4a2a-9539-14e395e66f0e', name: 'Charyn Canyon' },
  { id: 'd9aa30f4-a28b-4605-b69d-c6d6ecdb7884', name: 'Kolsai Lakes' },
  { id: 'f03b7766-1e31-4a90-9185-d5d8d553fc66', name: 'Lake Kaindy' },
] as const;

export type PilotPlace = (typeof PILOT_PLACES)[number];

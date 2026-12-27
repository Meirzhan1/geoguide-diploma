import type { ImageSourcePropType } from 'react-native';

/** Stable pilot UUIDs from docs/api/landmark-card.md. */
export const PILOT_PLACES = [
  { id: '3d7b0c6f-bd88-4a2a-9539-14e395e66f0e', name: 'Charyn Canyon' },
  { id: 'd9aa30f4-a28b-4605-b69d-c6d6ecdb7884', name: 'Kolsai Lakes' },
  { id: 'f03b7766-1e31-4a90-9185-d5d8d553fc66', name: 'Lake Kaindy' },
] as const;

export type PilotPlace = (typeof PILOT_PLACES)[number];

type PlaceMedia = { photo: ImageSourcePropType; tagline: string; attribution: string };

export const PLACE_MEDIA: Record<PilotPlace['id'], PlaceMedia> = {
  '3d7b0c6f-bd88-4a2a-9539-14e395e66f0e': {
    photo: require('../assets/places/charyn-01.jpg'),
    tagline: 'Tower-like rocks of the Valley of Castles',
    attribution: 'Photo: "Шарын шатқалы.jpg" by Марал Ануарбековна, Wikimedia Commons, CC BY-SA 4.0, resized',
  },
  'd9aa30f4-a28b-4605-b69d-c6d6ecdb7884': {
    photo: require('../assets/places/kolsai-01.jpg'),
    tagline: 'Three mountain lakes in the northern Tian Shan',
    attribution: 'Photo: "Колсай.jpg" by Deenahuiotsuda, Wikimedia Commons, CC BY-SA 4.0, resized',
  },
  'f03b7766-1e31-4a90-9185-d5d8d553fc66': {
    photo: require('../assets/places/kaindy-01.jpg'),
    tagline: 'Spruce trunks rising above the water',
    attribution: 'Photo: "Kaindy lake.jpg" by Katariyakartikey, Wikimedia Commons, CC0 1.0, resized',
  },
};

export function mediaFor(placeId: string): PlaceMedia | undefined {
  return PLACE_MEDIA[placeId as PilotPlace['id']];
}

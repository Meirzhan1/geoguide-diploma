import { File } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';

export type Photo = { uri: string };

/** Opens the system photo picker, which needs no storage permission. Returns null if cancelled. */
export async function pickPhoto(): Promise<Photo | null> {
  // Quality below 1 re-encodes the photo, which keeps camera photos under the 8 MB upload limit.
  const result = await launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.8 });
  return result.canceled ? null : { uri: result.assets[0].uri };
}

export function photoUploadForm(photo: Photo): FormData {
  const form = new FormData();
  // Expo's fetch sends File objects. It rejects React Native's { uri, name, type } parts.
  form.append('file', new File(photo.uri));
  return form;
}

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** The longest side of a photo that is sent: small enough to be cheap, large enough to read a receipt. */
const LONGEST = 1600;

/** Lets the person choose a photo and returns a shrunk JPEG of it, or null when they cancel. */
export async function pickPhoto(): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
  const photo = picked.assets?.[0];
  if (picked.canceled || !photo) return null;
  const edit = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > LONGEST) edit.resize(photo.width > photo.height ? { width: LONGEST } : { height: LONGEST });
  const image = await edit.renderAsync();
  return (await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })).uri;
}

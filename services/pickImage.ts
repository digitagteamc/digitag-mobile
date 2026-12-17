import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { prepareImageForUpload } from './imageResize';

/**
 * "Add Photo → Camera / Gallery" sheet. Resolves with a resized JPEG uri ready
 * for uploadImage(), or null if the person cancels or denies permission.
 */
export function pickImage(opts: { title?: string; square?: boolean } = {}): Promise<string | null> {
    return new Promise((resolve) => {
        const run = async (source: 'camera' | 'gallery') => {
            try {
                const perm = source === 'camera'
                    ? await ImagePicker.requestCameraPermissionsAsync()
                    : await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (perm.status !== 'granted') {
                    Alert.alert('Permission Required', source === 'camera' ? 'Camera access is needed to take a photo.' : 'Gallery access is needed to pick a photo.');
                    return resolve(null);
                }
                const pickerOpts: ImagePicker.ImagePickerOptions = {
                    mediaTypes: ['images'],
                    quality: 0.8,
                    ...(opts.square ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : {}),
                };
                const result = source === 'camera'
                    ? await ImagePicker.launchCameraAsync(pickerOpts)
                    : await ImagePicker.launchImageLibraryAsync(pickerOpts);
                const asset = result.canceled ? null : result.assets?.[0];
                if (!asset) return resolve(null);
                resolve(await prepareImageForUpload(asset.uri, asset.width, asset.height));
            } catch {
                Alert.alert('Could not open', 'Please try again.');
                resolve(null);
            }
        };
        Alert.alert(opts.title || 'Add Photo', 'Choose a source', [
            { text: 'Camera', onPress: () => run('camera') },
            { text: 'Gallery', onPress: () => run('gallery') },
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        ], { cancelable: true, onDismiss: () => resolve(null) });
    });
}

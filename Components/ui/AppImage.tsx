import { Image as ExpoImage, type ImageContentFit, type ImageProps as ExpoImageProps } from 'expo-image';
import { cssInterop } from 'nativewind';
import React, { forwardRef } from 'react';
import { StyleSheet, type ImageResizeMode, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Drop-in replacement for React Native's <Image> (same `source` / `style` / `resizeMode` /
 * `className` props) backed by expo-image, which keeps a memory + disk cache, decodes off the
 * main thread and downsamples big photos to the size they are drawn at. RN's Image decodes full
 * size photos on the main thread, which is what made scrolling past avatars and post images stutter.
 */

// NativeWind: let <Image className="…"> keep working like it did on RN's Image.
cssInterop(ExpoImage, { className: 'style' });

const FIT: Record<ImageResizeMode, ImageContentFit> = {
  cover: 'cover',
  contain: 'contain',
  stretch: 'fill',
  center: 'scale-down',
  repeat: 'cover',
  none: 'none',
};

export type AppImageProps = Omit<ExpoImageProps, 'source' | 'style'> & {
  source?: ImageSourcePropType | ExpoImageProps['source'];
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  className?: string;
};

export const Image = forwardRef<ExpoImage, AppImageProps>(function Image(
  { resizeMode, style, contentFit, tintColor, source, ...rest },
  ref,
) {
  // RN takes tintColor (and resizeMode) inside `style`; expo-image only reads them as props.
  const flat = (StyleSheet.flatten(style) || {}) as ImageStyle & { tintColor?: string };
  const styleTint = flat.tintColor;
  const styleFit = flat.resizeMode;
  return (
    <ExpoImage
      ref={ref}
      source={source as ExpoImageProps['source']}
      style={style as ExpoImageProps['style']}
      contentFit={contentFit ?? FIT[resizeMode ?? styleFit ?? 'cover']}
      tintColor={tintColor ?? styleTint ?? undefined}
      cachePolicy="memory-disk"
      transition={0}
      {...rest}
    />
  );
});

export default Image;

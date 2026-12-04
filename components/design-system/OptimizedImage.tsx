import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { optimizedImageUrl } from '@/utils/images';
import { BambiniSkeleton } from './BambiniSkeleton';

interface OptimizedImageProps {
    uri?: string | null;
    /** Width used to request a resized Supabase/Unsplash asset. */
    width: number;
    style?: StyleProp<ViewStyle>;
    contentFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
    onError?: () => void;
}

/** Remote image with disk caching, a resize transform, and a skeleton while loading. */
export function OptimizedImage({
    uri,
    width,
    style,
    contentFit = 'cover',
    onError,
}: OptimizedImageProps) {
    const theme = Colors[useColorScheme() ?? 'light'];
    const source = uri ? optimizedImageUrl(uri, width) : undefined;
    const [loaded, setLoaded] = useState(false);

    useEffect(() => setLoaded(false), [source]);

    return (
        <View style={[styles.container, { backgroundColor: theme.surfaceAlt }, style]}>
            {!loaded && <BambiniSkeleton style={StyleSheet.absoluteFill} />}
            {!!source && (
                <Image
                    source={source}
                    style={StyleSheet.absoluteFill}
                    contentFit={contentFit}
                    cachePolicy="memory-disk"
                    transition={180}
                    onLoadEnd={() => setLoaded(true)}
                    onError={() => {
                        setLoaded(true);
                        onError?.();
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
    },
});

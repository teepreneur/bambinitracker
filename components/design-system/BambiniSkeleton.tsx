import React from 'react';
import { Animated, ViewStyle } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

interface SkeletonProps {
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    style?: ViewStyle;
}

export const BambiniSkeleton = ({ width, height, borderRadius, style }: SkeletonProps) => {
    const theme = Colors[useColorScheme() ?? 'light'];
    const opacity = new Animated.Value(0.3);

    Animated.loop(
        Animated.sequence([
            Animated.timing(opacity, {
                toValue: 0.7,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0.3,
                duration: 800,
                useNativeDriver: true,
            }),
        ])
    ).start();

    return (
        <Animated.View
            style={[
                {
                    width: width as any,
                    height: height as any,
                    borderRadius: borderRadius || 8,
                    backgroundColor: theme.surfaceAlt,
                    opacity,
                },
                style,
            ]}
        />
    );
};

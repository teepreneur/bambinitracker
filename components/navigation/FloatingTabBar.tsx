import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { BambiniText } from '@/components/design-system/BambiniText';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

/**
 * Floating capsule tab bar. Rendered by the Tabs navigator through the
 * `tabBar` prop so the app keeps the navigator's routing and accessibility
 * while owning the visual treatment.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const scheme = useColorScheme() ?? 'light';
  const theme = Colors[scheme];
  const isDark = scheme === 'dark';
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  const focusedKey = state.routes[state.index]?.key;
  const routes = state.routes.filter(
    (route) => descriptors[route.key]?.options.hidden !== true
  );

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.background,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.surface,
            shadowColor: theme.shadow,
            borderColor: theme.border,
          },
          isDark && styles.barDark,
        ]}
      >
        {routes.map((route) => {
          const { options } = descriptors[route.key];
          const focused = route.key === focusedKey;
          const iconColor = focused ? theme.tint : theme.tabIconDefault;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [
                styles.item,
                focused && { backgroundColor: theme.tintSoft },
                pressed && !focused && styles.pressed,
              ]}
            >
              {options.tabBarIcon?.({ focused, color: iconColor, size: 22 })}
              <BambiniText
                variant="caption"
                weight={focused ? 'bold' : 'semibold'}
                color={focused ? theme.tint : theme.textSecondary}
                numberOfLines={1}
                style={styles.label}
              >
                {label}
              </BambiniText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  bar: {
    height: 62,
    borderRadius: 31,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 12,
  },
  barDark: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  pressed: {
    opacity: 0.65,
  },
  label: {
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 0.1,
  },
});

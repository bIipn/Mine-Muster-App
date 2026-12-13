import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PUBLIC_DEMO } from '../config';
import type { Role } from '../domain/types';
import { DEMO_EMPLOYEE_ID, DEMO_SUPERVISOR_ID } from '../store/seed';
import { useStore } from '../store/useStore';
import { color, space } from '../theme/theme';
import { Segmented, Tag } from './ui';

/** Which of the demo's two people is open, if either. */
export function demoRoleOf(employeeId: string | null | undefined): Role | null {
  if (employeeId === DEMO_EMPLOYEE_ID) return 'employee';
  if (employeeId === DEMO_SUPERVISOR_ID) return 'supervisor';
  return null;
}

/**
 * Wraps the app in the website's demo (PUBLIC_DEMO). While one of its two made-up people is open, a bar across the
 * top says it is a demo and which view is open, and switches to the other with one tap. As with the no-signal strip
 * (SignalFrame), the screens are told the top of the screen is the bottom of the bar. Any other build, and the demo's
 * start screen, show nothing of it.
 */
export function DemoFrame({ children }: { children: React.ReactNode }) {
  const role = useStore((s) => demoRoleOf(s.session?.employeeId));
  const signedIn = useStore((s) => !!s.session);
  const signInDemo = useStore((s) => s.signInDemo);
  const showToast = useStore((s) => s.showToast);
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const shown = PUBLIC_DEMO && signedIn;
  const below = shown ? { ...insets, top: Math.max(insets.top, height) } : insets;

  const switchTo = (next: Role) => {
    if (next === role) return;
    const result = signInDemo(next);
    if (!result.ok) showToast(result.error, 'bo');
  };

  return (
    <View style={styles.frame}>
      <SafeAreaInsetsContext.Provider value={below}>{children}</SafeAreaInsetsContext.Provider>
      {shown ? (
        <View
          testID="demo-bar"
          accessibilityLabel="Demo view"
          style={[styles.bar, { paddingTop: insets.top + 6 }]}
          onLayout={(e) => setHeight(Math.ceil(e.nativeEvent.layout.height))}
        >
          <Tag label="Demo" tone="yellow" solid style={styles.tag} />
          <View style={styles.choice}>
            <Segmented
              testID="demo-view"
              value={role ?? ('' as Role)}
              onChange={switchTo}
              options={[
                { value: 'employee', label: 'Crew member' },
                { value: 'supervisor', label: 'Supervisor' },
              ]}
            />
          </View>
          {/* Dark status bar icons on the light bar. */}
          <StatusBar style="dark" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: color.paper,
    borderBottomWidth: 1,
    borderBottomColor: color.rule,
    paddingHorizontal: space.lg,
    paddingBottom: 6,
  },
  tag: { alignSelf: 'center' },
  choice: { flex: 1 },
});

import { Check, HardHat, ShieldCheck, type LucideIcon } from '../../components/icons';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MineMusterLogo } from '../../components/Brand';
import { DemoTimeClock } from '../../components/DemoTimeClock';
import { ScreenStatusBar } from '../../components/ScreenStatusBar';
import { signInStyles } from '../../components/SignInHeader';
import { Button, Tag, Txt } from '../../components/ui';
import { WebPageLinks } from '../../components/WebPageLinks';
import { keepsTime } from '../../domain/company';
import type { Role } from '../../domain/types';
import { haptic } from '../../services/haptics';
import { DEMO_EMPLOYEE_ID, DEMO_SUPERVISOR_ID } from '../../store/seed';
import { useStore } from '../../store/useStore';
import { color, radius, space } from '../../theme/theme';

/** One thing a view of the demo shows. `time`: only for a company that keeps time with MineMuster. */
type Point = { words: string; time?: true };

/** The two ways into the demo, and what each one is for. */
export const DEMO_VIEWS: { role: Role; id: string; title: string; button: string; points: Point[] }[] = [
  {
    role: 'employee',
    id: DEMO_EMPLOYEE_ID,
    title: 'Crew member',
    button: 'View as crew member',
    points: [
      { words: 'Clock in and out. Lunch is one tap and ends by itself.', time: true },
      { words: 'Fill out the equipment checklist and the pre shift exam.' },
      { words: 'Send a maintenance request straight from a Bad Order.' },
      { words: 'See your own hours, and nobody else’s.', time: true },
    ],
  },
  {
    role: 'supervisor',
    id: DEMO_SUPERVISOR_ID,
    title: 'Supervisor',
    button: 'View as supervisor',
    points: [
      { words: 'See who is on site right now.', time: true },
      { words: 'See every Bad Order and danger, and assign the maintenance requests.' },
      { words: 'Check the crew’s equipment checklists and pre shift exams.' },
      { words: 'Correct a punch, and get payroll hours ready for Excel.', time: true },
    ],
  },
];

/** What a view shows, for a company that keeps time with MineMuster or one that uses the safety forms alone. */
export function demoPoints(view: (typeof DEMO_VIEWS)[number], time: boolean): string[] {
  return view.points.filter((p) => time || !p.time).map((p) => p.words);
}

/**
 * The first screen of the demo on the website (PUBLIC_DEMO): no sign-up and no sign-in, only the two made-up
 * people to see the app as, with what each one sees, and a switch for the time clock above them, whose effect
 * shows at once in what each view lists. Everything stays in the browser.
 */
export function DemoStartScreen() {
  const insets = useSafeAreaInsets();
  const signInDemo = useStore((s) => s.signInDemo);
  const showToast = useStore((s) => s.showToast);
  const company = useStore((s) => s.settings.company);
  const employees = useStore((s) => s.employees);
  const time = keepsTime(company);

  const open = (role: Role) => {
    const result = signInDemo(role);
    if (result.ok) haptic.success();
    else showToast(result.error, 'bo');
  };

  return (
    <View style={signInStyles.root}>
      <ScrollView testID="demo-start" contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        <View style={[signInStyles.band, { paddingTop: insets.top + space.xxl }]}>
          <ScreenStatusBar style="light" />
          <MineMusterLogo width={240} />
          <Tag label="Demo" tone="yellow" solid style={styles.stamp} />
          <Txt v="h1" c={color.white} accessibilityRole="header">
            See MineMuster from both sides
          </Txt>
          <Txt v="body" c={color.onDarkMuted} style={{ marginTop: space.sm }}>
            {`${company.name ? `A made-up company, ${company.name}, with a made-up crew.` : 'A made-up company with a made-up crew.'} No sign-up and no account: pick a view to start. Nothing you do here leaves this browser.`}
          </Txt>
          <Txt v="lead" c={color.white} style={{ marginTop: space.lg }}>
            A crew member sees their own work. A supervisor sees the whole crew’s.
          </Txt>
        </View>

        <View style={styles.views}>
          <View style={styles.clock}>
            <DemoTimeClock testID="demo-time-clock" />
          </View>

          {DEMO_VIEWS.map((view) => {
            const person = employees.find((e) => e.id === view.id);
            const Icon: LucideIcon = view.role === 'supervisor' ? ShieldCheck : HardHat;
            return (
              <View key={view.role} testID={`demo-view-${view.role}`} style={styles.card}>
                <View style={styles.head}>
                  <View style={styles.icon}>
                    <Icon color={color.ink} size={28} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt v="h2">{view.title}</Txt>
                    {person ? (
                      <Txt v="small" c={color.silica}>
                        {`${person.firstName} ${person.lastName}${person.title ? `, ${person.title.toLowerCase()}` : ''}`}
                      </Txt>
                    ) : null}
                  </View>
                </View>
                <View style={styles.points}>
                  {demoPoints(view, time).map((words) => (
                    <View key={words} style={styles.point}>
                      <Check color={color.green} size={20} strokeWidth={2.75} />
                      <Txt v="body" style={{ flex: 1 }}>{words}</Txt>
                    </View>
                  ))}
                </View>
                <Button
                  testID={`demo-${view.role}`}
                  label={view.button}
                  kind={view.role === 'supervisor' ? 'ink' : 'yellow'}
                  onPress={() => open(view.role)}
                />
              </View>
            );
          })}

          <Txt v="small" c={color.silica}>
            Switch views any time from the bar at the top. Try something as the crew member, like a Bad Order on an
            equipment checklist, then switch to the supervisor to see it arrive. The time clock switch and Reset the
            sample data are on the More tab too.
          </Txt>
        </View>

        <View style={styles.pages}>
          <WebPageLinks testID="demo-pages" />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: { alignSelf: 'flex-start', marginTop: space.xl, marginBottom: space.md },
  views: { marginTop: -40, marginHorizontal: space.lg, gap: space.lg },
  // The switch's row has padding of its own; this brings its words in line with the cards' below.
  clock: {
    paddingHorizontal: space.xl - space.lg,
    paddingVertical: space.xl - space.md,
    backgroundColor: color.paper,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.rule,
  },
  card: {
    padding: space.xl,
    gap: space.lg,
    backgroundColor: color.paper,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.rule,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: color.grayTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  points: { gap: space.md },
  point: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  pages: { marginTop: space.xxl, marginHorizontal: space.lg },
});

// The demo on the website (PUBLIC_DEMO): a preview on the made-up sample crew and nothing of a real company. It opens
// with no sign-up and no sign-in on the two views, crew member and supervisor, and a bar over every screen says it is
// a demo and switches between them, taking the screens of the view before off the stack. A switch on the start screen
// and on the More tab shows the app with its time clock or as the safety forms alone. The real RootNavigator,
// DemoFrame, DemoStartScreen and More tab are drawn; the other screens are stand-ins, each showing its own name.
const mockScreen = (name: string) => {
  const R = require('react');
  const { Text } = require('react-native');
  return () => R.createElement(Text, null, name);
};
jest.mock('../../screens/auth/AuthScreen', () => ({ AuthScreen: mockScreen('Auth') }));
jest.mock('../../screens/clock/ClockScreen', () => ({ ClockScreen: mockScreen('Clock') }));
for (const [file, name] of [
  ['equipment/ChecklistCardScreen', 'ChecklistCardScreen'], ['equipment/EndUseScreen', 'EndUseScreen'],
  ['equipment/EquipmentScreen', 'EquipmentScreen'], ['equipment/InspectionDetailScreen', 'InspectionDetailScreen'],
  ['equipment/InspectionResultScreen', 'InspectionResultScreen'], ['equipment/InspectionScreen', 'InspectionScreen'],
  ['equipment/MrfDetailScreen', 'MrfDetailScreen'], ['equipment/MrfFormScreen', 'MrfFormScreen'],
  ['exam/AreaExamDetailScreen', 'AreaExamDetailScreen'], ['exam/AreaExamScreen', 'AreaExamScreen'],
  ['hours/HoursScreen', 'HoursScreen'], ['hours/ShiftDetailScreen', 'ShiftDetailScreen'],
  ['more/CompanyScreen', 'CompanyScreen'], ['more/DeleteAccountScreen', 'DeleteAccountScreen'], ['more/MyRecordsScreen', 'MyRecordsScreen'],
  ['more/SiteScreen', 'SiteScreen'], ['more/StandardsScreen', 'StandardsScreen'], ['supervisor/AreaSheetsScreen', 'AreaSheetsScreen'],
  ['supervisor/CrewScreen', 'CrewScreen'], ['supervisor/FleetScreen', 'FleetScreen'], ['supervisor/MrfQueueScreen', 'MrfQueueScreen'],
  ['supervisor/OnSiteScreen', 'OnSiteScreen'], ['supervisor/PayrollEmployeeScreen', 'PayrollEmployeeScreen'],
  ['supervisor/PayrollScreen', 'PayrollScreen'], ['supervisor/RosterScreen', 'RosterScreen'],
  ['supervisor/SafetyLogScreen', 'SafetyLogScreen'], ['supervisor/TimeLogsScreen', 'TimeLogsScreen'],
] as const) {
  jest.doMock(`../../screens/${file}`, () => ({ [name]: mockScreen(name.replace(/Screen$/, '')) }));
}
jest.mock('../../services/connection', () => ({
  CAN_CONNECT: false,
  disconnect: async () => undefined,
  useServerAccount: () => ({ known: false, account: null, notOnLinked: false }),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('../../components/icons', () => new Proxy({}, { get: (_t, name) => (name === '__esModule' ? true : () => null) }));
jest.mock('../../components/Brand', () => ({ CompanyLogoPlate: () => null, MineMusterLogo: () => null, HAS_LOGO_ART: false }));
jest.mock('../../components/WebPageLinks', () => ({ WebPageLinks: () => null }));
jest.mock('../../services/notifications', () => ({
  cancelLocal: async () => undefined,
  scheduleLocal: async () => undefined,
  requestNotificationPermission: async () => true,
}));
jest.mock('expo-network', () => ({ getNetworkStateAsync: async () => ({ isConnected: true }), addNetworkStateListener: () => ({ remove() {} }) }));
jest.mock('../../services/haptics', () => ({ haptic: new Proxy({}, { get: () => () => undefined }) }));

// The website's demo is built with every private setting empty (README, `site/vercel.json`).
const savedEnv = { ...process.env };
for (const key of [
  'EXPO_PUBLIC_DEMO', 'EXPO_PUBLIC_ROSTER', 'EXPO_PUBLIC_ROSTER_OWNER', 'EXPO_PUBLIC_AREA_SHEETS', 'EXPO_PUBLIC_SAMPLE_CREW',
  'EXPO_PUBLIC_COMPANY', 'EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_KEY',
]) delete process.env[key];
afterAll(() => {
  process.env = savedEnv;
});

type Node = { props: Record<string, unknown>; unstable_fiber: unknown };
type Fiber = { return: Fiber | null; memoizedProps?: Record<string, unknown> } | null;
type Renderer = { render(e: unknown): void; unmount(): void; container: { toJSON(): unknown; queryAll(p: (n: Node) => boolean): Node[] } };
const React: typeof import('react') = require('react');
const { createRoot } = require('test-renderer') as { createRoot: () => Renderer };
const nav = require('@react-navigation/native') as typeof import('@react-navigation/native');
const { RootNavigator } = require('../RootNavigator') as typeof import('../RootNavigator');
const { DemoFrame } = require('../../components/DemoFrame') as typeof import('../../components/DemoFrame');
const { DEMO_VIEWS, demoPoints } = require('../../screens/auth/DemoStartScreen') as typeof import('../../screens/auth/DemoStartScreen');
const { PUBLIC_DEMO } = require('../../config') as typeof import('../../config');
const { useStore } = require('../../store/useStore') as typeof import('../../store/useStore');
const { DEMO_EMPLOYEE_ID, DEMO_SUPERVISOR_ID } = require('../../store/seed') as typeof import('../../store/seed');
const { keepsTime } = require('../../domain/company') as typeof import('../../domain/company');
const act = (React as unknown as { act: (fn: () => Promise<void> | void) => Promise<void> }).act;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let renderer: Renderer | null = null;
afterEach(async () => {
  const r = renderer;
  renderer = null;
  if (r) await act(async () => r.unmount());
});

async function mounted() {
  const ref = nav.createNavigationContainerRef();
  const s = () => useStore.getState();
  // Each test starts on the sample data with the time clock on, whatever the test before left it at.
  s().setDemoTimeClock(true);
  s().resetDemo();
  s().ensureSeeded();
  renderer = createRoot();
  const r = renderer;
  await act(async () => {
    r.render(React.createElement(DemoFrame, null, React.createElement(nav.NavigationContainer, { ref } as never, React.createElement(RootNavigator))));
  });
  const has = (id: string) => r.container.queryAll((n) => n.props.testID === id).length > 0;
  /** A tap: the onPress of the nearest component around the view with that testID. */
  const press = async (id: string) => {
    let fiber = r.container.queryAll((n) => n.props.testID === id)[0]?.unstable_fiber as Fiber;
    while (fiber && typeof fiber.memoizedProps?.onPress !== 'function') fiber = fiber.return;
    if (!fiber) throw new Error(`Nothing to press: ${id}`);
    const onPress = fiber.memoizedProps!.onPress as () => void;
    await act(async () => onPress());
  };
  const stack = () => (ref.getRootState()?.routes ?? []).map((route) => route.name);
  /** The tabs the signed-in view has. */
  const tabs = () => {
    const main = ref.getRootState()?.routes.find((route) => route.name === 'Main');
    return (main?.state?.routeNames ?? []) as string[];
  };
  /** Everything the screens say, run together. */
  const text = () => JSON.stringify(r.container.toJSON());
  /** The tabs, and the one in front. */
  const where = () => ({ tabs: tabs(), current: ref.getCurrentRoute()?.name });
  return { ref, s, has, press, stack, tabs, text, where };
}

it('is the website demo when every private setting is empty', () => {
  expect(PUBLIC_DEMO).toBe(true);
});

it('opens on the two views, with no sign-up and no sign-in', async () => {
  const { s, has, stack } = await mounted();
  expect(stack()).toEqual(['Auth']);
  expect(has('demo-start')).toBe(true);
  expect(has('demo-view-employee') && has('demo-view-supervisor')).toBe(true);
  expect(['email', 'password', 'auth-mode', 'auth-submit'].filter(has)).toEqual([]);
  // The bar is only over the views, not the start screen.
  expect(has('demo-bar')).toBe(false);
  expect(s().session).toBeNull();
});

it('opens as the crew member, and the bar switches to the supervisor and back', async () => {
  const { ref, s, has, press, stack, tabs } = await mounted();
  await press('demo-employee');
  expect(s().session?.employeeId).toBe(DEMO_EMPLOYEE_ID);
  expect(has('demo-bar')).toBe(true);
  expect(ref.getCurrentRoute()?.name).toBe('Clock');
  expect(tabs()).not.toContain('Crew');

  await press('demo-view-supervisor');
  expect(s().session?.employeeId).toBe(DEMO_SUPERVISOR_ID);
  expect(tabs()).toContain('Crew');
  // The supervisor's view opens on what only a supervisor has.
  expect(ref.getCurrentRoute()?.name).toBe('Crew');
  // A supervisor's screen open when switching back goes with the supervisor's view.
  await act(async () => ref.navigate('Payroll' as never));
  expect(stack()).toEqual(['Main', 'Payroll']);
  await press('demo-view-employee');
  expect(s().session?.employeeId).toBe(DEMO_EMPLOYEE_ID);
  expect({ stack: stack(), current: ref.getCurrentRoute()?.name }).toEqual({ stack: ['Main'], current: 'Clock' });
  expect(tabs()).not.toContain('Crew');
});

it('goes back to the two views on sign-out', async () => {
  const { s, has, press, stack } = await mounted();
  await press('demo-supervisor');
  await act(async () => s().signOut());
  expect(stack()).toEqual(['Auth']);
  expect(has('demo-bar')).toBe(false);
});

it('says what each view is for, and leaves out time and pay for a company that keeps no time', () => {
  for (const view of DEMO_VIEWS) {
    expect(demoPoints(view, true).length).toBeGreaterThan(demoPoints(view, false).length);
    expect(demoPoints(view, false).join(' ')).not.toMatch(/clock|hours|payroll|punch|on site/i);
  }
});

it('turns the time clock off from the start screen: no clock or hours in either view, and none in the sample data', async () => {
  const { s, press, text, where } = await mounted();
  expect(keepsTime(s().settings.company)).toBe(true);
  expect(text()).toContain('Clock in and out');

  await press('demo-time-clock');
  expect(keepsTime(s().settings.company)).toBe(false);
  // What each view shows says nothing of time any more.
  expect(text()).not.toContain('Clock in and out');
  expect({ shifts: s().shifts.length, leave: s().leave.length, rates: Object.keys(s().payRates).length }).toEqual({ shifts: 0, leave: 0, rates: 0 });
  expect(s().inspections.length && s().exams.length && s().mrfs.length).toBeGreaterThan(0);

  await press('demo-employee');
  expect(where()).toEqual({ tabs: ['Equipment', 'More'], current: 'Equipment' });
  await press('demo-view-supervisor');
  expect(where()).toEqual({ tabs: ['Equipment', 'Crew', 'More'], current: 'Crew' });
});

it('turns the time clock off and on again from the More tab, keeping the visitor in their view', async () => {
  const { ref, s, press, where } = await mounted();
  await press('demo-supervisor');
  await act(async () => ref.navigate('More' as never));

  await press('more-time-clock');
  expect(keepsTime(s().settings.company)).toBe(false);
  expect(s().session?.employeeId).toBe(DEMO_SUPERVISOR_ID);
  expect(where()).toEqual({ tabs: ['Equipment', 'Crew', 'More'], current: 'More' });

  await press('more-time-clock');
  expect(keepsTime(s().settings.company)).toBe(true);
  expect(s().shifts.length).toBeGreaterThan(0);
  expect(s().session?.employeeId).toBe(DEMO_SUPERVISOR_ID);
  expect(where()).toEqual({ tabs: ['Clock', 'Equipment', 'Hours', 'Crew', 'More'], current: 'More' });
});

it('starts over with the time clock as the visitor left it', async () => {
  const { s } = await mounted();
  await act(async () => {
    s().setDemoTimeClock(false);
  });
  await act(async () => s().resetDemo());
  expect(keepsTime(s().settings.company)).toBe(false);
  expect(s().shifts).toEqual([]);
  expect(s().session).toBeNull();
});

import React from 'react';

import { keepsTime } from '../domain/company';
import { syncReminders } from '../services/reminders';
import { useStore } from '../store/useStore';
import { Toggle } from './ui';

/**
 * The website's demo only (PUBLIC_DEMO): the switch that shows MineMuster with its time clock, or as the safety
 * forms alone, the way a mine that keeps its time some other way would use it. Changing it starts the demo over
 * (`setDemoTimeClock`), so it says so.
 */
export function DemoTimeClock({ testID }: { testID: string }) {
  const time = useStore((s) => keepsTime(s.settings.company));
  return (
    <Toggle
      testID={testID}
      label="Time clock"
      sub={`${
        time
          ? 'On: the crew clocks in and out, and supervisors see hours and payroll.'
          : 'Off: the safety forms only, for a mine that keeps its time another way.'
      } Changing it starts the demo over.`}
      value={time}
      onChange={(on) => {
        const { setDemoTimeClock, showToast } = useStore.getState();
        const done = setDemoTimeClock(on);
        if (!done.ok) {
          showToast(done.error, 'bo');
          return;
        }
        // The company's time clock and the open shifts changed: the reminders are handed over again, as after a
        // change on Company.
        void syncReminders();
      }}
    />
  );
}

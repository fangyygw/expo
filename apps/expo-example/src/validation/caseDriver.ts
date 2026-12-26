import { createContext, useContext, useEffect } from 'react';

export type CaseDriver = {
  action?: string;
  started: boolean;
  fail: (error: unknown) => void;
  finish: (output: string, manual: boolean) => void;
  onOutcome?: (phase: string, output: string | undefined, manual: boolean, unmet?: boolean) => void;
};

export const DriverContext = createContext<CaseDriver | null>(null);

// Only the single mounted test under DriverContext may invoke an action. Normal
// example pages, permission prompts and the rest of the app have no driver.
export function useCaseAction(label: string, disabled: boolean, press: () => void) {
  const driver = useContext(DriverContext);
  useEffect(() => {
    if (!driver || driver.started || disabled || driver.action !== label) return;
    const timer = setTimeout(() => {
      if (driver.started) return;
      driver.started = true;
      try {
        press();
      } catch (error) {
        driver.fail(error);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [driver, label, disabled, press]);
}

export function useCaseOutcome(
  phase: string,
  output: string | undefined,
  manual: boolean,
  unmet?: boolean
) {
  const driver = useContext(DriverContext);
  useEffect(() => {
    if (!driver) return;
    if (
      driver.onOutcome &&
      (phase === 'error' || unmet || (phase === 'success' && (driver.started || !driver.action)))
    ) {
      driver.onOutcome(phase, output, manual, unmet);
    }
    if (phase === 'error' || unmet) driver.fail(new Error(output || '用例没有满足执行条件'));
    else if (phase === 'success' && (driver.started || !driver.action)) {
      driver.finish(output || '', manual);
    }
  }, [driver, phase, output, manual, unmet]);
}

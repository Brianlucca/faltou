type Handlers = { onIdle: () => void; onWake?: () => void };

export function idleWatch(timeout: number, { onIdle, onWake }: Handlers) {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const check = () => {
    const left = last + timeout - Date.now();
    if (left > 0) {
      timer = setTimeout(check, left);
      return;
    }
    timer = null;
    onIdle();
  };

  return {
    touch: () => {
      last = Date.now();
      if (timer) return;
      timer = setTimeout(check, timeout);
      onWake?.();
    },
    stop: () => {
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}

import { idleWatch } from './idle';

const setup = () => {
  const onIdle = jest.fn();
  const onWake = jest.fn();
  return { onIdle, onWake, watch: idleWatch(1000, { onIdle, onWake }) };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('fica parado depois do tempo sem toque', () => {
  const { watch, onIdle } = setup();
  watch.touch();
  jest.advanceTimersByTime(999);
  expect(onIdle).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(onIdle).toHaveBeenCalledTimes(1);
});

test('cada toque adia o prazo', () => {
  const { watch, onIdle, onWake } = setup();
  watch.touch();
  jest.advanceTimersByTime(800);
  watch.touch();
  jest.advanceTimersByTime(800);
  expect(onIdle).not.toHaveBeenCalled();
  expect(onWake).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(200);
  expect(onIdle).toHaveBeenCalledTimes(1);
});

test('o toque depois de parado acorda de novo', () => {
  const { watch, onWake } = setup();
  watch.touch();
  jest.advanceTimersByTime(1000);
  watch.touch();
  expect(onWake).toHaveBeenCalledTimes(2);
});

test('parar cancela o prazo', () => {
  const { watch, onIdle } = setup();
  watch.touch();
  watch.stop();
  jest.advanceTimersByTime(5000);
  expect(onIdle).not.toHaveBeenCalled();
});

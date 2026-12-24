import { AppState, type AppStateStatus } from 'react-native';

import { followResume } from './CloudSync';

jest.mock('../storage/useData', () => ({ useData: jest.fn() }));
jest.mock('./auth', () => ({ useAuth: jest.fn() }));
jest.mock('./cloud', () => ({ getCloud: () => null }));

let emit: (state: AppStateStatus) => void;
let now = 0;
const onResume = jest.fn();
const onLongAway = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    emit = listener;
    return { remove: jest.fn() };
  });
  followResume(onResume, onLongAway);
});

afterEach(() => jest.restoreAllMocks());

test('avisa a cada volta ao app', () => {
  emit('background');
  emit('active');
  expect(onResume).toHaveBeenCalledTimes(1);
  expect(onLongAway).not.toHaveBeenCalled();
});

test('só pede nova conferência depois de um minuto fora', () => {
  emit('background');
  now += 60_000;
  emit('active');
  expect(onLongAway).toHaveBeenCalledTimes(1);
});

test('interrupção rápida não conta como tempo fora', () => {
  emit('inactive');
  now += 60_000;
  emit('active');
  expect(onLongAway).not.toHaveBeenCalled();
});

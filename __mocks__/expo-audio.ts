// Jest stand-in for expo-audio, a native module Jest cannot run. Used by every test that renders
// "Nghe"; a test reads `players` to see what was played and calls `report` to send a status.

type Status = { error: string | null };

export class FakePlayer {
  constructor(readonly source: unknown) {}
  play = jest.fn();
  pause = jest.fn();
  remove = jest.fn();
  private listeners: ((status: Status) => void)[] = [];
  addListener(_event: 'playbackStatusUpdate', listener: (status: Status) => void) {
    this.listeners.push(listener);
    return { remove: () => {} };
  }
  report(status: Status) {
    for (const listener of this.listeners) listener(status);
  }
}

/** Every player made, oldest first; tests empty it in beforeEach. */
export const players: FakePlayer[] = [];

export const createAudioPlayer = jest.fn((source: unknown) => {
  const player = new FakePlayer(source);
  players.push(player);
  return player;
});

export const setAudioModeAsync = jest.fn(() => Promise.resolve());

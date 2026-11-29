import { DIFFICULTY_LEVELS, greeting, PROFILE_DEFAULTS, SPEED_FACTOR, themeOverlay } from '../profile';

describe('profile', () => {
  it('greets by nickname', () => {
    expect(greeting('Asha', 9)).toBe('Good morning, Asha');
    expect(greeting('  ', 20)).toBe('Good evening');
  });
  it('keeps Pro room themes locked for free players', () => {
    expect(themeOverlay('royal', false)).toBe(themeOverlay('classic', false));
    expect(themeOverlay('royal', true)).not.toBe(themeOverlay('classic', true));
  });
  it('has speed and difficulty for every choice', () => {
    expect(SPEED_FACTOR.fast).toBeLessThan(SPEED_FACTOR.relaxed);
    expect(DIFFICULTY_LEVELS[PROFILE_DEFAULTS.difficulty]).toEqual(['tight', 'loose', 'medium', 'easy']);
  });
});

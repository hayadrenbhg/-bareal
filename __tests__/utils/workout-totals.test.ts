import { setVolume, sumWorkout } from '@/utils/workout-totals';

describe('workout totals', () => {
  it('adds weight times reps across sets', () => {
    expect(setVolume(60, 10)).toBe(600);
    expect(setVolume(null, 10)).toBe(0);
    const totals = sumWorkout(2, [
      { weightKg: 60, reps: 10 },
      { weightKg: 60, reps: 10 },
      { weightKg: 70, reps: 8 },
    ]);
    expect(totals).toEqual({
      totalExercises: 2,
      totalSets: 3,
      totalReps: 28,
      totalVolume: 1760,
    });
  });
});

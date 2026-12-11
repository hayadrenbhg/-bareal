import { objectionableContentMessage } from '@/utils/content-filter';

describe('objectionableContentMessage', () => {
  it('allows a normal workout caption', () => {
    expect(objectionableContentMessage('今日のベンチプレス')).toBeNull();
  });

  it('rejects objectionable wording even with spaces', () => {
    expect(objectionableContentMessage('し ね')).toBe(
      '不適切な表現が含まれているため送信できません',
    );
    expect(objectionableContentMessage('What the fuck')).toBe(
      '不適切な表現が含まれているため送信できません',
    );
  });
});

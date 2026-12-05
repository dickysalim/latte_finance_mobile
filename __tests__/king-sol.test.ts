import { RIG_ADDITIONS, SOL_SCRIPT } from '@/components/king-sol/art';
import { KING_SOL_RIG } from '@/components/king-sol/rig';
import { emphasized, parts } from '@/lib/emphasis';
import { isNight } from '@/lib/night';
import { pagesOf } from '@/lib/useKingSol';

describe('King Sol pages', () => {
  it('fills his box before turning a page, and keeps every word', () => {
    const line = 'One sentence that is here. '.repeat(20).trim();
    const pages = pagesOf(line, 336);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[0]!.length).toBeGreaterThan(180);
    expect(pages.every((p) => p.endsWith('.'))).toBe(true);
    expect(pages.join(' ')).toBe(line);
  });

  it('counts the lines a list takes', () => {
    expect(pagesOf('a\nb\nc\nd\ne\nf\ng', 336)).toEqual(['a\nb\nc\nd\ne', 'f\ng']);
  });

  it('cuts a word that has no end in sight', () => {
    const pages = pagesOf('x'.repeat(600), 336);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.join('')).toBe('x'.repeat(600));
  });
});

describe('King Sol at night', () => {
  it('is in bed from 10 at night to 5 in the morning', () => {
    const at = (hour: number) => isNight(new Date(2027, 0, 1, hour));
    expect([21, 22, 0, 4, 5].map(at)).toEqual([false, true, true, true, false]);
  });

  it('still finds the places in the rig that the app adds to', () => {
    for (const [at] of RIG_ADDITIONS) expect(KING_SOL_RIG).toContain(at);
    expect(SOL_SCRIPT).toContain("key: 'asleep'");
    // The rig with the additions is still a script that reads.
    expect(() => new Function(SOL_SCRIPT)).not.toThrow();
  });
});

describe('bold figures', () => {
  it('keeps a figure bold wherever it lands', () => {
    expect(parts('Sisa **Rp 5.000** ya').map((p) => p.bold)).toEqual([false, true, false]);
    expect(emphasized('Sisa Rp 5.000 ya', ['Rp 5.000'])).toEqual(parts('Sisa **Rp 5.000** ya'));
  });
});

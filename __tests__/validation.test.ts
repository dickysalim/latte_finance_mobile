import { cleanName, passwordStrength, typedName, typedUsername, validation } from '@/lib/validation';

describe('validation rules (same as the worker)', () => {
  it('email', () => {
    for (const ok of ['alice@example.com', 'a.b+tag@mail.example.co.id']) expect(validation.email(ok)).toBeUndefined();
    for (const bad of ['', 'no-at', 'a@b', 'a@b.c', 'a..b@example.com', 'a@-example.com', 'a b@example.com', 'a@example.c0m'])
      expect(validation.email(bad)).toBe('Enter a valid email');
  });
  it('username', () => {
    for (const ok of ['abc', 'alice.smith', 'a1_b2']) expect(validation.username(ok)).toBeUndefined();
    for (const bad of ['ab', 'a'.repeat(21), 'Alice', 'al ice', '.alice', 'alice_', 'al..ice', 'al-ice'])
      expect(validation.username(bad)).toMatch(/^3 to 20 characters/);
  });
  it('name', () => {
    for (const ok of ['al', 'anne marie', 'josé garcía']) expect(validation.name(ok)).toBeUndefined();
    for (const bad of ['a', 'alice1', 'anne-marie', "o'neil", 'a'.repeat(51)]) expect(validation.name(bad)).toBeDefined();
  });
  it('password', () => {
    expect(validation.password('Sturdy-Pass-123')).toBeUndefined();
    expect(validation.password('abcdefg1')).toMatch(/^8 to 64/);
    expect(validation.password('Password123')).toBe('Too common, please pick another password');
    expect(validation.password('Alice-Rocks-1', 'alice')).toBe('Password must not contain your username');
    expect(validation.repeat('a', 'b')).toBe('Passwords do not match');
    expect(validation.repeat('a', 'a')).toBeUndefined();
  });
});

describe('strength meter', () => {
  it('goes Weak, Fair, Good, Strong', () => {
    expect(passwordStrength('').level).toBe(0);
    expect(passwordStrength('abc')).toEqual({ level: 1, label: 'Weak' });
    expect(passwordStrength('Abcdefg1')).toEqual({ level: 2, label: 'Fair' });
    expect(passwordStrength('Abcdefg1!')).toEqual({ level: 3, label: 'Good' });
    expect(passwordStrength('Abcdefghijk1')).toEqual({ level: 3, label: 'Good' });
    expect(passwordStrength('Abcdefghijk1!')).toEqual({ level: 4, label: 'Strong' });
  });
});

describe('what the fields keep while typing', () => {
  it('username: lowercase, no spaces or symbols except . and _, 20 at most', () => {
    expect(typedUsername('Al ice-Smith!.x_9')).toBe('alicesmith.x_9');
    expect(typedUsername('a'.repeat(30))).toHaveLength(20);
  });
  it('name: letters and single spaces', () => {
    expect(typedName(' Anne-Marie  de 2 Vries')).toBe('AnneMarie de Vries');
    expect(typedName('a'.repeat(60))).toHaveLength(50);
    expect(cleanName('  Anne   Marie ')).toBe('anne marie');
  });
});

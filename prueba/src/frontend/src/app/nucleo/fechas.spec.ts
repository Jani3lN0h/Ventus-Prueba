import { hoyEnSedes } from './fechas';

describe('hoyEnSedes', () => {
  it('usa el día de México y no el de UTC', () => {
    expect(hoyEnSedes(new Date('2027-03-16T05:59:59Z'))).toBe('2027-03-15');
    expect(hoyEnSedes(new Date('2027-03-16T06:00:00Z'))).toBe('2027-03-16');
  });
});

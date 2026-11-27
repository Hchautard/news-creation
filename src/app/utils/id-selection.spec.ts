import { IdSelection } from './id-selection';

describe('IdSelection', () => {
  it('coche puis décoche toutes les lignes visibles', () => {
    const s = new IdSelection();
    s.toggle(9);
    s.toggleAll([1, 2]);
    expect([...s.ids()].sort()).toEqual([1, 2, 9]);
    s.toggleAll([1, 2]);
    expect([...s.ids()]).toEqual([9]);
  });

  it('oublie les ids disparus', () => {
    const s = new IdSelection();
    s.toggleAll([1, 2, 3]);
    s.retain([2]);
    expect([...s.ids()]).toEqual([2]);
  });
});

import { favoriteId, favoritesFirst, toggleFavorite } from './favorites';

describe('favorites', () => {
  it('식별자는 "group:key"', () => {
    expect(favoriteId('honeyz', 'ohwayo')).toBe('honeyz:ohwayo');
  });

  it('toggleFavorite는 없으면 넣고 있으면 뺀다 (원본을 고치지 않는다)', () => {
    const ids = ['honeyz:ohwayo'];
    expect(toggleFavorite(ids, 'acaxia:hasiyo')).toEqual(['honeyz:ohwayo', 'acaxia:hasiyo']);
    expect(toggleFavorite(ids, 'honeyz:ohwayo')).toEqual([]);
    expect(ids).toEqual(['honeyz:ohwayo']);
  });

  it('favoritesFirst는 최애를 앞으로 올리되 각 묶음의 순서를 유지한다', () => {
    const items = ['a', 'b', 'c', 'd'];
    expect(favoritesFirst(items, ['d', 'b'], (x) => x)).toEqual(['b', 'd', 'a', 'c']);
    expect(favoritesFirst(items, [], (x) => x)).toEqual(items);
  });
});

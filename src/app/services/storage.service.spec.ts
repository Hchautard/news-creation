import { pathInBucket } from './storage.service';

describe('pathInBucket', () => {
  it("extrait le chemin d'une URL publique du bucket", () => {
    expect(pathInBucket('https://x.supabase.co/storage/v1/object/public/news-images/abc%20d.webp?t=1')).toBe('abc d.webp');
  });

  it('ignore les images hébergées ailleurs', () => {
    expect(pathInBucket('https://exemple.fr/image.webp')).toBeNull();
    expect(pathInBucket('https://x.supabase.co/storage/v1/object/public/autre/abc.webp')).toBeNull();
  });
});

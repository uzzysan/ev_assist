// Konfiguracja sponsora projektu — maksymalnie jeden sponsor, bez rotacji.
// null = pusty stan publiczny (obecna karta „Ta strona będzie zawsze darmowa”).
// Po pozyskaniu sponsora ustaw obiekt:
//   { name: 'Nazwa sponsora', logo: '/sponsors/nazwa.svg', url: 'https://…' }
// Nazwa firmy jest też tekstem alternatywnym logo.
export const SPONSOR: { name: string; logo: string; url: string } | null = null;

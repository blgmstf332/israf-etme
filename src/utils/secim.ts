// Listelerde çoklu seçim için saf yardımcılar.

// Kaydı seçime ekler; zaten seçiliyse çıkarır.
export function secimiDegistir(secili: readonly string[], id: string): string[] {
  return secili.includes(id) ? secili.filter((s) => s !== id) : [...secili, id];
}

// Yalnızca hâlâ listede görünen kayıtları bırakır. Böylece filtre değişince ya da
// kayıt silinince görünmeyen bir kayıt yanlışlıkla silinmez.
export function gecerliSecim(secili: readonly string[], gorunenIdler: readonly string[]): string[] {
  const gorunen = new Set(gorunenIdler);
  return secili.filter((id) => gorunen.has(id));
}

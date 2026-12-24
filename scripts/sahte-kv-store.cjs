// Testlerde expo-sqlite/kv-store yerine kullanılan bellek içi depo.
const depo = new Map();
module.exports = {
  default: {
    getItem: async (k) => (depo.has(k) ? depo.get(k) : null),
    setItem: async (k, v) => void depo.set(k, v),
    removeItem: async (k) => void depo.delete(k),
  },
};

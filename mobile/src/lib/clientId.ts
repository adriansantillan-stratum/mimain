import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Identificador aleatorio de esta instalación. El proxy lo usa solo para repartir
 * su límite de consultas: no dice quién eres ni se relaciona con tu cuenta de Riot.
 */
const KEY = 'mimain.clientId';

let cached: Promise<string> | undefined;

function randomHex(bytes: number): string {
  let out = '';
  for (let i = 0; i < bytes; i++) out += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
  return out;
}

async function loadOrCreate(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return saved;
  } catch {
    // Sin almacenamiento, se usa uno nuevo en esta sesión.
  }
  const id = randomHex(16);
  try {
    await AsyncStorage.setItem(KEY, id);
  } catch {
    // Si no se puede guardar, el próximo arranque generará otro: no pasa nada grave.
  }
  return id;
}

export function getClientId(): Promise<string> {
  cached ??= loadOrCreate();
  return cached;
}

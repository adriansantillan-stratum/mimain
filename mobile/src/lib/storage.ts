import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export type SavedAccount = {
  gameName: string;
  tagLine: string;
  platform: string;
  puuid?: string;
  demo?: boolean;
  /** Entró con su cuenta de Riot (RSO): Riot confirmó que la cuenta es suya. */
  verified?: boolean;
};

const KEY = 'mimain.account';

async function loadAccount(): Promise<SavedAccount | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedAccount) : null;
  } catch {
    return null;
  }
}

export function useSavedAccount() {
  return useQuery({ queryKey: ['account'], queryFn: loadAccount, staleTime: Infinity });
}

export function useAccountActions() {
  const qc = useQueryClient();
  return {
    async save(account: SavedAccount) {
      await AsyncStorage.setItem(KEY, JSON.stringify(account));
      qc.setQueryData(['account'], account);
    },
    /** «Cerrar sesión»: olvida la cuenta guardada y los datos en memoria. */
    async signOut() {
      await AsyncStorage.removeItem(KEY);
      qc.removeQueries({ queryKey: ['profile'] });
      qc.setQueryData(['account'], null);
    },
  };
}

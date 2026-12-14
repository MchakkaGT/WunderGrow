import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const SOUND_KEY = '@wundergrow/sound';

export function useSoundEnabled(): boolean {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(SOUND_KEY).then((val) => {
      if (val !== null) setEnabled(val === 'true');
    });
  }, []);

  return enabled;
}

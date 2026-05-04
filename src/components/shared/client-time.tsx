// ClientTime component to safely render time/date on client only
import { useEffect, useState } from 'react';

type ClientTimeProps = {
  time: string | number | Date;
  format: 'time' | 'date' | 'datetime';
};

export function ClientTime({ time, format }: ClientTimeProps) {
  const [value, setValue] = useState('');
  useEffect(() => {
    const date = new Date(time);
    let formatted = '';
    if (format === 'time') {
      formatted = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (format === 'date') {
      formatted = date.toLocaleDateString();
    } else {
      formatted = date.toLocaleString();
    }
    setValue(formatted);
  }, [time, format]);
  return <>{value}</>;
}
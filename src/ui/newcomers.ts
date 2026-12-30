import { useEffect, useRef } from 'preact/hooks';

/** Listede ilk kez görülen bir kimlik olduğunda `onNew` çağrılır; sayfa açıldığında zaten orada olanlar sayılmaz. */
export function useNewcomers(ids: string[], onNew: () => void) {
  const seen = useRef(ids);
  useEffect(() => {
    const fresh = ids.some((id) => !seen.current.includes(id));
    seen.current = ids;
    if (fresh) onNew();
  }, [ids.join()]);
}

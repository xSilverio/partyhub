// TV arayüzü 1280×720 ölçüsünde tasarlanır ve ekrana göre tümüyle büyütülür/küçültülür.
// En-boy oranı farklıysa fazla alan boş kalmaz, sahne ve sütun genişler. F11 bir 'resize' olayıdır.
import { useEffect, useState } from 'preact/hooks';

export const fit = (w: number, h: number) => {
  const zoom = Math.min(w / 1280, h / 720) || 1;
  return { zoom, width: w / zoom, height: h / zoom };
};

export function useTvScale() {
  const [size, setSize] = useState(() => fit(innerWidth, innerHeight));
  useEffect(() => {
    const update = () => setSize(fit(innerWidth, innerHeight));
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  return { zoom: size.zoom, width: `${size.width}px`, height: `${size.height}px` };
}

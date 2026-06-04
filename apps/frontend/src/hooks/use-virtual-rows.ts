import { useCallback, useMemo, useState } from "react";
import type { UIEvent } from "react";

type VirtualRowsOptions = {
  count: number;
  rowHeight: number;
  viewportHeight: number;
  overscan?: number;
};

export const useVirtualRows = ({ count, rowHeight, viewportHeight, overscan = 6 }: VirtualRowsOptions) => {
  const [scrollTop, setScrollTop] = useState(0);

  const onScroll = useCallback((event: UIEvent<HTMLElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  return useMemo(() => {
    const visibleCount = Math.ceil(viewportHeight / rowHeight);
    const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const endIndex = Math.min(count, startIndex + visibleCount + overscan * 2);

    return {
      onScroll,
      startIndex,
      endIndex,
      topPadding: startIndex * rowHeight,
      bottomPadding: Math.max(0, (count - endIndex) * rowHeight)
    };
  }, [count, onScroll, overscan, rowHeight, scrollTop, viewportHeight]);
};

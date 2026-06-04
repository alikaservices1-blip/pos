import { Card } from "./card";
import { memo, useMemo } from "react";
import type { ReactNode } from "react";
import { Skeleton } from "./skeleton";
import { cn } from "../../lib/utils";
import { useVirtualRows } from "../../hooks/use-virtual-rows";

type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string; headerClassName?: string };

type DataTableProps<T> = {
  data: T[];
  columns: Column<T>[];
  empty?: string;
  isLoading?: boolean;
  getRowKey?: (row: T, index: number) => string;
  virtualize?: boolean;
  rowHeight?: number;
  maxBodyHeight?: number;
};

const DataTableComponent = <T,>({
  data,
  columns,
  empty = "Tidak ada data",
  isLoading = false,
  getRowKey,
  virtualize = data.length > 100,
  rowHeight = 48,
  maxBodyHeight = 520
}: DataTableProps<T>) => {
  const shouldVirtualize = virtualize && !isLoading && data.length > 0;
  const viewportHeight = Math.min(maxBodyHeight, data.length * rowHeight);
  const virtualRows = useVirtualRows({ count: data.length, rowHeight, viewportHeight });
  const visibleRows = useMemo(
    () => (shouldVirtualize ? data.slice(virtualRows.startIndex, virtualRows.endIndex) : data),
    [data, shouldVirtualize, virtualRows.endIndex, virtualRows.startIndex]
  );

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <div className={shouldVirtualize ? "overflow-y-auto" : undefined} style={shouldVirtualize ? { maxHeight: maxBodyHeight } : undefined} onScroll={shouldVirtualize ? virtualRows.onScroll : undefined}>
          <table className="w-full min-w-[760px] table-fixed text-left text-sm">
            <thead className="sticky top-0 z-10 bg-muted text-xs uppercase text-muted-foreground">
              <tr>
                {columns.map((column) => (
                  <th key={column.header} className={cn("px-4 py-3 font-semibold", column.headerClassName)}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-t">
                    {columns.map((column) => (
                      <td key={column.header} className="px-4 py-3">
                        <Skeleton className="h-5 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : visibleRows.length ? (
                <>
                  {shouldVirtualize && virtualRows.topPadding ? (
                    <tr aria-hidden="true">
                      <td colSpan={columns.length} style={{ height: virtualRows.topPadding, padding: 0 }} />
                    </tr>
                  ) : null}
                  {visibleRows.map((row, visibleIndex) => {
                    const rowIndex = shouldVirtualize ? virtualRows.startIndex + visibleIndex : visibleIndex;

                    return (
                      <tr key={getRowKey?.(row, rowIndex) ?? rowIndex} className="border-t transition hover:bg-muted/40" style={shouldVirtualize ? { height: rowHeight } : undefined}>
                        {columns.map((column) => (
                          <td key={column.header} className={cn("truncate px-4 py-3 align-middle", column.className)}>
                            {column.cell(row)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {shouldVirtualize && virtualRows.bottomPadding ? (
                    <tr aria-hidden="true">
                      <td colSpan={columns.length} style={{ height: virtualRows.bottomPadding, padding: 0 }} />
                    </tr>
                  ) : null}
                </>
              ) : (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                    {empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
};

export const DataTable = memo(DataTableComponent) as typeof DataTableComponent;

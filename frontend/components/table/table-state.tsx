import { TableCell, TableRow } from "@/components/ui/table";

type TableStateProps = {
  colSpan: number;
  message: string;
};

export function TableState({ colSpan, message }: TableStateProps) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className="py-8 text-center text-sm text-muted-foreground"
      >
        {message}
      </TableCell>
    </TableRow>
  );
}


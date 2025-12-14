import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package } from "lucide-react";
import { getLetterBreakdown } from "@/lib/database";
import type { InventoryItem } from "@/lib/database";

interface InventoryCardProps {
  item: InventoryItem;
  onCardClick: (itemId: string) => void;
  locationFilter?: string;
}

export const InventoryCard = ({ item, onCardClick, locationFilter = "All Stock" }: InventoryCardProps) => {
  // Fetch letter breakdown for this item
  const { data: breakdown } = useQuery({
    queryKey: ["letterBreakdown", item.id, locationFilter],
    queryFn: () => getLetterBreakdown(item.id, locationFilter),
  });

  // Calculate totals from letter breakdown
  const totalStock = breakdown?.letters.reduce((sum, l) => sum + l.quantity, 0) || 0;
  const lowStockCount = breakdown?.letters.filter(l => l.quantity < 4 && l.quantity > 0).length || 0;
  const outOfStockCount = breakdown?.letters.filter(l => l.quantity === 0).length || 0;

  const getStockStatus = (total: number, reorderLevel: number) => {
    if (total === 0) return { label: "Out of Stock", variant: "destructive" as const, color: "text-destructive" };
    if (total <= reorderLevel) return { label: "Low Stock", variant: "default" as const, color: "text-yellow-500" };
    return { label: "In Stock", variant: "default" as const, color: "text-green-500" };
  };

  const status = getStockStatus(totalStock, item.reorder_level);

  return (
    <Card
      key={item.id}
      className="cursor-pointer hover:shadow-lg transition-shadow"
      onClick={() => onCardClick(item.id)}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{item.item_name}</CardTitle>
        <Package className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold">{totalStock}</span>
            <Badge variant={status.variant} className={status.color}>
              {status.label}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{item.unit}</span>
            <span>Reorder at: {item.reorder_level}</span>
          </div>
          {lowStockCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-yellow-500">
              <AlertTriangle className="h-3 w-3" />
              <span>{lowStockCount} letters in low stock</span>
            </div>
          )}
          {outOfStockCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-destructive">
              <AlertTriangle className="h-3 w-3" />
              <span>{outOfStockCount} letters out of stock</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

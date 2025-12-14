import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, AlertTriangle, Package } from "lucide-react";
import { LetterBreakdown as LetterBreakdownType } from "@/lib/database";

interface LetterBreakdownProps {
  breakdown: LetterBreakdownType;
  onBack: () => void;
}

export const LetterBreakdown = ({ breakdown, onBack }: LetterBreakdownProps) => {
  const letters = breakdown.letters.filter(l => /[A-Z]/.test(l.letter));
  const numbers = breakdown.letters.filter(l => /[0-9]/.test(l.letter));

  const totalStock = breakdown.letters.reduce((sum, l) => sum + l.quantity, 0);
  const lowStockItems = breakdown.letters.filter(l => l.quantity < 4 && l.quantity > 0);
  const outOfStockItems = breakdown.letters.filter(l => l.quantity === 0);

  const getStockColor = (quantity: number) => {
    if (quantity === 0) return "text-destructive";
    if (quantity < 4) return "text-destructive";
    return "text-green-500";
  };

  return (
    <Card className="border-border/50">
      <CardHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={onBack}
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <CardTitle>{breakdown.item_name}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Letter Breakdown
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-muted-foreground" />
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Stock</p>
                <p className="text-2xl font-bold">{totalStock}</p>
              </div>
            </div>
          </div>

          {/* Low Stock Alert Section */}
          {(lowStockItems.length > 0 || outOfStockItems.length > 0) && (
            <div className="flex gap-3">
              {outOfStockItems.length > 0 && (
                <div className="flex-1 bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                    <p className="text-sm font-semibold text-destructive">Out of Stock ({outOfStockItems.length})</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {outOfStockItems.map(item => (
                      <Badge key={item.letter} variant="destructive" className="text-xs">
                        {item.letter}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {lowStockItems.length > 0 && (
                <div className="flex-1 bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                    <p className="text-sm font-semibold text-destructive">Low Stock - Below 4 ({lowStockItems.length})</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {lowStockItems.map(item => (
                      <Badge key={item.letter} variant="destructive" className="text-xs">
                        {item.letter} ({item.quantity})
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Letters Section */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Letters (A-Z)</h3>
          <div className="grid grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-3">
            {letters.map((letterStock) => (
              <div
                key={letterStock.letter}
                className="flex flex-col items-center justify-center p-3 border border-border/50 rounded-lg hover:border-border hover:shadow-sm transition-all"
              >
                <span className="text-lg font-bold mb-1">{letterStock.letter}</span>
                <span className={`text-sm font-semibold ${getStockColor(letterStock.quantity)}`}>
                  {letterStock.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Numbers Section */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Numbers (1-9)</h3>
          <div className="grid grid-cols-6 md:grid-cols-8 lg:grid-cols-9 gap-3">
            {numbers.map((letterStock) => (
              <div
                key={letterStock.letter}
                className="flex flex-col items-center justify-center p-3 border border-border/50 rounded-lg hover:border-border hover:shadow-sm transition-all"
              >
                <span className="text-lg font-bold mb-1">{letterStock.letter}</span>
                <span className={`text-sm font-semibold ${getStockColor(letterStock.quantity)}`}>
                  {letterStock.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="pt-4 border-t border-border/50">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-muted-foreground">Total Letters</p>
              <p className="text-2xl font-bold">{letters.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Numbers</p>
              <p className="text-2xl font-bold">{numbers.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Stock</p>
              <p className="text-2xl font-bold">
                {breakdown.letters.reduce((sum, l) => sum + l.quantity, 0)}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

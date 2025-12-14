import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight, CheckCircle2, Package } from "lucide-react";
import { getInventory, getLetterBreakdown, updateLetterQuantity, InventoryItem } from "@/lib/database";
import { useToast } from "@/hooks/use-toast";

interface StockTakeProps {
  onBack: () => void;
}

export const StockTake = ({ onBack }: StockTakeProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [editedQuantities, setEditedQuantities] = useState<Record<string, number>>({});
  const [locationFilter, setLocationFilter] = useState<string | null>(null);
  const [showLocationSelector, setShowLocationSelector] = useState(true);

  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: getInventory,
  });

  const currentItem = inventory?.[currentIndex];

  const { data: breakdown } = useQuery({
    queryKey: ["letterBreakdown", currentItem?.id, locationFilter],
    queryFn: () => getLetterBreakdown(currentItem!.id, locationFilter!),
    enabled: !!currentItem && !!locationFilter,
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!currentItem || !breakdown) return;

      for (const [letter, quantity] of Object.entries(editedQuantities)) {
        await updateLetterQuantity(currentItem.id, letter, quantity, locationFilter);
      }
    },
    onSuccess: () => {
      toast({ title: "Stock updated successfully!" });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["letterBreakdown"] });
      setEditedQuantities({});

      // Move to next item or finish
      if (inventory && currentIndex < inventory.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        toast({ title: "Stock take complete!", description: "All inventory items have been updated." });
        onBack();
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error updating stock",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleQuantityChange = (letter: string, value: string) => {
    const qty = parseInt(value) || 0;
    setEditedQuantities(prev => ({
      ...prev,
      [letter]: qty
    }));
  };

  const getDisplayQuantity = (letter: string, originalQty: number) => {
    return editedQuantities[letter] !== undefined ? editedQuantities[letter] : originalQty;
  };

  const handleNext = () => {
    updateMutation.mutate();
  };

  const handleSkip = () => {
    setEditedQuantities({});
    if (inventory && currentIndex < inventory.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      toast({ title: "Stock take complete!" });
      onBack();
    }
  };

  const handleLocationSelect = (location: string) => {
    setLocationFilter(location);
    setShowLocationSelector(false);
  };

  // Location Selection Screen
  if (showLocationSelector) {
    return (
      <Card className="border-2 border-primary/50 shadow-lg max-w-2xl mx-auto">
        <CardHeader className="bg-primary/5">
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
                <CardTitle className="text-2xl">Stock Take Location</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Where would you like to perform a stock take?
                </p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-8 pb-8">
          <div className="space-y-4">
            <Button
              onClick={() => handleLocationSelect("Geo HQ")}
              variant="outline"
              className="w-full h-24 text-lg font-semibold hover:bg-primary/10 hover:border-primary transition-all"
            >
              <div className="flex flex-col items-center gap-2">
                <Package className="w-8 h-8" />
                <span>Geo HQ</span>
              </div>
            </Button>
            <Button
              onClick={() => handleLocationSelect("Harry HQ")}
              variant="outline"
              className="w-full h-24 text-lg font-semibold hover:bg-primary/10 hover:border-primary transition-all"
            >
              <div className="flex flex-col items-center gap-2">
                <Package className="w-8 h-8" />
                <span>Harry HQ</span>
              </div>
            </Button>
            <Button
              onClick={() => handleLocationSelect("All Stock")}
              variant="outline"
              className="w-full h-24 text-lg font-semibold hover:bg-primary/10 hover:border-primary transition-all"
            >
              <div className="flex flex-col items-center gap-2">
                <Package className="w-8 h-8" />
                <span>All Stock</span>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!inventory || !currentItem || !breakdown) {
    return <div>Loading...</div>;
  }

  const letters = breakdown.letters.filter(l => /[A-Z]/.test(l.letter));
  const numbers = breakdown.letters.filter(l => /[0-9]/.test(l.letter));
  const totalStock = breakdown.letters.reduce((sum, l) => sum + getDisplayQuantity(l.letter, l.quantity), 0);
  const hasChanges = Object.keys(editedQuantities).length > 0;

  return (
    <Card className="border-2 border-primary/50 shadow-lg">
      <CardHeader className="bg-primary/5">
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
                <CardTitle className="text-xl">Stock Take Mode</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {currentItem.item_name} - Item {currentIndex + 1} of {inventory.length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-base px-4 py-2">
                📍 {locationFilter}
              </Badge>
              <Badge variant="default" className="bg-primary text-base px-4 py-2">
                EDIT MODE
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1 bg-background rounded-lg p-3 border border-border/50">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Current Total Stock - {locationFilter}</p>
                  <p className="text-2xl font-bold">{totalStock}</p>
                </div>
              </div>
            </div>
            {hasChanges && (
              <Badge variant="secondary" className="text-sm">
                {Object.keys(editedQuantities).length} changes pending
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Letters Section */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Letters (A-Z)</h3>
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {letters.map((letterStock) => {
              const displayQty = getDisplayQuantity(letterStock.letter, letterStock.quantity);
              const hasChanged = editedQuantities[letterStock.letter] !== undefined;

              return (
                <div
                  key={letterStock.letter}
                  className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg transition-all ${
                    hasChanged ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/50'
                  }`}
                >
                  <span className="text-lg font-bold mb-2">{letterStock.letter}</span>
                  <Input
                    type="number"
                    min="0"
                    value={displayQty}
                    onChange={(e) => handleQuantityChange(letterStock.letter, e.target.value)}
                    className="h-8 text-center font-semibold"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Numbers Section */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Numbers (0-9)</h3>
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {numbers.map((letterStock) => {
              const displayQty = getDisplayQuantity(letterStock.letter, letterStock.quantity);
              const hasChanged = editedQuantities[letterStock.letter] !== undefined;

              return (
                <div
                  key={letterStock.letter}
                  className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg transition-all ${
                    hasChanged ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/50'
                  }`}
                >
                  <span className="text-lg font-bold mb-2">{letterStock.letter}</span>
                  <Input
                    type="number"
                    min="0"
                    value={displayQty}
                    onChange={(e) => handleQuantityChange(letterStock.letter, e.target.value)}
                    className="h-8 text-center font-semibold"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-border/50">
          <Button
            variant="outline"
            onClick={handleSkip}
            className="flex-1"
            disabled={updateMutation.isPending}
          >
            Skip (No Changes)
          </Button>
          <Button
            onClick={handleNext}
            className="flex-1"
            disabled={updateMutation.isPending || !hasChanges}
          >
            {currentIndex < inventory.length - 1 ? (
              <>
                Save & Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            ) : (
              <>
                Save & Complete
                <CheckCircle2 className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

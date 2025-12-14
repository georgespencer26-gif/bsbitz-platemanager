import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ClipboardList, PackagePlus } from "lucide-react";
import { getInventory, getLetterBreakdown } from "@/lib/database";
import { LetterBreakdown } from "./LetterBreakdown";
import { InventoryCard } from "./InventoryCard";
import { StockTake } from "./StockTake";
import { AddStockOrder } from "./AddStockOrder";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";

export const InventoryList = () => {
  const { user } = useAuth();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isStockTakeMode, setIsStockTakeMode] = useState(false);
  const [isAddStockMode, setIsAddStockMode] = useState(false);
  const [locationFilter, setLocationFilter] = useState<string>(user?.location || "All Stock");

  const { data: inventory, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const data = await getInventory();
      return data.sort((a, b) => a.item_name.localeCompare(b.item_name));
    },
  });

  const handleStockTake = () => {
    setIsStockTakeMode(true);
  };

  const handleAddStock = () => {
    setIsAddStockMode(true);
  };

  const handleCardClick = (itemId: string) => {
    setSelectedItemId(itemId);
  };

  // Fetch letter breakdown for selected item
  const { data: breakdown } = useQuery({
    queryKey: ["letterBreakdown", selectedItemId, locationFilter],
    queryFn: () => getLetterBreakdown(selectedItemId!, locationFilter),
    enabled: !!selectedItemId && !isStockTakeMode && !isAddStockMode,
  });

  // Stock Take Mode
  if (isStockTakeMode) {
    return (
      <div className="space-y-8">
        <StockTake onBack={() => setIsStockTakeMode(false)} />
      </div>
    );
  }

  // Add Stock Order Mode
  if (isAddStockMode) {
    return (
      <div className="space-y-8">
        <AddStockOrder onBack={() => setIsAddStockMode(false)} />
      </div>
    );
  }

  // Letter Breakdown View (when clicking a card)
  if (selectedItemId && breakdown) {
    return (
      <div className="space-y-8">
        <LetterBreakdown
          breakdown={breakdown}
          onBack={() => setSelectedItemId(null)}
        />
      </div>
    );
  }

  // Main Inventory View
  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl font-bold">Inventory</h1>
            <p className="text-muted-foreground hidden sm:inline">Manage your number plate materials and components</p>
          </div>
        </div>
        <div className="flex gap-2 w-full">
          <Button onClick={handleAddStock} variant="outline" className="flex-1 sm:flex-none">
            <PackagePlus className="w-4 h-4 mr-2" />
            New Stock Order
          </Button>
          <Button onClick={handleStockTake} variant="outline" className="flex-1 sm:flex-none">
            <ClipboardList className="w-4 h-4 mr-2" />
            Stock Take
          </Button>
        </div>
      </div>

      <Tabs value={locationFilter} onValueChange={setLocationFilter} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="All Stock">All Stock</TabsTrigger>
          <TabsTrigger value="Geo HQ">Geo HQ</TabsTrigger>
          <TabsTrigger value="Harry HQ">Harry HQ</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {inventory?.map((item) => {
            return (
              <InventoryCard
                key={item.id}
                item={item}
                onCardClick={handleCardClick}
                locationFilter={locationFilter}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

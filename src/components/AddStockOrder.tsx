import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Package } from "lucide-react";
import { getInventory, getLetterBreakdown, updateLetterQuantity } from "@/lib/database";
import { useToast } from "@/hooks/use-toast";

interface StockEntry {
  id: string;
  letter: string;
  quantity: number;
}

interface AddStockOrderProps {
  onBack: () => void;
}

export const AddStockOrder = ({ onBack }: AddStockOrderProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedItemId, setSelectedItemId] = useState("");
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [newLetter, setNewLetter] = useState("");
  const [newQuantity, setNewQuantity] = useState("");

  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: getInventory,
  });

  const addStockMutation = useMutation({
    mutationFn: async () => {
      if (!selectedItemId) throw new Error("Please select an inventory item");
      if (stockEntries.length === 0) throw new Error("Please add at least one stock entry");

      const breakdown = await getLetterBreakdown(selectedItemId);
      if (!breakdown) throw new Error("Could not fetch letter breakdown");

      for (const entry of stockEntries) {
        const currentLetter = breakdown.letters.find(l => l.letter === entry.letter.toUpperCase());
        if (currentLetter) {
          const newQty = currentLetter.quantity + entry.quantity;
          await updateLetterQuantity(selectedItemId, entry.letter.toUpperCase(), newQty);
        }
      }
    },
    onSuccess: () => {
      toast({
        title: "Stock added successfully!",
        description: `Added ${stockEntries.length} letter(s) to inventory.`
      });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["letterBreakdown"] });

      // Reset form
      setStockEntries([]);
      setSelectedItemId("");
      setNewLetter("");
      setNewQuantity("");
    },
    onError: (error: any) => {
      toast({
        title: "Error adding stock",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddEntry = () => {
    if (!newLetter || !newQuantity) {
      toast({
        title: "Missing information",
        description: "Please enter both letter and quantity",
        variant: "destructive",
      });
      return;
    }

    const qty = parseInt(newQuantity);
    if (isNaN(qty) || qty <= 0) {
      toast({
        title: "Invalid quantity",
        description: "Quantity must be a positive number",
        variant: "destructive",
      });
      return;
    }

    // Check if letter is valid (A-Z or 0-9)
    const upperLetter = newLetter.toUpperCase();
    if (!/^[A-Z0-9]$/.test(upperLetter)) {
      toast({
        title: "Invalid letter",
        description: "Please enter a single letter (A-Z) or number (0-9)",
        variant: "destructive",
      });
      return;
    }

    // Check if letter already in entries
    const existing = stockEntries.find(e => e.letter === upperLetter);
    if (existing) {
      // Update quantity
      setStockEntries(prev => prev.map(e =>
        e.letter === upperLetter
          ? { ...e, quantity: e.quantity + qty }
          : e
      ));
    } else {
      // Add new entry
      setStockEntries(prev => [...prev, {
        id: Date.now().toString(),
        letter: upperLetter,
        quantity: qty
      }]);
    }

    // Reset inputs
    setNewLetter("");
    setNewQuantity("");
  };

  const handleRemoveEntry = (id: string) => {
    setStockEntries(prev => prev.filter(e => e.id !== id));
  };

  const handleSubmit = () => {
    addStockMutation.mutate();
  };

  const totalItems = stockEntries.reduce((sum, e) => sum + e.quantity, 0);

  return (
    <Card className="border-border/50">
      <CardHeader>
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
              <CardTitle className="text-xl">New Stock Order</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Add stock from supplier orders
              </p>
            </div>
          </div>
          {stockEntries.length > 0 && (
            <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-lg">
              <Package className="w-5 h-5 text-primary" />
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Total Items</p>
                <p className="text-xl font-bold text-primary">{totalItems}</p>
              </div>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Select Inventory Item */}
        <div className="space-y-2">
          <Label htmlFor="inventoryItem">Letter Style</Label>
          <Select value={selectedItemId} onValueChange={setSelectedItemId}>
            <SelectTrigger id="inventoryItem" className="bg-secondary/50 border-border/50">
              <SelectValue placeholder="Select letter style" />
            </SelectTrigger>
            <SelectContent>
              {inventory?.map(item => (
                <SelectItem key={item.id} value={item.id}>
                  {item.item_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Add Stock Entry */}
        <div className="border border-border/50 rounded-lg p-4 bg-secondary/20">
          <h3 className="text-sm font-medium mb-3">Add Letters/Numbers</h3>
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="letter" className="text-xs">Letter/Number</Label>
              <Input
                id="letter"
                placeholder="A, B, 1, 2..."
                value={newLetter}
                onChange={(e) => setNewLetter(e.target.value.toUpperCase())}
                maxLength={1}
                className="uk-plate-font text-lg text-center"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="quantity" className="text-xs">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                placeholder="10"
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAddEntry} size="icon">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Stock Entries List */}
        {stockEntries.length > 0 && (
          <div className="border border-border/50 rounded-lg p-4">
            <h3 className="text-sm font-medium mb-3">Stock to Add</h3>
            <div className="space-y-2">
              {stockEntries.sort((a, b) => a.letter.localeCompare(b.letter)).map(entry => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between bg-secondary/30 p-3 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="uk-plate-font text-2xl font-bold w-8">
                      {entry.letter}
                    </span>
                    <span className="text-muted-foreground">×</span>
                    <span className="text-lg font-semibold">
                      {entry.quantity}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveEntry(entry.id)}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-border/50">
          <Button
            variant="outline"
            onClick={onBack}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1"
            disabled={!selectedItemId || stockEntries.length === 0 || addStockMutation.isPending}
          >
            {addStockMutation.isPending ? "Adding Stock..." : "Add Stock to Inventory"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

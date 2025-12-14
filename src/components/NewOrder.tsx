import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { getInventory, addOrder, updateInventoryItem } from "@/lib/database";

export const NewOrder = () => {
  const [customerName, setCustomerName] = useState("");
  const [plateText, setPlateText] = useState("");
  const [plateSize, setPlateSize] = useState("");
  const [plateStyle, setPlateStyle] = useState("");
  const [quantity, setQuantity] = useState("1");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      return getInventory();
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      // Generate order number
      const orderNumber = `ORD-${Date.now()}`;

      // Create order
      const order = addOrder({
        order_number: orderNumber,
        customer_name: orderData.customerName,
        plate_text: orderData.plateText,
        plate_size: orderData.plateSize,
        plate_style: orderData.plateStyle,
        quantity: parseInt(orderData.quantity),
        status: "pending",
      });

      // Calculate materials needed based on plate style
      const materialsNeeded = calculateMaterials(orderData.plateStyle, parseInt(orderData.quantity));

      // Deduct from inventory
      for (const material of materialsNeeded) {
        const inventoryItem = inventory?.find((item) => item.item_name === material.name);
        if (inventoryItem) {
          const newQuantity = inventoryItem.quantity - material.quantity;
          updateInventoryItem(inventoryItem.id, { quantity: newQuantity });
        }
      }

      return order;
    },
    onSuccess: () => {
      toast({ title: "Order created successfully!", description: "Inventory has been updated" });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      // Reset form
      setCustomerName("");
      setPlateText("");
      setPlateSize("");
      setPlateStyle("");
      setQuantity("1");
    },
    onError: (error: any) => {
      toast({
        title: "Error creating order",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const calculateMaterials = (style: string, qty: number) => {
    // Simple calculation - adjust based on your business logic
    const letterCount = plateText.length;
    const materials = [];

    if (style === "3D") {
      materials.push({ name: "3D Letters - Chrome", quantity: letterCount * qty });
    } else if (style === "4D") {
      materials.push({ name: "4D Letters - Black", quantity: letterCount * qty });
    }

    materials.push({ name: "Acrylic Backing - Standard", quantity: qty });
    materials.push({ name: "Fixing Pads", quantity: 4 * qty });

    return materials;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOrderMutation.mutate({
      customerName,
      plateText,
      plateSize,
      plateStyle,
      quantity,
    });
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">New Order</h1>
        <p className="text-muted-foreground">Create a new number plate order</p>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="customer">Customer Name</Label>
              <Input
                id="customer"
                placeholder="Enter customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                className="bg-secondary/50 border-border/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="plate">Plate Text</Label>
              <Input
                id="plate"
                placeholder="e.g., ABC 123"
                value={plateText}
                onChange={(e) => setPlateText(e.target.value.toUpperCase())}
                required
                className="bg-secondary/50 border-border/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="size">Plate Size</Label>
                <Select value={plateSize} onValueChange={setPlateSize} required>
                  <SelectTrigger id="size" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Standard">Standard</SelectItem>
                    <SelectItem value="Large">Large</SelectItem>
                    <SelectItem value="Small">Small</SelectItem>
                    <SelectItem value="Custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="style">Plate Style</Label>
                <Select value={plateStyle} onValueChange={setPlateStyle} required>
                  <SelectTrigger id="style" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3D">3D</SelectItem>
                    <SelectItem value="4D">4D</SelectItem>
                    <SelectItem value="Standard">Standard</SelectItem>
                    <SelectItem value="Show Plates">Show Plates</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="bg-secondary/50 border-border/50"
              />
            </div>

            <Button type="submit" className="w-full" disabled={createOrderMutation.isPending}>
              {createOrderMutation.isPending && <Loader2 className="mr-2 w-4 h-4 animate-spin" />}
              Create Order
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Clock, Package, Plus, DollarSign, Trash2, PackagePlus, AlertCircle } from "lucide-react";
import { getOrders, updateOrder, addOrder, deleteOrder, Order, getExpenditures, addExpenditure, deleteExpenditure, Expenditure, getInventory, getLetterBreakdown, updateLetterQuantity, depleteStockForOrder, checkStockAvailability, restoreStockForOrder } from "@/lib/database";
import { OrdersTable } from "./OrdersTable";
import { ExpendituresTable } from "./ExpendituresTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";

export const Sales = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("pending");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isExpenditureDialogOpen, setIsExpenditureDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "table" | "expenditures">("cards");
  const [tableFilter, setTableFilter] = useState<"all" | "pending" | "fulfilled">("all");
  const [locationFilter, setLocationFilter] = useState<string>("All Locations");

  // Expenditure form state
  const [expenditureName, setExpenditureName] = useState("");
  const [expenditureDescription, setExpenditureDescription] = useState("");
  const [expenditureAmount, setExpenditureAmount] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<"monthly" | "annually">("monthly");
  const [recurringUntilDate, setRecurringUntilDate] = useState("");

  // Form state
  const [saleType, setSaleType] = useState<"legal" | "show" | null>(null);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [registration, setRegistration] = useState("");
  const [letterStyle, setLetterStyle] = useState("");
  const [plateSize, setPlateSize] = useState("");
  const [stickyPads, setStickyPads] = useState("None");
  const [border, setBorder] = useState("None");
  const [income, setIncome] = useState("");
  const [expenditure, setExpenditure] = useState("");
  const [pointOfSale, setPointOfSale] = useState("");
  const [paid, setPaid] = useState(false);
  const [notes, setNotes] = useState("");
  const [location, setLocation] = useState(user?.location || "Geo HQ");

  // Stock availability state
  const [stockCheck, setStockCheck] = useState<{
    available: boolean;
    missing: string[];
    insufficient: Array<{ letter: string; needed: number; available: number }>;
  } | null>(null);
  const [isCheckingStock, setIsCheckingStock] = useState(false);

  // Order detail dialog state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Add stock dialog state
  const [isAddStockDialogOpen, setIsAddStockDialogOpen] = useState(false);
  const [stockQuantities, setStockQuantities] = useState<Record<string, number>>({});

  // Edit form state
  const [editOrderNumber, setEditOrderNumber] = useState("");
  const [editCustomerName, setEditCustomerName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRegistration, setEditRegistration] = useState("");
  const [editLetterStyle, setEditLetterStyle] = useState("");
  const [editPlateSize, setEditPlateSize] = useState("");
  const [editStickyPads, setEditStickyPads] = useState("None");
  const [editBorder, setEditBorder] = useState("None");
  const [editIncome, setEditIncome] = useState("");
  const [editExpenditure, setEditExpenditure] = useState("");
  const [editPointOfSale, setEditPointOfSale] = useState("");
  const [editPaid, setEditPaid] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [editLocation, setEditLocation] = useState("Geo HQ");

  // Price calculation
  const calculateEstimatedPrice = () => {
    let total = 0;

    // Letter style prices
    const letterStylePrices: Record<string, number> = {
      "3D Gel": 40,
      "4D 3mm": 45,
      "4D 5mm": 50,
      "4D Gel": 60,
    };
    if (letterStyle) {
      total += letterStylePrices[letterStyle] || 0;
    }

    // Plate size - add £5 for all except 520x111
    if (plateSize && plateSize !== "520x111") {
      total += 5;
    }

    // Sticky pads
    if (stickyPads === "with Sticky Pads (+£2)") {
      total += 2;
    }

    // Border
    if (border === "with Border (+£2)") {
      total += 2;
    }

    return total;
  };

  // Auto-update income when relevant fields change
  useEffect(() => {
    const estimated = calculateEstimatedPrice();
    if (estimated > 0) {
      setIncome(estimated.toFixed(2));
    }
  }, [letterStyle, plateSize, stickyPads, border]);

  // Check stock availability when registration, letter style, or location changes
  useEffect(() => {
    const checkStock = async () => {
      if (registration && letterStyle && location) {
        setIsCheckingStock(true);
        const result = await checkStockAvailability(registration, letterStyle, location);
        setStockCheck(result);
        setIsCheckingStock(false);
      } else {
        setStockCheck(null);
      }
    };

    checkStock();
  }, [registration, letterStyle, location]);

  const { data: orders, isLoading, error: ordersError } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const data = await getOrders();
      return data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const { data: expenditures, error: expendituresError } = useQuery({
    queryKey: ["expenditures"],
    queryFn: async () => {
      return await getExpenditures();
    },
  });

  // Generate next order number when dialog opens or sale type changes
  useEffect(() => {
    if (saleType && orders && orders.length > 0) {
      // Find the highest order number (extract just the numeric part)
      const orderNumbers = orders
        .map(order => {
          // Match either #00904, #SP00904, or similar patterns
          const match = order.order_number.match(/#?(?:SP)?(\d+)/);
          return match ? parseInt(match[1]) : 0;
        })
        .filter(num => !isNaN(num));

      const highestNumber = Math.max(...orderNumbers, 904); // Start from 904 minimum
      const nextNumber = highestNumber + 1;

      // Add SP prefix for show plates
      if (saleType === "show") {
        setOrderNumber(`#SP${String(nextNumber).padStart(5, '0')}`);
      } else {
        setOrderNumber(`#${String(nextNumber).padStart(5, '0')}`);
      }
    }
  }, [saleType, orders]);

  // Use all orders and expenditures without filtering
  // Filter orders by location
  const filteredOrders = (orders || []).filter(order => {
    if (locationFilter === "All Locations") return true;
    return (order.location || "Geo HQ") === locationFilter;
  });
  const filteredExpenditures = expenditures || [];

  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, newStatus }: { orderId: string; newStatus: string }) => {
      await updateOrder(orderId, { status: newStatus });
    },
    onSuccess: () => {
      toast({ title: "Order status updated successfully!" });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating order status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      await updateOrder(orderId, {
        order_number: editOrderNumber,
        customer_name: editCustomerName,
        email: editEmail,
        address: editAddress,
        phone: editPhone,
        plate_text: editRegistration,
        plate_style: editLetterStyle,
        plate_size: editPlateSize,
        sticky_pads: editStickyPads,
        border: editBorder,
        income: editIncome,
        expenditure: editExpenditure ? (-Math.abs(parseFloat(editExpenditure))).toFixed(2) : "",
        point_of_sale: editPointOfSale,
        paid: editPaid,
        notes: editNotes,
      });
    },
    onSuccess: () => {
      toast({ title: "Order updated successfully!" });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setIsEditMode(false);
      setIsDetailDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating order",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createSaleMutation = useMutation({
    mutationFn: async () => {
      const newOrder = await addOrder({
        order_number: orderNumber,
        customer_name: customerName,
        phone,
        plate_text: registration,
        plate_style: letterStyle,
        plate_size: plateSize,
        sticky_pads: stickyPads,
        border,
        income,
        expenditure: expenditure ? (-Math.abs(parseFloat(expenditure))).toFixed(2) : "",
        email,
        point_of_sale: pointOfSale,
        paid,
        address,
        notes,
        quantity: 1,
        status: "pending",
        location,
        sale_type: saleType || "legal",
      });

      // Deplete stock immediately when order is created
      await depleteStockForOrder(newOrder);

      return newOrder;
    },
    onSuccess: () => {
      toast({ title: "Sale created successfully! Stock has been depleted." });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["letterBreakdown"] });
      // Reset form
      setSaleType(null);
      setOrderNumber("");
      setCustomerName("");
      setEmail("");
      setAddress("");
      setPhone("");
      setRegistration("");
      setLetterStyle("");
      setPlateSize("");
      setStickyPads("None");
      setBorder("None");
      setIncome("");
      setExpenditure("");
      setPointOfSale("");
      setPaid(false);
      setNotes("");
      setLocation(user?.location || "Geo HQ");
      setOrderDate(new Date().toISOString().split('T')[0]);
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error creating sale",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createExpenditureMutation = useMutation({
    mutationFn: async () => {
      const newExpenditure = await addExpenditure({
        name: expenditureName,
        description: expenditureDescription,
        amount: expenditureAmount ? (-Math.abs(parseFloat(expenditureAmount))).toFixed(2) : "0.00",
        is_recurring: isRecurring,
        recurring_frequency: isRecurring ? recurringFrequency : undefined,
        recurring_until_date: isRecurring && recurringUntilDate ? recurringUntilDate : undefined,
      });
      return newExpenditure;
    },
    onSuccess: () => {
      toast({ title: "Expenditure added successfully!" });
      queryClient.invalidateQueries({ queryKey: ["expenditures"] });
      // Reset form
      setExpenditureName("");
      setExpenditureDescription("");
      setExpenditureAmount("");
      setIsRecurring(false);
      setRecurringFrequency("monthly");
      setRecurringUntilDate("");
      setIsExpenditureDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error adding expenditure",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteExpenditureMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteExpenditure(id);
    },
    onSuccess: () => {
      toast({ title: "Expenditure deleted successfully!" });
      queryClient.invalidateQueries({ queryKey: ["expenditures"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting expenditure",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async ({ id, order }: { id: string; order: Order }) => {
      // Restore stock before deleting the order
      await restoreStockForOrder(order);

      // Delete the order
      await deleteOrder(id);
    },
    onSuccess: () => {
      toast({ title: "Order deleted successfully! Stock has been restored." });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["letterBreakdown"] });
      setIsDetailDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting order",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSaleMutation.mutate();
  };

  const handleExpenditureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createExpenditureMutation.mutate();
  };

  const handleDeleteExpenditure = (id: string) => {
    deleteExpenditureMutation.mutate(id);
  };

  // Fetch inventory items
  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: getInventory,
  });

  // Add stock mutation
  const addStockMutation = useMutation({
    mutationFn: async ({ itemId, letters }: { itemId: string; letters: Record<string, number> }) => {
      // Get current letter breakdown
      const breakdown = await getLetterBreakdown(itemId);
      if (!breakdown) throw new Error("Could not fetch letter breakdown");

      // Update each letter quantity
      for (const [letter, addQty] of Object.entries(letters)) {
        const currentLetter = breakdown.letters.find(l => l.letter === letter);
        if (currentLetter) {
          const newQty = currentLetter.quantity + addQty;
          await updateLetterQuantity(itemId, letter, newQty);
        }
      }
    },
    onSuccess: () => {
      toast({ title: "Stock added successfully!" });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["letterBreakdown"] });
      setIsAddStockDialogOpen(false);
      setStockQuantities({});
    },
    onError: (error: any) => {
      toast({
        title: "Error adding stock",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddStockClick = () => {
    if (!selectedOrder) return;

    // Parse registration to get letters needed
    const registration = selectedOrder.plate_text;
    const letterCounts: Record<string, number> = {};

    for (const char of registration.toUpperCase()) {
      if (/[A-Z0-9]/.test(char)) {
        letterCounts[char] = (letterCounts[char] || 0) + 1;
      }
    }

    // Initialize stock quantities with the letters from registration
    setStockQuantities(letterCounts);
    setIsAddStockDialogOpen(true);
  };

  const handleAddStock = () => {
    if (!selectedOrder || !inventory) return;

    // Find the inventory item that matches the plate style
    const inventoryItem = inventory.find(item =>
      item.item_name === selectedOrder.plate_style ||
      item.item_name.includes(selectedOrder.plate_style.replace(" Letters", ""))
    );

    if (!inventoryItem) {
      toast({
        title: "Inventory item not found",
        description: `Could not find inventory for ${selectedOrder.plate_style}`,
        variant: "destructive",
      });
      return;
    }

    addStockMutation.mutate({
      itemId: inventoryItem.id,
      letters: stockQuantities,
    });
  };

  const pendingOrders = filteredOrders.filter((order) => order.status === "pending");
  const fulfilledOrders = filteredOrders.filter((order) => order.status === "fulfilled");

  const handleMarkAsFulfilled = (order: Order) => {
    updateOrderStatusMutation.mutate({ orderId: order.id, newStatus: "fulfilled" });
  };

  const handleMarkAsPending = (order: Order) => {
    updateOrderStatusMutation.mutate({ orderId: order.id, newStatus: "pending" });
  };

  const handleCardClick = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailDialogOpen(true);
    setIsEditMode(false);
    // Populate edit form with current order data
    setEditOrderNumber(order.order_number);
    setEditCustomerName(order.customer_name);
    setEditEmail(order.email || "");
    setEditAddress(order.address || "");
    setEditPhone(order.phone || "");
    setEditRegistration(order.plate_text);
    setEditLetterStyle(order.plate_style);
    setEditPlateSize(order.plate_size);
    setEditStickyPads(order.sticky_pads || "None");
    setEditBorder(order.border || "None");
    setEditIncome(order.income || "");
    // Convert negative expenditure to positive for display in form
    setEditExpenditure(order.expenditure ? Math.abs(parseFloat(order.expenditure)).toFixed(2) : "");
    setEditPointOfSale(order.point_of_sale || "");
    setEditPaid(order.paid || false);
    setEditNotes(order.notes || "");
  };

  const handleEditClick = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    // Reset form to original values
    if (selectedOrder) {
      setEditOrderNumber(selectedOrder.order_number);
      setEditCustomerName(selectedOrder.customer_name);
      setEditEmail(selectedOrder.email || "");
      setEditAddress(selectedOrder.address || "");
      setEditPhone(selectedOrder.phone || "");
      setEditRegistration(selectedOrder.plate_text);
      setEditLetterStyle(selectedOrder.plate_style);
      setEditPlateSize(selectedOrder.plate_size);
      setEditStickyPads(selectedOrder.sticky_pads || "None");
      setEditBorder(selectedOrder.border || "None");
      setEditIncome(selectedOrder.income || "");
      // Convert negative expenditure to positive for display in form
      setEditExpenditure(selectedOrder.expenditure ? Math.abs(parseFloat(selectedOrder.expenditure)).toFixed(2) : "");
      setEditPointOfSale(selectedOrder.point_of_sale || "");
      setEditPaid(selectedOrder.paid || false);
      setEditNotes(selectedOrder.notes || "");
    }
  };

  const handleSaveEdit = () => {
    if (selectedOrder) {
      updateOrderMutation.mutate(selectedOrder.id);
    }
  };

  const handleStatCardClick = (filter: "all" | "pending" | "fulfilled") => {
    setTableFilter(filter);
    setViewMode("table");
  };

  const handleBackToCards = () => {
    setViewMode("cards");
  };

  const OrderCard = ({ order, isPending }: { order: Order; isPending: boolean }) => (
    <Card
      className="border-border/50 hover:border-border hover:shadow-md transition-all cursor-pointer"
      onClick={() => handleCardClick(order)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="uk-plate-font">{order.plate_text}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">{order.customer_name}</p>
            {order.income && (
              <p className="text-sm font-semibold text-primary mt-2">
                £{parseFloat(order.income).toFixed(2)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-muted-foreground">
              {order.order_number}
            </span>
            <Badge
              variant={isPending ? "secondary" : "default"}
              className={`flex items-center gap-1 ${isPending ? "bg-yellow-500/20 text-yellow-600 border-yellow-500/30" : ""}`}
            >
              {isPending ? (
                <>
                  <Clock className="w-3 h-3" />
                  Pending
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  Fulfilled
                </>
              )}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-muted-foreground text-xs">Plate Size</p>
              <p className="font-medium text-sm">{order.plate_size}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Letter Style</p>
              <p className="font-medium text-sm">{order.plate_style}</p>
            </div>
          </div>
          {order.notes && (
            <div>
              <p className="text-muted-foreground text-xs">Additional Information</p>
              <p className="font-medium text-sm line-clamp-2">{order.notes}</p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
          <Badge
            variant="outline"
            className={`text-xs ${
              (order.location || "Geo HQ") === "Geo HQ"
                ? "bg-orange-500/10 text-orange-600 border-orange-500/30"
                : "bg-blue-500/10 text-blue-600 border-blue-500/30"
            }`}
          >
            {order.location || "Geo HQ"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading sales...</div>
      </div>
    );
  }

  if (ordersError || expendituresError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="text-red-500">Error loading data</div>
        <div className="text-sm text-muted-foreground">
          {ordersError ? `Orders: ${ordersError.message}` : ''}
          {expendituresError ? `Expenditures: ${expendituresError.message}` : ''}
        </div>
        <div className="text-xs text-muted-foreground">Check console for more details</div>
      </div>
    );
  }

  return (
    <>
      {/* Order Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={(open) => {
        setIsDetailDialogOpen(open);
        if (!open) {
          setIsEditMode(false);
        }
      }}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div>
                <DialogTitle>{isEditMode ? "Edit Order" : "Order Details"}</DialogTitle>
                <DialogDescription>
                  {isEditMode ? "Update order information" : `Complete information for ${selectedOrder?.order_number}`}
                </DialogDescription>
              </div>
              {!isEditMode && selectedOrder && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this order? Stock will be restored to inventory.")) {
                      deleteOrderMutation.mutate({ id: selectedOrder.id, order: selectedOrder });
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </DialogHeader>
          {selectedOrder && !isEditMode && (
            <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Order Number</p>
                  <p className="font-medium">{selectedOrder.order_number}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant={selectedOrder.status === "pending" ? "secondary" : "default"}>
                    {selectedOrder.status === "pending" ? "Pending" : "Fulfilled"}
                  </Badge>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Customer Information</h3>
                <div className="grid gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Name</p>
                    <p className="font-medium">{selectedOrder.customer_name}</p>
                  </div>
                  {selectedOrder.email && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedOrder.email}</p>
                    </div>
                  )}
                  {selectedOrder.phone && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="font-medium">{selectedOrder.phone}</p>
                    </div>
                  )}
                  {selectedOrder.address && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Address</p>
                      <p className="font-medium whitespace-pre-line">{selectedOrder.address}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Order Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Registration</p>
                    <p className="uk-plate-font">{selectedOrder.plate_text}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Letter Style</p>
                    <p className="font-medium">{selectedOrder.plate_style}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Plate Size</p>
                    <p className="font-medium">{selectedOrder.plate_size}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Quantity</p>
                    <p className="font-medium">{selectedOrder.quantity}</p>
                  </div>
                  {selectedOrder.sticky_pads && selectedOrder.sticky_pads !== "None" && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Sticky Pads</p>
                      <p className="font-medium">{selectedOrder.sticky_pads}</p>
                    </div>
                  )}
                  {selectedOrder.border && selectedOrder.border !== "None" && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Border</p>
                      <p className="font-medium">{selectedOrder.border}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Financial Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  {selectedOrder.income && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Income</p>
                      <p className="font-medium">£{parseFloat(selectedOrder.income).toFixed(2)}</p>
                    </div>
                  )}
                  {selectedOrder.expenditure && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Expenditure</p>
                      <p className="font-medium">£{parseFloat(selectedOrder.expenditure).toFixed(2)}</p>
                    </div>
                  )}
                  {selectedOrder.point_of_sale && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Payment Method</p>
                      <p className="font-medium">{selectedOrder.point_of_sale}</p>
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Payment Status</p>
                    <Badge variant={selectedOrder.paid ? "default" : "secondary"}>
                      {selectedOrder.paid ? "Paid" : "Unpaid"}
                    </Badge>
                  </div>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-2">Additional Notes</h3>
                  <p className="text-sm whitespace-pre-line bg-secondary/30 p-3 rounded-md">{selectedOrder.notes}</p>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="text-xs text-muted-foreground">
                  <p>Created: {new Date(selectedOrder.created_at).toLocaleDateString()} at {new Date(selectedOrder.created_at).toLocaleTimeString()}</p>
                  <p className="mt-1">Last updated: {new Date(selectedOrder.updated_at).toLocaleDateString()} at {new Date(selectedOrder.updated_at).toLocaleTimeString()}</p>
                </div>
              </div>

              <div className="space-y-2 pt-4">
                <div className="flex gap-2">
                  <Button
                    onClick={handleEditClick}
                    variant="outline"
                    className="flex-1"
                  >
                    Edit Order
                  </Button>
                  {selectedOrder.status === "pending" ? (
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkAsFulfilled(selectedOrder);
                        setIsDetailDialogOpen(false);
                      }}
                      className="flex-1"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Mark as Fulfilled
                    </Button>
                  ) : (
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkAsPending(selectedOrder);
                        setIsDetailDialogOpen(false);
                      }}
                      variant="outline"
                      className="flex-1"
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Mark as Pending
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleAddStockClick}
                    variant="outline"
                    className="flex-1"
                  >
                    <PackagePlus className="w-4 h-4 mr-2" />
                    Add Stock
                  </Button>
                  <Button
                    onClick={() => setIsDetailDialogOpen(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Form */}
          {selectedOrder && isEditMode && (
            <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
              <div className="space-y-2">
                <Label htmlFor="editOrderNumber">Order Number</Label>
                <Input
                  id="editOrderNumber"
                  value={editOrderNumber}
                  onChange={(e) => setEditOrderNumber(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editName">Name</Label>
                <Input
                  id="editName"
                  value={editCustomerName}
                  onChange={(e) => setEditCustomerName(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editEmail">Email</Label>
                <Input
                  id="editEmail"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editAddress">Shipping Address</Label>
                <Textarea
                  id="editAddress"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editPhone">Phone</Label>
                <Input
                  id="editPhone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editRegistration">Registration</Label>
                <Input
                  id="editRegistration"
                  value={editRegistration}
                  onChange={(e) => setEditRegistration(e.target.value.toUpperCase())}
                  className="bg-secondary/50 border-border/50 uk-plate-font"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editLetterStyle">Letter Style</Label>
                <Select value={editLetterStyle} onValueChange={setEditLetterStyle}>
                  <SelectTrigger id="editLetterStyle" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3D Gel">3D Gel (£40)</SelectItem>
                    <SelectItem value="4D 3mm">4D 3mm (£45)</SelectItem>
                    <SelectItem value="4D 5mm">4D 5mm (£50)</SelectItem>
                    <SelectItem value="4D Gel">4D Gel (£60)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editPlateSize">Plate Size</Label>
                <Select value={editPlateSize} onValueChange={setEditPlateSize}>
                  <SelectTrigger id="editPlateSize" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="520x111">520x111</SelectItem>
                    <SelectItem value="457x111">457x111 (+£5)</SelectItem>
                    <SelectItem value="406x111">406x111 (+£5)</SelectItem>
                    <SelectItem value="355x111">355x111 (+£5)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editStickyPads">Sticky Pads</Label>
                <Select value={editStickyPads} onValueChange={setEditStickyPads}>
                  <SelectTrigger id="editStickyPads" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="with Sticky Pads (+£2)">with Sticky Pads (+£2)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editBorder">Border</Label>
                <Select value={editBorder} onValueChange={setEditBorder}>
                  <SelectTrigger id="editBorder" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select border" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="with Border (+£2)">with Border (+£2)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editIncome">Income</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">£</span>
                  <Input
                    id="editIncome"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editIncome}
                    onChange={(e) => setEditIncome(e.target.value)}
                    onBlur={(e) => {
                      const value = parseFloat(e.target.value);
                      if (!isNaN(value)) {
                        setEditIncome(value.toFixed(2));
                      }
                    }}
                    className="bg-secondary/50 border-border/50 pl-7"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editExpenditure">Expenditure (automatically negative)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">-£</span>
                  <Input
                    id="editExpenditure"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editExpenditure}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Store positive value, will be negated on save
                      setEditExpenditure(value);
                    }}
                    onBlur={(e) => {
                      const value = parseFloat(e.target.value);
                      if (!isNaN(value) && value !== 0) {
                        // Store as positive, ensure it's positive
                        setEditExpenditure(Math.abs(value).toFixed(2));
                      }
                    }}
                    className="bg-secondary/50 border-border/50 pl-8"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editPointOfSale">Point of Sale</Label>
                <Select value={editPointOfSale} onValueChange={setEditPointOfSale}>
                  <SelectTrigger id="editPointOfSale" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select payment method (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Invoice">Invoice</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Website">Website</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="editPaid"
                  checked={editPaid}
                  onCheckedChange={(checked) => setEditPaid(checked as boolean)}
                />
                <Label htmlFor="editPaid" className="text-sm font-medium leading-none">
                  Paid?
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="editNotes">Additional Notes</Label>
                <Textarea
                  id="editNotes"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                  rows={3}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleCancelEdit}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEdit}
                  className="flex-1"
                  disabled={updateOrderMutation.isPending}
                >
                  {updateOrderMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Stock Dialog */}
      <Dialog open={isAddStockDialogOpen} onOpenChange={setIsAddStockDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Stock to Inventory</DialogTitle>
            <DialogDescription>
              Add stock based on order {selectedOrder?.order_number} - {selectedOrder?.plate_text}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-secondary/30 p-4 rounded-md">
              <p className="text-sm font-medium mb-2">Order Details:</p>
              <p className="text-sm text-muted-foreground">Registration: <span className="uk-plate-font font-bold">{selectedOrder?.plate_text}</span></p>
              <p className="text-sm text-muted-foreground">Letter Style: {selectedOrder?.plate_style}</p>
            </div>

            <div className="space-y-3">
              <Label>Letters to Add:</Label>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(stockQuantities).sort(([a], [b]) => a.localeCompare(b)).map(([letter, qty]) => (
                  <div key={letter} className="flex items-center gap-2">
                    <Label className="uk-plate-font text-lg w-8">{letter}:</Label>
                    <Input
                      type="number"
                      min="0"
                      value={qty}
                      onChange={(e) => {
                        const newQty = parseInt(e.target.value) || 0;
                        setStockQuantities(prev => ({
                          ...prev,
                          [letter]: newQty
                        }));
                      }}
                      className="bg-secondary/50 border-border/50"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsAddStockDialogOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddStock}
                className="flex-1"
                disabled={addStockMutation.isPending}
              >
                {addStockMutation.isPending ? "Adding..." : "Add Stock"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Sales Page */}
      <div>
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div className="flex items-baseline gap-3">
              <h1 className="text-3xl font-bold">Sales</h1>
              <p className="text-muted-foreground hidden sm:inline">Track pending and fulfilled orders</p>
            </div>
          </div>
          <div className="flex gap-2 w-full">
          <Dialog open={isExpenditureDialogOpen} onOpenChange={setIsExpenditureDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex-1 sm:flex-none">
                <DollarSign className="w-4 h-4 mr-2" />
                New Expenditure
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add New Expenditure</DialogTitle>
                <DialogDescription>
                  Record a new business expenditure
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleExpenditureSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="expenditureName">Name</Label>
                  <Input
                    id="expenditureName"
                    placeholder="e.g., Office Supplies"
                    value={expenditureName}
                    onChange={(e) => setExpenditureName(e.target.value)}
                    required
                    className="bg-secondary/50 border-border/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expenditureDescription">Description (optional)</Label>
                  <Textarea
                    id="expenditureDescription"
                    placeholder="Add details about this expenditure"
                    value={expenditureDescription}
                    onChange={(e) => setExpenditureDescription(e.target.value)}
                    className="bg-secondary/50 border-border/50"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expenditureAmount">Amount (automatically negative)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">-£</span>
                    <Input
                      id="expenditureAmount"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={expenditureAmount}
                      onChange={(e) => setExpenditureAmount(e.target.value)}
                      onBlur={(e) => {
                        const value = parseFloat(e.target.value);
                        if (!isNaN(value) && value !== 0) {
                          setExpenditureAmount(Math.abs(value).toFixed(2));
                        }
                      }}
                      required
                      className="bg-secondary/50 border-border/50 pl-8"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isRecurring"
                      checked={isRecurring}
                      onCheckedChange={(checked) => setIsRecurring(checked as boolean)}
                    />
                    <Label htmlFor="isRecurring" className="text-sm font-medium leading-none cursor-pointer">
                      Recurring Expenditure
                    </Label>
                  </div>

                  {isRecurring && (
                    <div className="space-y-3 pl-6">
                      <div className="space-y-2">
                        <Label htmlFor="recurringFrequency">Frequency</Label>
                        <Select value={recurringFrequency} onValueChange={(value: "monthly" | "annually") => setRecurringFrequency(value)}>
                          <SelectTrigger id="recurringFrequency" className="bg-secondary/50 border-border/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="annually">Annually</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="recurringUntilDate">Until Date (Optional)</Label>
                        <Input
                          id="recurringUntilDate"
                          type="date"
                          value={recurringUntilDate}
                          onChange={(e) => setRecurringUntilDate(e.target.value)}
                          className="bg-secondary/50 border-border/50"
                          min={new Date().toISOString().split('T')[0]}
                        />
                        <p className="text-xs text-muted-foreground">Leave empty to recur indefinitely</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsExpenditureDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={createExpenditureMutation.isPending}
                  >
                    {createExpenditureMutation.isPending ? "Adding..." : "Add Expenditure"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex-1 sm:flex-none">
                <Plus className="w-4 h-4 mr-2" />
                New Sale
              </Button>
            </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Log New Sale</DialogTitle>
              <DialogDescription>
                Enter the details of the new sale order
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
              {/* Sale Type Selection */}
              {!saleType ? (
                <div className="space-y-4 py-6">
                  <p className="text-sm text-muted-foreground text-center mb-6">
                    Select the type of plate sale:
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <Card
                      className="border-2 border-accent/50 bg-accent/5 hover:bg-accent/10 cursor-pointer transition-all"
                      onClick={() => setSaleType("legal")}
                    >
                      <CardContent className="p-6 text-center">
                        <Package className="w-12 h-12 mx-auto mb-3 text-accent" />
                        <h3 className="font-bold text-lg mb-2">Legal Plate Sale</h3>
                        <p className="text-xs text-muted-foreground">Requires DVLA compliance documents</p>
                      </CardContent>
                    </Card>
                    <Card
                      className="border-2 border-blue-500/50 bg-blue-500/5 hover:bg-blue-500/10 cursor-pointer transition-all"
                      onClick={() => setSaleType("show")}
                    >
                      <CardContent className="p-6 text-center">
                        <DollarSign className="w-12 h-12 mx-auto mb-3 text-blue-600" />
                        <h3 className="font-bold text-lg mb-2">Show Plate Sale</h3>
                        <p className="text-xs text-muted-foreground">No DVLA documents required</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <>
                  {/* Sale Type Badge */}
                  <div className="flex items-center justify-between bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      {saleType === "legal" ? (
                        <Package className="w-4 h-4 text-accent" />
                      ) : (
                        <DollarSign className="w-4 h-4 text-blue-600" />
                      )}
                      <span className="font-medium">
                        {saleType === "legal" ? "Legal Plate Sale" : "Show Plate Sale"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSaleType(null);
                        setOrderNumber("");
                      }}
                    >
                      Change
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="date">Sale Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={orderDate}
                      onChange={(e) => setOrderDate(e.target.value)}
                      required
                      className="bg-secondary/50 border-border/50"
                    />
                  </div>
                </>
              )}

              {saleType && (
                <>
              <div className="space-y-2">
                <Label htmlFor="orderNumber">Order Number</Label>
                <Input
                  id="orderNumber"
                  placeholder="#001"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  required
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Site Location</Label>
                <Select value={location} onValueChange={setLocation} required>
                  <SelectTrigger id="location" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Geo HQ">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                        <span>Geo HQ</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="Harry HQ">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span>Harry HQ</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Customer name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="customer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Shipping Address</Label>
                <Textarea
                  id="address"
                  placeholder="Customer address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="Phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="registration">Registration</Label>
                <Input
                  id="registration"
                  placeholder="ABC 123"
                  value={registration}
                  onChange={(e) => setRegistration(e.target.value.toUpperCase())}
                  required
                  className="bg-secondary/50 border-border/50 uk-plate-font"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="letterStyle">Letter Style</Label>
                <Select value={letterStyle} onValueChange={setLetterStyle} required>
                  <SelectTrigger id="letterStyle" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3D Gel">3D Gel (£40)</SelectItem>
                    <SelectItem value="4D 3mm">4D 3mm (£45)</SelectItem>
                    <SelectItem value="4D 5mm">4D 5mm (£50)</SelectItem>
                    <SelectItem value="4D Gel">4D Gel (£60)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Stock Availability Indicator */}
              {registration && letterStyle && (
                <div>
                  {isCheckingStock ? (
                    <Alert className="border-muted-foreground/20">
                      <Package className="h-4 w-4" />
                      <AlertTitle>Checking stock...</AlertTitle>
                    </Alert>
                  ) : stockCheck?.available ? (
                    <Alert className="border-green-500/50 bg-green-500/10">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertTitle className="text-green-600">In Stock at {location}</AlertTitle>
                      <AlertDescription className="text-green-600">
                        All letters available for registration <span className="uk-plate-font font-bold">{registration}</span> (pair of plates)
                      </AlertDescription>
                    </Alert>
                  ) : stockCheck && (
                    <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Insufficient Stock</AlertTitle>
                      <AlertDescription>
                        <div className="space-y-1 mt-2">
                          {stockCheck.insufficient.length > 0 && (
                            <div>
                              <p className="font-semibold text-xs">Not enough:</p>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {stockCheck.insufficient.map(item => (
                                  <span key={item.letter} className="uk-plate-font text-sm bg-destructive/20 px-2 py-1 rounded">
                                    {item.letter}: need {item.needed}, have {item.available}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {stockCheck.missing.length > 0 && (
                            <div>
                              <p className="font-semibold text-xs mt-2">Missing:</p>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {stockCheck.missing.map(letter => (
                                  <span key={letter} className="uk-plate-font text-sm bg-destructive/20 px-2 py-1 rounded">
                                    {letter}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="plateSize">Plate Size</Label>
                <Select value={plateSize} onValueChange={setPlateSize} required>
                  <SelectTrigger id="plateSize" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="520x111">520x111</SelectItem>
                    <SelectItem value="457x111">457x111 (+£5)</SelectItem>
                    <SelectItem value="406x111">406x111 (+£5)</SelectItem>
                    <SelectItem value="355x111">355x111 (+£5)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stickyPads">Sticky Pads</Label>
                <Select value={stickyPads} onValueChange={setStickyPads}>
                  <SelectTrigger id="stickyPads" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="with Sticky Pads (+£2)">with Sticky Pads (+£2)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="border">Border</Label>
                <Select value={border} onValueChange={setBorder}>
                  <SelectTrigger id="border" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select border" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="with Border (+£2)">with Border (+£2)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="income">Income</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">£</span>
                  <Input
                    id="income"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={income}
                    onChange={(e) => setIncome(e.target.value)}
                    onBlur={(e) => {
                      const value = parseFloat(e.target.value);
                      if (!isNaN(value)) {
                        setIncome(value.toFixed(2));
                      }
                    }}
                    className="bg-secondary/50 border-border/50 pl-7"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expenditure">Expenditure (automatically negative)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">-£</span>
                  <Input
                    id="expenditure"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={expenditure}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Store positive value, will be negated on save
                      setExpenditure(value);
                    }}
                    onBlur={(e) => {
                      const value = parseFloat(e.target.value);
                      if (!isNaN(value) && value !== 0) {
                        // Store as positive, ensure it's positive
                        setExpenditure(Math.abs(value).toFixed(2));
                      }
                    }}
                    className="bg-secondary/50 border-border/50 pl-8"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pointOfSale">Point of Sale</Label>
                <Select value={pointOfSale} onValueChange={setPointOfSale}>
                  <SelectTrigger id="pointOfSale" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select payment method (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Invoice">Invoice</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Website">Website</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="paid"
                  checked={paid}
                  onCheckedChange={(checked) => setPaid(checked as boolean)}
                />
                <Label htmlFor="paid" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Paid?
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Additional notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="bg-secondary/50 border-border/50"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4 sticky bottom-0 bg-background pb-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={createSaleMutation.isPending}
                >
                  {createSaleMutation.isPending ? "Creating..." : "Create Sale"}
                </Button>
              </div>
              </>
              )}
            </form>
          </DialogContent>
        </Dialog>
          </div>
        </div>

        {/* Location Filter */}
        <div className="mb-4">
          <label className="text-sm font-medium text-muted-foreground mb-2 block">Filter by Location</label>
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-full sm:w-[200px] border-border/50">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Locations">All Locations</SelectItem>
              <SelectItem value="Geo HQ">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                  <span>Geo HQ</span>
                </div>
              </SelectItem>
              <SelectItem value="Harry HQ">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span>Harry HQ</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Action Cards - Mobile: Dropdown, Desktop: Grid */}
        {/* Mobile View: Dropdown */}
        <div className="md:hidden mb-6">
          <Select
            defaultValue="pending"
            onValueChange={(value) => {
              if (value === "pending" || value === "fulfilled" || value === "all") {
                handleStatCardClick(value as "pending" | "fulfilled" | "all");
              } else if (value === "expenditures") {
                setViewMode("expenditures");
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Quick View" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-yellow-500" />
                  <span>Pending Orders ({pendingOrders.length})</span>
                </div>
              </SelectItem>
              <SelectItem value="fulfilled">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Fulfilled Orders ({fulfilledOrders.length})</span>
                </div>
              </SelectItem>
              <SelectItem value="expenditures">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-red-500" />
                  <span>Total Expenditures ({filteredExpenditures.length})</span>
                </div>
              </SelectItem>
              <SelectItem value="all">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-muted-foreground" />
                  <span>Sales Database ({filteredOrders.length + filteredExpenditures.length})</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop View: Grid */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card
          className="border-border/50 cursor-pointer hover:border-border hover:shadow-md transition-all"
          onClick={() => handleStatCardClick("pending")}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              <p className="text-2xl font-bold">{pendingOrders.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-border/50 cursor-pointer hover:border-border hover:shadow-md transition-all"
          onClick={() => handleStatCardClick("fulfilled")}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Fulfilled Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <p className="text-2xl font-bold">{fulfilledOrders.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-border/50 cursor-pointer hover:border-border hover:shadow-md transition-all"
          onClick={() => setViewMode("expenditures")}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenditures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-red-500" />
              <p className="text-2xl font-bold">{filteredExpenditures.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border-border/50 cursor-pointer hover:border-border hover:shadow-md transition-all"
          onClick={() => handleStatCardClick("all")}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sales Database</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-muted-foreground" />
              <p className="text-2xl font-bold">{filteredOrders.length + filteredExpenditures.length}</p>
            </div>
          </CardContent>
        </Card>
        </div>

        {viewMode === "table" ? (
          <OrdersTable
            orders={filteredOrders}
            filter={tableFilter}
            onBack={handleBackToCards}
            onOrderClick={handleCardClick}
          />
        ) : viewMode === "expenditures" ? (
          <ExpendituresTable
            expenditures={filteredExpenditures}
            onBack={handleBackToCards}
            onDelete={handleDeleteExpenditure}
          />
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="pending">Pending ({pendingOrders.length})</TabsTrigger>
              <TabsTrigger value="fulfilled">Fulfilled ({fulfilledOrders.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-6">
              {pendingOrders.length === 0 ? (
                <Card className="border-border/50">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Clock className="w-12 h-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No pending orders</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pendingOrders.map((order) => (
                    <OrderCard key={order.id} order={order} isPending={true} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="fulfilled" className="mt-6">
              {fulfilledOrders.length === 0 ? (
                <Card className="border-border/50">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <CheckCircle2 className="w-12 h-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No fulfilled orders</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fulfilledOrders.map((order) => (
                    <OrderCard key={order.id} order={order} isPending={false} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </>
  );
};

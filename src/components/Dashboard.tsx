import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, AlertTriangle, TrendingUp, TrendingDown, Package, FileCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getInventory, getOrders, getExpenditures, getLetterBreakdown, getDVLADocuments } from "@/lib/database";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

export const Dashboard = () => {
  const navigate = useNavigate();
  const [lowStockLetters, setLowStockLetters] = useState<Array<{ itemName: string; letter: string; quantity: number; location: string }>>([]);
  const [allLetterStock, setAllLetterStock] = useState<Array<{ itemName: string; letter: string; quantity: number; location: string }>>([]);

  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      return await getInventory();
    },
  });

  const { data: allOrders } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      return await getOrders();
    },
  });

  const { data: expenditures } = useQuery({
    queryKey: ["expenditures"],
    queryFn: async () => {
      return await getExpenditures();
    },
  });

  const { data: dvlaDocuments } = useQuery({
    queryKey: ["dvla_documents"],
    queryFn: async () => {
      return await getDVLADocuments();
    },
  });

  // Calculate pending orders
  const pendingOrders = allOrders?.filter(order => order.status === "pending") || [];

  // Calculate orders without DVLA documents (only for new orders from today onwards)
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Start of today

  const ordersWithoutDocuments = allOrders?.filter(order => {
    const orderDate = new Date(order.created_at);
    orderDate.setHours(0, 0, 0, 0); // Normalize to start of day for comparison
    // Only include orders created from today onwards
    if (orderDate < today) {
      return false;
    }
    // Exclude show plates (they don't need DVLA documents)
    if (order.sale_type === "show") {
      return false;
    }
    return !dvlaDocuments?.some(doc => doc.order_id === order.id);
  }) || [];

  // Calculate this month's profit/loss
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const thisMonthOrders = allOrders?.filter(order => {
    const orderDate = new Date(order.created_at);
    return orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear;
  }) || [];

  const thisMonthIncome = thisMonthOrders.reduce((sum, order) => sum + (parseFloat(order.income || "0")), 0);

  const thisMonthExpenditures = expenditures?.filter(exp => {
    const expDate = new Date(exp.created_at);
    return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
  }) || [];

  const thisMonthExpenses = thisMonthExpenditures.reduce((sum, exp) => sum + (parseFloat(exp.amount || "0")), 0);
  const thisMonthProfit = thisMonthIncome - thisMonthExpenses;

  // Check letter stock levels
  useEffect(() => {
    const checkLetterStock = async () => {
      if (!inventory) return;

      const letterItems = inventory.filter(item =>
        item.item_name.includes("Letters") ||
        item.item_name.includes("Gel") ||
        item.item_name.includes("4D")
      );

      const lowStock: Array<{ itemName: string; letter: string; quantity: number; location: string }> = [];
      const allStock: Array<{ itemName: string; letter: string; quantity: number; location: string }> = [];

      for (const item of letterItems) {
        const breakdown = await getLetterBreakdown(item.id);
        if (breakdown) {
          breakdown.letters.forEach(letterStock => {
            allStock.push({
              itemName: item.item_name,
              letter: letterStock.letter,
              quantity: letterStock.quantity,
              location: letterStock.location
            });

            if (letterStock.quantity <= 5) { // Consider <= 5 as low stock
              lowStock.push({
                itemName: item.item_name,
                letter: letterStock.letter,
                quantity: letterStock.quantity,
                location: letterStock.location
              });
            }
          });
        }
      }

      setLowStockLetters(lowStock);
      setAllLetterStock(allStock);
    };

    checkLetterStock();
  }, [inventory]);

  // Group letters by type and location for the breakdown
  const lettersByType = allLetterStock.reduce((acc, item) => {
    if (!acc[item.itemName]) {
      acc[item.itemName] = {};
    }
    if (!acc[item.itemName][item.location]) {
      acc[item.itemName][item.location] = [];
    }
    acc[item.itemName][item.location].push(item);
    return acc;
  }, {} as Record<string, Record<string, Array<{ letter: string; quantity: number }>>>);

  return (
    <div className="space-y-4 md:space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-1">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your number plate business</p>
      </div>

      {/* Top Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
        {/* Orders to be Made */}
        <Card
          className="border-accent/50 bg-accent/5 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/sales", { state: { filterStatus: "pending" } })}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Orders to Make</CardTitle>
              <ClipboardList className="w-4 h-4 md:w-5 md:h-5 text-accent" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl md:text-4xl font-bold text-accent">{pendingOrders.length}</div>
          </CardContent>
        </Card>

        {/* Documents Pending */}
        <Card
          className="border-amber-500/50 bg-amber-500/5 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/dvla-documents")}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Docs Pending</CardTitle>
              <FileCheck className="w-4 h-4 md:w-5 md:h-5 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl md:text-4xl font-bold text-amber-600">{ordersWithoutDocuments.length}</div>
          </CardContent>
        </Card>

        {/* This Month P&L */}
        <Card className="border-border/50 col-span-2 md:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">This Month P&L</CardTitle>
              {thisMonthProfit >= 0 ? (
                <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 md:w-5 md:h-5 text-red-600" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl md:text-4xl font-bold ${thisMonthProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              £{thisMonthProfit.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Letter Stock Breakdown - Low & Amber Stock Only */}
      <Card className="border-border/50">
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Package className="w-4 h-4 md:w-5 md:h-5" />
            Letter Stock Summary
          </CardTitle>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">Showing letters with low stock (≤10)</p>
        </CardHeader>
        <CardContent className="space-y-4 md:space-y-6">
          {Object.entries(lettersByType).map(([itemName, locations]) => {
            // Filter to only show locations that have low stock letters
            const locationsWithLowStock = Object.entries(locations).filter(([, letters]) =>
              letters.some(letter => letter.quantity <= 10)
            );

            if (locationsWithLowStock.length === 0) return null;

            return (
              <div key={itemName} className="space-y-2 md:space-y-3">
                <h3 className="font-semibold text-base md:text-lg border-b pb-1 md:pb-2">{itemName}</h3>
                {locationsWithLowStock.map(([location, letters]) => {
                  const lowStockLetters = letters.filter(letter => letter.quantity <= 10);

                  if (lowStockLetters.length === 0) return null;

                  return (
                    <div key={`${itemName}-${location}`} className="space-y-1 md:space-y-2">
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          location === "Geo HQ"
                            ? "bg-orange-500/10 text-orange-600 border-orange-500/30"
                            : "bg-blue-500/10 text-blue-600 border-blue-500/30"
                        }`}
                      >
                        {location}
                      </Badge>
                      <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5 md:gap-2">
                        {lowStockLetters
                          .sort((a, b) => a.letter.localeCompare(b.letter))
                          .map((letter) => (
                            <div
                              key={`${itemName}-${location}-${letter.letter}`}
                              className={`p-1.5 md:p-2 rounded border text-center ${
                                letter.quantity <= 5
                                  ? "bg-red-500/10 border-red-500/30"
                                  : "bg-amber-500/10 border-amber-500/30"
                              }`}
                            >
                              <div className="font-bold text-xs md:text-sm">{letter.letter}</div>
                              <div className="text-[10px] md:text-xs text-muted-foreground">{letter.quantity}</div>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Low Stock Alerts */}
      {lowStockLetters.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader className="pb-3 md:pb-4">
            <CardTitle className="flex items-center gap-2 text-destructive text-base md:text-lg">
              <AlertTriangle className="w-4 h-4 md:w-5 md:h-5" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lowStockLetters.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                  <div>
                    <p className="font-medium">{item.itemName} - Letter "{item.letter}"</p>
                    <p className="text-sm text-muted-foreground">{item.location}</p>
                  </div>
                  <Badge variant="destructive">{item.quantity} remaining</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

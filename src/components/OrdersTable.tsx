import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowUpDown } from "lucide-react";
import { Order } from "@/lib/database";

interface OrdersTableProps {
  orders: Order[];
  filter: "all" | "pending" | "fulfilled";
  onBack: () => void;
  onOrderClick: (order: Order) => void;
}

type SortField = "order_number" | "plate_text" | "customer_name" | "income" | "created_at" | "status";
type SortDirection = "asc" | "desc";

export const OrdersTable = ({ orders, filter, onBack, onOrderClick }: OrdersTableProps) => {
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const filteredOrders = orders.filter((order) => {
    if (filter === "all") return true;
    return order.status === filter;
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    let aValue: any = a[sortField];
    let bValue: any = b[sortField];

    // Handle income sorting
    if (sortField === "income") {
      aValue = parseFloat(a.income || "0");
      bValue = parseFloat(b.income || "0");
    }

    // Handle date sorting
    if (sortField === "created_at") {
      aValue = new Date(a.created_at).getTime();
      bValue = new Date(b.created_at).getTime();
    }

    // Handle string sorting
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc"
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }

    // Handle number sorting
    if (sortDirection === "asc") {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const getFilterTitle = () => {
    switch (filter) {
      case "all":
        return "All Orders";
      case "pending":
        return "Pending Orders";
      case "fulfilled":
        return "Fulfilled Orders";
      default:
        return "Orders";
    }
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center gap-1 hover:text-foreground transition-colors"
    >
      {children}
      <ArrowUpDown className="w-3 h-3" />
    </button>
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cards
          </Button>
          <div>
            <h2 className="text-2xl font-bold">{getFilterTitle()}</h2>
            <p className="text-sm text-muted-foreground">
              {sortedOrders.length} {sortedOrders.length === 1 ? "order" : "orders"}
            </p>
          </div>
        </div>
      </div>

      <div className="border border-border/50 rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortButton field="order_number">Order #</SortButton>
              </TableHead>
              <TableHead>
                <SortButton field="plate_text">Registration</SortButton>
              </TableHead>
              <TableHead>
                <SortButton field="customer_name">Customer</SortButton>
              </TableHead>
              <TableHead>
                <SortButton field="income">Income</SortButton>
              </TableHead>
              <TableHead>Plate Size</TableHead>
              <TableHead>Letter Style</TableHead>
              <TableHead>
                <SortButton field="status">Status</SortButton>
              </TableHead>
              <TableHead>
                <SortButton field="created_at">Created</SortButton>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  No orders found
                </TableCell>
              </TableRow>
            ) : (
              sortedOrders.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer hover:bg-secondary/30"
                  onClick={() => onOrderClick(order)}
                >
                  <TableCell className="font-medium">{order.order_number}</TableCell>
                  <TableCell>
                    <span className="uk-plate-font text-sm">{order.plate_text}</span>
                  </TableCell>
                  <TableCell>{order.customer_name}</TableCell>
                  <TableCell>
                    {order.income ? (
                      <span className="font-semibold text-primary">
                        £{parseFloat(order.income).toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{order.plate_size}</TableCell>
                  <TableCell className="text-sm">{order.plate_style}</TableCell>
                  <TableCell>
                    <Badge
                      variant={order.status === "pending" ? "secondary" : "default"}
                      className={
                        order.status === "pending"
                          ? "bg-yellow-500/20 text-yellow-600 border-yellow-500/30"
                          : ""
                      }
                    >
                      {order.status === "pending" ? "Pending" : "Fulfilled"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(order.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

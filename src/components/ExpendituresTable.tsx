import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trash2, RefreshCw } from "lucide-react";
import { Expenditure } from "@/lib/database";
import { format } from "date-fns";

interface ExpendituresTableProps {
  expenditures: Expenditure[];
  onBack: () => void;
  onDelete?: (id: string) => void;
}

export const ExpendituresTable = ({ expenditures, onBack, onDelete }: ExpendituresTableProps) => {
  const totalAmount = expenditures.reduce((sum, exp) => sum + parseFloat(exp.amount || "0"), 0);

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
              <CardTitle>All Expenditures</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Total: <span className="text-red-500 font-semibold">-£{Math.abs(totalAmount).toFixed(2)}</span>
              </p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {expenditures.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No expenditures recorded yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Name</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Description</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Type</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Amount</th>
                  {onDelete && <th className="text-right p-3 text-sm font-medium text-muted-foreground">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {expenditures
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .map((expenditure) => (
                    <tr
                      key={expenditure.id}
                      className="border-b border-border/30 hover:bg-secondary/30 transition-colors"
                    >
                      <td className="p-3 text-sm">
                        {format(new Date(expenditure.created_at), "MMM dd, yyyy")}
                      </td>
                      <td className="p-3 text-sm font-medium">
                        {expenditure.name}
                      </td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {expenditure.description || "-"}
                      </td>
                      <td className="p-3 text-sm">
                        {expenditure.is_recurring ? (
                          <div className="flex flex-col gap-1">
                            <Badge variant="secondary" className="gap-1 w-fit">
                              <RefreshCw className="w-3 h-3" />
                              {expenditure.recurring_frequency === "monthly" ? "Monthly" : "Annually"}
                            </Badge>
                            {expenditure.is_virtual && (
                              <span className="text-xs text-blue-500">
                                (Auto-generated)
                              </span>
                            )}
                            {expenditure.recurring_until_date && (
                              <span className="text-xs text-muted-foreground">
                                Until {format(new Date(expenditure.recurring_until_date), "MMM dd, yyyy")}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">One-time</span>
                        )}
                      </td>
                      <td className="p-3 text-sm font-semibold text-red-500 text-right">
                        -£{Math.abs(parseFloat(expenditure.amount)).toFixed(2)}
                      </td>
                      {onDelete && (
                        <td className="p-3 text-right">
                          {expenditure.is_virtual ? (
                            <span className="text-xs text-muted-foreground italic">Auto-recurring</span>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDelete(expenditure.id)}
                              className="hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Filter, DollarSign, TrendingUp, TrendingDown, Download, FileText, FileSpreadsheet, CalendarDays, CalendarRange } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ExcelJS from "exceljs";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  income: string | null;
  created_at: string;
  status: string;
}

interface Expenditure {
  id: string;
  name: string;
  amount: string;
  created_at: string;
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  type: 'income' | 'expenditure';
  amount: number;
  status?: string;
  reference?: string;
}

export const Reports = () => {
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const { toast } = useToast();

  // Fetch orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Order[];
    },
  });

  // Fetch expenditures
  const { data: expenditures = [], isLoading: expendituresLoading } = useQuery({
    queryKey: ["expenditures"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenditures")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Expenditure[];
    },
  });

  // Get date range based on selected filter
  const getDateRange = () => {
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      return { startDate, endDate };
    }

    if (selectedYear) {
      // UK Financial Year: 6th April to 5th April
      const financialYearStart = parseInt(selectedYear);
      const startDate = new Date(financialYearStart, 3, 6, 0, 0, 0); // 6th April
      const endDate = new Date(financialYearStart + 1, 3, 5, 23, 59, 59); // 5th April next year
      return { startDate, endDate };
    }

    return null;
  };

  // Filter data based on date range
  const filteredOrders = useMemo(() => {
    const dateRange = getDateRange();
    if (!dateRange) return orders;

    return orders.filter(order => {
      const orderDate = new Date(order.created_at);
      return orderDate >= dateRange.startDate && orderDate <= dateRange.endDate;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, selectedMonth, selectedYear]);

  const filteredExpenditures = useMemo(() => {
    const dateRange = getDateRange();
    if (!dateRange) return expenditures;

    return expenditures.filter(exp => {
      const expDate = new Date(exp.created_at);
      return expDate >= dateRange.startDate && expDate <= dateRange.endDate;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenditures, selectedMonth, selectedYear]);

  // Calculate financial metrics
  const totalIncome = useMemo(() => {
    return filteredOrders.reduce((sum, order) => {
      return sum + (parseFloat(order.income || "0"));
    }, 0);
  }, [filteredOrders]);

  const totalExpenditure = useMemo(() => {
    return filteredExpenditures.reduce((sum, exp) => {
      // Expenditures are stored as negative, so we get the absolute value
      return sum + Math.abs(parseFloat(exp.amount));
    }, 0);
  }, [filteredExpenditures]);

  const netProfit = totalIncome - totalExpenditure;

  // Get available months from orders and expenditures
  // If a financial year is selected, only show months within that FY
  const getAvailableMonths = () => {
    const allDates = [
      ...orders.map(o => new Date(o.created_at)),
      ...expenditures.map(e => new Date(e.created_at))
    ];

    let monthsSet = new Set(
      allDates.map(date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
    );

    // If a financial year is selected, filter to only months in that FY
    if (selectedYear) {
      const fyStart = parseInt(selectedYear);
      const fyStartDate = new Date(fyStart, 3, 6); // 6th April
      const fyEndDate = new Date(fyStart + 1, 3, 5, 23, 59, 59); // 5th April next year

      monthsSet = new Set(
        Array.from(monthsSet).filter(month => {
          const [year, monthNum] = month.split('-');
          const monthDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
          return monthDate >= fyStartDate && monthDate <= fyEndDate;
        })
      );
    }

    const months = Array.from(monthsSet).sort().reverse();

    return months.map(month => {
      const [year, monthNum] = month.split('-');
      const date = new Date(parseInt(year), parseInt(monthNum) - 1);
      return {
        value: month,
        label: format(date, 'MMMM yyyy')
      };
    });
  };

  // Get available financial years
  const getAvailableFinancialYears = () => {
    const allDates = [
      ...orders.map(o => new Date(o.created_at)),
      ...expenditures.map(e => new Date(e.created_at))
    ];

    const yearsSet = new Set(
      allDates.map(date => {
        const month = date.getMonth();
        const day = date.getDate();
        const year = date.getFullYear();
        // UK Financial year starts on 6th April (month 3, day 6)
        // If before 6th April, belongs to previous FY
        if (month < 3 || (month === 3 && day < 6)) {
          return year - 1;
        }
        return year;
      })
    );

    const years = Array.from(yearsSet).sort().reverse();

    return years.map(year => ({
      value: year.toString(),
      label: `FY ${year}/${(year + 1).toString().slice(-2)}`
    }));
  };

  // Create combined transactions list
  const combinedTransactions = useMemo((): Transaction[] => {
    const transactions: Transaction[] = [];

    // Add orders as income transactions
    filteredOrders.forEach(order => {
      transactions.push({
        id: order.id,
        date: order.created_at,
        description: `Order ${order.order_number} - ${order.customer_name}`,
        type: 'income',
        amount: parseFloat(order.income || "0"),
        status: order.status,
        reference: order.order_number
      });
    });

    // Add expenditures as expenditure transactions
    filteredExpenditures.forEach(exp => {
      transactions.push({
        id: exp.id,
        date: exp.created_at,
        description: exp.name,
        type: 'expenditure',
        amount: parseFloat(exp.amount),
      });
    });

    // Sort by date descending
    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredOrders, filteredExpenditures]);

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();

      // Add title
      doc.setFontSize(18);
      doc.text("B&S BiTz - Financial Report", 14, 20);

      // Add date range info
      doc.setFontSize(11);
      let dateRangeText = "All Time";
      if (selectedMonth) {
        const [year, month] = selectedMonth.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        dateRangeText = format(date, 'MMMM yyyy');
      } else if (selectedYear) {
        dateRangeText = `FY ${selectedYear}/${(parseInt(selectedYear) + 1).toString().slice(-2)}`;
      }
      doc.text(`Period: ${dateRangeText}`, 14, 28);
      doc.text(`Generated: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 34);

      // Add financial summary
      doc.setFontSize(12);
      doc.text("Financial Summary", 14, 45);
      doc.setFontSize(10);
      doc.text(`Total Income: £${totalIncome.toFixed(2)}`, 14, 52);
      doc.text(`Total Expenditure: £${totalExpenditure.toFixed(2)}`, 14, 58);
      doc.text(`Net Profit: £${netProfit.toFixed(2)}`, 14, 64);

      // Add transactions table
      const tableData = combinedTransactions.map(t => [
        format(new Date(t.date), 'dd/MM/yyyy'),
        t.description,
        t.reference || '-',
        t.type === 'income' ? 'Income' : 'Expenditure',
        `£${t.amount.toFixed(2)}`,
      ]);

      autoTable(doc, {
        startY: 72,
        head: [['Date', 'Description', 'Reference', 'Type', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [71, 85, 105] },
        styles: { fontSize: 9 },
        columnStyles: {
          4: { halign: 'right' }
        }
      });

      // Save the PDF
      const filename = `financial-report-${dateRangeText.replace(/\s+/g, '-').toLowerCase()}-${format(new Date(), 'yyyyMMdd')}.pdf`;
      doc.save(filename);

      toast({
        title: "PDF Exported",
        description: `Report saved as ${filename}`,
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleExportExcel = async () => {
    try {
      // Create workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Financial Report');

      // Prepare date range text
      let dateRangeText = "All Time";
      if (selectedMonth) {
        const [year, month] = selectedMonth.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        dateRangeText = format(date, 'MMMM yyyy');
      } else if (selectedYear) {
        dateRangeText = `FY ${selectedYear}/${(parseInt(selectedYear) + 1).toString().slice(-2)}`;
      }

      // Add title and summary
      worksheet.addRow(['B&S BiTz - Financial Report']);
      worksheet.addRow([]);
      worksheet.addRow(['Period:', dateRangeText]);
      worksheet.addRow(['Generated:', format(new Date(), 'dd/MM/yyyy HH:mm')]);
      worksheet.addRow([]);
      worksheet.addRow(['Financial Summary']);
      worksheet.addRow(['Total Income:', `£${totalIncome.toFixed(2)}`]);
      worksheet.addRow(['Total Expenditure:', `£${totalExpenditure.toFixed(2)}`]);
      worksheet.addRow(['Net Profit:', `£${netProfit.toFixed(2)}`]);
      worksheet.addRow([]);
      worksheet.addRow(['Transactions']);

      // Add transactions header
      worksheet.addRow(['Date', 'Description', 'Reference', 'Type', 'Amount']);

      // Add transactions data
      combinedTransactions.forEach(t => {
        worksheet.addRow([
          format(new Date(t.date), 'dd/MM/yyyy'),
          t.description,
          t.reference || '-',
          t.type === 'income' ? 'Income' : 'Expenditure',
          t.amount,
        ]);
      });

      // Set column widths
      worksheet.columns = [
        { width: 15 },
        { width: 40 },
        { width: 15 },
        { width: 15 },
        { width: 12 }
      ];

      // Generate filename
      const filename = `financial-report-${dateRangeText.replace(/\s+/g, '-').toLowerCase()}-${format(new Date(), 'yyyyMMdd')}.xlsx`;

      // Write to file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Excel Exported",
        description: `Report saved as ${filename}`,
      });
    } catch (error) {
      console.error('Excel export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to generate Excel file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isLoading = ordersLoading || expendituresLoading;

  if (isLoading) {
    return <div className="text-center py-8">Loading reports...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header with Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
            <p className="text-muted-foreground hidden sm:block">Financial reports and analytics</p>
          </div>

          {/* Export Menu - Icon on mobile, buttons on desktop */}
          <div className="sm:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <Download className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExportPDF}>
                  <FileText className="w-4 h-4 mr-2" />
                  Export PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportExcel}>
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Export Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {/* Quick Filters Row */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => {
                const currentDate = new Date();
                const yearMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
                setSelectedMonth(yearMonth);
                setSelectedYear("");
              }}
            >
              <CalendarDays className="w-4 h-4 mr-2" />
              <span>This Month</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => {
                const currentDate = new Date();
                const month = currentDate.getMonth();
                const day = currentDate.getDate();
                const year = currentDate.getFullYear();
                // Determine current FY based on 6th April
                const fyYear = (month < 3 || (month === 3 && day < 6)) ? year - 1 : year;
                setSelectedYear(fyYear.toString());
                setSelectedMonth("");
              }}
            >
              <CalendarRange className="w-4 h-4 mr-2" />
              <span>Current FY</span>
            </Button>
          </div>

          {/* Dropdowns Row */}
          <div className="flex gap-2 flex-1">
            <Select
              value={selectedYear || undefined}
              onValueChange={(value) => {
                setSelectedYear(value);
                if (value) {
                  setSelectedMonth("");
                }
              }}
            >
              <SelectTrigger className="flex-1 sm:w-[180px] h-9">
                <Filter className="w-4 h-4 mr-2 shrink-0" />
                <SelectValue placeholder="Financial Year" />
              </SelectTrigger>
              <SelectContent>
                {getAvailableFinancialYears().map((year) => (
                  <SelectItem key={year.value} value={year.value}>
                    {year.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={selectedMonth || undefined}
              onValueChange={(value) => {
                setSelectedMonth(value);
                if (value) {
                  setSelectedYear("");
                }
              }}
            >
              <SelectTrigger className="flex-1 sm:w-[180px] h-9">
                <Filter className="w-4 h-4 mr-2 shrink-0" />
                <SelectValue placeholder={selectedYear ? "Month in FY" : "Month"} />
              </SelectTrigger>
              <SelectContent>
                {getAvailableMonths().map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Clear and Export Desktop Buttons */}
          <div className="flex gap-2 sm:ml-auto">
            {(selectedMonth || selectedYear) && (
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 sm:flex-none h-9"
                onClick={() => {
                  setSelectedMonth("");
                  setSelectedYear("");
                }}
              >
                Clear
              </Button>
            )}

            <div className="hidden sm:flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportPDF}>
                <FileText className="w-4 h-4 mr-2" />
                Export PDF
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export Excel
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid gap-3 md:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Total Income</CardTitle>
                <p className="text-xs text-muted-foreground md:hidden">{filteredOrders.length} orders</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-green-500" />
                  <p className="text-xl md:text-2xl font-bold text-green-600">£{totalIncome.toFixed(2)}</p>
                </div>
                <p className="text-xs text-muted-foreground hidden md:block">{filteredOrders.length} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Total Expenditure</CardTitle>
                <p className="text-xs text-muted-foreground md:hidden">{filteredExpenditures.length} expenditures</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 md:w-5 md:h-5 text-red-500" />
                  <p className="text-xl md:text-2xl font-bold text-red-600">£{totalExpenditure.toFixed(2)}</p>
                </div>
                <p className="text-xs text-muted-foreground hidden md:block">{filteredExpenditures.length} expenditures</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Net Profit</CardTitle>
                <p className="text-xs text-muted-foreground md:hidden">
                  {selectedMonth ? 'Monthly' : selectedYear ? 'Annual' : 'All Time'} profit
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <DollarSign className={`w-4 h-4 md:w-5 md:h-5 ${netProfit >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                  <p className={`text-xl md:text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    £{netProfit.toFixed(2)}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground hidden md:block">
                  {selectedMonth ? 'Monthly' : selectedYear ? 'Annual' : 'All Time'} profit
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Combined Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-sm">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-sm">Description</th>
                  <th className="text-left py-3 px-4 font-medium text-sm hidden md:table-cell">Reference</th>
                  <th className="text-left py-3 px-4 font-medium text-sm hidden sm:table-cell">Type</th>
                  <th className="text-right py-3 px-4 font-medium text-sm">Amount</th>
                </tr>
              </thead>
              <tbody>
                {combinedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-muted-foreground">
                      No transactions found for selected period
                    </td>
                  </tr>
                ) : (
                  combinedTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 text-sm whitespace-nowrap">
                        {format(new Date(transaction.date), 'dd/MM/yyyy')}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <div className="truncate">{transaction.description}</div>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">
                        {transaction.reference || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm hidden sm:table-cell">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          transaction.type === 'income'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {transaction.type === 'income' ? 'Income' : 'Expenditure'}
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-sm text-right font-medium whitespace-nowrap ${
                        transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}£{transaction.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

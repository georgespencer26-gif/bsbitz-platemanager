import { Card, CardContent } from "@/components/ui/card";
import { Construction } from "lucide-react";

export const PlateBuilder = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Plate Design Builder</h1>
        <p className="text-muted-foreground">Design and check stock availability for number plates</p>
      </div>

      {/* Coming Soon Message */}
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <Construction className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Coming Soon</h2>
            <p className="text-muted-foreground">
              The Plate Design Builder is currently under development. Check back soon!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

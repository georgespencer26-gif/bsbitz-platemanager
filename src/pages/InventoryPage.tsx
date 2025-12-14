import { DashboardLayout } from "@/components/DashboardLayout";
import { InventoryList } from "@/components/InventoryList";

const InventoryPage = () => {
  return (
    <DashboardLayout>
      <InventoryList />
    </DashboardLayout>
  );
};

export default InventoryPage;

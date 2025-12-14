import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Plus, CheckCircle2, AlertCircle, Trash2, ExternalLink } from "lucide-react";
import { getDVLADocuments, addDVLADocument, updateDVLADocument, deleteDVLADocument, getOrders, DVLADocument } from "@/lib/database";

export const DVLADocuments = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<DVLADocument | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Form state
  const [orderId, setOrderId] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [plateText, setPlateText] = useState("");
  const [fullName, setFullName] = useState("");
  const [entitlementDocType, setEntitlementDocType] = useState("");
  const [entitlementDocNumber, setEntitlementDocNumber] = useState("");
  const [identityDocType, setIdentityDocType] = useState("");
  const [identityDocNumber, setIdentityDocNumber] = useState("");
  const [documentVerified, setDocumentVerified] = useState(false);
  const [notes, setNotes] = useState("");

  const { data: documents, isLoading } = useQuery({
    queryKey: ["dvla_documents"],
    queryFn: async () => {
      return await getDVLADocuments();
    },
  });

  const { data: orders } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      return await getOrders();
    },
  });

  // Filter orders that don't have DVLA documents yet (only new orders from today onwards)
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Start of today

  const ordersWithoutDocuments = orders?.filter(order => {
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
    return !documents?.some(doc => doc.order_id === order.id);
  }) || [];

  const createDocumentMutation = useMutation({
    mutationFn: async (document: Omit<DVLADocument, 'id' | 'created_at' | 'updated_at'>) => {
      return await addDVLADocument(document);
    },
    onSuccess: () => {
      toast({ title: "DVLA document created successfully!" });
      queryClient.invalidateQueries({ queryKey: ["dvla_documents"] });
      resetForm();
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error creating document",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateDocumentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DVLADocument> }) => {
      await updateDVLADocument(id, updates);
    },
    onSuccess: () => {
      toast({ title: "DVLA document updated successfully!" });
      queryClient.invalidateQueries({ queryKey: ["dvla_documents"] });
      resetForm();
      setIsDialogOpen(false);
      setIsEditMode(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating document",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteDVLADocument(id);
    },
    onSuccess: () => {
      toast({ title: "DVLA document deleted successfully!" });
      queryClient.invalidateQueries({ queryKey: ["dvla_documents"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting document",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setOrderId("");
    setOrderNumber("");
    setPlateText("");
    setFullName("");
    setEntitlementDocType("");
    setEntitlementDocNumber("");
    setIdentityDocType("");
    setIdentityDocNumber("");
    setDocumentVerified(false);
    setNotes("");
    setSelectedDocument(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditMode && selectedDocument) {
      updateDocumentMutation.mutate({
        id: selectedDocument.id,
        updates: {
          full_name_on_document: fullName,
          entitlement_document_type: entitlementDocType,
          entitlement_document_number: entitlementDocNumber,
          identity_document_type: identityDocType,
          identity_document_number: identityDocNumber,
          document_verified: documentVerified,
          notes,
        },
      });
    } else {
      createDocumentMutation.mutate({
        order_id: orderId,
        order_number: orderNumber,
        plate_text: plateText,
        full_name_on_document: fullName,
        entitlement_document_type: entitlementDocType,
        entitlement_document_number: entitlementDocNumber,
        identity_document_type: identityDocType,
        identity_document_number: identityDocNumber,
        document_verified: documentVerified,
        notes,
      });
    }
  };

  const handleEdit = (document: DVLADocument) => {
    setSelectedDocument(document);
    setOrderId(document.order_id);
    setOrderNumber(document.order_number);
    setPlateText(document.plate_text);
    setFullName(document.full_name_on_document);
    setEntitlementDocType(document.entitlement_document_type);
    setEntitlementDocNumber(document.entitlement_document_number);
    setIdentityDocType(document.identity_document_type);
    setIdentityDocNumber(document.identity_document_number);
    setDocumentVerified(document.document_verified);
    setNotes(document.notes || "");
    setIsEditMode(true);
    setIsDialogOpen(true);
  };

  const handleOrderSelect = (selectedOrderId: string) => {
    const order = orders?.find(o => o.id === selectedOrderId);
    if (order) {
      setOrderId(order.id);
      setOrderNumber(order.order_number);
      setPlateText(order.plate_text);
      setFullName(order.customer_name);
    }
  };

  const pendingDocuments = documents?.filter(doc => !doc.document_verified) || [];
  const verifiedDocuments = documents?.filter(doc => doc.document_verified) || [];

  const handleAddDocument = (order: any) => {
    setOrderId(order.id);
    setOrderNumber(order.order_number);
    setPlateText(order.plate_text);
    setFullName(order.customer_name);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">DVLA Document Repository</h1>
        <p className="text-muted-foreground">Manage compliance documents for number plate orders</p>
      </div>

      {/* Document Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) {
          resetForm();
          setIsEditMode(false);
        }
      }}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Edit DVLA Document" : "Add DVLA Document"}</DialogTitle>
            <DialogDescription>
              Record entitlement and identification documents for DVLA compliance
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Order Number</Label>
                <Input value={orderNumber} disabled className="bg-secondary/30" />
              </div>
              <div className="space-y-2">
                <Label>Registration</Label>
                <Input value={plateText} disabled className="bg-secondary/30" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name on Document</Label>
              <Input
                id="fullName"
                placeholder="Full name as shown on document"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="bg-secondary/50 border-border/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="entitlementType">Entitlement Document Type</Label>
                <Select value={entitlementDocType} onValueChange={setEntitlementDocType} required>
                  <SelectTrigger id="entitlementType" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="V5C">V5C (Registration Certificate)</SelectItem>
                    <SelectItem value="V5C/2">V5C/2 (New Keeper Supplement)</SelectItem>
                    <SelectItem value="V5C/3">V5C/3 (Retention Document)</SelectItem>
                    <SelectItem value="V778">V778 (Registration Document)</SelectItem>
                    <SelectItem value="V750">V750 (Certificate of Entitlement)</SelectItem>
                    <SelectItem value="V11">V11 (Tax Reminder)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="entitlementNumber">Document Number</Label>
                <Input
                  id="entitlementNumber"
                  placeholder="e.g., 123456789"
                  value={entitlementDocNumber}
                  onChange={(e) => setEntitlementDocNumber(e.target.value)}
                  required
                  className="bg-secondary/50 border-border/50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="identityType">Identity Document Type</Label>
                <Select value={identityDocType} onValueChange={setIdentityDocType} required>
                  <SelectTrigger id="identityType" className="bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select ID type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Driving Licence">Driving Licence</SelectItem>
                    <SelectItem value="Passport">Passport</SelectItem>
                    <SelectItem value="National ID Card">National ID Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="identityNumber">ID Number</Label>
                <Input
                  id="identityNumber"
                  placeholder="e.g., AB123456C"
                  value={identityDocNumber}
                  onChange={(e) => setIdentityDocNumber(e.target.value)}
                  required
                  className="bg-secondary/50 border-border/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-secondary/50 border-border/50"
                rows={3}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="verified"
                checked={documentVerified}
                onCheckedChange={(checked) => setDocumentVerified(checked as boolean)}
              />
              <Label htmlFor="verified" className="font-normal cursor-pointer">
                Document verified and compliant
              </Label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                  setIsEditMode(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">
                {isEditMode ? "Update Document" : "Create Document"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* DVLA Information Link */}
      <Card className="border-blue-500/30 bg-blue-500/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">DVLA Compliance Requirements</p>
              <p className="text-sm text-muted-foreground mt-1">
                You must see original documentation proving entitlement to the registration and valid photo ID
              </p>
              <a
                href="https://www.gov.uk/displaying-number-plates/getting-number-plates-made-up"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mt-2"
              >
                View DVLA Guidelines
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders Needing Documents */}
      {ordersWithoutDocuments.length > 0 && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-700">
              <AlertCircle className="w-5 h-5" />
              Orders Needing Documents ({ordersWithoutDocuments.length})
            </CardTitle>
            <p className="text-sm text-muted-foreground">Click "Add Documents" to record DVLA compliance information</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ordersWithoutDocuments.map((order) => (
                <Card key={order.id} className="border-amber-500/30">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">{order.plate_text}</h3>
                          <Badge variant="outline" className="text-xs">
                            {order.order_number}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              order.location === "Geo HQ"
                                ? "bg-orange-500/10 text-orange-600 border-orange-500/30"
                                : "bg-blue-500/10 text-blue-600 border-blue-500/30"
                            }`}
                          >
                            {order.location}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Customer</p>
                            <p className="font-medium">{order.customer_name}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Created</p>
                            <p className="font-medium">{new Date(order.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleAddDocument(order)}
                        className="ml-4"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Documents
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{documents?.length || 0}</div>
          </CardContent>
        </Card>
        <Card className="border-amber-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Verification</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingDocuments.length}</div>
          </CardContent>
        </Card>
        <Card className="border-green-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Verified</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{verifiedDocuments.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Recorded Documents */}
      {documents && documents.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Recorded Documents</h2>
          {documents.map((doc) => (
            <Card key={doc.id} className={doc.document_verified ? "border-green-500/30" : "border-amber-500/30"}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-lg">{doc.plate_text}</h3>
                      <Badge variant="outline" className="text-xs">
                        {doc.order_number}
                      </Badge>
                      {doc.document_verified ? (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/30">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Customer Name</p>
                        <p className="font-medium">{doc.full_name_on_document}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Entitlement Document</p>
                        <p className="font-medium">{doc.entitlement_document_type}: {doc.entitlement_document_number}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Identity Document</p>
                        <p className="font-medium">{doc.identity_document_type}: {doc.identity_document_number}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Recorded</p>
                        <p className="font-medium">{new Date(doc.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>

                    {doc.notes && (
                      <div className="text-sm">
                        <p className="text-muted-foreground">Notes</p>
                        <p className="mt-1">{doc.notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(doc)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete this document?")) {
                          deleteDocumentMutation.mutate(doc.id);
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

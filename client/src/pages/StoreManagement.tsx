import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, Plus, Edit2, Trash2, QrCode } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

const storeSchema = z.object({
  name: z.string().min(1, "Store name is required"),
  location: z.string().optional(),
  latitude: z.string().min(1, "Latitude is required"),
  longitude: z.string().min(1, "Longitude is required"),
  geofenceRadius: z.string().min(1, "Radius is required"),
});

type StoreFormData = z.infer<typeof storeSchema>;

export default function StoreManagement() {
  const { user } = useAuth();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedStore, setSelectedStore] = useState<any>(null);

  // Fetch stores
  const { data: stores = [], isLoading, refetch } = trpc.stores.list.useQuery();

  // Create store mutation
  const createStoreMutation = trpc.stores.create.useMutation({
    onSuccess: () => {
      toast.success("Store created successfully");
      setShowCreateDialog(false);
      reset();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create store");
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StoreFormData>({
    resolver: zodResolver(storeSchema),
  });

  const onSubmit = (data: StoreFormData) => {
    const radius = parseInt(data.geofenceRadius, 10);
    if (isNaN(radius) || radius < 10) {
      toast.error("Radius must be at least 10 meters");
      return;
    }
    createStoreMutation.mutate({
      name: data.name,
      location: data.location,
      latitude: data.latitude,
      longitude: data.longitude,
      geofenceRadius: radius,
    });
  };

  if (!user || (user.role !== "manager" && user.role !== "admin")) {
    return <div>Access denied</div>;
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Store Management</h1>
            <p className="text-muted-foreground mt-1">Configure geofences and QR codes for your stores</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Store
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Store</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-4">
                <div>
                  <Label htmlFor="name">Store Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Main Mall - Store A"
                    {...register("name")}
                  />
                  {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Ground Floor, Section A"
                    {...register("location")}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="latitude">Latitude *</Label>
                    <Input
                      id="latitude"
                      placeholder="e.g., 40.7128"
                      {...register("latitude")}
                    />
                    {errors.latitude && <p className="text-sm text-red-500 mt-1">{errors.latitude.message}</p>}
                  </div>
                  <div>
                    <Label htmlFor="longitude">Longitude *</Label>
                    <Input
                      id="longitude"
                      placeholder="e.g., -74.0060"
                      {...register("longitude")}
                    />
                    {errors.longitude && <p className="text-sm text-red-500 mt-1">{errors.longitude.message}</p>}
                  </div>
                </div>

                <div>
                  <Label htmlFor="geofenceRadius">Geofence Radius (meters) *</Label>
                  <Input
                    id="geofenceRadius"
                    type="number"
                    placeholder="e.g., 100"
                    {...register("geofenceRadius")}
                  />
                  {errors.geofenceRadius && (
                    <p className="text-sm text-red-500 mt-1">{errors.geofenceRadius.message}</p>
                  )}
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createStoreMutation.isPending}
                  >
                    {createStoreMutation.isPending ? "Creating..." : "Create Store"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stores Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : stores.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground mb-4">No stores configured yet</p>
              <Button onClick={() => setShowCreateDialog(true)}>Create First Store</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stores.map((store) => (
              <Card key={store.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle>{store.name}</CardTitle>
                      <CardDescription>{store.location}</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedStore(store)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm space-y-2">
                    <p>
                      <span className="text-muted-foreground">Coordinates:</span> {store.latitude}, {store.longitude}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Radius:</span> {store.geofenceRadius}m
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => {
                      // TODO: Generate QR code
                      toast.info("QR code generation coming soon");
                    }}
                  >
                    <QrCode className="w-4 h-4" />
                    Generate QR Code
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

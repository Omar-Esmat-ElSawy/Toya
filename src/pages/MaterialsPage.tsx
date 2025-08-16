import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Edit2, Trash2, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Material {
  id: string;
  name: string;
  quantity: number;
  price_per_unit: number;
  required_quantity: number;
  unit?: string;
}

export function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    quantity: "",
    price_per_unit: "",
    required_quantity: "",
    unit: "piece"
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMaterials(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching materials",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const materialData = {
      name: formData.name,
      quantity: parseFloat(formData.quantity),
      price_per_unit: parseFloat(formData.price_per_unit),
      required_quantity: parseFloat(formData.required_quantity),
      unit: formData.unit
    };

    try {
      if (editingMaterial) {
        const { error } = await supabase
          .from('materials')
          .update(materialData)
          .eq('id', editingMaterial.id);

        if (error) throw error;
        
        toast({
          title: "Material updated successfully",
        });
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase
          .from('materials')
          .insert({ ...materialData, user_id: user?.id });

        if (error) throw error;
        
        toast({
          title: "Material added successfully",
        });
      }

      resetForm();
      fetchMaterials();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: editingMaterial ? "Error updating material" : "Error adding material",
        description: error.message,
      });
    }
  };

  const resetForm = () => {
    setFormData({ name: "", quantity: "", price_per_unit: "", required_quantity: "", unit: "piece" });
    setShowForm(false);
    setEditingMaterial(null);
  };

  const handleEdit = (material: Material) => {
    setFormData({
      name: material.name,
      quantity: material.quantity.toString(),
      price_per_unit: material.price_per_unit.toString(),
      required_quantity: material.required_quantity.toString(),
      unit: material.unit || "piece"
    });
    setEditingMaterial(material);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('materials')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Material deleted successfully",
      });
      
      fetchMaterials();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting material",
        description: error.message,
      });
    }
  };

  const getStockStatus = (current: number, required: number) => {
    if (current >= required) return { status: "Good", variant: "default" as const };
    if (current > 0) return { status: "Low", variant: "secondary" as const };
    return { status: "Out", variant: "destructive" as const };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-lg">Loading materials...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Materials Management</h1>
          <p className="text-muted-foreground">Manage your inventory and track material requirements</p>
        </div>
        <Button onClick={() => setShowForm(true)} disabled={showForm}>
          <Plus className="h-4 w-4 mr-2" />
          Add Material
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingMaterial ? "Edit Material" : "Add New Material"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Material Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({...prev, name: e.target.value}))}
                    placeholder="Enter material name"
                    required
                  />
                </div>
                  <div>
                    <Label htmlFor="unit">Unit</Label>
                    <Input
                      id="unit"
                      value={formData.unit}
                      onChange={(e) => setFormData(prev => ({...prev, unit: e.target.value}))}
                      placeholder="e.g., piece, kg, meter"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="quantity">Current Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      step="0.01"
                      value={formData.quantity}
                      onChange={(e) => setFormData(prev => ({...prev, quantity: e.target.value}))}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="price_per_unit">Price per Unit (EGP)</Label>
                    <Input
                      id="price_per_unit"
                      type="number"
                      step="0.01"
                      value={formData.price_per_unit}
                      onChange={(e) => setFormData(prev => ({...prev, price_per_unit: e.target.value}))}
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="required_quantity">Required Quantity</Label>
                    <Input
                      id="required_quantity"
                      type="number"
                      step="0.01"
                      value={formData.required_quantity}
                      onChange={(e) => setFormData(prev => ({...prev, required_quantity: e.target.value}))}
                      placeholder="0"
                      required
                    />
                  </div>
              </div>
              <div className="flex space-x-2">
                <Button type="submit">
                  {editingMaterial ? "Update Material" : "Add Material"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {materials.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Materials Found</h3>
              <p className="text-muted-foreground mb-4">
                Start by adding your first material to track inventory.
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Material
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {materials.map((material) => {
              const stockStatus = getStockStatus(material.quantity, material.required_quantity);
              const totalValue = material.quantity * material.price_per_unit;
              
              return (
                <Card key={material.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-lg">{material.name}</CardTitle>
                    <Badge variant={stockStatus.variant}>
                      {stockStatus.status}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Current:</span>
                        <div className="font-semibold">{material.quantity} {material.unit}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Required:</span>
                        <div className="font-semibold">{material.required_quantity} {material.unit}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Price:</span>
                        <div className="font-semibold">{material.price_per_unit} EGP</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Total Value:</span>
                        <div className="font-semibold">{totalValue.toFixed(2)} EGP</div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(material)}>
                        <Edit2 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(material.id)}>
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
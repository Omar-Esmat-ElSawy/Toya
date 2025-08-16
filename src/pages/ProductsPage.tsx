import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Trash2, ShoppingCart, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ImageUpload } from "@/components/ImageUpload";

interface Material {
  id: string;
  name: string;
  quantity: number;
  price_per_unit: number;
  unit?: string;
}

interface ProductMaterial {
  material_id: string;
  quantity_used: number;
  unit_price: number;
  total_cost: number;
  material?: Material;
}

interface Product {
  id: string;
  description: string;
  work_days: number;
  daily_work_rate: number;
  product_image_url?: string;
  deposit: number;
  delivery_deadline?: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  status: string;
  total_material_cost: number;
  total_labor_cost: number;
  total_cost: number;
  product_materials?: ProductMaterial[];
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMaterials, setSelectedMaterials] = useState<ProductMaterial[]>([]);
  const [formData, setFormData] = useState({
    description: "",
    work_days: "",
    daily_work_rate: "",
    product_image_url: "",
    deposit: "",
    delivery_deadline: "",
    customer_name: "",
    customer_phone: "",
    customer_address: "",
    status: "pending",
    total_cost: ""
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
    fetchMaterials();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_materials (
            material_id,
            quantity_used,
            unit_price,
            total_cost,
            materials (
              id,
              name,
              unit,
              price_per_unit
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching products",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchMaterials = async () => {
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('name');

      if (error) throw error;
      setMaterials(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching materials",
        description: error.message,
      });
    }
  };

  const addMaterial = () => {
    setSelectedMaterials(prev => [...prev, {
      material_id: "",
      quantity_used: 0,
      unit_price: 0,
      total_cost: 0
    }]);
  };

  const updateMaterial = (index: number, field: keyof ProductMaterial, value: any) => {
    setSelectedMaterials(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      
      // Auto-calculate unit price and total cost when material is selected
      if (field === 'material_id') {
        const material = materials.find(m => m.id === value);
        if (material) {
          updated[index].unit_price = material.price_per_unit;
          updated[index].total_cost = updated[index].quantity_used * material.price_per_unit;
        }
      }
      
      // Recalculate total cost when quantity changes
      if (field === 'quantity_used') {
        updated[index].total_cost = value * updated[index].unit_price;
      }
      
      return updated;
    });
  };

  const removeMaterial = (index: number) => {
    setSelectedMaterials(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedMaterials.length === 0) {
      toast({
        variant: "destructive",
        title: "Materials required",
        description: "Please add at least one material to the product.",
      });
      return;
    }

    const totalMaterialCost = selectedMaterials.reduce((sum, mat) => sum + mat.total_cost, 0);
    const totalLaborCost = parseFloat(formData.work_days) * parseFloat(formData.daily_work_rate);
    const calculatedTotalCost = totalMaterialCost + totalLaborCost;
    const finalTotalCost = formData.total_cost ? parseFloat(formData.total_cost) : calculatedTotalCost;
    const isManualTotalCost = Boolean(formData.total_cost);

    const productData = {
      description: formData.description,
      work_days: parseInt(formData.work_days),
      daily_work_rate: parseFloat(formData.daily_work_rate),
      product_image_url: formData.product_image_url || null,
      deposit: parseFloat(formData.deposit),
      delivery_deadline: formData.delivery_deadline || null,
      customer_name: formData.customer_name,
      customer_phone: formData.customer_phone,
      customer_address: formData.customer_address,
      status: formData.status,
      total_material_cost: totalMaterialCost,
      total_labor_cost: totalLaborCost,
      total_cost: finalTotalCost,
      is_total_cost_manual: isManualTotalCost
    };

    try {
      let productId: string;

      if (editingProduct) {
        const { error: updateError } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id);

        if (updateError) throw updateError;
        
        // Delete existing materials
        const { error: deleteError } = await supabase
          .from('product_materials')
          .delete()
          .eq('product_id', editingProduct.id);

        if (deleteError) throw deleteError;
        
        productId = editingProduct.id;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { data: newProduct, error: insertError } = await supabase
          .from('products')
          .insert({ ...productData, user_id: user?.id })
          .select()
          .single();

        if (insertError) throw insertError;
        productId = newProduct.id;
      }

      // Insert materials
      const materialsToInsert = selectedMaterials.map(mat => ({
        product_id: productId,
        material_id: mat.material_id,
        quantity_used: mat.quantity_used,
        unit_price: mat.unit_price,
        total_cost: mat.total_cost
      }));

      const { error: materialsError } = await supabase
        .from('product_materials')
        .insert(materialsToInsert);

      if (materialsError) throw materialsError;

      toast({
        title: editingProduct ? "Product updated successfully" : "Product created successfully",
      });

      resetForm();
      fetchProducts();
      fetchMaterials(); // Refresh materials to see updated quantities
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: editingProduct ? "Error updating product" : "Error creating product",
        description: error.message,
      });
    }
  };

  const resetForm = () => {
    setFormData({
      description: "",
      work_days: "",
      daily_work_rate: "",
      product_image_url: "",
      deposit: "",
      delivery_deadline: "",
      customer_name: "",
      customer_phone: "",
      customer_address: "",
      status: "pending",
      total_cost: ""
    });
    setSelectedMaterials([]);
    setShowForm(false);
    setEditingProduct(null);
  };

  const handleEdit = (product: Product) => {
    setFormData({
      description: product.description,
      work_days: product.work_days.toString(),
      daily_work_rate: product.daily_work_rate.toString(),
      product_image_url: product.product_image_url || "",
      deposit: product.deposit.toString(),
      delivery_deadline: product.delivery_deadline || "",
      customer_name: product.customer_name,
      customer_phone: product.customer_phone,
      customer_address: product.customer_address,
      status: product.status,
      total_cost: product.total_cost.toString()
    });
    
    if (product.product_materials) {
      setSelectedMaterials(product.product_materials.map(pm => ({
        material_id: pm.material_id,
        quantity_used: pm.quantity_used,
        unit_price: pm.unit_price,
        total_cost: pm.total_cost
      })));
    }
    
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Product deleted successfully",
      });
      
      fetchProducts();
      fetchMaterials(); // Refresh materials to see updated quantities
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting product",
        description: error.message,
      });
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in_progress': return 'secondary';
      case 'pending': return 'outline';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-lg">Loading products...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Products Management</h1>
          <p className="text-muted-foreground">Create and track custom products for your customers</p>
        </div>
        <Button onClick={() => setShowForm(true)} disabled={showForm}>
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingProduct ? "Edit Product" : "Create New Product"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Product Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="description">Product Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({...prev, description: e.target.value}))}
                    placeholder="Detailed product description"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="work_days">Work Days</Label>
                  <Input
                    id="work_days"
                    type="number"
                    value={formData.work_days}
                    onChange={(e) => setFormData(prev => ({...prev, work_days: e.target.value}))}
                    placeholder="Number of work days"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="daily_work_rate">Daily Work Rate (EGP)</Label>
                  <Input
                    id="daily_work_rate"
                    type="number"
                    step="0.01"
                    value={formData.daily_work_rate}
                    onChange={(e) => setFormData(prev => ({...prev, daily_work_rate: e.target.value}))}
                    placeholder="Daily rate in EGP"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="deposit">Deposit (EGP)</Label>
                  <Input
                    id="deposit"
                    type="number"
                    step="0.01"
                    value={formData.deposit}
                    onChange={(e) => setFormData(prev => ({...prev, deposit: e.target.value}))}
                    placeholder="Deposit amount"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="delivery_deadline">Delivery Deadline</Label>
                  <Input
                    id="delivery_deadline"
                    type="date"
                    value={formData.delivery_deadline}
                    onChange={(e) => setFormData(prev => ({...prev, delivery_deadline: e.target.value}))}
                  />
                </div>
                <div>
                  <ImageUpload
                    currentImageUrl={formData.product_image_url}
                    onImageUpload={(url) => setFormData(prev => ({...prev, product_image_url: url}))}
                    bucket="product-images"
                    label="Product Image"
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({...prev, status: value}))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="total_cost">Total Cost Override (EGP)</Label>
                  <Input
                    id="total_cost"
                    type="number"
                    step="0.01"
                    value={formData.total_cost}
                    onChange={(e) => setFormData(prev => ({...prev, total_cost: e.target.value}))}
                    placeholder="Leave empty for auto-calculation"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Leave empty to auto-calculate based on materials and labor. Enter a value to override.
                  </p>
                </div>
              </div>

              {/* Customer Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Customer Information</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="customer_name">Customer Name</Label>
                    <Input
                      id="customer_name"
                      value={formData.customer_name}
                      onChange={(e) => setFormData(prev => ({...prev, customer_name: e.target.value}))}
                      placeholder="Customer name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer_phone">Customer Phone</Label>
                    <Input
                      id="customer_phone"
                      value={formData.customer_phone}
                      onChange={(e) => setFormData(prev => ({...prev, customer_phone: e.target.value}))}
                      placeholder="Customer phone number"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="customer_address">Customer Address</Label>
                    <Textarea
                      id="customer_address"
                      value={formData.customer_address}
                      onChange={(e) => setFormData(prev => ({...prev, customer_address: e.target.value}))}
                      placeholder="Customer address"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Materials Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Materials Used</h3>
                  <Button type="button" onClick={addMaterial} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Material
                  </Button>
                </div>
                
                {selectedMaterials.map((material, index) => (
                  <div key={index} className="flex items-end space-x-2 p-4 border rounded-lg">
                    <div className="flex-1">
                      <Label>Material</Label>
                      <Select 
                        value={material.material_id} 
                        onValueChange={(value) => updateMaterial(index, 'material_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                        <SelectContent>
                          {materials.map((mat) => (
                            <SelectItem key={mat.id} value={mat.id} disabled={mat.quantity <= 0}>
                              {mat.name} (Available: {mat.quantity} {mat.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={material.quantity_used}
                        onChange={(e) => updateMaterial(index, 'quantity_used', parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="w-24"
                      />
                    </div>
                    <div>
                      <Label>Unit Price</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={material.unit_price}
                        readOnly
                        className="w-24"
                      />
                    </div>
                    <div>
                      <Label>Total</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={material.total_cost.toFixed(2)}
                        readOnly
                        className="w-24"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeMaterial(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex space-x-2">
                <Button type="submit">
                  {editingProduct ? "Update Product" : "Create Product"}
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
        {products.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Products Found</h3>
              <p className="text-muted-foreground mb-4">
                Start by creating your first custom product.
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Product
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-2">{product.description}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Customer: {product.customer_name}
                    </p>
                  </div>
                  <Badge variant={getStatusVariant(product.status)}>
                    {product.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {product.product_image_url && (
                    <img
                      src={product.product_image_url}
                      alt="Product"
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  )}
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Work Days:</span>
                      <div className="font-semibold">{product.work_days}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Daily Rate:</span>
                      <div className="font-semibold">{product.daily_work_rate} EGP</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Material Cost:</span>
                      <div className="font-semibold">{product.total_material_cost.toFixed(2)} EGP</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Labor Cost:</span>
                      <div className="font-semibold">{product.total_labor_cost.toFixed(2)} EGP</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deposit:</span>
                      <div className="font-semibold">{product.deposit} EGP</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total Cost:</span>
                      <div className="font-semibold text-primary">{product.total_cost.toFixed(2)} EGP</div>
                    </div>
                    {product.delivery_deadline && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Deadline:</span>
                        <div className="font-semibold">{new Date(product.delivery_deadline).toLocaleDateString()}</div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(product)}>
                      <Edit2 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleDelete(product.id)}>
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
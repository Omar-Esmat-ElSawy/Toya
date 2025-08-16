import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Receipt, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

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
  product_materials?: Array<{
    quantity_used: number;
    unit_price: number;
    total_cost: number;
    materials: {
      name: string;
      unit: string;
    };
  }>;
}

export function InvoicesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [invoiceType, setInvoiceType] = useState<'detailed' | 'customer' | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_materials (
            quantity_used,
            unit_price,
            total_cost,
            materials (
              name,
              unit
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

  const handlePrint = () => {
    window.print();
  };

  const renderDetailedInvoice = (product: Product) => (
    <Card className="max-w-4xl mx-auto print:shadow-none print:border-none">
      <CardHeader className="text-center border-b">
        <div className="space-y-4">
          <div className="flex justify-center">
            <img 
              src="/lovable-uploads/906802eb-df5e-4bd2-8bce-d3c15f979da8.png" 
              alt="Toya Logo" 
              className="h-32 w-auto"
            />
          </div>
          <h2 className="text-xl font-semibold">Detailed Invoice</h2>
          <p className="text-sm text-muted-foreground">Professional Business Solutions</p>
        </div>
      </CardHeader>
      <CardContent className="p-8 space-y-6">
        {/* Customer Information */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-lg mb-3">Customer Information</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Name:</span> {product.customer_name}</p>
              <p><span className="font-medium">Phone:</span> {product.customer_phone}</p>
              <p><span className="font-medium">Address:</span> {product.customer_address}</p>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-3">Order Details</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Status:</span> 
                <Badge variant="outline" className="ml-2">
                  {product.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </p>
              {product.delivery_deadline && (
                <p><span className="font-medium">Deadline:</span> {new Date(product.delivery_deadline).toLocaleDateString()}</p>
              )}
              <p><span className="font-medium">Work Days:</span> {product.work_days} days</p>
            </div>
          </div>
        </div>

        {/* Product Description */}
        <div>
          <h3 className="font-semibold text-lg mb-3">Product Description</h3>
          <p className="text-sm bg-muted p-4 rounded-lg">{product.description}</p>
        </div>

        {/* Materials Table */}
        <div>
          <h3 className="font-semibold text-lg mb-3">Materials Used</h3>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-3 text-left">Material</th>
                  <th className="p-3 text-right">Quantity</th>
                  <th className="p-3 text-right">Unit Price (EGP)</th>
                  <th className="p-3 text-right">Total (EGP)</th>
                </tr>
              </thead>
              <tbody>
                {product.product_materials?.map((material, index) => (
                  <tr key={index} className="border-t">
                    <td className="p-3">{material.materials.name}</td>
                    <td className="p-3 text-right">{material.quantity_used} {material.materials.unit}</td>
                    <td className="p-3 text-right">{material.unit_price.toFixed(2)}</td>
                    <td className="p-3 text-right">{material.total_cost.toFixed(2)}</td>
                  </tr>
                ))}
                <tr className="border-t bg-muted font-medium">
                  <td className="p-3" colSpan={3}>Material Subtotal</td>
                  <td className="p-3 text-right">{product.total_material_cost.toFixed(2)} EGP</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Cost Breakdown */}
        <div>
          <h3 className="font-semibold text-lg mb-3">Cost Breakdown</h3>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b">
                  <td className="p-3">Materials Total</td>
                  <td className="p-3 text-right font-medium">{product.total_material_cost.toFixed(2)} EGP</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Labor ({product.work_days} days × {product.daily_work_rate} EGP/day)</td>
                  <td className="p-3 text-right font-medium">{product.total_labor_cost.toFixed(2)} EGP</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Deposit Paid</td>
                  <td className="p-3 text-right font-medium">-{product.deposit.toFixed(2)} EGP</td>
                </tr>
                <tr className="bg-primary text-primary-foreground font-bold text-lg">
                  <td className="p-4">Total Amount</td>
                  <td className="p-4 text-right">{product.total_cost.toFixed(2)} EGP</td>
                </tr>
                <tr className="bg-secondary font-medium">
                  <td className="p-3">Remaining Balance</td>
                  <td className="p-3 text-right">{(product.total_cost - product.deposit).toFixed(2)} EGP</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pt-8 border-t">
          <p className="text-sm text-muted-foreground">Thank you for choosing TOYA!</p>
          <p className="text-xs text-muted-foreground mt-2">Professional Business Management Solutions</p>
        </div>
      </CardContent>
    </Card>
  );

  const renderCustomerInvoice = (product: Product) => (
    <Card className="max-w-2xl mx-auto print:shadow-none print:border-none">
      <CardHeader className="text-center border-b">
        <div className="space-y-4">
          <div className="flex justify-center">
            <img 
              src="/lovable-uploads/906802eb-df5e-4bd2-8bce-d3c15f979da8.png" 
              alt="Toya Logo" 
              className="h-36 w-auto"
            />
          </div>
          <h2 className="text-xl font-semibold">Customer Invoice</h2>
        </div>
      </CardHeader>
      <CardContent className="p-8 space-y-6">
        {/* Product Image */}
        {product.product_image_url && (
          <div className="text-center">
            <img
              src={product.product_image_url}
              alt="Product"
              className="max-w-xs mx-auto rounded-lg shadow-md"
            />
          </div>
        )}

        {/* Customer Information */}
        <div className="text-center space-y-3">
          <h3 className="text-xl font-semibold">{product.customer_name}</h3>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>{product.customer_phone}</p>
            <p>{product.customer_address}</p>
          </div>
        </div>

        {/* Product Summary */}
        <div className="bg-muted p-4 rounded-lg">
          <p className="font-medium text-center">{product.description}</p>
        </div>

        {/* Total Amount */}
        <div className="text-center">
          <div className="inline-block bg-primary text-primary-foreground px-8 py-4 rounded-lg">
            <p className="text-sm">Total Amount</p>
            <p className="text-3xl font-bold">{product.total_cost.toFixed(2)} EGP</p>
          </div>
        </div>

        {/* Payment Information */}
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="bg-secondary p-3 rounded">
            <p className="font-medium">Deposit Paid</p>
            <p className="text-lg">{product.deposit.toFixed(2)} EGP</p>
          </div>
          <div className="bg-secondary p-3 rounded">
            <p className="font-medium">Remaining Balance</p>
            <p className="text-lg font-semibold">{(product.total_cost - product.deposit).toFixed(2)} EGP</p>
          </div>
        </div>

        {/* Delivery Information */}
        {product.delivery_deadline && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Expected Delivery</p>
            <p className="font-semibold">{new Date(product.delivery_deadline).toLocaleDateString()}</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center pt-6 border-t space-y-3">
          <div className="flex justify-center">
            <img 
              src="/lovable-uploads/906802eb-df5e-4bd2-8bce-d3c15f979da8.png" 
              alt="Toya Logo" 
              className="h-20 w-auto"
            />
          </div>
          <p className="text-sm text-muted-foreground">Professional Business Solutions</p>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-lg">Loading products...</div>
      </div>
    );
  }

  if (selectedProduct && invoiceType) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Button 
            variant="outline" 
            onClick={() => {
              setSelectedProduct(null);
              setInvoiceType(null);
            }}
          >
            ← Back to Invoices
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print Invoice
          </Button>
        </div>
        
        {invoiceType === 'detailed' ? 
          renderDetailedInvoice(selectedProduct) : 
          renderCustomerInvoice(selectedProduct)
        }
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-foreground">Invoice Management</h1>
        <p className="text-muted-foreground">Generate professional invoices for your products</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer" 
              onClick={() => setInvoiceType('detailed')}>
          <CardHeader className="text-center">
            <FileText className="h-12 w-12 text-primary mx-auto mb-4" />
            <CardTitle>Detailed Invoice</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">
              Complete invoice with material breakdown, labor costs, and detailed pricing
            </p>
            <Button className="w-full">
              Generate Detailed Invoice
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" 
              onClick={() => setInvoiceType('customer')}>
          <CardHeader className="text-center">
            <Receipt className="h-12 w-12 text-primary mx-auto mb-4" />
            <CardTitle>Customer Invoice</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">
              Simple customer-facing invoice with total price and product image
            </p>
            <Button className="w-full">
              Generate Customer Invoice
            </Button>
          </CardContent>
        </Card>
      </div>

      {invoiceType && (
        <Card>
          <CardHeader>
            <CardTitle>Select Product for Invoice</CardTitle>
          </CardHeader>
          <CardContent>
            {products.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No products available for invoicing.</p>
                <p className="text-sm text-muted-foreground mt-2">Create products first to generate invoices.</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {products.map((product) => (
                  <Card key={product.id} 
                        className="hover:bg-muted cursor-pointer transition-colors"
                        onClick={() => setSelectedProduct(product)}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold line-clamp-2 mb-2">{product.description}</h4>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p>Customer: {product.customer_name}</p>
                            <p>Total: {product.total_cost.toFixed(2)} EGP</p>
                          </div>
                        </div>
                        <Badge variant="outline">
                          {product.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

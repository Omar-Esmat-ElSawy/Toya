
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, ShoppingCart, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface DashboardHomeProps {
  onNavigate: (page: "materials" | "products" | "invoices") => void;
}

export function DashboardHome({ onNavigate }: DashboardHomeProps) {
  const [stats, setStats] = useState({
    materialsCount: 0,
    productsCount: 0,
    invoicesCount: 0,
    totalValue: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch materials count
        const { data: materials, error: materialsError } = await supabase
          .from('materials')
          .select('id');
        
        // Fetch products count and total value
        const { data: products, error: productsError } = await supabase
          .from('products')
          .select('id, total_cost');
        
        if (materialsError || productsError) {
          console.error('Error fetching stats:', materialsError || productsError);
          return;
        }

        const totalValue = products?.reduce((sum, product) => sum + (product.total_cost || 0), 0) || 0;

        setStats({
          materialsCount: materials?.length || 0,
          productsCount: products?.length || 0,
          invoicesCount: products?.length || 0, // Using products as invoices for now
          totalValue: totalValue
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Section with Logo */}
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <img 
            src="/lovable-uploads/906802eb-df5e-4bd2-8bce-d3c15f979da8.png" 
            alt="Toya Logo" 
            className="h-40 w-auto"
          />
        </div>
        <h1 className="text-4xl font-bold text-foreground">Welcome to Toya</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Your complete business management solution for materials, products, and invoicing.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="hover:shadow-md transition-shadow cursor-pointer" 
              onClick={() => onNavigate("materials")}>
          <CardHeader className="flex flex-row items-center space-y-0 pb-2">
            <Package className="h-8 w-8 text-primary mr-3" />
            <div>
              <CardTitle>Materials</CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage your inventory
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Add, edit, and track materials with quantities, prices, and requirements.
            </p>
            <Button className="w-full" variant="outline">
              Manage Materials
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" 
              onClick={() => onNavigate("products")}>
          <CardHeader className="flex flex-row items-center space-y-0 pb-2">
            <ShoppingCart className="h-8 w-8 text-primary mr-3" />
            <div>
              <CardTitle>Products</CardTitle>
              <p className="text-sm text-muted-foreground">
                Create and track products
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Build products using materials, track work days, and manage customer orders.
            </p>
            <Button className="w-full" variant="outline">
              Manage Products
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" 
              onClick={() => onNavigate("invoices")}>
          <CardHeader className="flex flex-row items-center space-y-0 pb-2">
            <FileText className="h-8 w-8 text-primary mr-3" />
            <div>
              <CardTitle>Invoices</CardTitle>
              <p className="text-sm text-muted-foreground">
                Generate professional invoices
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Create detailed or customer invoices with automatic calculations in EGP.
            </p>
            <Button className="w-full" variant="outline">
              Create Invoices
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Stats Preview */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{stats.materialsCount}</div>
            <div className="text-sm text-muted-foreground">Materials</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{stats.productsCount}</div>
            <div className="text-sm text-muted-foreground">Products</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{stats.invoicesCount}</div>
            <div className="text-sm text-muted-foreground">Invoices</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{stats.totalValue.toFixed(2)} EGP</div>
            <div className="text-sm text-muted-foreground">Total Value</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

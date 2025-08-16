import { Button } from "@/components/ui/button";
import { Package, ShoppingCart, FileText, Home, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";

interface HeaderProps {
  activePage: string;
  onNavigate: (page: "home" | "materials" | "products" | "invoices") => void;
  user: User | null;
}

export function Header({ activePage, onNavigate, user }: HeaderProps) {
  const { toast } = useToast();

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        variant: "destructive",
        title: "Error signing out",
        description: error.message,
      });
    }
  };
  const navItems = [
    { id: "home", label: "Dashboard", icon: Home },
    { id: "materials", label: "Materials", icon: Package },
    { id: "products", label: "Products", icon: ShoppingCart },
    { id: "invoices", label: "Invoices", icon: FileText },
  ];

  return (
    <header className="border-b bg-card">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <img 
              src="/lovable-uploads/906802eb-df5e-4bd2-8bce-d3c15f979da8.png" 
              alt="Toya Logo" 
              className="h-14 w-auto"
            />
            <nav className="flex space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Button
                    key={item.id}
                    variant={activePage === item.id ? "default" : "ghost"}
                    onClick={() => onNavigate(item.id as any)}
                    className="flex items-center space-x-2"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Button>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-muted-foreground">
              Currency: <span className="font-semibold">EGP</span>
            </div>
            {user && (
              <div className="text-sm text-muted-foreground">
                Welcome, <span className="font-semibold">{user.email}</span>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
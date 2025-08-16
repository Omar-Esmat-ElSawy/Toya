import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { MaterialsPage } from "./MaterialsPage";
import { ProductsPage } from "./ProductsPage";
import { InvoicesPage } from "./InvoicesPage";
import { DashboardHome } from "@/components/DashboardHome";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";

type ActivePage = "home" | "materials" | "products" | "invoices";

const Index = () => {
  const [activePage, setActivePage] = useState<ActivePage>("home");
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Redirect to auth if not authenticated
  useEffect(() => {
    if (!loading && !session) {
      navigate("/auth");
    }
  }, [loading, session, navigate]);

  const renderActivePage = () => {
    switch (activePage) {
      case "materials":
        return <MaterialsPage />;
      case "products":
        return <ProductsPage />;
      case "invoices":
        return <InvoicesPage />;
      default:
        return <DashboardHome onNavigate={setActivePage} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return null; // Will redirect to auth
  }

  return (
    <div className="min-h-screen bg-background">
      <Header activePage={activePage} onNavigate={setActivePage} user={user} />
      <main className="container mx-auto px-4 py-8">
        {renderActivePage()}
      </main>
    </div>
  );
};

export default Index;
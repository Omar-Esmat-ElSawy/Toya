-- First, let's add a flag to track when total cost is manually set
ALTER TABLE public.products 
ADD COLUMN is_total_cost_manual boolean DEFAULT false;

-- Update the trigger function to respect manual total cost
CREATE OR REPLACE FUNCTION public.update_material_quantity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Deduct material quantity when added to product
    UPDATE public.materials 
    SET quantity = quantity - NEW.quantity_used
    WHERE id = NEW.material_id;
    
    -- Update product costs, but only auto-calculate total_cost if not manually set
    UPDATE public.products 
    SET 
      total_material_cost = (
        SELECT COALESCE(SUM(total_cost), 0) 
        FROM public.product_materials 
        WHERE product_id = NEW.product_id
      ),
      total_labor_cost = work_days * daily_work_rate,
      total_cost = CASE 
        WHEN is_total_cost_manual = true THEN total_cost
        ELSE (
          SELECT COALESCE(SUM(total_cost), 0) 
          FROM public.product_materials 
          WHERE product_id = NEW.product_id
        ) + (work_days * daily_work_rate)
      END
    WHERE id = NEW.product_id;
    
    RETURN NEW;
  END IF;
  
  IF TG_OP = 'UPDATE' THEN
    -- Adjust material quantity based on difference
    UPDATE public.materials 
    SET quantity = quantity + OLD.quantity_used - NEW.quantity_used
    WHERE id = NEW.material_id;
    
    -- Update product costs, but only auto-calculate total_cost if not manually set
    UPDATE public.products 
    SET 
      total_material_cost = (
        SELECT COALESCE(SUM(total_cost), 0) 
        FROM public.product_materials 
        WHERE product_id = NEW.product_id
      ),
      total_cost = CASE 
        WHEN is_total_cost_manual = true THEN total_cost
        ELSE (
          SELECT COALESCE(SUM(total_cost), 0) 
          FROM public.product_materials 
          WHERE product_id = NEW.product_id
        ) + (work_days * daily_work_rate)
      END
    WHERE id = NEW.product_id;
    
    RETURN NEW;
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    -- Add material quantity back when removed from product
    UPDATE public.materials 
    SET quantity = quantity + OLD.quantity_used
    WHERE id = OLD.material_id;
    
    -- Update product costs, but only auto-calculate total_cost if not manually set
    UPDATE public.products 
    SET 
      total_material_cost = (
        SELECT COALESCE(SUM(total_cost), 0) 
        FROM public.product_materials 
        WHERE product_id = OLD.product_id
      ),
      total_cost = CASE 
        WHEN is_total_cost_manual = true THEN total_cost
        ELSE (
          SELECT COALESCE(SUM(total_cost), 0) 
          FROM public.product_materials 
          WHERE product_id = OLD.product_id
        ) + (work_days * daily_work_rate)
      END
    WHERE id = OLD.product_id;
    
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$function$;
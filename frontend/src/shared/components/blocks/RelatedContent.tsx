import { Link } from "react-router-dom";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { ChevronRight, LucideIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { DatasetImage } from "./DatasetImage";

interface RelatedItem {
  id: string | number;
  title: string;
  image: string;
  href: string;
  badge?: string;
  description?: string;
  icon?: LucideIcon;
}

interface RelatedContentProps {
  title: string;
  items: RelatedItem[];
  viewAllHref?: string;
  viewAllLabel?: string;
}

const RelatedContent = ({
  title,
  items,
  viewAllHref,
  viewAllLabel = "View All",
}: RelatedContentProps) => {
  if (items.length === 0) return null;

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {viewAllHref && (
          <Link to={viewAllHref}>
            <Button variant="ghost" size="sm" className="gap-1 h-8 text-xs">
              {viewAllLabel}
              <ChevronRight className="h-3 w-3" />
            </Button>
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.slice(0, 4).map((item) => (
          <Link key={item.id} to={item.href}>
            <Card className="group cursor-pointer overflow-hidden border-border/50 bg-card shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 h-full">
              <div className="relative aspect-video overflow-hidden">
                <DatasetImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.badge && (
                  <Badge className="absolute top-1.5 right-1.5 bg-accent text-accent-foreground text-[10px] px-1.5 py-0">
                    {item.badge}
                  </Badge>
                )}
                {item.icon && (
                  <div className="absolute bottom-1.5 left-1.5 p-1 rounded bg-background/90 backdrop-blur">
                    <item.icon className="h-3 w-3 text-primary" />
                  </div>
                )}
              </div>
              <CardContent className="p-2">
                <h3 className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1 text-xs">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                    {item.description}
                  </p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RelatedContent;

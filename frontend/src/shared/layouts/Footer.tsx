import { useTranslation } from "@/shared/hooks/useTranslation";

/**
 * Footer component with ARIA contentinfo landmark
 * Provides site-wide footer information and copyright
 */
export function Footer() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer
      role="contentinfo"
      className="relative border-t border-border/30 bg-background/80 backdrop-blur-sm py-8 mt-auto overflow-hidden"
    >
      {/* Subtle gradient decoration */}
      <div className="absolute inset-0 bg-linear-to-t from-primary/3 via-transparent to-transparent pointer-events-none" />

      <div className="container mx-auto px-4 text-center relative">
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">
            © {currentYear} {t("app.title")}. {t("footer.rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

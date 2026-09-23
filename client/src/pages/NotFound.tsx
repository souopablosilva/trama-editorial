import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#FFF9ED]">
      <Card className="w-full max-w-lg mx-4 border border-[#172126]/10 bg-white shadow-lg backdrop-blur-sm">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-[#F8D5C8] animate-pulse" />
              <AlertCircle className="relative h-16 w-16 text-[#C64C31]" />
            </div>
          </div>

          <h1 className="font-display text-4xl font-bold text-[#172126] mb-2">404</h1>

          <h2 className="text-xl font-semibold text-[#23363B] mb-4">
            {t("Página não encontrada")}</h2>

          <p className="text-[#536168] mb-8 leading-relaxed">
            {t("A página que você procura não existe.")}<br />
            {t("Ela pode ter sido movida ou removida.")}</p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="bg-[#C64C31] hover:bg-[#9E311F] text-white px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <Home className="w-4 h-4 mr-2" />
              {t("Ir para o início")}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/shared/PageHeader";

export default function DocumentsChantier() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents Chantier"
        description="Accès à l'application mobi@travaux SNCF"
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <div className="w-20 h-20 rounded-2xl bg-blue-100 flex items-center justify-center">
              <ExternalLink className="w-10 h-10 text-blue-600" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-semibold text-slate-800 mb-2">mobi@travaux</h2>
              <p className="text-slate-500 mb-6">
                Accédez à l'application SNCF pour consulter et gérer les documents chantier.
              </p>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-base px-8 py-5"
                onClick={() => window.open("https://mobi-travaux.sncf.fr", "_blank")}
              >
                <ExternalLink className="w-5 h-5" />
                Ouvrir mobi@travaux
              </Button>
            </div>
            <p className="text-xs text-slate-400">
              https://mobi-travaux.sncf.fr
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
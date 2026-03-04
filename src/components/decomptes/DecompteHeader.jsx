import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DecompteHeader({ onImport }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-200 bg-white">
      <Button onClick={onImport} className="bg-green-600 hover:bg-green-700 text-white gap-2">
        <Upload className="w-4 h-4" />
        Importer Excel
      </Button>
    </div>
  );
}
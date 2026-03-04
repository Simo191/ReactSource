import { useState } from "react";
import { ChevronDown, ChevronRight, Building2, FileText, Euro, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/components/shared/FormatCurrency";

// Données d'exemple pour illustrer la structure
const DEMO = [
  {
    id: "d1",
    designation: "PDM - Juillet 2025",
    du: null, au: null,
    statut: "Projet",
    montant: 156266.54,
    sources: [
      {
        nom: "CMC",
        montant: 156266.54,
        releves: [
          {
            id: "r1",
            nom: "Décompte mensuel n°01 07/25",
            statut: "Brouillon",
            montant: 156266.54,
            lignes: [
              { article: "2.2.1.", designation: "PREPARATIONS TERRAINS, PLATEFORMES, VOIES CIRCULATIONS DE CHANTIER", nature: "- Non Attribué", qteReleve: 50, qteRetenue: 50, qteCumulee: 50, unite: "m²", pu: 11.8, montant: 64174.30 },
              { article: "2.2.2.a", designation: "Dépose de l'enrobé (décroutage, et adaptation pour voiries lourdes)", nature: "- Non Attribué", qteReleve: 50, qteRetenue: 50, qteCumulee: 50, unite: "m²", pu: 107, montant: 5350 },
              { article: "2.2.3.", designation: "Terrassements en déblais avec évacuation aux décharges agréées", nature: "- Non Attribué", qteReleve: 120, qteRetenue: 120, qteCumulee: 120, unite: "m³", pu: 42.5, montant: 5100 },
            ],
          },
        ],
      },
    ],
  },
];

const statusColors = {
  "Projet":    "bg-slate-100 text-slate-600 border-slate-200",
  "Validé":    "bg-green-100 text-green-700 border-green-200",
  "Transmis":  "bg-blue-100 text-blue-700 border-blue-200",
  "Refusé":    "bg-red-100 text-red-700 border-red-200",
  "Brouillon": "bg-slate-100 text-slate-500 border-slate-200",
};

function LignesTable({ lignes }) {
  const total = lignes.reduce((s, l) => s + l.montant, 0);
  return (
    <div className="overflow-x-auto border border-slate-200 rounded-b-lg">
      <table className="text-xs min-w-full">
        <thead>
          <tr className="bg-slate-700 text-white">
            <th className="px-2 py-1.5 text-left">Article</th>
            <th className="px-2 py-1.5 text-left w-64">Désignation</th>
            <th className="px-2 py-1.5 text-left">Nature d'Ouvrage</th>
            <th className="px-2 py-1.5 text-right">Qté Relevée</th>
            <th className="px-2 py-1.5 text-right">Qté Retenue</th>
            <th className="px-2 py-1.5 text-right">Qté Cumulée</th>
            <th className="px-2 py-1.5 text-center">Unité</th>
            <th className="px-2 py-1.5 text-right">PU (€)</th>
            <th className="px-2 py-1.5 text-right">Montant (€)</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
              <td className="px-2 py-1 font-mono text-slate-600 whitespace-nowrap">{l.article}</td>
              <td className="px-2 py-1 text-slate-700 max-w-xs">
                <span className="line-clamp-2">{l.designation}</span>
              </td>
              <td className="px-2 py-1 text-slate-500 whitespace-nowrap">{l.nature}</td>
              <td className="px-2 py-1 text-right text-slate-600">{l.qteReleve}</td>
              <td className="px-2 py-1 text-right font-medium text-slate-700">{l.qteRetenue}</td>
              <td className="px-2 py-1 text-right text-slate-600">{l.qteCumulee}</td>
              <td className="px-2 py-1 text-center text-slate-500">{l.unite}</td>
              <td className="px-2 py-1 text-right text-slate-600">{l.pu.toLocaleString("fr-FR")}</td>
              <td className="px-2 py-1 text-right font-semibold text-slate-800">{formatCurrency(l.montant)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-amber-50 border-t-2 border-amber-300">
            <td colSpan={8} className="px-2 py-1.5 text-right text-xs font-bold text-amber-800">Total relevé</td>
            <td className="px-2 py-1.5 text-right text-xs font-bold text-amber-900">{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function ReleveBlock({ releve }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition text-left"
      >
        <span className="text-amber-600 shrink-0">
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </span>
        <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-sm font-medium text-amber-900 flex-1">{releve.nom}</span>
        <span className="text-xs text-slate-500 mr-4">{releve.lignes.length} article(s)</span>
        <Badge className={`text-[10px] px-1.5 py-0 border ${statusColors[releve.statut]}`}>{releve.statut}</Badge>
        <span className="text-sm font-bold text-amber-800 w-32 text-right">{formatCurrency(releve.montant)}</span>
      </button>
      {open && <LignesTable lignes={releve.lignes} />}
    </div>
  );
}

function SourceBlock({ source }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-2">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-blue-700 text-white hover:bg-blue-800 transition text-left"
      >
        <span className="text-blue-200 shrink-0">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <Building2 className="w-4 h-4 text-blue-200 shrink-0" />
        <span className="font-semibold text-base flex-1">{source.nom}</span>
        <span className="text-xs text-blue-200 mr-4">{source.releves.length} relevé(s)</span>
        <span className="text-sm font-bold text-white w-32 text-right">{formatCurrency(source.montant)}</span>
      </button>
      {open && (
        <div className="border-l-4 border-blue-300 ml-2">
          {source.releves.map((r, i) => <ReleveBlock key={i} releve={r} />)}
        </div>
      )}
    </div>
  );
}

function DecompteCard({ dec }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white rounded-xl shadow-sm mb-5 overflow-hidden border border-slate-200">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-slate-900 text-white hover:bg-slate-800 transition text-left"
      >
        <span className="text-slate-400 shrink-0">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <span className="font-bold text-base flex-1">{dec.designation}</span>
        <Badge className={`text-xs border ${statusColors[dec.statut]}`}>{dec.statut}</Badge>
        <div className="flex items-center gap-1 text-amber-300 font-bold text-sm ml-3 w-36 justify-end">
          <Euro className="w-3.5 h-3.5" />{formatCurrency(dec.montant)}
        </div>
      </button>
      {open && (
        <div className="flex items-center gap-8 px-4 py-1.5 bg-slate-800 text-xs text-slate-400 border-b border-slate-700">
          <span>{dec.sources.length} source(s)</span>
          <span>{dec.sources.reduce((s, src) => s + src.releves.length, 0)} relevé(s)</span>
          <span>{dec.sources.reduce((s, src) => s + src.releves.reduce((ss, r) => ss + r.lignes.length, 0), 0)} article(s)</span>
        </div>
      )}
      {open && (
        <div>
          {dec.sources.map((src, i) => <SourceBlock key={i} source={src} />)}
        </div>
      )}
    </div>
  );
}

export default function AperçuStructure({ onImport }) {
  return (
    <div className="p-4 overflow-y-auto h-full">
      {/* Bandeau d'info */}
      <div className="mb-4 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
        <Upload className="w-4 h-4 text-amber-600 shrink-0" />
        <p className="text-sm text-amber-800">
          <span className="font-semibold">Aperçu de la structure</span> — les données ci-dessous sont des exemples.
          Importez votre fichier Excel pour afficher vos vrais décomptes.
        </p>
        <button
          onClick={onImport}
          className="ml-auto shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
        >
          Importer Excel
        </button>
      </div>

      {DEMO.map(dec => <DecompteCard key={dec.id} dec={dec} />)}
    </div>
  );
}
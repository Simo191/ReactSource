import { useState } from "react";
import { ExternalLink, Plus, Trash2, ChevronRight, ChevronDown, Euro, FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import PageHeader from "@/components/shared/PageHeader";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const INTEGRATION_OPTIONS = ["GPU", "SPU", "Autre"];
const MODE_TRAVAIL = ["sur semaine", "sur weekend", "nuit semaine", "nuit weekend"];

export default function TravauxSupplementaires() {
  const [articles, setArticles] = useState([
    {
      id: 1,
      nature_ouvrage: "P#P01",
      integration: "GPU",
      designation: "Neutralisation/réservation",
      type: "h",
      quantite: 1,
      quantite_validee: 0,
      pu_reference: "",
      mode_travail: "sur semaine",
      ok: "",
      mag: "",
      prix_entreprise: 2247250,
      pu_report: -15772,
      unit: "Nouveau",
      statut: "Nouveau",
      type_avenant: "fond"
    },
    {
      id: 2,
      nature_ouvrage: "P#P02",
      integration: "SPU",
      designation: "Traitement et évacuation de matériaux amiantés",
      type: "h",
      quantite: 1,
      quantite_validee: 0,
      pu_reference: "",
      mode_travail: "sur semaine",
      ok: "",
      mag: "",
      prix_entreprise: 138515,
      pu_report: -15875,
      unit: "Nouveau",
      statut: "Nouveau",
      type_avenant: "fond"
    }
  ]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [form, setForm] = useState({
    nature_ouvrage: "",
    integration: "GPU",
    designation: "",
    type: "h",
    quantite: 1,
    mode_travail: "sur semaine",
    prix_entreprise: 0,
    pu_report: 0,
    statut: "Nouveau",
    type_avenant: "fond",
    description: "",
    commentaire: ""
  });

  function openDialog(article = null) {
    if (article) {
      setEditingArticle(article);
      setForm({ ...article });
    } else {
      setEditingArticle(null);
      setForm({
        nature_ouvrage: "",
        integration: "GPU",
        designation: "",
        type: "h",
        quantite: 1,
        mode_travail: "sur semaine",
        prix_entreprise: 0,
        pu_report: 0,
        statut: "Nouveau",
        type_avenant: "fond",
        description: "",
        commentaire: ""
      });
    }
    setDialogOpen(true);
  }

  function saveArticle() {
    if (editingArticle) {
      setArticles(articles.map(a => a.id === editingArticle.id ? { ...a, ...form } : a));
    } else {
      setArticles([...articles, { id: Date.now(), ...form }]);
    }
    setDialogOpen(false);
    setEditingArticle(null);
  }

  function deleteArticle(id) {
    if (confirm("Confirmer la suppression ?")) {
      setArticles(articles.filter(a => a.id !== id));
      if (selectedArticle?.id === id) setSelectedArticle(null);
    }
  }

  const totalPrixEntreprise = articles.reduce((s, a) => s + (a.prix_entreprise || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Travaux Supplémentaires"
        description="Articles de prix supplémentaires"
      >
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => window.open("https://mobi-travaux.sncf.fr", "_blank")}
            className="gap-2 text-blue-600 border-blue-300 hover:bg-blue-50"
          >
            <ExternalLink className="w-4 h-4" />
            mobi@travaux
          </Button>
          <Button
            onClick={() => openDialog()}
            className="bg-amber-500 hover:bg-amber-600 text-white"
          >
            <Plus className="w-4 h-4 mr-2" /> Ajouter un article
          </Button>
        </div>
      </PageHeader>

      {/* Tableau Articles de prix supplémentaires */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            <span>Articles de prix supplémentaires</span>
            <span className="text-base font-bold text-slate-800">{formatCurrency(totalPrixEntreprise)}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">Nature d'ouvrage</th>
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">Référentiel</th>
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">Intégration</th>
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">Désignation</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">h</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">Quantités</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">Quantité validée</th>
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">PU référence</th>
                  <th className="py-2 px-3 text-left font-semibold text-slate-600">Mode de travail</th>
                  <th className="py-2 px-3 text-right font-semibold text-slate-600">Prix Entreprise</th>
                  <th className="py-2 px-3 text-right font-semibold text-slate-600">PU Report</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">Statut</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">Type avenant</th>
                  <th className="py-2 px-3 text-center font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.length === 0 && (
                  <tr>
                    <td colSpan={14} className="py-10 text-center text-slate-400">
                      Aucun article. Cliquez sur "Ajouter un article" pour commencer.
                    </td>
                  </tr>
                )}
                {articles.map(article => (
                  <tr
                    key={article.id}
                    className={`hover:bg-amber-50 cursor-pointer transition-colors ${selectedArticle?.id === article.id ? 'bg-amber-50 border-l-2 border-l-amber-500' : ''}`}
                    onClick={() => setSelectedArticle(article)}
                  >
                    <td className="py-2 px-3 font-medium text-slate-700">{article.nature_ouvrage}</td>
                    <td className="py-2 px-3 text-slate-500">—</td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.5 rounded font-medium ${
                        article.integration === "GPU" ? "bg-orange-100 text-orange-700" :
                        article.integration === "SPU" ? "bg-blue-100 text-blue-700" :
                        "bg-slate-100 text-slate-600"
                      }`}>
                        {article.integration}
                      </span>
                    </td>
                    <td className="py-2 px-3 max-w-xs truncate text-slate-700">{article.designation}</td>
                    <td className="py-2 px-3 text-center">{article.type}</td>
                    <td className="py-2 px-3 text-center">{article.quantite}</td>
                    <td className="py-2 px-3 text-center text-slate-400">{article.quantite_validee ?? 0}</td>
                    <td className="py-2 px-3 text-slate-400">{article.pu_reference || "—"}</td>
                    <td className="py-2 px-3 text-slate-500">{article.mode_travail}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold">{formatCurrency(article.prix_entreprise)}</td>
                    <td className="py-2 px-3 text-right font-mono text-red-600">
                      {article.pu_report < 0 ? "" : ""}{formatCurrency(article.pu_report)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">{article.statut}</span>
                    </td>
                    <td className="py-2 px-3 text-center text-slate-500">{article.type_avenant}</td>
                    <td className="py-2 px-3 text-center">
                      <div className="flex gap-1 justify-center">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); openDialog(article); }}>
                          <FileText className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:text-red-600" onClick={(e) => { e.stopPropagation(); deleteArticle(article.id); }}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Panneau de détail (si article sélectionné) */}
      {selectedArticle && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-600">
              Description de prix de bordereau : {selectedArticle.nature_ouvrage} — {selectedArticle.designation}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500 mb-1">Description</p>
                <p className="text-slate-700">{selectedArticle.description || "Aucune description renseignée."}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Commentaires</p>
                <p className="text-slate-700">{selectedArticle.commentaire || "Aucun commentaire."}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Détail</p>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Intégration</span>
                    <span className="font-medium">{selectedArticle.integration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mode de travail</span>
                    <span className="font-medium">{selectedArticle.mode_travail}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Type avenant</span>
                    <span className="font-medium">{selectedArticle.type_avenant}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Prix Entreprise</span>
                    <span className="font-bold text-slate-800">{formatCurrency(selectedArticle.prix_entreprise)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingArticle ? "Modifier l'article" : "Ajouter un article de prix supplémentaire"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <Label>Nature d'ouvrage *</Label>
              <Input value={form.nature_ouvrage} onChange={e => setForm({...form, nature_ouvrage: e.target.value})} placeholder="Ex: P#P01" />
            </div>
            <div>
              <Label>Intégration</Label>
              <Select value={form.integration} onValueChange={v => setForm({...form, integration: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INTEGRATION_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Désignation *</Label>
              <Input value={form.designation} onChange={e => setForm({...form, designation: e.target.value})} placeholder="Ex: Neutralisation/réservation" />
            </div>
            <div>
              <Label>Type</Label>
              <Input value={form.type} onChange={e => setForm({...form, type: e.target.value})} placeholder="h" />
            </div>
            <div>
              <Label>Quantités</Label>
              <Input type="number" value={form.quantite} onChange={e => setForm({...form, quantite: parseFloat(e.target.value) || 0})} />
            </div>
            <div>
              <Label>Mode de travail</Label>
              <Select value={form.mode_travail} onValueChange={v => setForm({...form, mode_travail: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MODE_TRAVAIL.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prix Entreprise (€)</Label>
              <Input type="number" value={form.prix_entreprise} onChange={e => setForm({...form, prix_entreprise: parseFloat(e.target.value) || 0})} />
            </div>
            <div>
              <Label>PU Report (€)</Label>
              <Input type="number" value={form.pu_report} onChange={e => setForm({...form, pu_report: parseFloat(e.target.value) || 0})} />
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={form.statut} onValueChange={v => setForm({...form, statut: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Nouveau">Nouveau</SelectItem>
                  <SelectItem value="En cours">En cours</SelectItem>
                  <SelectItem value="Validé">Validé</SelectItem>
                  <SelectItem value="Refusé">Refusé</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type avenant</Label>
              <Select value={form.type_avenant} onValueChange={v => setForm({...form, type_avenant: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fond">fond</SelectItem>
                  <SelectItem value="forme">forme</SelectItem>
                  <SelectItem value="mixte">mixte</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea value={form.description || ""} onChange={e => setForm({...form, description: e.target.value})} rows={2} placeholder="Description de prix de bordereau..." />
            </div>
            <div className="col-span-2">
              <Label>Commentaires</Label>
              <Textarea value={form.commentaire || ""} onChange={e => setForm({...form, commentaire: e.target.value})} rows={2} placeholder="Commentaires Entretien / Commentaires Directeur..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button
              onClick={saveArticle}
              className="bg-amber-500 hover:bg-amber-600 text-white"
              disabled={!form.nature_ouvrage || !form.designation}
            >
              {editingArticle ? "Modifier" : "Ajouter"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
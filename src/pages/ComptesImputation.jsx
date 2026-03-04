import { useState } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Trash2, Search, DollarSign, TrendingUp,
  AlertCircle, X, ChevronDown, ChevronRight, Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const emptyCompteForm = {
  numero_compte: "",
  libelle: "",
  categorie: "Investissement",
  montant_budget: 0,
  montant_engage: 0,
  date_creation: new Date().toISOString().split('T')[0],
  statut: "Actif",
  observations: ""
};

const emptySousCompteForm = {
  numero_sous_compte: "",
  libelle: "",
  montant_budget: 0,
  montant_engage: 0,
  observations: ""
};

export default function ComptesImputation() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || "");
  const [searchTerm, setSearchTerm] = useState("");

  // Compte principal
  const [comptePanel, setComptePanel] = useState(false);
  const [editingCompte, setEditingCompte] = useState(null);
  const [compteForm, setCompteForm] = useState(emptyCompteForm);

  // Sous-compte
  const [sousComptePanel, setSousComptePanel] = useState(false);
  const [parentCompte, setParentCompte] = useState(null);
  const [editingSousCompte, setEditingSousCompte] = useState(null);
  const [sousCompteForm, setSousCompteForm] = useState(emptySousCompteForm);

  // Expanded rows
  const [expandedComptes, setExpandedComptes] = useState({});

  const queryClient = useQueryClient();

  // Queries
  const { data: comptes = [], isLoading } = useQuery({
    queryKey: ['comptes_imputation', selectedMarcheId],
    queryFn: () => selectedMarcheId
      ? base44.entities.CompteImputation.filter({ marche_id: selectedMarcheId })
      : base44.entities.CompteImputation.list(),
  });

  const { data: sousComptes = [] } = useQuery({
    queryKey: ['sous_comptes_imputation', selectedMarcheId],
    queryFn: () => selectedMarcheId
      ? base44.entities.SousCompteImputation.filter({ marche_id: selectedMarcheId })
      : [],
    enabled: !!selectedMarcheId,
  });

  const { data: marches = [] } = useQuery({
    queryKey: ['marches'],
    queryFn: () => base44.entities.Marche.list()
  });

  // Mutations comptes
  const createCompte = useMutation({
    mutationFn: (data) => base44.entities.CompteImputation.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['comptes_imputation'] }); setComptePanel(false); }
  });
  const updateCompte = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CompteImputation.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['comptes_imputation'] }); setComptePanel(false); }
  });
  const deleteCompte = useMutation({
    mutationFn: (id) => base44.entities.CompteImputation.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comptes_imputation'] })
  });

  // Mutations sous-comptes
  const createSousCompte = useMutation({
    mutationFn: (data) => base44.entities.SousCompteImputation.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sous_comptes_imputation'] }); setSousComptePanel(false); }
  });
  const updateSousCompte = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SousCompteImputation.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sous_comptes_imputation'] }); setSousComptePanel(false); }
  });
  const deleteSousCompte = useMutation({
    mutationFn: (id) => base44.entities.SousCompteImputation.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sous_comptes_imputation'] })
  });

  // Handlers comptes
  function openComptePanel(compte = null) {
    setEditingCompte(compte);
    setCompteForm(compte ? {
      numero_compte: compte.numero_compte || "",
      libelle: compte.libelle || "",
      categorie: compte.categorie || "Investissement",
      montant_budget: compte.montant_budget || 0,
      montant_engage: compte.montant_engage || 0,
      date_creation: compte.date_creation || new Date().toISOString().split('T')[0],
      statut: compte.statut || "Actif",
      observations: compte.observations || ""
    } : emptyCompteForm);
    setComptePanel(true);
  }

  function submitCompte() {
    if (!selectedMarcheId) { alert("Veuillez sélectionner un marché"); return; }
    const data = { ...compteForm, marche_id: selectedMarcheId, montant_budget: parseFloat(compteForm.montant_budget) || 0, montant_engage: parseFloat(compteForm.montant_engage) || 0 };
    if (editingCompte) updateCompte.mutate({ id: editingCompte.id, data });
    else createCompte.mutate(data);
  }

  function handleDeleteCompte(id) {
    if (confirm("Confirmer la suppression de ce compte d'imputation ?")) deleteCompte.mutate(id);
  }

  // Handlers sous-comptes
  function openSousComptePanel(compte, sousCompte = null) {
    setParentCompte(compte);
    setEditingSousCompte(sousCompte);
    setSousCompteForm(sousCompte ? {
      numero_sous_compte: sousCompte.numero_sous_compte || "",
      libelle: sousCompte.libelle || "",
      montant_budget: sousCompte.montant_budget || 0,
      montant_engage: sousCompte.montant_engage || 0,
      observations: sousCompte.observations || ""
    } : emptySousCompteForm);
    setSousComptePanel(true);
  }

  function submitSousCompte() {
    if (!selectedMarcheId || !parentCompte) return;
    const data = {
      ...sousCompteForm,
      marche_id: selectedMarcheId,
      compte_imputation_id: parentCompte.id,
      montant_budget: parseFloat(sousCompteForm.montant_budget) || 0,
      montant_engage: parseFloat(sousCompteForm.montant_engage) || 0
    };
    if (editingSousCompte) updateSousCompte.mutate({ id: editingSousCompte.id, data });
    else createSousCompte.mutate(data);
  }

  function handleDeleteSousCompte(id) {
    if (confirm("Confirmer la suppression de ce sous-compte ?")) deleteSousCompte.mutate(id);
  }

  function toggleExpand(compteId) {
    setExpandedComptes(prev => ({ ...prev, [compteId]: !prev[compteId] }));
  }

  // Filtered
  const filteredComptes = comptes.filter(c =>
    !searchTerm ||
    c.numero_compte?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.libelle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.categorie?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalBudget = filteredComptes.reduce((sum, c) => sum + (c.montant_budget || 0), 0);
  const totalEngage = filteredComptes.reduce((sum, c) => sum + (c.montant_engage || 0), 0);
  const disponible = totalBudget - totalEngage;

  const getMarcheLabel = (marcheId) => marches.find(m => m.id === marcheId)?.objet_marche || "Marché inconnu";

  const categorieColor = (cat) =>
    cat === "Investissement" ? "bg-blue-100 text-blue-700" :
    cat === "Fonctionnement" ? "bg-green-100 text-green-700" :
    cat === "Personnel" ? "bg-purple-100 text-purple-700" :
    cat === "Matériel" ? "bg-orange-100 text-orange-700" :
    cat === "Sous-traitance" ? "bg-pink-100 text-pink-700" :
    "bg-slate-100 text-slate-700";

  const statutColor = (s) =>
    s === "Actif" ? "bg-green-100 text-green-700" :
    s === "Clôturé" ? "bg-slate-100 text-slate-700" :
    "bg-amber-100 text-amber-700";

  const isPending = createCompte.isPending || updateCompte.isPending;
  const isSousPending = createSousCompte.isPending || updateSousCompte.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comptes d'Imputation"
        description="Gestion des comptes d'imputation budgétaire"
      >
        <Button
          onClick={() => openComptePanel()}
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={!selectedMarcheId}
        >
          <Plus className="w-4 h-4 mr-2" /> Nouveau Compte
        </Button>
      </PageHeader>

      {/* Sélecteur + recherche */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label>Marché *</Label>
              <MarcheSelector value={selectedMarcheId} onChange={setSelectedMarcheId} />
            </div>
            <div className="flex-1">
              <Label>Recherche</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="N° compte, libellé, catégorie..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedMarcheId && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" /> Comptes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{filteredComptes.length}</div>
                <p className="text-xs text-slate-500 mt-1">Total</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> Budget Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{formatCurrency(totalBudget)}</div>
                <p className="text-xs text-slate-500 mt-1">Alloué</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> Engagé
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{formatCurrency(totalEngage)}</div>
                <p className="text-xs text-slate-500 mt-1">{totalBudget > 0 ? ((totalEngage / totalBudget) * 100).toFixed(1) : 0}% utilisé</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" /> Disponible
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${disponible < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(disponible)}</div>
                <p className="text-xs text-slate-500 mt-1">{totalBudget > 0 ? ((disponible / totalBudget) * 100).toFixed(1) : 0}% restant</p>
              </CardContent>
            </Card>
          </div>

          {/* Table avec sous-comptes */}
          <Card>
            <CardHeader>
              <CardTitle>Comptes pour : {getMarcheLabel(selectedMarcheId)}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredComptes.length === 0 ? (
                <div className="py-12 text-center text-slate-400">Aucun compte d'imputation pour ce marché</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 w-8"></th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600">N° Compte</th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600">Catégorie</th>
                        <th className="text-right px-4 py-3 font-medium text-slate-600">Budget</th>
                        <th className="text-right px-4 py-3 font-medium text-slate-600">Engagé</th>
                        <th className="text-right px-4 py-3 font-medium text-slate-600">Disponible</th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600">Statut</th>
                        <th className="text-right px-4 py-3 font-medium text-slate-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredComptes.map((compte) => {
                        const children = sousComptes.filter(sc => sc.compte_imputation_id === compte.id);
                        const isExpanded = expandedComptes[compte.id];
                        const dispo = (compte.montant_budget || 0) - (compte.montant_engage || 0);
                        return (
                          <>
                            {/* Ligne compte principal */}
                            <tr key={compte.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3">
                                <button
                                  onClick={() => toggleExpand(compte.id)}
                                  className="p-0.5 rounded hover:bg-slate-200 text-slate-400"
                                >
                                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                </button>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-slate-700">{compte.numero_compte}</div>
                                <div className="text-xs text-slate-400">{compte.libelle}</div>
                                {children.length > 0 && (
                                  <div className="text-xs text-blue-500 mt-0.5 flex items-center gap-1">
                                    <Layers className="w-3 h-3" /> {children.length} sous-compte{children.length > 1 ? 's' : ''}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${categorieColor(compte.categorie)}`}>
                                  {compte.categorie}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-mono">{formatCurrency(compte.montant_budget)}</td>
                              <td className="px-4 py-3 text-right font-mono">{formatCurrency(compte.montant_engage)}</td>
                              <td className={`px-4 py-3 text-right font-mono font-medium ${dispo < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(dispo)}</td>
                              <td className="px-4 py-3">
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statutColor(compte.statut)}`}>
                                  {compte.statut}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    variant="ghost" size="icon" className="h-7 w-7 text-blue-500 hover:text-blue-700"
                                    title="Ajouter un sous-compte"
                                    onClick={(e) => { e.stopPropagation(); openSousComptePanel(compte); }}
                                  >
                                    <Plus className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost" size="icon" className="h-7 w-7"
                                    onClick={(e) => { e.stopPropagation(); openComptePanel(compte); }}
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600"
                                    onClick={(e) => { e.stopPropagation(); handleDeleteCompte(compte.id); }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </td>
                            </tr>

                            {/* Sous-comptes */}
                            {isExpanded && (
                              <>
                                {children.map(sc => {
                                  const scDispo = (sc.montant_budget || 0) - (sc.montant_engage || 0);
                                  return (
                                    <tr key={sc.id} className="bg-blue-50/40 hover:bg-blue-50">
                                      <td className="px-4 py-2"></td>
                                      <td className="px-4 py-2 pl-8">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-px bg-slate-300" />
                                          <div>
                                            <div className="text-xs font-medium text-slate-600">{sc.numero_sous_compte} — {sc.libelle}</div>
                                            {sc.observations && <div className="text-xs text-slate-400">{sc.observations}</div>}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-4 py-2">
                                        <span className="text-xs text-blue-500 bg-blue-100 px-1.5 py-0.5 rounded">Sous-compte</span>
                                      </td>
                                      <td className="px-4 py-2 text-right font-mono text-xs">{formatCurrency(sc.montant_budget)}</td>
                                      <td className="px-4 py-2 text-right font-mono text-xs">{formatCurrency(sc.montant_engage)}</td>
                                      <td className={`px-4 py-2 text-right font-mono text-xs font-medium ${scDispo < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(scDispo)}</td>
                                      <td className="px-4 py-2"></td>
                                      <td className="px-4 py-2">
                                        <div className="flex gap-1 justify-end">
                                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openSousComptePanel(compte, sc)}>
                                            <Pencil className="w-3 h-3" />
                                          </Button>
                                          <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => handleDeleteSousCompte(sc.id)}>
                                            <Trash2 className="w-3 h-3" />
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                                {/* Ligne d'ajout rapide */}
                                <tr className="bg-blue-50/20">
                                  <td className="px-4 py-2"></td>
                                  <td className="px-4 py-2 pl-8" colSpan={7}>
                                    <button
                                      onClick={() => openSousComptePanel(compte)}
                                      className="flex items-center gap-1.5 text-xs text-blue-500 hover:text-blue-700 transition"
                                    >
                                      <Plus className="w-3.5 h-3.5" /> Ajouter un sous-compte à «&nbsp;{compte.libelle}&nbsp;»
                                    </button>
                                  </td>
                                </tr>
                              </>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!selectedMarcheId && (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Sélectionnez un marché pour voir les comptes d'imputation</p>
          </CardContent>
        </Card>
      )}

      {/* Panneau Compte principal */}
      {comptePanel && (
        <div className="fixed inset-0 z-40 flex">
          <div className="flex-1 bg-black/30" onClick={() => setComptePanel(false)} />
          <div className="w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50">
              <h2 className="text-base font-semibold text-slate-800">
                {editingCompte ? "Modifier le Compte" : "Nouveau Compte d'Imputation"}
              </h2>
              <button onClick={() => setComptePanel(false)} className="p-1 rounded hover:bg-slate-200">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex-1 p-6 space-y-4">
              <div>
                <Label>N° de Compte *</Label>
                <Input value={compteForm.numero_compte} onChange={(e) => setCompteForm({...compteForm, numero_compte: e.target.value})} placeholder="Ex: 2031.001" className="mt-1" />
              </div>
              <div>
                <Label>Libellé *</Label>
                <Input value={compteForm.libelle} onChange={(e) => setCompteForm({...compteForm, libelle: e.target.value})} placeholder="Ex: Travaux de terrassement" className="mt-1" />
              </div>
              <div>
                <Label>Catégorie *</Label>
                <Select value={compteForm.categorie} onValueChange={(val) => setCompteForm({...compteForm, categorie: val})}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Investissement">Investissement</SelectItem>
                    <SelectItem value="Fonctionnement">Fonctionnement</SelectItem>
                    <SelectItem value="Personnel">Personnel</SelectItem>
                    <SelectItem value="Matériel">Matériel</SelectItem>
                    <SelectItem value="Sous-traitance">Sous-traitance</SelectItem>
                    <SelectItem value="Autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Montant Budget (€)</Label>
                <Input type="number" step="0.01" value={compteForm.montant_budget} onChange={(e) => setCompteForm({...compteForm, montant_budget: e.target.value})} className="mt-1" />
              </div>
              <div>
                <Label>Montant Engagé (€)</Label>
                <Input type="number" step="0.01" value={compteForm.montant_engage} onChange={(e) => setCompteForm({...compteForm, montant_engage: e.target.value})} className="mt-1" />
              </div>
              <div>
                <Label>Date de Création</Label>
                <Input type="date" value={compteForm.date_creation} onChange={(e) => setCompteForm({...compteForm, date_creation: e.target.value})} className="mt-1" />
              </div>
              <div>
                <Label>Statut</Label>
                <Select value={compteForm.statut} onValueChange={(val) => setCompteForm({...compteForm, statut: val})}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Actif">Actif</SelectItem>
                    <SelectItem value="Clôturé">Clôturé</SelectItem>
                    <SelectItem value="Suspendu">Suspendu</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Observations</Label>
                <Textarea value={compteForm.observations} onChange={(e) => setCompteForm({...compteForm, observations: e.target.value})} placeholder="Notes complémentaires..." rows={3} className="mt-1" />
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-2 bg-slate-50">
              <Button variant="outline" onClick={() => setComptePanel(false)}>Annuler</Button>
              <Button onClick={submitCompte} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!compteForm.numero_compte || !compteForm.libelle || isPending}>
                {editingCompte ? "Modifier" : <><Plus className="w-4 h-4 mr-1" /> Ajouter</>}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Panneau Sous-compte */}
      {sousComptePanel && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSousComptePanel(false)} />
          <div className="w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-blue-50">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  {editingSousCompte ? "Modifier le Sous-Compte" : "Nouveau Sous-Compte"}
                </h2>
                {parentCompte && (
                  <p className="text-xs text-blue-600 mt-0.5">Rattaché à : {parentCompte.numero_compte} — {parentCompte.libelle}</p>
                )}
              </div>
              <button onClick={() => setSousComptePanel(false)} className="p-1 rounded hover:bg-blue-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex-1 p-6 space-y-4">
              <div>
                <Label>N° Sous-Compte</Label>
                <Input value={sousCompteForm.numero_sous_compte} onChange={(e) => setSousCompteForm({...sousCompteForm, numero_sous_compte: e.target.value})} placeholder="Ex: 2031.001.01" className="mt-1" />
              </div>
              <div>
                <Label>Libellé *</Label>
                <Input value={sousCompteForm.libelle} onChange={(e) => setSousCompteForm({...sousCompteForm, libelle: e.target.value})} placeholder="Ex: Terrassement phase 1" className="mt-1" />
              </div>
              <div>
                <Label>Montant Budget (€)</Label>
                <Input type="number" step="0.01" value={sousCompteForm.montant_budget} onChange={(e) => setSousCompteForm({...sousCompteForm, montant_budget: e.target.value})} className="mt-1" />
              </div>
              <div>
                <Label>Montant Engagé (€)</Label>
                <Input type="number" step="0.01" value={sousCompteForm.montant_engage} onChange={(e) => setSousCompteForm({...sousCompteForm, montant_engage: e.target.value})} className="mt-1" />
              </div>
              <div>
                <Label>Observations</Label>
                <Textarea value={sousCompteForm.observations} onChange={(e) => setSousCompteForm({...sousCompteForm, observations: e.target.value})} placeholder="Notes complémentaires..." rows={3} className="mt-1" />
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-2 bg-blue-50">
              <Button variant="outline" onClick={() => setSousComptePanel(false)}>Annuler</Button>
              <Button onClick={submitSousCompte} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={!sousCompteForm.libelle || isSousPending}>
                {editingSousCompte ? "Modifier" : <><Plus className="w-4 h-4 mr-1" /> Ajouter</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
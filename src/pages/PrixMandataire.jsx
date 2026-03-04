import React, { useState, useEffect } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, FileText, Loader2, Trash2, UserPlus, BarChart3, PieChart as PieChartIcon, Users } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import MarcheSelector from "@/components/shared/MarcheSelector";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NotificationService } from "@/components/notifications/NotificationService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function PrixMandataire() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || null);

  useEffect(() => { if (globalMarcheId && !selectedMarcheId) setSelectedMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [uploading, setUploading] = useState(false);
  const [showAddCotraitant, setShowAddCotraitant] = useState(false);
  const [newCotraitant, setNewCotraitant] = useState({ nom: "", type: "Co-traitant", part_marche: 0 });
  const queryClient = useQueryClient();

  const { data: prixP2List = [], isLoading: loadingPrix } = useQuery({
    queryKey: ['prixP2', selectedMarcheId],
    queryFn: () => selectedMarcheId 
      ? base44.entities.PrixP2.filter({ marche_id: selectedMarcheId })
      : [],
    enabled: !!selectedMarcheId,
  });

  const { data: cotraitants = [], isLoading: loadingCotraitants } = useQuery({
    queryKey: ['cotraitants', selectedMarcheId],
    queryFn: () => selectedMarcheId 
      ? base44.entities.Cotraitant.filter({ marche_id: selectedMarcheId })
      : [],
    enabled: !!selectedMarcheId,
  });

  const createCotraitantMutation = useMutation({
    mutationFn: (data) => base44.entities.Cotraitant.create({ ...data, marche_id: selectedMarcheId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cotraitants'] });
      toast.success("Co-traitant ajouté");
      setShowAddCotraitant(false);
      setNewCotraitant({ nom: "", type: "Co-traitant", part_marche: 0 });
    },
  });

  const deleteCotraitantMutation = useMutation({
    mutationFn: (id) => base44.entities.Cotraitant.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cotraitants'] });
      toast.success("Co-traitant supprimé");
    },
  });

  const deletePrixMutation = useMutation({
    mutationFn: (id) => base44.entities.PrixP2.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prixP2'] });
      toast.success("Ligne supprimée");
    },
  });

  const deleteAllPrixMutation = useMutation({
    mutationFn: async () => {
      const items = await base44.entities.PrixP2.filter({ marche_id: selectedMarcheId });
      await Promise.all(items.map(item => base44.entities.PrixP2.delete(item.id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prixP2'] });
      toast.success("Toutes les données P2 ont été supprimées");
    },
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedMarcheId) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const jsonSchema = {
        type: "object",
        properties: {
          cotraitant_id: { type: "string" },
          ouvrage: { type: "string" },
          referentiel: { type: "string" },
          rubrique: { type: "string" },
          bpu: { type: "string" },
          designation: { type: "string" },
          unite: { type: "string" },
          quantite: { type: "number" },
          prix_unitaire: { type: "number" },
          montant_ht: { type: "number" }
        }
      };

      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: jsonSchema
      });

      if (result.status === "success" && result.output) {
        const dataArray = Array.isArray(result.output) ? result.output : [result.output];
        const dataWithMarcheId = dataArray.map(item => ({
          ...item,
          marche_id: selectedMarcheId
        }));
        
        await base44.entities.PrixP2.bulkCreate(dataWithMarcheId);
        queryClient.invalidateQueries({ queryKey: ['prixP2'] });
        toast.success(`${dataWithMarcheId.length} lignes importées`);

        // Notifier l'upload
        const marche = await base44.entities.Marche.filter({ id: selectedMarcheId });
        if (marche.length > 0) {
          await NotificationService.notifyDataUpload(marche[0], "P2", dataWithMarcheId.length);
        }
      } else {
        toast.error("Erreur lors de l'extraction des données");
      }
    } catch (error) {
      toast.error("Erreur lors de l'import du fichier");
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B9D'];

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + (item.montant_ht || 0), 0);
  };

  const groupByOuvrageAndCotraitant = () => {
    const grouped = {};
    prixP2List.forEach(item => {
      const ouvrage = item.ouvrage || 'Non défini';
      if (!grouped[ouvrage]) {
        grouped[ouvrage] = {};
      }
      
      const cotraitantId = item.cotraitant_id || 'non_attribue';
      if (!grouped[ouvrage][cotraitantId]) {
        grouped[ouvrage][cotraitantId] = [];
      }
      grouped[ouvrage][cotraitantId].push(item);
    });
    return grouped;
  };

  const getCotraitantName = (cotraitantId) => {
    if (!cotraitantId || cotraitantId === 'non_attribue') return 'Non attribué';
    const ct = cotraitants.find(c => c.id === cotraitantId);
    return ct ? ct.nom : 'Inconnu';
  };

  const prepareCotraitantChartData = () => {
    const byCotraitant = {};
    prixP2List.forEach(item => {
      const ctId = item.cotraitant_id || 'non_attribue';
      if (!byCotraitant[ctId]) {
        byCotraitant[ctId] = 0;
      }
      byCotraitant[ctId] += item.montant_ht || 0;
    });

    return Object.entries(byCotraitant).map(([ctId, montant]) => ({
      name: getCotraitantName(ctId),
      montant
    })).sort((a, b) => b.montant - a.montant);
  };

  const getStats = () => {
    const total = calculateTotal(prixP2List);
    const count = prixP2List.length;
    const mandataire = cotraitants.find(c => c.type === "Mandataire");
    const mandatairePrix = prixP2List.filter(p => p.cotraitant_id === mandataire?.id);
    const montantMandataire = calculateTotal(mandatairePrix);
    return { total, count, montantMandataire, mandataireName: mandataire?.nom || "Non défini" };
  };

  const cotraitantColumns = [
    { key: "nom", label: "Nom" },
    { key: "type", label: "Type" },
    { key: "part_marche", label: "Part (%)", render: (val) => `${val || 0}%` },
    { key: "observations", label: "Observations" },
  ];

  const prixColumns = [
    { key: "bpu", label: "BPU" },
    { key: "designation", label: "Désignation", className: "max-w-xs truncate" },
    { key: "unite", label: "Unité" },
    { key: "quantite", label: "Qté", render: (val) => val?.toLocaleString('fr-FR') },
    { key: "prix_unitaire", label: "Prix Unit.", render: (val) => formatCurrency(val) },
    { key: "montant_ht", label: "Montant HT", render: (val) => formatCurrency(val) },
  ];

  if (!selectedMarcheId) {
    return (
      <div>
        <PageHeader
          title="P2 Mandataire / Co-traitant"
          description="Gestion des prix par mandataire et co-traitants"
        />
        <MarcheSelector onSelect={setSelectedMarcheId} />
      </div>
    );
  }

  const groupedByOuvrage = groupByOuvrageAndCotraitant();
  const chartData = prepareCotraitantChartData();
  const stats = getStats();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader
          title="P2 Mandataire / Co-traitant"
          description="Gestion des prix par mandataire et co-traitants"
        />
        <Button variant="outline" size="sm" onClick={() => setSelectedMarcheId(null)}>
          Changer de marché
        </Button>
      </div>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Montant Total P2</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.total)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Montant Mandataire</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{formatCurrency(stats.montantMandataire)}</div>
            <div className="text-xs text-slate-500 mt-1">{stats.mandataireName}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Nombre de lignes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{stats.count}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="cotraitants" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="cotraitants">Co-traitants</TabsTrigger>
          <TabsTrigger value="import">Import Prix P2</TabsTrigger>
          <TabsTrigger value="repartition">Répartition par Ouvrage</TabsTrigger>
        </TabsList>

        {/* Gestion Co-traitants */}
        <TabsContent value="cotraitants" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Liste des Co-traitants</CardTitle>
                  <CardDescription>Gérer les co-traitants et le mandataire du marché</CardDescription>
                </div>
                <Dialog open={showAddCotraitant} onOpenChange={setShowAddCotraitant}>
                  <DialogTrigger asChild>
                    <Button>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Ajouter
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Ajouter un co-traitant</DialogTitle>
                      <DialogDescription>Saisir les informations du co-traitant</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="nom">Nom</Label>
                        <Input
                          id="nom"
                          value={newCotraitant.nom}
                          onChange={(e) => setNewCotraitant({...newCotraitant, nom: e.target.value})}
                          placeholder="Nom du co-traitant"
                        />
                      </div>
                      <div>
                        <Label htmlFor="type">Type</Label>
                        <Select
                          value={newCotraitant.type}
                          onValueChange={(val) => setNewCotraitant({...newCotraitant, type: val})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Mandataire">Mandataire</SelectItem>
                            <SelectItem value="Co-traitant">Co-traitant</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="part">Part du marché (%)</Label>
                        <Input
                          id="part"
                          type="number"
                          value={newCotraitant.part_marche}
                          onChange={(e) => setNewCotraitant({...newCotraitant, part_marche: parseFloat(e.target.value) || 0})}
                        />
                      </div>
                      <Button 
                        onClick={() => createCotraitantMutation.mutate(newCotraitant)}
                        className="w-full"
                      >
                        Enregistrer
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {loadingCotraitants ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              ) : cotraitants.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucun co-traitant. Commencez par en ajouter.</p>
                </div>
              ) : (
                <DataTable
                  data={cotraitants}
                  columns={cotraitantColumns}
                  onDelete={(item) => deleteCotraitantMutation.mutate(item.id)}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Import Prix */}
        <TabsContent value="import" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Import Prix P2</CardTitle>
              <CardDescription>Charger un fichier avec les prix détaillés par co-traitant</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => document.getElementById('file-upload-p2').click()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Import en cours...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Importer fichier P2
                    </>
                  )}
                </Button>
                <input
                  id="file-upload-p2"
                  type="file"
                  accept=".xlsx,.xls,.csv,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                {prixP2List.length > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteAllPrixMutation.mutate()}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Supprimer tout
                  </Button>
                )}
              </div>
              {prixP2List.length > 0 && (
                <div className="text-sm text-slate-600">
                  <FileText className="w-4 h-4 inline mr-2" />
                  {prixP2List.length} ligne{prixP2List.length > 1 ? 's' : ''} chargée{prixP2List.length > 1 ? 's' : ''} • 
                  Total: {formatCurrency(calculateTotal(prixP2List))}
                </div>
              )}
            </CardContent>
          </Card>

          {prixP2List.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Montants par Co-traitant
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                      <YAxis tickFormatter={(val) => `${(val / 1000).toFixed(0)}k€`} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Bar dataKey="montant" fill="#0088FE" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChartIcon className="w-5 h-5" />
                    Répartition
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="montant"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={(entry) => `${entry.name}: ${((entry.montant / calculateTotal(prixP2List)) * 100).toFixed(1)}%`}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Répartition par Ouvrage */}
        <TabsContent value="repartition" className="space-y-4">
          {loadingPrix ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          ) : prixP2List.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucune donnée P2. Importez un fichier pour commencer.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            Object.entries(groupedByOuvrage).map(([ouvrage, cotraitantsData]) => {
              const ouvrageTotal = Object.values(cotraitantsData).flat().reduce((sum, item) => sum + (item.montant_ht || 0), 0);
              
              return (
                <Card key={ouvrage}>
                  <CardHeader>
                    <CardTitle className="text-lg">{ouvrage}</CardTitle>
                    <CardDescription>
                      Total: {formatCurrency(ouvrageTotal)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {Object.entries(cotraitantsData).map(([cotraitantId, items]) => {
                      const ctTotal = calculateTotal(items);
                      const ctName = getCotraitantName(cotraitantId);
                      const ctPart = ((ctTotal / ouvrageTotal) * 100).toFixed(1);
                      
                      return (
                        <div key={cotraitantId} className="space-y-3">
                          <div className="flex items-center justify-between border-b pb-2">
                            <div>
                              <h4 className="font-semibold text-slate-900">{ctName}</h4>
                              <p className="text-sm text-slate-600">
                                {items.length} ligne{items.length > 1 ? 's' : ''} • {formatCurrency(ctTotal)} ({ctPart}%)
                              </p>
                            </div>
                          </div>
                          <DataTable
                            data={items}
                            columns={prixColumns}
                            onDelete={(item) => deletePrixMutation.mutate(item.id)}
                          />
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
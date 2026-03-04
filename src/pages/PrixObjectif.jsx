import React, { useState, useEffect } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, FileText, Loader2, Trash2, BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import MarcheSelector from "@/components/shared/MarcheSelector";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { NotificationService } from "@/components/notifications/NotificationService";

export default function PrixObjectif() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || null);

  useEffect(() => { if (globalMarcheId && !selectedMarcheId) setSelectedMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: prixP0List = [], isLoading } = useQuery({
    queryKey: ['prixP0', selectedMarcheId],
    queryFn: () => selectedMarcheId 
      ? base44.entities.PrixP0.filter({ marche_id: selectedMarcheId })
      : [],
    enabled: !!selectedMarcheId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PrixP0.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prixP0'] });
      toast.success("Ligne supprimée");
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: async () => {
      const items = await base44.entities.PrixP0.filter({ marche_id: selectedMarcheId });
      await Promise.all(items.map(item => base44.entities.PrixP0.delete(item.id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prixP0'] });
      toast.success("Toutes les données P0 ont été supprimées");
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
          ouvrage: { type: "string" },
          referentiel: { type: "string" },
          rubrique: { type: "string" },
          n0: { type: "string" },
          bpu: { type: "string" },
          designation: { type: "string" },
          unite: { type: "string" },
          quantite: { type: "number" },
          prix_unitaire: { type: "number" },
          pourcentage_maj_min: { type: "number" },
          montant_ht: { type: "number" },
          dpgf: { type: "string" }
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
        
        await base44.entities.PrixP0.bulkCreate(dataWithMarcheId);
        queryClient.invalidateQueries({ queryKey: ['prixP0'] });
        toast.success(`${dataWithMarcheId.length} lignes importées`);

        // Notifier l'upload
        const marche = await base44.entities.Marche.filter({ id: selectedMarcheId });
        if (marche.length > 0) {
          await NotificationService.notifyDataUpload(marche[0], "P0", dataWithMarcheId.length);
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

  const groupByField = (data, field) => {
    const grouped = {};
    data.forEach(item => {
      const key = item[field] || 'Non défini';
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(item);
    });
    return grouped;
  };

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + (item.montant_ht || 0), 0);
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B9D'];

  const prepareChartData = (field) => {
    const grouped = groupByField(prixP0List, field);
    return Object.entries(grouped).map(([name, items]) => ({
      name: name || 'Non défini',
      montant: calculateTotal(items),
      count: items.length
    })).sort((a, b) => b.montant - a.montant);
  };

  const getStats = () => {
    const total = calculateTotal(prixP0List);
    const count = prixP0List.length;
    const avgPrice = count > 0 ? total / count : 0;
    const maxItem = prixP0List.reduce((max, item) => 
      item.montant_ht > (max?.montant_ht || 0) ? item : max, prixP0List[0]);
    return { total, count, avgPrice, maxItem };
  };

  const columns = [
    { key: "bpu", label: "BPU" },
    { key: "designation", label: "Désignation", className: "max-w-xs truncate" },
    { key: "unite", label: "Unité" },
    { key: "quantite", label: "Qté", render: (val) => val?.toLocaleString('fr-FR') },
    { key: "prix_unitaire", label: "Prix Unit.", render: (val) => formatCurrency(val) },
    { key: "pourcentage_maj_min", label: "% Maj/Min", render: (val) => `${val || 0}%` },
    { key: "montant_ht", label: "Montant HT", render: (val) => formatCurrency(val) },
  ];

  const renderGroupedView = (groupField, groupLabel) => {
    const grouped = groupByField(prixP0List, groupField);
    const chartData = prepareChartData(groupField);
    
    return (
      <div className="space-y-6">
        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Répartition des montants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.slice(0, 10)}>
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
                Distribution (Top 8)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData.slice(0, 8)}
                    dataKey="montant"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={(entry) => `${entry.name}: ${((entry.montant / calculateTotal(prixP0List)) * 100).toFixed(1)}%`}
                  >
                    {chartData.slice(0, 8).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Tables Section */}
        {Object.entries(grouped).map(([groupName, items]) => (
          <Card key={groupName}>
            <CardHeader>
              <CardTitle className="text-lg">{groupName}</CardTitle>
              <CardDescription>
                {items.length} ligne{items.length > 1 ? 's' : ''} • Total: {formatCurrency(calculateTotal(items))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                data={items}
                columns={columns}
                onDelete={(item) => deleteMutation.mutate(item.id)}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  if (!selectedMarcheId) {
    return (
      <div>
        <PageHeader
          title="P0 Prix objectif"
          description="Gestion des prix objectif du marché"
        />
        <MarcheSelector onSelect={setSelectedMarcheId} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageHeader
            title="P0 Prix objectif"
            description="Gestion des prix objectif du marché"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setSelectedMarcheId(null)}>
          Changer de marché
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Import fichier LEA P0</CardTitle>
          <CardDescription>Charger un fichier Excel, CSV ou JSON issu de LEA ESTIMATION</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => document.getElementById('file-upload').click()}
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
                  Importer fichier LEA
                </>
              )}
            </Button>
            <input
              id="file-upload"
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            {prixP0List.length > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteAllMutation.mutate()}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer tout
              </Button>
            )}
          </div>
          {prixP0List.length > 0 && (
            <div className="text-sm text-slate-600">
              <FileText className="w-4 h-4 inline mr-2" />
              {prixP0List.length} ligne{prixP0List.length > 1 ? 's' : ''} chargée{prixP0List.length > 1 ? 's' : ''} • 
              Total: {formatCurrency(calculateTotal(prixP0List))}
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      )}

      {!isLoading && prixP0List.length > 0 && (
        <>
          {/* KPI Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Montant Total</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{formatCurrency(getStats().total)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Nombre de lignes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{getStats().count}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Prix Moyen</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{formatCurrency(getStats().avgPrice)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Ligne la plus élevée</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{formatCurrency(getStats().maxItem?.montant_ht || 0)}</div>
                <div className="text-xs text-slate-500 mt-1 truncate">{getStats().maxItem?.designation || '-'}</div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="ouvrage" className="w-full">
            <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
              <TabsTrigger value="ouvrage">Ouvrage</TabsTrigger>
              <TabsTrigger value="referentiel">Référentiel</TabsTrigger>
              <TabsTrigger value="rubrique">Rubrique</TabsTrigger>
              <TabsTrigger value="n0">N0</TabsTrigger>
              <TabsTrigger value="bpu">BPU</TabsTrigger>
              <TabsTrigger value="maj_min">% Maj/Min</TabsTrigger>
              <TabsTrigger value="dpgf">DPGF</TabsTrigger>
            </TabsList>

          <TabsContent value="ouvrage" className="mt-6">
            {renderGroupedView('ouvrage', 'Ouvrage')}
          </TabsContent>

          <TabsContent value="referentiel" className="mt-6">
            {renderGroupedView('referentiel', 'Référentiel')}
          </TabsContent>

          <TabsContent value="rubrique" className="mt-6">
            {renderGroupedView('rubrique', 'Rubrique')}
          </TabsContent>

          <TabsContent value="n0" className="mt-6">
            {renderGroupedView('n0', 'N0')}
          </TabsContent>

          <TabsContent value="bpu" className="mt-6">
            {renderGroupedView('bpu', 'BPU')}
          </TabsContent>

          <TabsContent value="maj_min" className="mt-6">
            {renderGroupedView('pourcentage_maj_min', '% Maj/Min')}
          </TabsContent>

          <TabsContent value="dpgf" className="mt-6">
            {renderGroupedView('dpgf', 'DPGF')}
          </TabsContent>
          </Tabs>
        </>
      )}

      {!isLoading && prixP0List.length === 0 && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>Aucune donnée P0. Importez un fichier LEA ESTIMATION pour commencer.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
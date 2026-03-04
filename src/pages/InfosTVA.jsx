import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, AlertTriangle, CheckCircle, Info, ExternalLink } from "lucide-react";

export default function InfosTVA() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Infos TVA</h2>
          <p className="text-sm text-slate-500 mt-1">Documentation et mode d'emploi de l'Outil DG</p>
        </div>
      </div>

      <Tabs defaultValue="presentation" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="presentation">Présentation</TabsTrigger>
          <TabsTrigger value="utilisation">Utilisation</TabsTrigger>
          <TabsTrigger value="onglets">Pièces Annexes</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
        </TabsList>

        {/* Présentation */}
        <TabsContent value="presentation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Outil DG - Mode d'emploi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                <p className="text-sm text-blue-900 font-medium">
                  Outil réservé aux Marchés de Travaux, soumis à TVA 20%. Il comprend l'imprimé DG (pages 1 et 2).
                </p>
              </div>

              <div className="space-y-3 text-sm text-slate-700">
                <p>
                  En fait l'Outil DG est un outil multifonctions, composé de plusieurs onglets d'un fichier excel. 
                  Avec celui-ci, on peut suivre les délais, les pénalités, les acomptes du titulaire et des sous-traitants 
                  ou encore calculer les révisions de prix.
                </p>

                <p>
                  Le présent outil "DG" est utile aussi bien pour les cas très simples (en utilisant seulement deux onglets) 
                  que pour les cas plus complexes avec acomptes mensuels, prix révisables, pénalités appliqués en cours de marché, …
                </p>

                <p>
                  Les décomptes finaux des marchés les plus complexes (dont le Décompte Général) se préparent dès le début du chantier. 
                  Ce fichier Excel est conçu pour vous aider, en vous proposant des outils de suivi (notamment pour les cas plus complexes).
                </p>
              </div>

              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded">
                <p className="text-xs text-amber-900">
                  <strong>Référence :</strong> Les décomptes définitifs sont traités par l'art. 13.3 du CCCG Travaux (GF01125)
                </p>
              </div>

              <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
                <div className="flex items-start gap-2">
                  <ExternalLink className="w-4 h-4 text-green-600 mt-0.5" />
                  <div className="text-xs text-green-900 space-y-1">
                    <p><strong>Sur le sharepoint Outil DG 2024 :</strong></p>
                    <a 
                      href="https://sncf.sharepoint.com/sites/OutilDG2024" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-green-700 hover:underline block"
                    >
                      https://sncf.sharepoint.com/sites/OutilDG2024
                    </a>
                    <ul className="list-disc ml-4 mt-2 space-y-1">
                      <li>La dernière version de l'Outil DG officiel</li>
                      <li>Des tutos et vidéos</li>
                      <li>Une FAQ</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Limites et Mise en garde */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  Limites de l'outil DG
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-700">
                  Le présent outil (et ses différents onglets) n'accepte qu'un seul taux de TVA : <strong>20%</strong>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                  Mise en garde
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-slate-700">
                  <p>
                    <strong>Ne réutilisez jamais</strong> le fichier DG d'un marché pour un autre marché. 
                    Pour un nouveau DG, utilisez un nouveau fichier DG vierge et téléchargez la dernière mise à jour.
                  </p>
                  <p className="text-xs text-orange-700 bg-orange-50 p-2 rounded">
                    Si des erreurs apparaissent (#REF!) dans les formules, téléchargez un imprimé tout neuf !
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Utilisation */}
        <TabsContent value="utilisation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Utilisation de l'Outil DG
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
                <p className="text-sm text-yellow-900 font-medium">
                  Les champs modifiables sont en <strong>Jaune Pâle</strong>
                </p>
                <p className="text-xs text-yellow-800 mt-1">
                  Si vous utilisez les pièces annexes (Onglets 1,2, 5-9), les lignes blanches de l'onglet DG page 2 
                  sont alimentées par ceux-ci.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-slate-800">Dans l'ordre :</h4>
                <ol className="space-y-2 text-sm text-slate-700 list-decimal ml-5">
                  <li>Compléter les pages 1 et 2 du DG (Décompte Général)</li>
                  <li>Si besoin, Compléter l'onglet 3-Acomptes</li>
                  <li>Et (éventuellement) les pièces annexes onglets 1, 2 et 4 à 9</li>
                  <li>Il est possible de rajouter manuellement des éléments au décompte [dans les champs en jaune pâle] (Onglet DG page 2). Ils seront pris en compte dans le calcul du solde.</li>
                  <li>Penser aussi à bien renseigner la liste des documents en annexe du DG (bas Onglet DG de page 1)</li>
                  <li>Les onglets 1 à 9 sont des justificatifs du DG et peuvent (/doivent) être transmis au titulaire.</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          {/* Cas très simple */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cas très simple</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-slate-700 list-disc ml-5">
                <li>Pour les cas les plus simples, il suffit de renseigner les pages 1 et 2 du DG (Onglets DG page 1 et DG page 2)</li>
                <li>Les onglets 1 à 9 sont optionnels</li>
                <li>Si le marché prévoit le paiement d'acomptes, il faudra utiliser l'Onglet n°3-Acomptes</li>
                <li>Si vous utilisez les Onglets 1,2, 5-8, les lignes blanches de l'onglet DG page 2 sont alimentées par ceux-ci</li>
                <li>Sinon, vous pouvez renseigner les lignes jaunes pâles, de l'Onglet DG page2 pour indiquer le métré ou les pénalités</li>
              </ul>
              <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded mt-3">
                <p className="text-xs text-red-900 font-medium">
                  <strong>Attention :</strong> Il serait incohérent d'utiliser les onglets 1, 2, 3, 5, 6, 7 ou 8 et de renseigner les champs en jaune pâle.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Cas plus complexes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cas plus complexes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-700">
              <p>
                Chaque Onglet a été conçu pour apporter une aide pratique. 
                Les onglets permettent de préparer les décomptes finaux et de suivre l'exécution du marché.
              </p>

              <div className="bg-blue-50 p-3 rounded">
                <p className="text-sm font-medium text-blue-900">Utilisation en cours de marché :</p>
                <p className="text-xs text-blue-800 mt-1">
                  Il peut être intéressant de commencer à renseigner l'Onglet DG page 1 dès le lancement du marché.
                </p>
              </div>

              <ul className="space-y-2 list-disc ml-5">
                <li>Il est conseillé de nommer ce fichier Excel et de l'indicer chaque mois (ex. : DG_TxXY_Prepa0x.xlsx, …, DG_TxXY_Final.xlsx)</li>
                <li>Les onglets sont à compléter chaque mois (ex. : acomptes) ou à reprendre chaque mois (ex. acomptes sous-traitants, montants réalisés)</li>
                <li>Chaque Onglet vient alimenter le DG, Onglets DG page 1 et DG page 2</li>
                <li>Lignes blanches de l'onglet DG page 2 reprennent les travaux réalisés (Onglet 5-Réalisé), les autres éléments (Onglet 8-Autres), les pénalités (Onglets 1-Délais+Pénalités et 2-Pénalités Autres) ou les révisions de prix (onglet 6-Révisions)</li>
              </ul>

              <div className="bg-amber-50 p-3 rounded">
                <p className="text-xs text-amber-900">
                  Si le marché prévoit le paiement d'acomptes, il faudra utiliser l'Onglet n°3-Acomptes. 
                  Le DG page 1, reprend les acomptes versés de l'Onglet 3-Acomptes
                </p>
              </div>

              <div className="bg-purple-50 p-3 rounded">
                <p className="text-xs text-purple-900">
                  Si des réserves du PV de Réception ne sont pas levées, au moment de la notification du DG ou s'il y a eu 
                  des Constats de matérialité des faits (CMF), il faudra utiliser l'Onglet n°9-Réserves. 
                  Le DG page 1 reprend les éléments de l'Onglet 9-Réserves.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pièces Annexes */}
        <TabsContent value="onglets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="w-5 h-5 text-indigo-600" />
                Utilité des Pièces annexes, onglets 1 à 9
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-l-4 border-indigo-500 bg-indigo-50 p-4 rounded">
                  <h4 className="font-semibold text-indigo-900 mb-2">Onglets 1 et 2 - Pénalités</h4>
                  <p className="text-sm text-indigo-800">
                    Les onglets 1-Délais+Pénalités et 2-Pénalités Autres peuvent permettre de suivre les pénalités applicables en cours de marché.
                  </p>
                </div>

                <div className="border-l-4 border-green-500 bg-green-50 p-4 rounded">
                  <h4 className="font-semibold text-green-900 mb-2">Onglets 3 et 4 - Acomptes et Sous-Traitants</h4>
                  <p className="text-sm text-green-800 mb-2">
                    Les onglets 3-Acomptes et 4-Sous-Traitants permettent de suivre les acomptes du titulaire et le paiement des sous-traitants 
                    (il est possible de trier et filtrer par co-traitant, sous-traitant et de faire des sous-totaux). 
                  </p>
                  <p className="text-xs text-green-900 font-medium bg-green-100 p-2 rounded">
                    Le suivi du paiement direct des sous-traitants est une chose importante qui protège les intérêts de la SNCF !
                  </p>
                </div>

                <div className="border-l-4 border-blue-500 bg-blue-50 p-4 rounded">
                  <h4 className="font-semibold text-blue-900 mb-2">Onglets 5, 6 et 7 - Suivi mensuel</h4>
                  <p className="text-sm text-blue-800">
                    Les onglets 5-Réalisé, 6-Révisions et 7-NaturesOuvrages sont réédités chaque mois et permettent :
                  </p>
                  <ul className="list-disc ml-5 mt-2 space-y-1 text-sm text-blue-800">
                    <li>de montrer les difficultés rencontrées en cours de marché (Prix nouveaux acceptés, Prix Provisoires qu'il faut encore négocier)</li>
                    <li>de classer les travaux par période de révision, en vue de l'application des coef. de révision des prix définitifs</li>
                  </ul>
                </div>

                <div className="border-l-4 border-purple-500 bg-purple-50 p-4 rounded">
                  <h4 className="font-semibold text-purple-900 mb-2">Onglet 9 - Réserves</h4>
                  <p className="text-sm text-purple-800">
                    L'Onglet 9-Réserves peut être utilisé en cours de marché pour lister les CMF 
                    (Constats de Matérialités des Faits - Incidents en cours de Marché).
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-4 rounded">
                  <p className="text-sm text-slate-700">
                    L'imprimé DG (pages 1 et 2) et ses annexes n'a pas vocation à reprendre tous les éléments du métré et/ou du PDF du titulaire.
                    Seulement un résumé du métré (par thèmes, par natures d'ouvrages voire par périodes) est mentionné dans l'imprimé DG.
                  </p>
                  <p className="text-xs text-slate-600 mt-2">
                    Tous les éléments justificatifs qui seraient résumés dans l'imprimé DG doivent lui être annexés.
                    Par exemple, (notamment en cas de désaccord avec le titulaire), il est nécessaire de joindre à l'imprimé DG 
                    le métré du MOE ou le métré annoté du titulaire.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Versions */}
        <TabsContent value="versions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historique des versions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-l-4 border-slate-400 bg-slate-50 p-4 rounded">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-slate-900">DG2024 - V01 - w09</h4>
                    <span className="text-xs text-slate-500">2025-01-21</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="border-l-4 border-blue-400 bg-blue-50 p-3 rounded">
                    <h5 className="font-semibold text-blue-900 text-sm mb-1">W10 : Correctif mineur</h5>
                    <ul className="list-disc ml-5 text-xs text-blue-800">
                      <li>Un alignement corrigé en page 1 du DG</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-green-400 bg-green-50 p-3 rounded">
                    <h5 className="font-semibold text-green-900 text-sm mb-1">W09 : Info. TVA</h5>
                    <ul className="list-disc ml-5 text-xs text-green-800 space-y-1">
                      <li>Quelques précisions supplémentaires sur les cas soumis ou non à TVA (par exemple : immobilisations)</li>
                      <li>Plus de renvois vers le sharepoint de l'Outil DG</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-amber-400 bg-amber-50 p-3 rounded">
                    <h5 className="font-semibold text-amber-900 text-sm mb-1">w08 : Corrections</h5>
                    <ul className="list-disc ml-5 text-xs text-amber-800 space-y-1">
                      <li>Fusion de cellules</li>
                      <li>Correction bug si la délimitation des travaux de la réception partielle pouvait être reconnue par Excel comme une date</li>
                      <li>Modification du traitement des réserves</li>
                      <li>Modification du traitement des pièces jointes</li>
                      <li>Suppression des références aux onglets de détails</li>
                      <li>Correction d'un bug sur le calcul de la TVA des avenants (&gt;4ème avenant)</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-indigo-400 bg-indigo-50 p-3 rounded">
                    <h5 className="font-semibold text-indigo-900 text-sm mb-1">w07 : Corrections mineures</h5>
                    <ul className="list-disc ml-5 text-xs text-indigo-800 space-y-1">
                      <li>Correction bug calcul du % d'avancement du paiement des sous-traitants</li>
                      <li>Correction bug si les périodes de révisions était un mois</li>
                      <li>Fusion de cellules</li>
                      <li>Précisions sur l'imputation ERP-GEREMI</li>
                      <li>Précisions sur la présentation de la facture de solde</li>
                      <li>Correction d'une faute d'orthographe Onglet DG page 2</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-purple-400 bg-purple-50 p-3 rounded">
                    <h5 className="font-semibold text-purple-900 text-sm mb-1">w06 : Corrections</h5>
                    <ul className="list-disc ml-5 text-xs text-purple-800 space-y-1">
                      <li>Correction bug Liste des Natures d'Ouvrage non reprises dans les listes déroulantes de l'Onglet 5-Réalisé</li>
                      <li>Modification de la présentation du tableau récapitulatif DG page 1 (précisé € HT, …)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
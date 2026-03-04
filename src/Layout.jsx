import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "./utils";
import {
  LayoutDashboard, FileText, Building2, Clock, AlertTriangle,
  CreditCard, Users, Hammer, TrendingUp, Layers, Package,
  Shield, ChevronLeft, ChevronRight, Menu, Target, Handshake,
  FileStack, PlusCircle, ClipboardList, ClipboardCheck, CalendarDays,
  Wallet, FileEdit, MessageSquareWarning, Info, Phone, BarChart2
} from "lucide-react";
import NotificationCenter from "./components/notifications/NotificationCenter";
import { NotificationService } from "./components/notifications/NotificationService";
import { MarcheProvider, useMarche } from "./components/shared/MarcheContext";

const navItems = [
  { name: "Tableau de Bord", page: "Dashboard", icon: LayoutDashboard },
  { name: "Projets & Marchés", page: "Marches", icon: Building2 },
  { divider: true, label: "PRIX DU MARCHÉ" },
  { name: "P0 Prix objectif", page: "PrixObjectif", icon: Target },
  { name: "P2 Mandataire / Co-traitant", page: "PrixMandataire", icon: Handshake },
  { divider: true, label: "DÉCOMPTE GÉNÉRAL" },
  { name: "P3 Récapitulatif DG", page: "RecapDG", icon: FileText },
  { divider: true, label: "SUIVI CHANTIER TRAVAUX" },
  { name: "Décomptes travaux", page: "DécomptesTravaux", icon: ClipboardCheck },
  { name: "Analyse décomptes", page: "AnalyseDecomptes", icon: BarChart2 },
  { name: "Documents chantier (mobi@travaux)", page: "DocumentsChantier", icon: FileStack },
  { name: "Travaux supplémentaires", page: "TravauxSupplementaires", icon: PlusCircle },
  { divider: true, label: "SUIVI MARCHÉ" },
  { name: "Planification chantier", page: "PlanificationChantier", icon: CalendarDays },
  { name: "Travaux réalisés", page: "TravauxRealises", icon: Hammer },
  { name: "Acomptes", page: "Acomptes", icon: CreditCard },
  { name: "Sous-traitants", page: "SousTraitants", icon: Users },
  { name: "Comptes d'imputation", page: "ComptesImputation", icon: Wallet },
  { name: "Délais et pénalités", page: "DelaisPenalites", icon: Clock },
  { name: "Pénalités autres", page: "PenalitesAutres", icon: AlertTriangle },
  { name: "Avenants", page: "Avenants", icon: FileEdit },
  { name: "Révisions de Prix", page: "RevisionsPrix", icon: TrendingUp },
  { name: "Natures Ouvrages", page: "NaturesOuvrages", icon: Layers },
  { name: "Autres Éléments", page: "AutresElements", icon: Package },
  { name: "Réserves", page: "Reserves", icon: Shield },
  { name: "Réclamations", page: "ReportingClaims", icon: MessageSquareWarning },
  { name: "Livrables", page: "Livrables", icon: FileText },
  { divider: true, label: "AIDES" },
  { name: "Infos TVA", page: "InfosTVA", icon: Info },
  { name: "Contacts", page: "Contacts", icon: Phone },
];

function LayoutInner({ children, currentPageName }) {
  const { selectedMarche } = useMarche();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    NotificationService.checkUpcomingDeadlines();
    const interval = setInterval(() => {
      NotificationService.checkUpcomingDeadlines();
    }, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleMouseDown = (e) => {
    setIsResizing(true);
    e.preventDefault();
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  const handleMouseMove = (e) => {
    if (!isResizing) return;
    const newWidth = Math.min(Math.max(200, e.clientX), 400);
    setSidebarWidth(newWidth);
  };

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isResizing]);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <style>{`
        :root {
          --dg-navy: #1e293b;
          --dg-navy-light: #334155;
          --dg-gold: #d97706;
          --dg-gold-light: #fbbf24;
        }
      `}</style>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`
          fixed top-0 left-0 h-full z-50 bg-[#1e293b] text-white
          flex flex-col
          ${collapsed ? "w-16" : ""}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          ${!collapsed && !isResizing ? "transition-all duration-300 ease-in-out" : ""}
        `}
        style={!collapsed ? { width: `${sidebarWidth}px` } : {}}
      >
        <div className="h-16 flex items-center px-4 border-b border-white/10 shrink-0">
          {!collapsed ? (
            <Link to={createPageUrl("Dashboard")} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69982a48bba834266275276e/f1fe0a918_image.png" alt="SMT Logo" className="w-10 h-10 object-contain rounded-lg shrink-0" />
              <div className="flex flex-col leading-tight">
                <span className="font-bold text-base text-white tracking-wide">SMT</span>
                <span className="text-[9px] text-amber-400 font-medium tracking-widest uppercase">Suivi Marchés Travaux</span>
              </div>
            </Link>
          ) : (
            <Link to={createPageUrl("Dashboard")} className="mx-auto hover:opacity-80 transition-opacity">
              <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69982a48bba834266275276e/f1fe0a918_image.png" alt="SMT Logo" className="w-10 h-10 object-contain rounded-lg" />
            </Link>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-2 px-2">
          {navItems.map((item, i) => {
            if (item.divider) {
              return !collapsed ? (
                <div key={i} className="px-3 pt-5 pb-2">
                  <span className="text-[10px] font-semibold tracking-widest text-slate-400">{item.label}</span>
                </div>
              ) : <div key={i} className="my-2 border-t border-white/10" />;
            }
            const Icon = item.icon;
            const active = currentPageName === item.page;
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                onClick={() => setMobileOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all mb-0.5
                  ${active ? "bg-amber-500/20 text-amber-300 font-medium" : "text-slate-300 hover:bg-white/5 hover:text-white"}
                  ${collapsed ? "justify-center" : ""}
                `}
                title={collapsed ? item.name : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex h-10 items-center justify-center border-t border-white/10 text-slate-400 hover:text-white transition"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {!collapsed && (
          <div
            onMouseDown={handleMouseDown}
            className="hidden lg:block absolute top-0 right-0 w-1 h-full cursor-ew-resize hover:bg-amber-500/50 transition-colors group"
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-12 bg-slate-600 group-hover:bg-amber-500 transition-colors rounded-full" />
          </div>
        )}
      </aside>

      <div
        className={`flex-1 ${collapsed ? "lg:ml-16" : ""} ${!collapsed && !isResizing ? "transition-all duration-300" : ""}`}
        style={!collapsed ? { marginLeft: `${sidebarWidth}px` } : {}}
      >
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden mr-3 p-1.5 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5 text-slate-600" />
            </button>
            <h1 className="text-sm font-semibold text-slate-700">
              {navItems.find(n => n.page === currentPageName)?.name || currentPageName}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {selectedMarche && (
              <div className="hidden md:flex items-center gap-2 bg-amber-50 border border-amber-300 text-amber-800 px-3 py-1 rounded-lg text-xs font-medium">
                <Building2 className="w-3.5 h-3.5 text-amber-500" />
                <span className="truncate max-w-xs">{selectedMarche.objet_marche}</span>
              </div>
            )}
            <NotificationCenter />
          </div>
        </header>

        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function Layout({ children, currentPageName }) {
  return (
    <MarcheProvider>
      <LayoutInner currentPageName={currentPageName}>{children}</LayoutInner>
    </MarcheProvider>
  );
}
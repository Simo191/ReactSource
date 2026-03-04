/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Acomptes from './pages/Acomptes';
import AnalyseDecomptes from './pages/AnalyseDecomptes';
import AutresElements from './pages/AutresElements';
import Avenants from './pages/Avenants';
import ComptesImputation from './pages/ComptesImputation';
import Dashboard from './pages/Dashboard';
import DelaisPenalites from './pages/DelaisPenalites';
import DocumentsChantier from './pages/DocumentsChantier';
import dComptestravaux from './pages/DécomptesTravaux';
import InfosTVA from './pages/InfosTVA';
import Livrables from './pages/Livrables';
import Marches from './pages/Marches';
import NaturesOuvrages from './pages/NaturesOuvrages';
import PenalitesAutres from './pages/PenalitesAutres';
import PlanificationChantier from './pages/PlanificationChantier';
import PrixMandataire from './pages/PrixMandataire';
import PrixObjectif from './pages/PrixObjectif';
import RecapDG from './pages/RecapDG';
import relevStravaux from './pages/RelevésTravaux';
import ReportingClaims from './pages/ReportingClaims';
import Reserves from './pages/Reserves';
import RevisionsPrix from './pages/RevisionsPrix';
import SousTraitants from './pages/SousTraitants';
import TravauxRealises from './pages/TravauxRealises';
import TravauxSupplementaires from './pages/TravauxSupplementaires';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Acomptes": Acomptes,
    "AnalyseDecomptes": AnalyseDecomptes,
    "AutresElements": AutresElements,
    "Avenants": Avenants,
    "ComptesImputation": ComptesImputation,
    "Dashboard": Dashboard,
    "DelaisPenalites": DelaisPenalites,
    "DocumentsChantier": DocumentsChantier,
    "DécomptesTravaux": dComptestravaux,
    "InfosTVA": InfosTVA,
    "Livrables": Livrables,
    "Marches": Marches,
    "NaturesOuvrages": NaturesOuvrages,
    "PenalitesAutres": PenalitesAutres,
    "PlanificationChantier": PlanificationChantier,
    "PrixMandataire": PrixMandataire,
    "PrixObjectif": PrixObjectif,
    "RecapDG": RecapDG,
    "RelevésTravaux": relevStravaux,
    "ReportingClaims": ReportingClaims,
    "Reserves": Reserves,
    "RevisionsPrix": RevisionsPrix,
    "SousTraitants": SousTraitants,
    "TravauxRealises": TravauxRealises,
    "TravauxSupplementaires": TravauxSupplementaires,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};
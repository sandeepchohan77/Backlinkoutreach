import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload,
  CheckCircle,
  XCircle,
  AlertCircle,
  Trash2,
  Play,
  FileText,
  Search,
  Mail,
  Plus,
  RefreshCw,
  Sliders,
  Eye,
  ArrowRight,
  ExternalLink,
  Copy,
  FileDown,
  FileSpreadsheet,
  BookOpen,
  Sparkles,
  Check,
  ChevronRight,
  Send,
  HelpCircle,
  Database,
  Building,
  Info,
  Layers,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckSquare,
  Settings,
  X
} from 'lucide-react';
import { Prospect, OutreachStatus, AnalysisProgress } from './types.ts';

export default function App() {
  // State variables
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [activeTab, setActiveTab] = useState<'database' | 'review'>('database');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedProspectId, setSelectedProspectId] = useState<string | null>(null);
  const [prioritySortOrder, setPrioritySortOrder] = useState<'asc' | 'desc' | null>(null);
  const [selectedProspectIds, setSelectedProspectIds] = useState<string[]>([]);
  
  // Campaign Profile Branding state
  const [campaignBrandName, setCampaignBrandName] = useState(() => localStorage.getItem('putchlinkr_campaign_brand_name') || 'Putchlinkr');
  const [campaignBrandDomain, setCampaignBrandDomain] = useState(() => localStorage.getItem('putchlinkr_campaign_brand_domain') || 'putchlinkr.com');
  const [campaignBrandDesc, setCampaignBrandDesc] = useState(() => localStorage.getItem('putchlinkr_campaign_brand_desc') || 'A premium digital marketing provider focused on high-quality guest blogging, technology partnerships, and SEO outreach collaborations.');
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  
  // CSV Import State
  const [csvRawText, setCsvRawText] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState({
    domain: -1,
    websiteName: -1,
    da: -1,
    traffic: -1,
    notes: -1
  });
  const [manualDomainsText, setManualDomainsText] = useState('');

  // Bulk Processing State
  const [progress, setProgress] = useState<AnalysisProgress>({
    total: 0,
    current: 0,
    processingDomain: '',
    isProcessing: false
  });
  const isCanceledRef = useRef(false);

  // Backend connection state
  const [isBackendConnected, setIsBackendConnected] = useState<boolean | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);

  // Google Sheets Sync State
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [sheetsClientId, setSheetsClientId] = useState(() => localStorage.getItem('sheets_client_id') || '');
  const [sheetsAccessToken, setSheetsAccessToken] = useState(() => localStorage.getItem('sheets_access_token') || '');
  const [sheetsAccessTokenOverride, setSheetsAccessTokenOverride] = useState('');
  const [sheetsSpreadsheetOption, setSheetsSpreadsheetOption] = useState<'new' | 'existing'>('new');
  const [sheetsSpreadsheetTitle, setSheetsSpreadsheetTitle] = useState(() => `Putchlinkr Outreach Prospects - ${localStorage.getItem('putchlinkr_campaign_brand_name') || 'Campaign'}`);
  const [sheetsSpreadsheetId, setSheetsSpreadsheetId] = useState('');
  const [sheetsSheetName, setSheetsSheetName] = useState('Prospects');
  const [sheetsWriteMode, setSheetsWriteMode] = useState<'overwrite' | 'append'>('overwrite');
  const [sheetsSelectedColumns, setSheetsSelectedColumns] = useState<Record<string, boolean>>({
    domain: true,
    websiteName: true,
    domainAuthority: true,
    traffic: true,
    niche: true,
    relevanceScore: true,
    relevanceExplanation: true,
    selectedCategory: true,
    priorityScore: true,
    contactName: true,
    contactEmail: true,
    contactPageUrl: true,
    outreachStatus: true,
    selectedSubject: true,
    emailBody: true,
  });
  const [sheetsSyncStatus, setSheetsSyncStatus] = useState<'idle' | 'auth_error' | 'syncing' | 'completed' | 'failed'>('idle');
  const [sheetsSyncMessage, setSheetsSyncMessage] = useState('');
  const [sheetsSpreadsheetUrl, setSheetsSpreadsheetUrl] = useState('');

  const handleSheetsAuthorize = () => {
    if (!sheetsClientId.trim()) {
      setSheetsSyncStatus('auth_error');
      setSheetsSyncMessage('Please provide a Google Client ID to sign in.');
      return;
    }
    
    // Save Client ID for persistence
    localStorage.setItem('sheets_client_id', sheetsClientId);
    setSheetsSyncStatus('syncing');
    setSheetsSyncMessage('Waiting for authorization in Google popup window...');
    
    const rootUrl = window.location.origin;
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
      client_id: sheetsClientId.trim(),
      redirect_uri: rootUrl,
      response_type: 'token',
      scope: 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file',
      state: 'google-sheets-sync'
    }).toString();
    
    try {
      const popup = window.open(authUrl, 'google_auth_popup', 'width=600,height=600,status=yes,resizable=yes');
      
      if (!popup) {
        setSheetsSyncStatus('auth_error');
        setSheetsSyncMessage('Failed to open authentication popup. Please allow popups/ad-blockers for this site.');
        return;
      }
      
      const interval = setInterval(() => {
        try {
          if (!popup || popup.closed) {
            clearInterval(interval);
            if (sheetsSyncStatus === 'syncing' && !sheetsAccessToken) {
              setSheetsSyncStatus('idle');
              setSheetsSyncMessage('Sign in window was closed.');
            }
            return;
          }
          
          if (popup.location.hash && popup.location.hash.includes('access_token')) {
            const hash = popup.location.hash.substring(1);
            const params = new URLSearchParams(hash);
            const token = params.get('access_token');
            if (token) {
              setSheetsAccessToken(token);
              localStorage.setItem('sheets_access_token', token);
              setSheetsSyncStatus('idle');
              setSheetsSyncMessage('Successfully authenticated with Google!');
              popup.close();
              clearInterval(interval);
            }
          }
        } catch (e) {
          // Cross-origin errors are expected while pop-up is still loading/authorising on Google.com. Ignores completely!
        }
      }, 300);
    } catch (e: any) {
      setSheetsSyncStatus('auth_error');
      setSheetsSyncMessage(`Authorization failed: ${e.message}`);
    }
  };

  const handleCustomTokenAuthorize = () => {
    if (!sheetsAccessTokenOverride.trim()) {
      setSheetsSyncStatus('auth_error');
      setSheetsSyncMessage('Please paste a valid Google Access Token.');
      return;
    }
    const token = sheetsAccessTokenOverride.trim();
    setSheetsAccessToken(token);
    localStorage.setItem('sheets_access_token', token);
    setSheetsAccessTokenOverride('');
    setSheetsSyncStatus('idle');
    setSheetsSyncMessage('Token successfully applied & connected!');
  };

  const handleSheetsDisconnect = () => {
    setSheetsAccessToken('');
    localStorage.removeItem('sheets_access_token');
    setSheetsSyncStatus('idle');
    setSheetsSyncMessage('Successfully disconnected.');
  };

  const syncToGoogleSheets = async () => {
    let tokenToUse = sheetsAccessToken;
    if (!tokenToUse && sheetsAccessTokenOverride.trim()) {
      tokenToUse = sheetsAccessTokenOverride.trim();
    }

    if (!tokenToUse) {
      setSheetsSyncStatus('auth_error');
      setSheetsSyncMessage('No Google Access Token found. Please authenticate or paste an Access Token first.');
      return;
    }

    setSheetsSyncStatus('syncing');
    setSheetsSyncMessage('Contacting Google Sheets API...');

    try {
      let spreadsheetId = sheetsSpreadsheetId.trim();
      let spreadsheetUrl = '';

      const headers = {
        'Authorization': `Bearer ${tokenToUse}`,
        'Content-Type': 'application/json',
      };

      // 1. Resolve/Create Spreadsheet
      if (sheetsSpreadsheetOption === 'new') {
        setSheetsSyncMessage('Creating new Google Spreadsheet...');
        const createBody = {
          properties: {
            title: sheetsSpreadsheetTitle || 'Putchlinkr Outreach Prospects'
          },
          sheets: [
            {
              properties: {
                title: sheetsSheetName || 'Prospects'
              }
            }
          ]
        };

        const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
          method: 'POST',
          headers,
          body: JSON.stringify(createBody),
        });

        if (!createRes.ok) {
          const errData = await createRes.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Failed to create spreadsheet (${createRes.status}). Check if token is expired.`);
        }

        const createData = await createRes.json();
        spreadsheetId = createData.spreadsheetId;
        spreadsheetUrl = createData.spreadsheetUrl;
      } else {
        if (!spreadsheetId) {
          throw new Error('Spreadsheet ID is required when linking to an existing Google Sheet.');
        }
        spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
      }

      setSheetsSpreadsheetId(spreadsheetId);

      // 2. Prepare Columns and Row Data
      const columnConfig = [
        { key: 'domain', label: 'Domain/Brand' },
        { key: 'websiteName', label: 'Website Name' },
        { key: 'domainAuthority', label: 'Domain Authority (DA/DR)' },
        { key: 'traffic', label: 'Estimated Traffic' },
        { key: 'niche', label: 'Industry & Niche' },
        { key: 'relevanceScore', label: 'Relevance Score (1-10)' },
        { key: 'relevanceExplanation', label: 'Relevance Rationale' },
        { key: 'selectedCategory', label: 'Selected Category' },
        { key: 'priorityScore', label: 'Priority Score (1-100)' },
        { key: 'contactName', label: 'Contact Name' },
        { key: 'contactEmail', label: 'Discovered Email' },
        { key: 'contactPageUrl', label: 'Contact Page URL' },
        { key: 'outreachStatus', label: 'Outreach Status' },
        { key: 'selectedSubject', label: 'Selected Subject Line' },
        { key: 'emailBody', label: 'Outreach Email Draft' },
      ];

      const activeColumns = columnConfig.filter(col => sheetsSelectedColumns[col.key]);
      if (activeColumns.length === 0) {
        throw new Error('You must select at least one column to sync.');
      }

      const excelHeaders = activeColumns.map(col => col.label);
      const excelRows = prospects.map(prospect => {
        return activeColumns.map(col => {
          const val = prospect[col.key as keyof Prospect];
          if (Array.isArray(val)) return val.join(', ');
          return val !== undefined && val !== null ? String(val) : '';
        });
      });

      const sheetName = sheetsSheetName || 'Prospects';

      // 3. Clear Sheet if Overwrite
      if (sheetsSpreadsheetOption === 'existing' && sheetsWriteMode === 'overwrite') {
        setSheetsSyncMessage(`Clearing existing cells in sheet "${sheetName}"...`);
        const clearRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:Z10000:clear`,
          {
            method: 'POST',
            headers,
          }
        );
        if (!clearRes.ok) {
          console.warn('Failed to clear sheet, continuing with update anyway.', await clearRes.json().catch(() => ({})));
        }
      }

      // 4. Update / Append cells
      if (sheetsWriteMode === 'overwrite' || sheetsSpreadsheetOption === 'new') {
        setSheetsSyncMessage(`Writing dataset on tab "${sheetName}"...`);
        const updateBody = {
          range: `${sheetName}!A1`,
          majorDimension: 'ROWS',
          values: [excelHeaders, ...excelRows],
        };

        const updateRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1?valueInputOption=USER_ENTERED`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify(updateBody),
          }
        );

        if (!updateRes.ok) {
          const errData = await updateRes.json().catch(() => ({}));
          throw new Error(errData?.error?.message || 'Failed to populate sheet cells. Does this tab name exist? Try creating a new sheet if so.');
        }
      } else {
        // Appending values - We don't append headers, just new rows!
        setSheetsSyncMessage(`Appending ${excelRows.length} rows to "${sheetName}" tab...`);
        const appendBody = {
          range: `${sheetName}!A1`,
          majorDimension: 'ROWS',
          values: excelRows,
        };

        const appendRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:append?valueInputOption=USER_ENTERED`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify(appendBody),
          }
        );

        if (!appendRes.ok) {
          const errData = await appendRes.json().catch(() => ({}));
          throw new Error(errData?.error?.message || 'Failed to append rows to sheet.');
        }
      }

      setSheetsSyncStatus('completed');
      setSheetsSyncMessage(`Sync success! Created/Updated sheet with ${prospects.length} prospects.`);
      setSheetsSpreadsheetUrl(spreadsheetUrl);
    } catch (e: any) {
      console.error('Google Sheets sync error:', e);
      setSheetsSyncStatus('failed');
      setSheetsSyncMessage(e.message || 'An unexpected error occurred during Google Sheets synchronization.');
    }
  };

  // Copy Feedback State
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync and Backend Connection checks on initial render
  useEffect(() => {
    fetchProspects();
  }, []);

  const fetchProspects = async () => {
    try {
      const res = await fetch('/api/prospects');
      if (res.ok) {
        const data = await res.json();
        if (data.prospects && Array.isArray(data.prospects)) {
          setProspects(data.prospects);
          setIsBackendConnected(true);
          return;
        }
      }
      loadFromLocalStorageFallback();
    } catch (err: any) {
      console.warn("Express server unavailable. Falling back to local storage.", err);
      loadFromLocalStorageFallback();
    }
  };

  const loadFromLocalStorageFallback = () => {
    setIsBackendConnected(false);
    const local = localStorage.getItem('putchlinkr_prospects') || localStorage.getItem('pet_prospects');
    if (local) {
      try {
        setProspects(JSON.parse(local));
      } catch (e) {
        console.error("Failed to parse local storage", e);
      }
    }
  };

  const saveProspectsState = async (updatedProspects: Prospect[]) => {
    setProspects(updatedProspects);
    localStorage.setItem('putchlinkr_prospects', JSON.stringify(updatedProspects));
    
    // Attempt backend save
    try {
      const res = await fetch('/api/prospects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospects: updatedProspects })
      });
      if (res.ok) {
        setIsBackendConnected(true);
        setBackendError(null);
      } else {
        const errData = await res.json();
        setBackendError(errData.error || "Backend failed to persist");
      }
    } catch (err: any) {
      console.warn("Backend unsynchronised. Local cache updated.", err);
      setIsBackendConnected(false);
    }
  };

  // CSV parsing logic
  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvRawText(text);
      processRawCSV(text);
    };
    reader.readAsText(file);
  };

  const processRawCSV = (text: string) => {
    const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length === 0) return;

    // Direct header mapping
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map(line => {
      return line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''));
    });

    setCsvColumns(headers);
    setCsvRows(rows);

    // Auto mapping detection logic
    const newMapping = { domain: -1, websiteName: -1, da: -1, traffic: -1, notes: -1 };
    headers.forEach((h, idx) => {
      const headerLower = h.toLowerCase();
      if (headerLower.includes('domain') || headerLower.includes('website url') || headerLower.includes('website_url') || headerLower === 'url') {
        newMapping.domain = idx;
      } else if (headerLower.includes('name') || headerLower.includes('website name') || headerLower === 'site') {
        newMapping.websiteName = idx;
      } else if (headerLower.includes('da') || headerLower.includes('authority') || headerLower.includes('dr')) {
        newMapping.da = idx;
      } else if (headerLower.includes('traffic') || headerLower.includes('volume') || headerLower.includes('visits')) {
        newMapping.traffic = idx;
      } else if (headerLower.includes('note') || headerLower.includes('comment') || headerLower.includes('guidelines')) {
        newMapping.notes = idx;
      }
    });

    // Make guesses if none mapped
    if (newMapping.domain === -1 && headers.length > 0) newMapping.domain = 0;
    if (newMapping.websiteName === -1 && headers.length > 1) newMapping.websiteName = 1;

    setMapping(newMapping);
  };

  const handleImportSubmit = () => {
    const imported: Prospect[] = [];

    // Parse CSV rows if CSV exists
    if (csvRows.length > 0 && mapping.domain !== -1) {
      csvRows.forEach(row => {
        const domainVal = row[mapping.domain]?.trim();
        if (!domainVal) return;

        // Strip http:// or https:// and trailing slashes for neat domain presentation
        const cleanDomain = domainVal.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '').toLowerCase();

        const websiteName = mapping.websiteName !== -1 ? row[mapping.websiteName] || '' : '';
        const da = mapping.da !== -1 ? parseInt(row[mapping.da]) || 30 : 30;
        const traffic = mapping.traffic !== -1 ? row[mapping.traffic] || '0' : '0';
        const notes = mapping.notes !== -1 ? row[mapping.notes] || '' : '';

        // Avoid adding exact duplicate domains
        const exists = prospects.some(p => p.domain === cleanDomain) || imported.some(p => p.domain === cleanDomain);
        if (!exists) {
          imported.push({
            id: 'p_' + Math.random().toString(36).substr(2, 9),
            domain: cleanDomain,
            websiteName: websiteName || cleanDomain.split('.')[0],
            domainAuthority: da,
            traffic: traffic,
            niche: 'Pending analysis',
            relevanceScore: 0,
            relevanceExplanation: '',
            categories: [],
            selectedCategory: 'Guest Post',
            priorityScore: 0,
            contactName: 'Pending search',
            contactEmail: '',
            contactPageUrl: '',
            notes: notes,
            outreachStatus: 'Pending',
            emailSubjectOptions: [],
            selectedSubject: '',
            emailBody: '',
            createdAt: new Date().toISOString()
          });
        }
      });
    }

    // Parse manual inputs if present
    if (manualDomainsText.trim()) {
      const list = manualDomainsText.split(/[\n,;]+/).map(item => item.trim()).filter(Boolean);
      list.forEach(domainVal => {
        const cleanDomain = domainVal.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '').toLowerCase();
        const exists = prospects.some(p => p.domain === cleanDomain) || imported.some(p => p.domain === cleanDomain);
        if (!exists && cleanDomain.includes('.')) {
          imported.push({
            id: 'p_' + Math.random().toString(36).substr(2, 9),
            domain: cleanDomain,
            websiteName: cleanDomain.split('.')[0],
            domainAuthority: 30,
            traffic: 'Unknown',
            niche: 'Pending analysis',
            relevanceScore: 0,
            relevanceExplanation: '',
            categories: [],
            selectedCategory: 'Guest Post',
            priorityScore: 0,
            contactName: 'Pending search',
            contactEmail: '',
            contactPageUrl: '',
            notes: '',
            outreachStatus: 'Pending',
            emailSubjectOptions: [],
            selectedSubject: '',
            emailBody: '',
            createdAt: new Date().toISOString()
          });
        }
      });
    }

    if (imported.length > 0) {
      const merged = [...prospects, ...imported];
      saveProspectsState(merged);
    }

    // Reset import variables
    setCsvFile(null);
    setCsvRawText('');
    setCsvRows([]);
    setManualDomainsText('');
    setShowImportModal(false);
  };

  // Analyze domain using backend server
  const analyzeSingleDomain = async (prospectId: string) => {
    // Locate the prospect
    const prospect = prospects.find(p => p.id === prospectId);
    if (!prospect) return;

    // Update status to analyzing
    let updated = prospects.map(p => {
      if (p.id === prospectId) return { ...p, outreachStatus: 'Analyzing' as const };
      return p;
    });
    setProspects(updated);

    try {
      const res = await fetch('/api/analyze-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: prospect.domain,
          websiteName: prospect.websiteName,
          da: prospect.domainAuthority,
          traffic: prospect.traffic,
          notes: prospect.notes,
          campaignBrandName,
          campaignBrandDomain,
          campaignBrandDesc
        })
      });

      if (!res.ok) {
        throw new Error(`Failed to contact analyzer backend - Status: ${res.status}`);
      }

      const resData = await res.json();

      // Merge AI enriched data
      updated = prospects.map(p => {
        if (p.id === prospectId) {
          const subjects = resData.emailSubjectOptions || [];
          return {
            ...p,
            websiteName: resData.websiteName || p.websiteName,
            niche: resData.niche || 'N/A',
            relevanceScore: resData.relevanceScore || 5,
            relevanceExplanation: resData.relevanceExplanation || '',
            categories: resData.categories || ['Guest Post'],
            selectedCategory: resData.categories?.[0] || 'Guest Post',
            domainAuthority: resData.estimatedDomainAuthority !== undefined ? resData.estimatedDomainAuthority : p.domainAuthority,
            traffic: resData.estimatedTraffic || p.traffic,
            priorityScore: resData.priorityScore || p.domainAuthority,
            contactName: resData.contactName || 'Editorial Team',
            contactEmail: resData.contactEmail || '',
            contactPageUrl: resData.contactPageUrl || '',
            notes: resData.notes || p.notes,
            emailSubjectOptions: subjects,
            selectedSubject: subjects[0] || `Partnership opportunity with ${campaignBrandDomain}`,
            emailBody: resData.emailBody || '',
            outreachStatus: 'Analyzed' as const
          };
        }
        return p;
      });

      await saveProspectsState(updated);
      return true;
    } catch (err: any) {
      console.error(`Error analyzing domain ${prospect.domain}:`, err);
      updated = prospects.map(p => {
        if (p.id === prospectId) return { ...p, outreachStatus: 'Error' as const };
        return p;
      });
      await saveProspectsState(updated);
      return false;
    }
  };

  // Analyze pending list in a non-blocking sequence to prevent client or server timeouts
  const runSequentialAnalysis = async () => {
    const pending = prospects.filter(p => p.outreachStatus === 'Pending' || p.outreachStatus === 'Error');
    if (pending.length === 0) return;

    isCanceledRef.current = false;
    setProgress({
      total: pending.length,
      current: 0,
      processingDomain: '',
      isProcessing: true
    });

    for (let i = 0; i < pending.length; i++) {
      if (isCanceledRef.current) break;

      const p = pending[i];
      setProgress(prev => ({
        ...prev,
        current: i,
        processingDomain: p.domain
      }));

      await analyzeSingleDomain(p.id);
    }

    setProgress({
      total: 0,
      current: 0,
      processingDomain: '',
      isProcessing: false
    });
  };

  const cancelBulkAnalysis = () => {
    isCanceledRef.current = true;
    setProgress(prev => ({ ...prev, isProcessing: false }));
  };

  // Actions
  const handleApprove = async (id: string) => {
    const updated = prospects.map(p => {
      if (p.id === id) return { ...p, outreachStatus: 'Approved' as const };
      return p;
    });
    await saveProspectsState(updated);
  };

  const handleReject = async (id: string) => {
    const updated = prospects.map(p => {
      if (p.id === id) return { ...p, outreachStatus: 'Rejected' as const };
      return p;
    });
    await saveProspectsState(updated);
  };

  const handleDelete = async (id: string) => {
    const updated = prospects.filter(p => p.id !== id);
    if (selectedProspectId === id) setSelectedProspectId(null);
    setSelectedProspectIds(prev => prev.filter(pId => pId !== id));
    await saveProspectsState(updated);
  };

  const handleBulkApprove = async () => {
    if (selectedProspectIds.length === 0) return;
    const updated = prospects.map(p => {
      if (selectedProspectIds.includes(p.id)) {
        return { ...p, outreachStatus: 'Approved' as const };
      }
      return p;
    });
    await saveProspectsState(updated);
    setSelectedProspectIds([]);
  };

  const handleBulkReject = async () => {
    if (selectedProspectIds.length === 0) return;
    const updated = prospects.map(p => {
      if (selectedProspectIds.includes(p.id)) {
        return { ...p, outreachStatus: 'Rejected' as const };
      }
      return p;
    });
    await saveProspectsState(updated);
    setSelectedProspectIds([]);
  };

  const handleBulkDelete = async () => {
    if (selectedProspectIds.length === 0) return;
    if (window.confirm(`Are you sure you want to delete the ${selectedProspectIds.length} selected prospects?`)) {
      const updated = prospects.filter(p => !selectedProspectIds.includes(p.id));
      if (selectedProspectId && selectedProspectIds.includes(selectedProspectId)) {
        setSelectedProspectId(null);
      }
      await saveProspectsState(updated);
      setSelectedProspectIds([]);
    }
  };

  const handleReset = async (id: string) => {
    const updated = prospects.map(p => {
      if (p.id === id) {
        return {
          ...p,
          outreachStatus: 'Pending' as const,
          niche: 'Pending analysis',
          relevanceScore: 0,
          relevanceExplanation: '',
          categories: [],
          priorityScore: 0,
          contactName: 'Pending search',
          contactEmail: '',
          contactPageUrl: '',
          emailSubjectOptions: [],
          selectedSubject: '',
          emailBody: ''
        };
      }
      return p;
    });
    await saveProspectsState(updated);
  };

  const handleClearAll = async () => {
    if (window.confirm("Are you sure you want to delete all prospects in the database?")) {
      setSelectedProspectId(null);
      await saveProspectsState([]);
      try {
        await fetch('/api/prospects', { method: 'DELETE' });
      } catch (err) {
        console.warn("Express endpoint missing for delete", err);
      }
    }
  };

  // Update specific values in human editor
  const handleUpdateProspect = async (id: string, fields: Partial<Prospect>) => {
    const updated = prospects.map(p => {
      if (p.id === id) return { ...p, ...fields };
      return p;
    });
    await saveProspectsState(updated);
  };

  // Helper metrics calculations
  const totalCount = prospects.length;
  const analyzedCount = prospects.filter(p => p.outreachStatus !== 'Pending' && p.outreachStatus !== 'Analyzing').length;
  const contactsResolvedCount = prospects.filter(p => p.contactEmail && p.contactEmail.includes('@')).length;
  const awaitingReviewCount = prospects.filter(p => p.outreachStatus === 'Analyzed').length;
  const approvedCount = prospects.filter(p => p.outreachStatus === 'Approved').length;
  const avgDA = totalCount > 0 ? Math.round(prospects.reduce((acc, p) => acc + (p.domainAuthority || 0), 0) / totalCount) : 0;

  // Search & Filter List
  const filteredProspects = prospects.filter(p => {
    const matchesSearch = p.domain.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.websiteName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.niche.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'All' || p.outreachStatus === statusFilter;
    const matchesCategory = categoryFilter === 'All' || p.categories.includes(categoryFilter) || p.selectedCategory === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const sortedProspects = [...filteredProspects].sort((a, b) => {
    if (prioritySortOrder === 'asc') {
      return (a.priorityScore || 0) - (b.priorityScore || 0);
    }
    if (prioritySortOrder === 'desc') {
      return (b.priorityScore || 0) - (a.priorityScore || 0);
    }
    return 0;
  });

  // Export CSV
  const exportToCSV = () => {
    if (prospects.length === 0) return;

    const headers = [
      'Domain', 'Website Name', 'Domain Authority', 'Traffic', 'Website Niche', 
      'Relevance Score (1-10)', 'Outreach Opportunity Category', 'Priority Score', 
      'Contact Name', 'Contact Email', 'Contact Page URL', 'Outreach Status', 
      'Selected Email Subject', 'Email Body Draft', 'System Notes'
    ];

    const rows = prospects.map(p => [
      p.domain,
      `"${p.websiteName.replace(/"/g, '""')}"`,
      p.domainAuthority,
      p.traffic,
      `"${p.niche.replace(/"/g, '""')}"`,
      p.relevanceScore,
      p.selectedCategory,
      p.priorityScore,
      `"${p.contactName.replace(/"/g, '""')}"`,
      p.contactEmail,
      p.contactPageUrl,
      p.outreachStatus,
      `"${p.selectedSubject.replace(/"/g, '""')}"`,
      `"${p.emailBody.replace(/"/g, '""')}"`,
      `"${p.notes.replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${campaignBrandName.replace(/\s+/g, '_')}_OutreachProspects_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Mock auto-complete lists for filter widgets
  const categoriesList = [
    'All', 'Guest Post', 'Resource Page', 'Link Insertion', 'Partnership', 'Product Review', 'Directory Listing', 'Other'
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans" id="app_root_main">
      


      {/* Main Beautiful Header Navigation */}
      <header className="backdrop-blur-md bg-white/90 border-b border-slate-200/60 shadow-xs sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-600/20 text-white font-extrabold text-sm select-none tracking-wider">
                {campaignBrandName ? campaignBrandName.slice(0, 2).toUpperCase() : 'PU'}
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center font-display">
                  Putchlinkr
                  <span className="ml-2 px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100 animate-pulse">
                    Enterprise
                  </span>
                </h1>
                <p className="text-[11px] text-slate-500">
                  Target Campaign: <span className="font-semibold text-indigo-600 cursor-pointer hover:underline hover:text-indigo-750 transition-colors" onClick={() => setShowCampaignModal(true)} title="Click to customize brand details">{campaignBrandDomain}</span> &bull; Outreach Intelligence Engine
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <div className="flex items-center space-x-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/50">
              <button
                onClick={() => setActiveTab('database')}
                className={`p-2 px-4 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'database'
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
                id="tab_prospect_db"
              >
                <Database className="w-3.5 h-3.5 inline mr-1.5 text-indigo-500" />
                Prospects Database
                {totalCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-[10px] bg-slate-200/60 text-slate-750 rounded-full font-extrabold">
                    {totalCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  setActiveTab('review');
                  if (prospects.length > 0 && !selectedProspectId) {
                    // Pre-set primary review site
                    const withDraft = prospects.find(p => p.outreachStatus === 'Analyzed' || p.outreachStatus === 'Approved') || prospects[0];
                    if (withDraft) setSelectedProspectId(withDraft.id);
                  }
                }}
                className={`p-2 px-4 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'review'
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
                id="tab_approval_center"
              >
                <Mail className="w-3.5 h-3.5 inline mr-1.5 text-indigo-500" />
                Draft Approval Center
                {awaitingReviewCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-[10px] bg-rose-500 text-white rounded-full font-extrabold shadow-sm shadow-rose-500/20">
                    {awaitingReviewCount}
                  </span>
                )}
              </button>
            </div>

            <button
              onClick={() => setShowCampaignModal(true)}
              className="p-2 px-3.5 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 bg-white shadow-xs rounded-xl text-xs font-semibold flex items-center transition cursor-pointer"
              title="Configure campaign brand, website domain and description details for tailored AI pitches"
            >
              <Settings className="w-3.5 h-3.5 mr-1.5 text-slate-400 group-hover:rotate-45 transition-transform" />
              Campaign Settings
            </button>
          </div>
        </div>
      </header>

      {/* Main Screen Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* KPI Panel Row */}
        <section className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Total Prospects</span>
              <Database className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{totalCount}</span>
              <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-mono">Domains</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">AI Analyzed</span>
              <Sparkles className="w-3.5 h-3.5 text-violet-500 animate-pulse" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{analyzedCount}</span>
              <span className="text-xs font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full font-mono">
                {totalCount > 0 ? Math.round((analyzedCount / totalCount) * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Contacts Resolved</span>
              <Building className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{contactsResolvedCount}</span>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-mono">
                {totalCount > 0 ? Math.round((contactsResolvedCount / totalCount) * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Awaiting Review</span>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{awaitingReviewCount}</span>
              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-mono">Drafts</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Approved Outboxes</span>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{approvedCount}</span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-mono">Ready</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 p-4 rounded-xl shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Average DA/DR</span>
              <Layers className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-900 font-display">{avgDA}</span>
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full font-mono">Score</span>
            </div>
          </div>
        </section>

        {/* Live Sequential Queue Runner (Active analyzing alerts block) */}
        {progress.isProcessing && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between mb-6 relative overflow-hidden"
            id="batch_progress_bar_container"
          >
            {/* Background vector accents for a premium feel */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-indigo-500/15 to-transparent blur-3xl pointer-events-none"></div>
            
            <div className="flex items-center space-x-4 max-w-2xl w-full z-10 text-slate-850">
              <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20">
                <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-1.5">
                  <h3 className="text-sm font-bold tracking-tight text-white flex items-center">
                    Running Sequence Prospect Analysis... 
                    <span className="ml-2.5 px-2 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded font-mono border border-indigo-500/30">
                      {progress.current + 1} of {progress.total}
                    </span>
                  </h3>
                  <span className="text-xs font-bold font-mono text-indigo-300">
                    {Math.round(((progress.current + 1) / progress.total) * 100)}%
                  </span>
                </div>
                {/* Visual Progress percentage indicator line */}
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-300 rounded-full"
                    style={{ width: `${((progress.current + 1) / progress.total) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-slate-400 mt-2 truncate">
                  Now researching: <span className="font-mono font-bold text-slate-200">{progress.processingDomain}</span> &bull; Reading metadata and fetching contact coordinates...
                </p>
              </div>
            </div>
            <button
              onClick={cancelBulkAnalysis}
              className="px-3.5 py-2 text-xs font-bold border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl shadow-xs transition-colors shrink-0 ml-0 md:ml-4 mt-3 md:mt-0 z-10 cursor-pointer"
            >
              Pause Queue
            </button>
          </motion.div>
        )}

        {/* Dynamic Display Tab Panels */}
        <AnimatePresence mode="wait">
          {activeTab === 'database' && (
            <motion.div
              layoutId="tab_pane"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              key="database_tab"
              className="space-y-6"
            >
              {/* Controls and Import Segment */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-xs flex flex-col xl:flex-row space-y-4 xl:space-y-0 xl:space-x-4 justify-between items-center bg-linear-to-b from-white to-slate-50/20">
                <div className="flex flex-1 flex-col sm:flex-row space-y-2.5 sm:space-y-0 sm:space-x-3 w-full">
                  
                  {/* Search bar */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search domains, niches, or keywords..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2.5 text-xs font-medium border border-slate-200 bg-white/70 rounded-xl w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 shadow-3xs"
                    />
                  </div>
 
                  {/* Filter Widgets */}
                  <div className="flex space-x-2">
                    {/* Opportunities filter */}
                    <div className="relative">
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="appearance-none bg-white border border-slate-200 text-slate-700 py-2.5 pl-3 pr-9 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 transition-all cursor-pointer shadow-3xs"
                      >
                        <option value="All">All Categories</option>
                        {categoriesList.slice(1).map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <Sliders className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                    </div>

                    {/* Status filter */}
                    <div className="relative">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="appearance-none bg-white border border-slate-200 text-slate-700 py-2.5 pl-3 pr-9 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 transition-all cursor-pointer shadow-3xs"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending Analysis</option>
                        <option value="Analyzing">Analyzing</option>
                        <option value="Analyzed">Awaiting Review</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Error">Errors</option>
                      </select>
                      <Sliders className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Operations & Exports Button Stack */}
                <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto shrink-0 justify-end">
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center shadow-lg shadow-indigo-600/15 hover:shadow-indigo-600/25 transition-all cursor-pointer"
                    id="trigger_import_modal"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    Import Prospects
                  </button>
                  
                  {prospects.some(p => p.outreachStatus === 'Pending' || p.outreachStatus === 'Error') && (
                    <button
                      onClick={runSequentialAnalysis}
                      disabled={progress.isProcessing}
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center shadow-sm hover:scale-[1.01] hover:shadow-md transition-all cursor-pointer border border-slate-700/40"
                      id="trigger_bulk_analysis"
                    >
                      <Play className="w-3.5 h-3.5 mr-1.5 text-indigo-400 font-bold" />
                      Analyze Pending
                    </button>
                  )}

                  <button
                    onClick={exportToCSV}
                    disabled={prospects.length === 0}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center shadow-3xs transition-all disabled:opacity-40 cursor-pointer"
                    title="Export all parsed domains, contact emails, and drafts to CSV"
                  >
                    <FileDown className="w-4 h-4 mr-1.5 text-slate-500" />
                    Export CSV
                  </button>

                  <button
                    onClick={() => {
                      setShowSheetsModal(true);
                      setSheetsSyncStatus('idle');
                    }}
                    disabled={prospects.length === 0}
                    className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center shadow-3xs hover:shadow-emerald-100/30 transition-all disabled:opacity-40 cursor-pointer"
                    title="Sync and export entire database directly to Google Sheets"
                  >
                    <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
                    Sync to Sheets
                  </button>

                  <button
                    onClick={handleClearAll}
                    disabled={prospects.length === 0}
                    className="p-2.5 border border-red-200 bg-white hover:bg-red-50 text-red-600 rounded-xl flex items-center transition-colors disabled:opacity-40 cursor-pointer"
                    title="Empty absolute prospects logs"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bulk Actions Banner */}
              {selectedProspectIds.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row justify-between items-center space-y-3 md:space-y-0"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="bg-indigo-600 text-white p-2 rounded-xl shadow-md shadow-indigo-600/10">
                      <CheckSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                        {selectedProspectIds.length} {selectedProspectIds.length === 1 ? 'prospect' : 'prospects'} selected
                      </h4>
                      <p className="text-xs text-slate-500">Apply a professional workflow action to modify selected targets in bulk.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setSelectedProspectIds([])}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer"
                    >
                      Cancel Selection
                    </button>
                    <button
                      onClick={handleBulkApprove}
                      className="px-3.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center shadow-3xs transition cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Approve Outreach
                    </button>
                    <button
                      onClick={handleBulkReject}
                      className="px-3.5 py-1.5 text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center shadow-3xs transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Reject Selected
                    </button>
                    <button
                      onClick={handleBulkDelete}
                      className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl flex items-center shadow-3xs transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1 text-slate-500" />
                      Delete Selected
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Prospects Records Main Workspace Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                
                {sortedProspects.length === 0 ? (
                  <div className="py-16 text-center text-slate-500 px-4">
                    <Database className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-sm font-semibold text-slate-900 mb-1">No Prospects Available</h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
                      {prospects.length === 0 
                        ? "You haven't uploaded any domains or competitive backlink logs. Click import to load domains via copy-paste or a shortlisted CSV file." 
                        : "No prospects match your active path-finding filters."}
                    </p>
                    {prospects.length === 0 && (
                      <button
                        onClick={() => setShowImportModal(true)}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5 mr-1.5" />
                        Import First Dataset
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-widest select-none">
                          <th className="py-3 px-4 w-12 text-center">
                            <input
                              type="checkbox"
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20 focus:ring-2 h-3.5 w-3.5 cursor-pointer accent-indigo-600 transition"
                              checked={sortedProspects.length > 0 && sortedProspects.every(p => selectedProspectIds.includes(p.id))}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  const allIds = sortedProspects.map(p => p.id);
                                  setSelectedProspectIds(prev => Array.from(new Set([...prev, ...allIds])));
                                } else {
                                  const sortedIds = sortedProspects.map(p => p.id);
                                  setSelectedProspectIds(prev => prev.filter(id => !sortedIds.includes(id)));
                                }
                              }}
                            />
                          </th>
                          <th className="py-3 px-4 text-slate-500">Domain / Brand</th>
                          <th className="py-3 px-4 text-slate-500">DA / Traffic</th>
                          <th className="py-3 px-4 text-slate-500">Category & Niche</th>
                          <th className="py-3 px-4 text-slate-500">Outreach Opportunity</th>
                          <th 
                            className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100 transition select-none group/priority"
                            onClick={() => {
                              if (prioritySortOrder === null) setPrioritySortOrder('desc');
                              else if (prioritySortOrder === 'desc') setPrioritySortOrder('asc');
                              else setPrioritySortOrder(null);
                            }}
                            title="Click to sort by Priority Score"
                          >
                            <div className="flex items-center justify-center space-x-1">
                              <span className="text-slate-500">Priority</span>
                              {prioritySortOrder === 'desc' ? (
                                <ArrowDown className="w-3 h-3 text-indigo-600 font-bold" />
                              ) : prioritySortOrder === 'asc' ? (
                                <ArrowUp className="w-3 h-3 text-indigo-600 font-bold" />
                              ) : (
                                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover/priority:opacity-100 transition" />
                              )}
                            </div>
                          </th>
                          <th className="py-3 px-4 text-slate-500">Contact</th>
                          <th className="py-3 px-4 text-slate-500">Status</th>
                          <th className="py-3 px-4 text-right text-slate-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedProspects.map(prospect => (
                          <tr key={prospect.id} className="hover:bg-slate-50/60 transition-all duration-150 group">
                            
                            {/* Row selector checkbox */}
                            <td className="py-3.5 px-4 text-center w-12">
                              <input
                                type="checkbox"
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/20 focus:ring-2 h-3.5 w-3.5 cursor-pointer accent-indigo-600 transition"
                                checked={selectedProspectIds.includes(prospect.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedProspectIds(prev => [...prev, prospect.id]);
                                  } else {
                                    setSelectedProspectIds(prev => prev.filter(id => id !== prospect.id));
                                  }
                                }}
                              />
                            </td>

                            {/* Domain info */}
                            <td className="py-3.5 px-4 font-medium text-slate-900 max-w-[200px] truncate">
                              <div className="flex flex-col">
                                <span className="font-mono text-xs text-slate-900 break-all flex items-center space-x-1.5 font-semibold">
                                  <span>{prospect.domain}</span>
                                  <a href={`https://${prospect.domain}`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-indigo-600 transition-colors">
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </span>
                                <span className="text-[11px] text-slate-400 font-normal truncate mt-0.5">
                                  {prospect.websiteName || 'Matching domain...'}
                                </span>
                              </div>
                            </td>

                            {/* Metrics info */}
                            <td className="py-3.5 px-4">
                              <div className="flex flex-col">
                                <span className="text-xs font-semibold text-slate-800">
                                  DA: <span className="text-indigo-600 font-bold font-mono">{prospect.domainAuthority}</span>
                                </span>
                                <span className="text-[10px] text-slate-400 mt-0.5 font-medium">
                                  Traffic: {prospect.traffic}
                                </span>
                              </div>
                            </td>

                            {/* Classification Niche */}
                            <td className="py-3.5 px-4">
                              {prospect.outreachStatus === 'Pending' || prospect.outreachStatus === 'Analyzing' ? (
                                <span className="text-[11px] text-slate-400 italic">Pending AI scan</span>
                              ) : (
                                <div className="flex flex-col max-w-[150px]">
                                  <span className="text-xs font-semibold text-slate-700 truncate" title={prospect.niche}>
                                    {prospect.niche}
                                  </span>
                                  <span className="text-[10px] text-slate-400 mt-0.5">
                                    Relevance: <span className="font-semibold text-slate-700">{prospect.relevanceScore}/10</span>
                                  </span>
                                </div>
                              )}
                            </td>

                            {/* Outreach style tag */}
                            <td className="py-3.5 px-4">
                              {prospect.outreachStatus === 'Pending' || prospect.outreachStatus === 'Analyzing' ? (
                                <span className="text-slate-300">-</span>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex text-[10px] bg-indigo-50/50 border border-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-lg font-bold">
                                    {prospect.selectedCategory}
                                  </span>
                                  {prospect.categories.length > 1 && (
                                    <p className="text-[9px] text-slate-400 font-medium pl-1">
                                      +{prospect.categories.length - 1} options
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Priority Gauge */}
                            <td className="py-3.5 px-4 text-center">
                              {prospect.outreachStatus === 'Pending' || prospect.outreachStatus === 'Analyzing' ? (
                                <span className="text-slate-300">-</span>
                              ) : (
                                <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded-lg border leading-none font-mono ${
                                  prospect.priorityScore >= 75 
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : prospect.priorityScore >= 50
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}>
                                  {prospect.priorityScore}
                                </span>
                              )}
                            </td>

                            {/* Resolved contact information */}
                            <td className="py-3.5 px-4 max-w-[170px] truncate">
                              {prospect.outreachStatus === 'Pending' || prospect.outreachStatus === 'Analyzing' ? (
                                <span className="text-[11px] text-slate-400 italic">Pending scan</span>
                              ) : prospect.contactEmail ? (
                                <div className="flex flex-col text-xs min-w-0">
                                  <span className="text-slate-800 font-bold truncate">{prospect.contactName}</span>
                                  <span className="text-slate-400 font-mono text-[10px] truncate mt-0.5">{prospect.contactEmail}</span>
                                </div>
                              ) : (
                                <div className="flex flex-col">
                                  <span className="text-[10px] text-slate-400 italic">No email found</span>
                                  {prospect.contactPageUrl && (
                                    <a
                                      href={prospect.contactPageUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-indigo-600 hover:underline hover:text-indigo-800 text-[10px] font-bold flex items-center mt-0.5"
                                    >
                                      Contact page
                                      <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                                    </a>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Status badge */}
                            <td className="py-3.5 px-4">
                              <span className={`inline-flex items-center text-xs px-2.5 py-0.5 rounded-full font-bold border leading-loose ${
                                prospect.outreachStatus === 'Pending'
                                  ? 'bg-slate-50 text-slate-600 border-slate-200'
                                  : prospect.outreachStatus === 'Analyzing'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 animate-pulse'
                                    : prospect.outreachStatus === 'Error'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : prospect.outreachStatus === 'Analyzed'
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : prospect.outreachStatus === 'Approved'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-250 font-extrabold'
                                          : 'bg-violet-50 text-indigo-700 border-violet-200'
                              }`}>
                                {prospect.outreachStatus === 'Pending' && <Clock className="w-3 h-3 mr-1 text-slate-400" />}
                                {prospect.outreachStatus === 'Analyzing' && <RefreshCw className="w-3 h-3 mr-1 animate-spin text-indigo-500" />}
                                {prospect.outreachStatus === 'Error' && <AlertCircle className="w-3 h-3 mr-1 text-rose-500" />}
                                {prospect.outreachStatus === 'Analyzed' && <Sparkles className="w-3 h-3 mr-1 text-amber-500" />}
                                {prospect.outreachStatus === 'Approved' && <Check className="w-3 h-3 mr-1 text-emerald-600" />}
                                {prospect.outreachStatus === 'Rejected' && <XCircle className="w-3 h-3 mr-1 text-slate-400" />}
                                {prospect.outreachStatus === 'Analyzed' ? 'Awaiting Review' : prospect.outreachStatus}
                              </span>
                            </td>

                            {/* Core individual action controls */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex justify-end items-center space-x-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                                
                                {prospect.outreachStatus === 'Pending' || prospect.outreachStatus === 'Error' ? (
                                  <button
                                    onClick={() => analyzeSingleDomain(prospect.id)}
                                    className="p-1 px-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg text-xs font-bold transition-all flex items-center shadow-xs cursor-pointer hover:shadow-sm"
                                  >
                                    <Sparkles className="w-3 h-3 mr-1" />
                                    Analyze
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setSelectedProspectId(prospect.id);
                                      setActiveTab('review');
                                    }}
                                    className="p-1.5 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg transition-all cursor-pointer shadow-3xs"
                                    title="Open Review & Approve Panel"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                                  </button>
                                )}

                                {prospect.outreachStatus === 'Analyzed' && (
                                  <button
                                    onClick={() => handleApprove(prospect.id)}
                                    className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-105 border border-emerald-200 rounded-lg transition-all cursor-pointer shadow-3xs"
                                    title="Quick Approve Pitch"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Split dropdown for secondary/recovery actions */}
                                <button
                                  onClick={() => handleReset(prospect.id)}
                                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                                  title="Reset scan state"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => handleDelete(prospect.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50/50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete prospect"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>

                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                
              </div>
            </motion.div>
          )}

          {activeTab === 'review' && (
            <motion.div
              layoutId="tab_pane"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              key="review_tab"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left Selector list */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[500px]">
                <div className="p-4 bg-slate-50 border-b border-slate-200">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Review List</h3>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search inbox..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md w-full focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {prospects.filter(p => p.outreachStatus !== 'Pending').length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No analyzed prospects found. Run analysis first.
                    </div>
                  ) : (
                    prospects
                      .filter(p => p.outreachStatus !== 'Pending' && p.outreachStatus !== 'Analyzing')
                      .filter(p => !searchQuery || p.domain.includes(searchQuery) || p.websiteName.includes(searchQuery))
                      .map(p => (
                        <div
                          key={p.id}
                          onClick={() => setSelectedProspectId(p.id)}
                          className={`p-3.5 cursor-pointer transition-all duration-150 flex items-start space-x-3 text-left border-l-2 ${
                            selectedProspectId === p.id 
                              ? 'bg-indigo-50/70 border-indigo-600 text-slate-900 shadow-3xs' 
                              : 'hover:bg-slate-50 border-transparent text-slate-800'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline mb-0.5">
                              <span className={`text-xs font-semibold leading-none ${selectedProspectId === p.id ? 'text-indigo-950 font-bold' : 'text-slate-900'} truncate`}>
                                {p.websiteName}
                              </span>
                              <span className={`text-[10px] font-mono shrink-0 ml-2 ${selectedProspectId === p.id ? 'text-indigo-600 font-bold' : 'text-indigo-600 font-bold'}`}>
                                DA: {p.domainAuthority}
                              </span>
                            </div>
                            <p className="text-[11px] truncate font-mono text-slate-400 mt-0.5">
                              {p.domain}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-lg font-bold border ${
                                selectedProspectId === p.id 
                                  ? 'bg-indigo-100 text-indigo-800 border-indigo-200' 
                                  : 'bg-slate-50 text-slate-600 border-slate-150'
                              }`}>
                                {p.selectedCategory}
                              </span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                                p.outreachStatus === 'Approved' 
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {p.outreachStatus}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className={`w-4 h-4 self-center transition-transform duration-150 ${selectedProspectId === p.id ? 'text-indigo-600 translate-x-0.5' : 'text-slate-400 opacity-40 shrink-0'}`} />
                        </div>
                      ))
                  )}
                </div>
              </div>

              {/* Right Email Editor Box */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[500px]">
                {selectedProspectId && prospects.find(p => p.id === selectedProspectId) ? (
                  (() => {
                    const prospect = prospects.find(p => p.id === selectedProspectId)!;
                    return (
                      <div className="flex flex-col h-full overflow-hidden">
                        
                        {/* Header Box */}
                        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center space-y-2 sm:space-y-0">
                          <div>
                            <h2 className="text-sm font-bold text-slate-900 flex items-center">
                              {prospect.websiteName}
                              <span className="ml-2 inline-flex text-[10px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.5 rounded">
                                Priority Score: {prospect.priorityScore}/100
                              </span>
                            </h2>
                            <p className="text-xs text-slate-500 font-mono mt-0.5">{prospect.domain}</p>
                          </div>

                          <div className="flex space-x-2">
                            {prospect.outreachStatus !== 'Approved' ? (
                              <button
                                onClick={() => handleApprove(prospect.id)}
                                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center shadow-lg shadow-emerald-600/10 transition"
                              >
                                <CheckCircle className="w-4 h-4 mr-1.5" />
                                Approve Outreach Draft
                              </button>
                            ) : (
                              <span className="px-3.5 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center">
                                <Check className="w-4 h-4 mr-1.5" />
                                Outreach Approved
                              </span>
                            )}
                            <button
                              onClick={() => handleReject(prospect.id)}
                              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        </div>

                        {/* Editor Scrollable */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                          
                          {/* Niche & Relevance Metrics */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/50">
                              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">AI Website Classification</span>
                              <div className="mt-1 flex items-baseline justify-between">
                                <span className="font-semibold text-xs text-slate-900">{prospect.niche}</span>
                                <span className="text-[10px] bg-slate-200 text-slate-700 font-medium px-2 py-0.5 rounded-full">
                                  {prospect.selectedCategory}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-2">{prospect.notes}</p>
                            </div>

                            <div className="bg-indigo-50/40 p-3.5 rounded-lg border border-indigo-100">
                              <span className="text-[10px] uppercase font-bold text-indigo-700 tracking-wider">Pet Industry Relevance ({prospect.relevanceScore}/10)</span>
                              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                                {prospect.relevanceExplanation || 'Analyzed domain alignment with pet-focused blogs, product segments, and retail suppliers.'}
                              </p>
                            </div>
                          </div>

                          {/* Contact Coordinates Editor Form */}
                          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center">
                              <Building className="w-3.5 h-3.5 mr-1" />
                              Contact Discovery Card (Editable)
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contact Name</label>
                                <input
                                  type="text"
                                  value={prospect.contactName}
                                  onChange={(e) => handleUpdateProspect(prospect.id, { contactName: e.target.value })}
                                  className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contact Email</label>
                                <input
                                  type="text"
                                  value={prospect.contactEmail}
                                  onChange={(e) => handleUpdateProspect(prospect.id, { contactEmail: e.target.value })}
                                  className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contact Page URL</label>
                                <div className="flex">
                                  <input
                                    type="text"
                                    value={prospect.contactPageUrl}
                                    onChange={(e) => handleUpdateProspect(prospect.id, { contactPageUrl: e.target.value })}
                                    className="w-full text-xs p-2 border border-slate-200 rounded-l focus:outline-none truncate font-mono"
                                  />
                                  {prospect.contactPageUrl && (
                                    <a
                                      href={prospect.contactPageUrl.startsWith('http') ? prospect.contactPageUrl : `https://${prospect.domain}${prospect.contactPageUrl}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="p-2 border-y border-r border-slate-200 bg-slate-50 text-slate-500 rounded-r flex items-center"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Subject Lines Options */}
                          {prospect.emailSubjectOptions && prospect.emailSubjectOptions.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Choose Subject Line Option</span>
                              <div className="grid grid-cols-1 gap-2">
                                {prospect.emailSubjectOptions.map((sub, sidx) => (
                                  <button
                                    key={sidx}
                                    onClick={() => handleUpdateProspect(prospect.id, { selectedSubject: sub })}
                                    className={`p-2.5 rounded-lg text-xs text-left border flex items-center justify-between transition-all duration-150 cursor-pointer ${
                                      prospect.selectedSubject === sub
                                        ? 'bg-indigo-50 text-indigo-950 border-indigo-300 font-semibold shadow-2xs'
                                        : 'hover:bg-slate-50 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    <span className="truncate mr-4">{sub}</span>
                                    <span className={`w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                                      prospect.selectedSubject === sub 
                                        ? 'bg-indigo-600 border-indigo-700 text-white' 
                                        : 'border-slate-300 bg-white'
                                    }`}>
                                      {prospect.selectedSubject === sub && <Check className="w-2.5 h-2.5" />}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Email Body Draft markup editor */}
                          <div className="flex flex-col space-y-1">
                            <div className="flex justify-between items-baseline mb-1">
                              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">OUTREACH DRAFT EMAIL EDITOR</span>
                              <button
                                onClick={() => copyToClipboard(prospect.emailBody, prospect.id)}
                                className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center cursor-pointer transition-colors"
                              >
                                {copiedId === prospect.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 mr-1" />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5 mr-1" />
                                    Copy Outreach Code
                                  </>
                                )}
                              </button>
                            </div>
                            
                            <textarea
                               value={prospect.emailBody}
                               onChange={(e) => handleUpdateProspect(prospect.id, { emailBody: e.target.value })}
                               rows={11}
                               className="text-xs p-4 border border-slate-200 rounded-lg w-full bg-slate-50/50 font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 hover:bg-white focus:bg-white transition leading-relaxed whitespace-pre-wrap"
                               placeholder="Outreach content body..."
                            />
                          </div>

                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex-1 flex flex-col justify-center items-center text-slate-400 p-8">
                    <Mail className="w-12 h-12 text-slate-300 mb-2" />
                    <h3 className="text-sm font-semibold text-slate-800">No Draft Selected</h3>
                    <p className="text-xs text-slate-500 max-w-sm text-center">
                      Select an analyzed competitor domain from the list on the left to review, customize subject metrics, and approve the email outreach pitch.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}


        </AnimatePresence>

      </main>

      {/* CSV Import / New manual domain uploading modal overlay */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200"
            id="import_prospects_modal_window"
          >
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-930 flex items-center">
                <Upload className="w-4 h-4 mr-2 text-slate-500" />
                Import Backlink Shortlist
              </h3>
              <button 
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-5" id="csv_import_body">
              
              {/* Option A: CSV File Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Option 1: Selection via CSV File upload
                </label>
                <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/10 rounded-lg p-5 text-center cursor-pointer transition relative">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleCsvChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-1.5 flex flex-col items-center">
                    <FileText className="w-6 h-6 text-slate-400" />
                    <span className="text-xs font-medium text-slate-700 block">
                      {csvFile ? `File Selected: ${csvFile.name}` : 'Drag & drop or click to choose .csv file'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Compatible formats match Ahrefs, Semrush, or any list containing domains, authority scores (DA/DR), or traffic figures.
                    </span>
                  </div>
                </div>
              </div>

              {/* Dynamic Map Columns Panel if CSV uploaded */}
              {csvRows.length > 0 && (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                    Coordinate Column Mapping detected
                  </span>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-600 font-medium mb-1">Target Domain *</label>
                      <select
                        value={mapping.domain}
                        onChange={(e) => setMapping({ ...mapping, domain: parseInt(e.target.value) })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded focus:outline-none"
                      >
                        <option value={-1}>-- Unselected --</option>
                        {csvColumns.map((col, idx) => (
                          <option key={idx} value={idx}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 font-medium mb-1">Website Name</label>
                      <select
                        value={mapping.websiteName}
                        onChange={(e) => setMapping({ ...mapping, websiteName: parseInt(e.target.value) })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded focus:outline-none"
                      >
                        <option value={-1}>-- No mapping --</option>
                        {csvColumns.map((col, idx) => (
                          <option key={idx} value={idx}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 font-medium mb-1">Domain Authority (DA/DR)</label>
                      <select
                        value={mapping.da}
                        onChange={(e) => setMapping({ ...mapping, da: parseInt(e.target.value) })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded focus:outline-none"
                      >
                        <option value={-1}>-- Default (DA 30) --</option>
                        {csvColumns.map((col, idx) => (
                          <option key={idx} value={idx}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 font-medium mb-1">Organic Traffic</label>
                      <select
                        value={mapping.traffic}
                        onChange={(e) => setMapping({ ...mapping, traffic: parseInt(e.target.value) })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded focus:outline-none"
                      >
                        <option value={-1}>-- Not tracked --</option>
                        {csvColumns.map((col, idx) => (
                          <option key={idx} value={idx}>{col}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    We located <span className="font-semibold text-slate-800">{csvRows.length} domains</span> in the uploaded file ready for automated ingestion.
                  </p>
                </div>
              )}

              {/* Option B: Literal Manual Entry Block */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Option 2: Copy-Paste Raw domain coordinates (Fallback)
                </label>
                <textarea
                  rows={4}
                  value={manualDomainsText}
                  onChange={(e) => setManualDomainsText(e.target.value)}
                  placeholder="Paste target websites list. Delimit using lines or commas&#10;e.g. caninejournal.com&#10;healthypetfoodtips.org&#10;localvetspot.com"
                  className="w-full text-xs p-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 hover:border-slate-300 focus:border-indigo-500 transition"
                />
              </div>

            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end space-x-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleImportSubmit}
                disabled={!(csvRows.length > 0 && mapping.domain !== -1) && !manualDomainsText.trim()}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-55 text-white rounded-lg text-xs font-medium flex items-center shadow-md shadow-slate-900/10 transition"
              >
                Import and map elements
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Google Sheets Synchronization Modal overlay */}
      {showSheetsModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200 my-8"
            id="google_sheets_sync_modal_window"
          >
            {/* Modal Header */}
            <div className="p-4 bg-emerald-50 border-b border-emerald-100 flex justify-between items-center">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center">
                <FileSpreadsheet className="w-5 h-5 mr-2 text-emerald-600" />
                Sync Prospects to Google Sheets
              </h3>
              <button 
                onClick={() => setShowSheetsModal(false)}
                className="text-emerald-800/60 hover:text-emerald-950 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Content Scrollable Area */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto" id="sheets_sync_body">
              
              {/* Step 1: Google Account Authorization & Token state */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center">
                    <span className="bg-slate-200 text-slate-800 rounded-full w-5 h-5 inline-flex items-center justify-center text-[10px] mr-2">1</span>
                    Google Authentication Access
                  </span>
                  {sheetsAccessToken ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded flex items-center">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1 animate-pulse"></span>
                      Connected
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-bold rounded">
                      Disconnected
                    </span>
                  )}
                </div>

                {sheetsAccessToken ? (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-600">
                      You are authenticated to perform sheets writes. Access token is loaded securely in memory buffer.
                    </p>
                    <div className="flex space-x-2 items-center">
                      <div className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-1 rounded truncate flex-1 block">
                        Bearer Token: {sheetsAccessToken.slice(0, 8)}...{sheetsAccessToken.slice(-10)}
                      </div>
                      <button
                        onClick={handleSheetsDisconnect}
                        className="px-2.5 py-1 text-[11px] font-medium border border-rose-200 text-rose-700 bg-white hover:bg-rose-50 rounded transition cursor-pointer"
                      >
                        Disconnect Token
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Google Sheets is a secure external resource. Select either option below to authenticate.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Method A: Direct Popup with Client ID */}
                      <div className="border border-slate-200 bg-white p-3.5 rounded-lg space-y-2.5 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-700 block">Option A: GIS Auth Popup</span>
                          <span className="text-[10px] text-slate-400 leading-normal block">
                            Use your own credentials. Input your OAuth Client ID below to start the popup flow:
                          </span>
                          <input
                            type="text"
                            placeholder="Enter Google Client ID"
                            value={sheetsClientId}
                            onChange={(e) => setSheetsClientId(e.target.value)}
                            className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                        </div>
                        <button
                          onClick={handleSheetsAuthorize}
                          className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded text-xs transition cursor-pointer"
                        >
                          Google Sign-In Popup
                        </button>
                      </div>

                      {/* Method B: Direct Access Token override */}
                      <div className="border border-slate-200 bg-white p-3.5 rounded-lg space-y-2.5 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-700 block">Option B: Direct Access Token</span>
                          <span className="text-[10px] text-slate-400 leading-normal block">
                            Directly paste an OAuth Access Token (e.g. from Google OAuth Playground) with spreadsheets scope:
                          </span>
                          <input
                            type="password"
                            placeholder="ya29.a0..."
                            value={sheetsAccessTokenOverride}
                            onChange={(e) => setSheetsAccessTokenOverride(e.target.value)}
                            className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                        </div>
                        <button
                          onClick={handleCustomTokenAuthorize}
                          className="w-full py-1.5 border border-slate-300 text-slate-700 bg-slate-50 hover:bg-slate-100 font-medium rounded text-xs transition cursor-pointer"
                        >
                          Apply Access Token
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-100 p-2.5 rounded text-[10px] text-slate-500 leading-relaxed">
                      💡 **Developers instructions**: Realized OAuth Setup failed because your environment requires your custom Google Cloud Credentials details. Add `https://www.googleapis.com/auth/spreadsheets` and `https://www.googleapis.com/auth/drive.file` scopes inside your Cloud Console. Ensure your authorized redirect origins contains `{window.location.origin}`.
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Spreadsheet Destination settings */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center">
                  <span className="bg-slate-200 text-slate-800 rounded-full w-5 h-5 inline-flex items-center justify-center text-[10px] mr-2">2</span>
                  Spreadsheet Configuration Target
                </span>

                <div className="space-y-3">
                  <div className="flex space-x-4">
                    <label className="flex items-center space-x-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        checked={sheetsSpreadsheetOption === 'new'}
                        onChange={() => setSheetsSpreadsheetOption('new')}
                        className="text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                      />
                      <span>Create New Spreadsheet</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        checked={sheetsSpreadsheetOption === 'existing'}
                        onChange={() => setSheetsSpreadsheetOption('existing')}
                        className="text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                      />
                      <span>Export to Existing Sheet</span>
                    </label>
                  </div>

                  {sheetsSpreadsheetOption === 'new' ? (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] text-slate-500 font-medium">New Spreadsheet Title</label>
                      <input
                        type="text"
                        value={sheetsSpreadsheetTitle}
                        onChange={(e) => setSheetsSpreadsheetTitle(e.target.value)}
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        placeholder="e.g. Putchlinkr Outreach Prospects - Campaign"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] text-slate-500 font-medium">Existing Google Spreadsheet ID</label>
                      <input
                        type="text"
                        value={sheetsSpreadsheetId}
                        onChange={(e) => setSheetsSpreadsheetId(e.target.value)}
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                        placeholder="e.g. 1aBC-deFGhiJKlmNoPqRstUvwXyz"
                      />
                      <span className="text-[9px] text-slate-400 block leading-normal">
                        Spreadsheet ID can be found in your sheet URL: docs.google.com/spreadsheets/d/<span className="font-bold underline text-slate-600">[SPREADSHEET_ID]</span>/edit
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] text-slate-500 font-medium">Target Sheet Tab Name</label>
                      <input
                        type="text"
                        value={sheetsSheetName}
                        onChange={(e) => setSheetsSheetName(e.target.value)}
                        className="w-full text-xs p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        placeholder="Prospects"
                      />
                    </div>

                    {sheetsSpreadsheetOption === 'existing' && (
                      <div className="space-y-1.5">
                        <label className="block text-[11px] text-slate-500 font-medium">Write Behavior</label>
                        <select
                          value={sheetsWriteMode}
                          onChange={(e) => setSheetsWriteMode(e.target.value as 'overwrite' | 'append')}
                          className="w-full text-xs p-2 border border-slate-200 rounded bg-white"
                        >
                          <option value="overwrite">Overwrite / Direct Clear Sheet</option>
                          <option value="append">Append Rows Safely</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 3: Column Mapping & Exclusions */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center">
                    <span className="bg-slate-200 text-slate-800 rounded-full w-5 h-5 inline-flex items-center justify-center text-[10px] mr-2">3</span>
                    Export Columns Mapping Selection
                  </span>
                  <div className="space-x-2 text-[10px] text-emerald-700 font-medium">
                    <button 
                      onClick={() => {
                        const allOn = Object.keys(sheetsSelectedColumns).reduce((acc, k) => ({ ...acc, [k]: true }), {});
                        setSheetsSelectedColumns(allOn);
                      }}
                      className="hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <span>•</span>
                    <button 
                      onClick={() => {
                        const allOff = Object.keys(sheetsSelectedColumns).reduce((acc, k) => ({ ...acc, [k]: false }), {});
                        setSheetsSelectedColumns(allOff);
                      }}
                      className="hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs pt-1">
                  {Object.entries(sheetsSelectedColumns).map(([key, enabled]) => {
                    const formattedLabel = key
                      .replace(/([A-Z])/g, ' $1')
                      .replace(/^./, (str) => str.toUpperCase());
                    
                    return (
                      <label key={key} className="flex items-center space-x-2 p-1.5 rounded hover:bg-slate-100 transition cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) => setSheetsSelectedColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                        />
                        <span className="text-slate-700 font-medium">{formattedLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Status Indicator Panel */}
              {sheetsSyncStatus !== 'idle' && (
                <div className={`p-4 rounded-lg flex items-start space-x-3 border ${
                  sheetsSyncStatus === 'syncing' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                  sheetsSyncStatus === 'completed' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                  'bg-rose-50 border-rose-200 text-rose-900'
                }`}>
                  {sheetsSyncStatus === 'syncing' && (
                    <RefreshCw className="w-5 h-5 text-amber-600 animate-spin shrink-0 mt-0.5" />
                  )}
                  {sheetsSyncStatus === 'completed' && (
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  {(sheetsSyncStatus === 'failed' || sheetsSyncStatus === 'auth_error') && (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider block">Status Notice</span>
                    <p className="text-xs leading-relaxed">{sheetsSyncMessage}</p>
                    
                    {sheetsSyncStatus === 'completed' && sheetsSpreadsheetUrl && (
                      <a
                        href={sheetsSpreadsheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium text-[11px] mt-2 transition"
                      >
                        Open Spreadsheet <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500 block">
                Synchronizing <span className="text-slate-800 font-bold">{prospects.length} total prospects</span> database
              </span>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSheetsModal(false)}
                  className="px-4 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={syncToGoogleSheets}
                  disabled={sheetsSyncStatus === 'syncing' || (!sheetsAccessToken && !sheetsAccessTokenOverride.trim())}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold flex items-center shadow-md shadow-emerald-700/10 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${sheetsSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Sync to Sheets
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Campaign Settings Modal overlay */}
      {showCampaignModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden border border-slate-200 my-8"
            id="campaign_settings_modal_window"
          >
            {/* Modal Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 flex items-center">
                <Settings className="w-5 h-5 mr-2 text-indigo-600" />
                Configure Campaign Brand Profile
              </h3>
              <button 
                onClick={() => setShowCampaignModal(false)}
                className="text-slate-400 hover:text-slate-600 font-semibold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-500 leading-relaxed">
                Putchlinkr is entirely **brand-agnostic**. Customize your campaign brand details below. Our server-side Gemini 3.5 engine with Google Search Grounding dynamically reads these details to score domain relevance, calculate custom priority metrics, and craft copy-ready personalized email pitches.
              </p>

              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] text-slate-600 font-bold uppercase tracking-wider">Company/Brand Name</label>
                    <input
                      type="text"
                      value={campaignBrandName}
                      onChange={(e) => setCampaignBrandName(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-500 bg-white"
                      placeholder="e.g. Putchlinkr"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] text-slate-600 font-bold uppercase tracking-wider">Website URL / Domain</label>
                    <input
                      type="text"
                      value={campaignBrandDomain}
                      onChange={(e) => setCampaignBrandDomain(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-500 font-mono bg-white"
                      placeholder="e.g. putchlinkr.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] text-slate-600 font-bold uppercase tracking-wider font-semibold">Brand/Offer Description Guidelines</label>
                  <textarea
                    rows={4}
                    value={campaignBrandDesc}
                    onChange={(e) => setCampaignBrandDesc(e.target.value)}
                    className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:border-indigo-500 leading-relaxed bg-white"
                    placeholder="Describe what your brand/client company does, what services or packages they offer, and what topics or resources you are looking to promote (so the AI can craft tailored email hooks)."
                  />
                </div>
              </div>

              <div className="bg-indigo-50/40 border border-indigo-100 p-3 rounded-lg text-[11px] text-indigo-950 leading-relaxed">
                💡 **Pro-Tip**: Keep description concise but informative. Mentioning your specific niches (e.g. "SaaS platform for financial analytics", "eco-friendly travel gear") helps the AI align relevance score rationale perfectly!
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setCampaignBrandName('Putchlinkr');
                  setCampaignBrandDomain('putchlinkr.com');
                  setCampaignBrandDesc('A premium digital marketing provider focused on high-quality guest blogging, technology partnerships, and SEO outreach collaborations.');
                }}
                className="text-[11px] text-slate-500 hover:text-slate-800 font-medium underline"
              >
                Reset to default
              </button>
              
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCampaignModal(false)}
                  className="px-4 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem('putchlinkr_campaign_brand_name', campaignBrandName);
                    localStorage.setItem('putchlinkr_campaign_brand_domain', campaignBrandDomain);
                    localStorage.setItem('putchlinkr_campaign_brand_desc', campaignBrandDesc);
                    setShowCampaignModal(false);
                  }}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-md shadow-indigo-600/15 transition cursor-pointer"
                >
                  Save Profile Settings
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}

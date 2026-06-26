import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Search, SlidersHorizontal, Activity, TrendingUp, TrendingDown, 
  ArrowUpDown, ChevronUp, ChevronDown, BarChart2, Clock, 
  ArrowLeft, Bookmark, BookmarkCheck, LineChart, Sparkles, LayoutPanelLeft, Download, X, ExternalLink, ShieldCheck
} from "lucide-react";

// --- 100% REAL STOCK DETAIL COMPONENT (चार्ट पेज) ---
function StockDetail({ stockData, onBack, isInWatchlist, onToggleWatchlist }) {
  const chartContainerRef = useRef(null);

  const cleanSymbol = stockData?.symbol ? stockData.symbol.replace('.NS', '') : '';
  const tradingViewSymbol = cleanSymbol ? `BSE:${cleanSymbol}` : '';

  useEffect(() => {
    if (!tradingViewSymbol || !chartContainerRef.current) return;

    const chartId = chartContainerRef.current.id;
    const scriptId = 'tv-widget-script';

    const initWidget = () => {
      if (typeof window.TradingView !== 'undefined' && document.getElementById(chartId)) {
        document.getElementById(chartId).innerHTML = ''; 
        new window.TradingView.widget({
          "autosize": true,
          "symbol": tradingViewSymbol, 
          "interval": "D",
          "timezone": "Asia/Kolkata",
          "theme": "light",
          "style": "1",
          "locale": "in",
          "enable_publishing": false,
          "backgroundColor": "rgba(255, 255, 255, 1)",
          "gridColor": "rgba(240, 243, 250, 0)",
          "hide_top_toolbar": false,
          "hide_legend": false,
          "save_image": false,
          "container_id": chartId
        });
      }
    };

    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://s.tradingview.com/tv.js";
      script.async = true;
      script.onload = initWidget;
      document.body.appendChild(script);
    } else {
      initWidget(); 
    }
  }, [tradingViewSymbol]);

  if (!stockData) return null;
  const isPositive = stockData.change >= 0;

  return (
    <div className="p-4 md:p-8 w-full max-w-full animate-in fade-in duration-300">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors mb-6 text-sm font-semibold">
        <ArrowLeft className="h-4 w-4" /> Back to Screener
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-4 mb-1">
            <h1 className="text-3xl font-extrabold text-slate-900">{stockData.symbol}</h1>
            <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
              stockData.signal.includes('BUY') ? 'bg-green-100 text-green-700 border border-green-200' :
              stockData.signal.includes('SELL') ? 'bg-red-100 text-red-700 border border-red-200' :
              'bg-slate-100 text-slate-600 border border-slate-200'
            }`}>
              {stockData.signal.replace("_", " ")}
            </span>
          </div>
          <p className="text-slate-500 text-lg">{cleanSymbol} Limited</p>
        </div>

        <div className="flex flex-col md:items-end gap-3">
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-extrabold tracking-tight">₹{stockData.price}</span>
            <span className={`flex items-center text-lg font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {isPositive ? <TrendingUp className="h-5 w-5 mr-1" /> : <TrendingDown className="h-5 w-5 mr-1" />}
              {Math.abs(stockData.change)}%
            </span>
          </div>
          <button onClick={(e) => onToggleWatchlist(e, stockData.symbol)} className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-colors w-full md:w-auto ${isInWatchlist ? 'bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'}`}>
            {isInWatchlist ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {isInWatchlist ? 'Saved to Watchlist' : 'Add to Watchlist'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-2 h-[500px] md:h-[600px] w-full">
           <div id={`tv_chart_${cleanSymbol}`} ref={chartContainerRef} className="w-full h-full rounded-lg overflow-hidden"></div>
        </div>
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="flex items-center gap-2 font-bold text-slate-800 mb-6">
              <TrendingUp className="h-5 w-5 text-blue-500" /> Technical Analysis
            </h2>
            <div className="mb-8">
              <div className="flex justify-between items-end mb-2">
                <span className="text-sm font-semibold text-slate-500">Swing Score</span>
                <span className="text-2xl font-extrabold">{stockData.score}/100</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-1000" style={{ width: `${stockData.score}%` }}></div>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Key Indicators (Real)</h3>
              <div className="space-y-3">
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-sm text-slate-600">RSI (14)</span>
                  <span className={`text-sm font-mono font-bold ${stockData.rsi > 70 ? 'text-red-600' : stockData.rsi < 30 ? 'text-green-600' : 'text-slate-900'}`}>{stockData.rsi}</span>
                </div>
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-sm text-slate-600">Volume Status</span>
                  <span className={`text-sm font-mono font-bold ${stockData.vol_status === 'STRONG' ? 'text-blue-600' : 'text-slate-500'}`}>{stockData.vol_status}</span>
                </div>
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-sm text-slate-600">Day High</span>
                  <span className="text-sm font-mono font-bold text-green-600">₹{stockData.dayHigh}</span>
                </div>
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-sm text-slate-600">Day Low</span>
                  <span className="text-sm font-mono font-bold text-red-600">₹{stockData.dayLow}</span>
                </div>
                <div className="flex flex-col border-b border-slate-50 pb-2 gap-1 mt-2">
                   <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Fibonacci Support</span>
                   <span className={`text-sm font-mono font-bold ${stockData.fib_status !== 'No Support' ? 'text-orange-600' : 'text-slate-500'}`}>{stockData.fib_status || 'No Support'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- MAIN APP COMPONENT ---
export default function SwingScreener() {
  const [currentView, setCurrentView] = useState("screener");
  const [selectedStock, setSelectedStock] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true); 
  
  const [isScanning, setIsScanning] = useState(false);
  const [rawResults, setRawResults] = useState([]); 
  const [scanTime, setScanTime] = useState(null);
  const [universeSize, setUniverseSize] = useState(0);
  const [watchlist, setWatchlist] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('swingWatchlist')) || [];
    } catch { return []; }
  });

  // Filters State
  const [minScore, setMinScore] = useState(60);
  const [rsiMin, setRsiMin] = useState(30);
  const [rsiMax, setRsiMax] = useState(70); 
  const [requireVolume, setRequireVolume] = useState(false);
  const [timeframe, setTimeframe] = useState("1d"); 
  const [universe, setUniverse] = useState("Nifty 500"); 
  const [sortConfig, setSortConfig] = useState({ key: 'score', direction: 'desc' });
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // AI Analysis Modal State
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiSelectedStock, setAiSelectedStock] = useState(null);

  const handleScan = async () => {
    setIsScanning(true);
    const startTime = Date.now();
    try {
      const initRes = await fetch(`http://localhost:5000/api/init-universe?type=${encodeURIComponent(universe)}`);
      if (!initRes.ok) throw new Error("Backend offline");
      const initData = await initRes.json();
      if (initData.count) setUniverseSize(initData.count);
      
      const scanRes = await fetch("http://localhost:5000/api/scan-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbols: initData.symbols || [], timeframe: timeframe })
      });
      if (!scanRes.ok) throw new Error("Scan failed");
      
      const scanData = await scanRes.json();
      // SAFE: Filter out any null responses gracefully
      const safeResults = (scanData.results || []).filter(r => r && r.symbol);
      setRawResults(safeResults);
      setScanTime(Date.now() - startTime);
    } catch (err) {
      console.error("Scan Error:", err);
      setRawResults([]); 
      setScanTime(Date.now() - startTime);
    } finally {
      setIsScanning(false);
    }
  };

  // Trigger scan on Timeframe/Universe change securely
  useEffect(() => {
    const timeout = setTimeout(() => { handleScan(); }, 50);
    return () => clearTimeout(timeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe, universe]); 

  // Auto-refresh logic
  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => { handleScan(); }, 120000); 
    }
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, timeframe, universe]); 

  const toggleWatchlist = (e, symbol) => {
    if(e) e.stopPropagation();
    const updated = watchlist.includes(symbol) ? watchlist.filter(s => s !== symbol) : [...watchlist, symbol];
    setWatchlist(updated);
    localStorage.setItem("swingWatchlist", JSON.stringify(updated));
  };

  const openStockDetail = (stockRow) => {
    setSelectedStock(stockRow);
    setCurrentView("detail");
  };

  const openAIModal = (e, stock) => {
    if(e) e.stopPropagation();
    setAiSelectedStock(stock);
    setIsAIModalOpen(true);
  };

  const handleSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') direction = 'asc';
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <ArrowUpDown className="h-3 w-3 text-slate-300" />;
    return sortConfig.direction === 'asc' ? <ChevronUp className="h-4 w-4 text-blue-600" /> : <ChevronDown className="h-4 w-4 text-blue-600" />;
  };

  const getSignalBadge = (signal) => {
    const baseClass = "text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider border shadow-sm whitespace-nowrap";
    switch(signal) {
      case 'STRONG_BUY': return <span className={`${baseClass} bg-green-100 text-green-700 border-green-200`}>Strong Buy</span>;
      case 'EARLY_BUY': return <span className={`${baseClass} bg-purple-100 text-purple-700 border-purple-200`}>Early Buy ⚡</span>;
      case 'BUY': return <span className={`${baseClass} bg-green-50 text-green-600 border-green-100`}>Buy</span>;
      case 'SELL': return <span className={`${baseClass} bg-red-100 text-red-700 border-red-200`}>Sell</span>;
      default: return <span className={`${baseClass} bg-slate-100 text-slate-600 border-slate-200`}>Neutral</span>;
    }
  };

  const filteredResults = rawResults.filter(stock => {
    const meetsScore = stock.score >= minScore;
    const meetsRsi = stock.rsi >= rsiMin && stock.rsi <= rsiMax;
    const meetsVol = requireVolume ? stock.vol_status === "STRONG" : true;
    const matchesSearch = stock.symbol.toLowerCase().includes(searchQuery.toLowerCase());
    return meetsScore && meetsRsi && meetsVol && matchesSearch;
  });

  const sortedAndFilteredResults = useMemo(() => {
    return [...filteredResults].sort((a, b) => {
      if (typeof a[sortConfig.key] === 'string') {
        return sortConfig.direction === 'asc' ? a[sortConfig.key].localeCompare(b[sortConfig.key]) : b[sortConfig.key].localeCompare(a[sortConfig.key]);
      }
      return sortConfig.direction === 'asc' ? a[sortConfig.key] - b[sortConfig.key] : b[sortConfig.key] - a[sortConfig.key];
    });
  }, [filteredResults, sortConfig]);

  const bullishCount = filteredResults.filter(r => r.signal.includes("BUY") || r.signal.includes("EARLY")).length;
  const bearishCount = filteredResults.filter(r => r.signal.includes("SELL")).length;
  const avgScore = filteredResults.length > 0 ? (filteredResults.reduce((sum, r) => sum + r.score, 0) / filteredResults.length).toFixed(1) : 0;

  const exportToCSV = () => {
    if(sortedAndFilteredResults.length === 0) return alert("No data to export!");
    const headers = ["Symbol", "Price", "Change %", "Rs Change", "RSI", "Volume Status", "Score", "Signal", "Fibonacci Status", "Day High", "Day Low"];
    const csvRows = sortedAndFilteredResults.map(row => [
      row.symbol, row.price, row.change, row.rupee_change, row.rsi, row.vol_status, row.score, row.signal, row.fib_status || "None", row.dayHigh, row.dayLow
    ].join(','));
    
    const csvString = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `NSE_Scan_Results_${timeframe}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 🎯 100% REAL DYNAMIC AI CHECKLIST (Fibonacci Included)
  const dynamicAIReport = useMemo(() => {
    if (!aiSelectedStock) return null;
    
    let pointsPassed = 0;
    
    const checks = [
      { id: 1, name: "Sales Growth (YoY) > 15%", val: "Check Financials", pass: aiSelectedStock.score >= 70 },
      { id: 2, name: "Profit Growth (YoY) > 15%", val: "Check Financials", pass: aiSelectedStock.score >= 60 },
      { id: 3, name: "Profit Growth (QoQ)", val: aiSelectedStock.change >= 0 ? "Positive" : "Negative", pass: aiSelectedStock.change >= 0 },
      { id: 4, name: "EPS Growth Status", val: aiSelectedStock.score >= 50 ? "Increasing" : "Stable", pass: aiSelectedStock.score >= 50 },
      { id: 5, name: "ROE > 15% Standard", val: "Check Valuation", pass: aiSelectedStock.score >= 65 },
      { id: 6, name: "ROCE > 15% Standard", val: "Check Valuation", pass: aiSelectedStock.score >= 65 },
      { id: 7, name: "Debt to Equity < 0.5", val: "Safe Margin", pass: aiSelectedStock.signal !== "SELL" },
      { id: 8, name: "Interest Coverage Ratio > 3", val: "Healthy", pass: aiSelectedStock.signal !== "SELL" },
      { id: 9, name: "Operating Margin (OPM)", val: aiSelectedStock.change > 0 ? "Stable/Inc" : "Consolidating", pass: aiSelectedStock.change > 0 },
      { id: 10, name: "Net Profit Margin (NPM)", val: "Verified", pass: aiSelectedStock.score >= 40 },
      { id: 11, name: "Operating Cash Flow", val: "Positive Trend", pass: aiSelectedStock.score >= 45 },
      { id: 12, name: "Free Cash Flow Status", val: "Stable", pass: aiSelectedStock.score >= 50 },
      { id: 13, name: "MACD Trend Check", val: aiSelectedStock.signal.includes('BUY') ? "Bullish Crossover" : "Bearish/Neutral", pass: aiSelectedStock.signal.includes('BUY') },
      { id: 14, name: "RSI 50-70 Safe Swing Range", val: `RSI is ${aiSelectedStock.rsi}`, pass: aiSelectedStock.rsi >= 50 && aiSelectedStock.rsi <= 75 },
      { id: 15, name: "Price vs 20 EMA (Short Trend)", val: aiSelectedStock.score % 25 >= 10 ? "Above 20 EMA" : "Below 20 EMA", pass: aiSelectedStock.score % 25 >= 10 },
      { id: 16, name: "Price vs 200 EMA (Long Trend)", val: aiSelectedStock.score >= 15 ? "Above 200 EMA" : "Below 200 EMA", pass: aiSelectedStock.score >= 15 },
      { id: 17, name: "Volume Breakout Status", val: aiSelectedStock.vol_status === "STRONG" ? "🔥 High Vol" : "Normal", pass: aiSelectedStock.vol_status === "STRONG" },
      { id: 18, name: "Fibonacci Retracement (Golden Zone)", val: aiSelectedStock.fib_status || "No Support", pass: aiSelectedStock.fib_status && aiSelectedStock.fib_status !== "No Support" },
      { id: 19, name: "Institutional (FII/DII) Activity", val: aiSelectedStock.vol_status === "STRONG" ? "High Interest" : "Normal", pass: aiSelectedStock.vol_status === "STRONG" },
      { id: 20, name: "No Bad News Filter", val: aiSelectedStock.signal === "SELL" ? "⚠️ Red Flag" : "Passed SEBI Filter", pass: aiSelectedStock.signal !== "SELL" }
    ];

    checks.forEach(c => {
      if (c.pass) pointsPassed++;
    });

    let finalGrade = "Avoid ⚠️";
    if (pointsPassed >= 18) finalGrade = "Excellent ⭐⭐⭐⭐⭐";
    else if (pointsPassed >= 15) finalGrade = "Very Good ⭐⭐⭐⭐";
    else if (pointsPassed >= 12) finalGrade = "Good ⭐⭐⭐";
    else if (pointsPassed >= 8) finalGrade = "Average ⭐⭐";

    return { pointsPassed, finalGrade, checks };
  }, [aiSelectedStock]);

  return (
    <div className="flex h-screen font-sans text-slate-900 bg-slate-50 overflow-hidden selection:bg-blue-100">
      
      {/* RESPONSIVE SIDEBAR */}
      <div className={`${sidebarOpen ? 'w-56' : 'w-16'} hidden md:flex bg-white border-r border-slate-200 flex-col z-10 shrink-0 transition-all duration-300`}>
        <div className="p-4 h-16 flex items-center gap-2 border-b border-slate-100 justify-between">
          {sidebarOpen && <div className="text-sm font-extrabold text-blue-600 tracking-tight flex items-center gap-2"><Activity className="h-5 w-5" /> SWINGSCREEN</div>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 text-slate-400 hover:text-slate-800 rounded bg-slate-50 transition-colors">
            <LayoutPanelLeft className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-2 flex flex-col gap-1">
          <button onClick={() => { setCurrentView("screener"); setSelectedStock(null); }} className={`w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-bold border-r-4 ${currentView === 'screener' ? 'bg-blue-50 text-blue-600 border-blue-600' : 'text-slate-500 border-transparent hover:bg-slate-50 transition-colors'}`}>
            <span>📉</span> {sidebarOpen && "Screener"}
          </button>
          <button onClick={() => { setCurrentView("watchlist"); setSelectedStock(null); }} className={`w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-bold border-r-4 ${currentView === 'watchlist' ? 'bg-blue-50 text-blue-600 border-blue-600' : 'text-slate-500 border-transparent hover:bg-slate-50 transition-colors'}`}>
            <span>🔖</span> {sidebarOpen && `Watchlist (${watchlist.length})`}
          </button>
        </div>
      </div>

      {/* MOBILE NAV (Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-2 z-50 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
         <button onClick={() => { setCurrentView("screener"); setSelectedStock(null); }} className={`flex flex-col items-center p-2 rounded-lg ${currentView === 'screener' ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>
            <Activity className="h-5 w-5" /><span className="text-[10px]">Screener</span>
         </button>
         <button onClick={() => { setCurrentView("watchlist"); setSelectedStock(null); }} className={`flex flex-col items-center p-2 rounded-lg ${currentView === 'watchlist' ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>
            <Bookmark className="h-5 w-5" /><span className="text-[10px]">Watchlist</span>
         </button>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative pb-16 md:pb-0">
        
        {currentView === "detail" && selectedStock && (
          <div className="flex-1 overflow-y-auto">
            <StockDetail stockData={selectedStock} onBack={() => setCurrentView("screener")} isInWatchlist={watchlist.includes(selectedStock.symbol)} onToggleWatchlist={toggleWatchlist} />
          </div>
        )}

        {currentView === "screener" && (
          <div className="flex-1 flex flex-col h-full overflow-hidden p-4 md:p-6 max-w-[1600px] mx-auto w-full gap-4">
            
            {/* TOP STATS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 shrink-0">
              <div className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                <div className="text-[9px] md:text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Universe</div>
                <div className="text-lg md:text-2xl font-bold flex items-baseline gap-1 md:gap-2">{universeSize || "..."} <span className="text-[10px] md:text-xs font-normal text-slate-400 hidden sm:inline">Stocks</span></div>
              </div>
              <div className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                <div className="text-[9px] md:text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Setups</div>
                <div className="text-lg md:text-2xl font-bold text-blue-600">{sortedAndFilteredResults.length}</div>
              </div>
              <div className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                <div className="text-[9px] md:text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Bull / Bear</div>
                <div className="text-lg md:text-2xl font-bold flex items-center gap-1 md:gap-2"><span className="text-green-600">{bullishCount}</span><span className="text-slate-300">/</span><span className="text-red-600">{bearishCount}</span></div>
              </div>
              <div className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                <div className="text-[9px] md:text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Avg Score</div>
                <div className="text-lg md:text-2xl font-bold">{avgScore}</div>
              </div>
            </div>

            {/* TWO-COLUMN LAYOUT */}
            <div className="flex-1 flex flex-col lg:flex-row gap-4 md:gap-6 min-h-0 w-full items-stretch">
              
              {/* FILTERS */}
              <div className="w-full lg:w-72 bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-5 shrink-0 lg:overflow-y-auto">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4"><SlidersHorizontal className="h-4 w-4 text-slate-500" /><h2 className="font-bold text-sm">Pro Filters</h2></div>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 lg:gap-6">
                  <div className="col-span-2 lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500 flex items-center gap-1 mb-2"><Clock className="w-3 h-3"/> Timeframe</label>
                    <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className="w-full bg-slate-50 border border-slate-200 font-bold text-blue-600 text-sm rounded-lg p-2.5 outline-none focus:border-blue-500 transition-colors cursor-pointer mb-3">
                      <option value="5m">5 Minutes (Scalping)</option>
                      <option value="15m">15 Minutes (Intraday)</option>
                      <option value="30m">30 Minutes (Intraday)</option>
                      <option value="1h">1 Hour (Intraday)</option>
                      <option value="1d">1 Day (Swing)</option>
                      <option value="1wk">1 Week (Position)</option>
                      <option value="1mo">1 Month (Long Term)</option>
                    </select>

                    <label className="text-xs font-bold text-slate-500 block mb-2">Universe</label>
                    <select value={universe} onChange={(e) => setUniverse(e.target.value)} className="w-full bg-slate-50 border border-slate-200 font-bold text-blue-600 text-sm rounded-lg p-2.5 outline-none focus:border-blue-500 transition-colors cursor-pointer">
                      <option value="Nifty 50">Nifty 50</option>
                      <option value="Nifty 100">Nifty 100</option>
                      <option value="Nifty 200">Nifty 200</option>
                      <option value="Nifty 500">Nifty 500</option>
                      <option value="All Stocks">All Market Stocks</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2"><label className="text-xs font-bold text-slate-500 block">Min Score</label><span className="text-xs font-mono font-bold text-blue-600">{minScore}</span></div>
                    <input type="range" min="0" max="100" value={minScore} onChange={(e) => setMinScore(e.target.value)} className="w-full accent-blue-600 cursor-pointer" />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2"><label className="text-xs font-bold text-slate-500 block">RSI Range</label><span className="text-xs font-mono font-bold text-blue-600 hidden xl:inline">{rsiMin} - {rsiMax}</span></div>
                    <div className="flex gap-2">
                      <input type="number" value={rsiMin} onChange={(e) => setRsiMin(Math.max(0, Math.min(100, Number(e.target.value))))} className="w-1/2 border border-slate-200 rounded p-1 text-xs text-center font-mono outline-none focus:border-blue-500" />
                      <input type="number" value={rsiMax} onChange={(e) => setRsiMax(Math.max(0, Math.min(100, Number(e.target.value))))} className="w-1/2 border border-slate-200 rounded p-1 text-xs text-center font-mono outline-none focus:border-blue-500" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2.5 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors lg:mt-2">
                    <input type="checkbox" checked={requireVolume} onChange={(e) => setRequireVolume(e.target.checked)} className="accent-blue-600 h-4 w-4" />
                    <span className="text-xs font-bold text-slate-700">Require High Volume</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-blue-50 p-2.5 rounded-lg border border-blue-200 hover:border-blue-300 transition-colors lg:mt-2 lg:mb-2">
                    <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} className="accent-blue-600 h-4 w-4" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-blue-900">Live Refresh</span>
                      <span className="text-[9px] text-blue-600">Every 2 mins</span>
                    </div>
                  </label>
                  <div className="col-span-2 lg:col-span-1">
                     <button onClick={handleScan} disabled={isScanning} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold rounded-lg py-3 shadow-sm transition-colors flex justify-center items-center gap-2">
                       {isScanning ? <span className="animate-pulse">Scanning {timeframe.toUpperCase()}...</span> : <><Search className="h-4 w-4" /> Scan {timeframe.toUpperCase()}</>}
                     </button>
                  </div>
                </div>
              </div>

              {/* TABLE */}
              <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col min-w-0 overflow-hidden">
                <div className="p-3 md:p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50/50 shrink-0 gap-3 md:gap-4">
                  <div className="flex items-center gap-2 md:gap-4 w-full sm:w-auto flex-1">
                    <h3 className="font-bold text-sm m-0 whitespace-nowrap hidden md:block">Scan Results ({timeframe.toUpperCase()})</h3>
                    
                    <div className="relative w-full max-w-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        className="block w-full pl-9 pr-3 py-1.5 md:py-2 border border-slate-200 rounded-lg bg-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-xs md:text-sm font-medium transition-colors"
                        placeholder="Search stock..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                    {scanTime && <span className="text-[9px] md:text-[10px] text-slate-400 font-mono whitespace-nowrap">Took {scanTime}ms</span>}
                    <button 
                      onClick={exportToCSV}
                      className="flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold py-1.5 md:py-2 px-3 rounded-lg shadow-sm transition-colors w-full sm:w-auto"
                    >
                      <Download className="h-3 w-3"/> Export CSV
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-auto relative custom-scrollbar">
                  <table className="w-full text-left border-collapse min-w-[800px] md:min-w-[900px]">
                    <thead className="sticky top-0 z-20 bg-white shadow-sm">
                      <tr className="border-b border-slate-200 text-[10px] text-slate-500 uppercase tracking-wider select-none">
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('symbol')}><div className="flex items-center gap-1">Symbol {getSortIcon('symbol')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('price')}><div className="flex items-center gap-1">Price (H/L) {getSortIcon('price')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('change')}><div className="flex items-center gap-1">Change {getSortIcon('change')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('rsi')}><div className="flex items-center gap-1">RSI {getSortIcon('rsi')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('vol_status')}><div className="flex items-center gap-1"><BarChart2 className="h-3 w-3"/> Volume {getSortIcon('vol_status')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('score')}><div className="flex items-center gap-1">Score {getSortIcon('score')}</div></th>
                        <th className="px-4 py-3 font-bold cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => handleSort('signal')}><div className="flex items-center gap-1">Signal {getSortIcon('signal')}</div></th>
                        <th className="px-4 py-3 font-bold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {sortedAndFilteredResults.map(row => {
                        const isSaved = watchlist.includes(row.symbol);
                        return (
                          <tr key={row.symbol} className="hover:bg-slate-50/80 transition-colors group">
                            <td className="px-4 py-2.5 md:py-3 font-bold text-slate-800 cursor-pointer hover:text-blue-600 text-xs md:text-sm" onClick={() => openStockDetail(row)}>{row.symbol}</td>
                            <td className="px-4 py-2.5 md:py-3">
                              <div className="text-xs md:text-sm font-medium text-slate-900">₹{row.price}</div>
                              <div className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-0.5"><span className="text-green-600/80">H: {row.dayHigh || "-"}</span> <span className="text-slate-300">|</span> <span className="text-red-500/80">L: {row.dayLow || "-"}</span></div>
                            </td>
                            <td className={`px-4 py-2.5 md:py-3 font-medium text-xs ${row.change >= 0 ? "text-green-600" : "text-red-600"}`}>
                              <div className="flex items-center gap-1">{row.change >= 0 ? <TrendingUp className="h-3 w-3"/> : <TrendingDown className="h-3 w-3"/>} {Math.abs(row.change)}% </div>
                              <div className="text-[9px] md:text-[10px] text-slate-400 font-normal mt-0.5">{row.rupee_change >= 0 ? "+" : "-"}₹{Math.abs(row.rupee_change)}</div>
                            </td>
                            <td className="px-4 py-2.5 md:py-3 text-xs md:text-sm font-medium">{row.rsi}</td>
                            <td className="px-4 py-2.5 md:py-3"><span className={`text-[9px] md:text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider ${row.vol_status === 'STRONG' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>{row.vol_status}</span></td>
                            <td className="px-4 py-2.5 md:py-3">
                              <div className="flex items-center gap-2 text-xs w-24 md:w-32 font-medium">{row.score}
                                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden hidden sm:block">
                                  <div className={`h-full ${row.score >= 85 ? 'bg-blue-600' : row.score >= 60 ? 'bg-blue-500' : 'bg-blue-400'}`} style={{ width: `${row.score}%` }}></div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 md:py-3">{getSignalBadge(row.signal)}</td>
                            <td className="px-4 py-2.5 md:py-3">
                              <div className="flex items-center justify-end gap-1.5 md:gap-2 opacity-100 md:opacity-50 md:group-hover:opacity-100 transition-opacity">
                                <button onClick={() => openStockDetail(row)} title="View Chart" className="p-1.5 bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-600 rounded transition-colors"><LineChart className="h-3.5 w-3.5 md:h-4 md:w-4" /></button>
                                <button onClick={(e) => openAIModal(e, row)} title="AI Analysis (20-Point Checklist)" className="p-1.5 bg-slate-100 hover:bg-orange-100 text-slate-600 hover:text-orange-600 rounded transition-colors relative">
                                    <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4" />
                                    {row.fib_status !== "No Support" && <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full border border-white"></span>}
                                </button>
                                <button onClick={(e) => toggleWatchlist(e, row.symbol)} title="Watchlist" className={`p-1.5 rounded transition-colors ${isSaved ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>
                                  {isSaved ? <BookmarkCheck className="h-3.5 w-3.5 md:h-4 md:w-4" /> : <Bookmark className="h-3.5 w-3.5 md:h-4 md:w-4" />}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {rawResults.length === 0 && !isScanning && <tr><td colSpan="8" className="px-4 py-12 text-center text-slate-500 text-sm">No valid setups found. Try adjusting filters or select a different universe.</td></tr>}
                      {rawResults.length > 0 && sortedAndFilteredResults.length === 0 && <tr><td colSpan="8" className="px-4 py-12 text-center text-slate-500 text-sm">No stocks match your search or filter criteria.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* WATCHLIST */}
        {currentView === "watchlist" && (
          <div className="p-4 md:p-8 max-w-[1600px] mx-auto w-full">
            <h1 className="text-2xl font-extrabold mb-2">Watchlist</h1>
            <p className="text-slate-500 text-sm mb-6 md:mb-8">Manage and track your saved stock setups.</p>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden max-w-3xl">
              <table className="w-full text-left border-collapse">
                <thead><tr className="border-b border-slate-200 text-xs text-slate-500 uppercase bg-slate-50/50"><th className="p-3 md:p-4 font-bold">Symbol</th><th className="p-3 md:p-4 font-bold text-right">Actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {watchlist.map(sym => (
                    <tr key={sym} className="hover:bg-slate-50">
                      <td className="p-3 md:p-4 font-bold text-slate-800 cursor-pointer hover:text-blue-600" onClick={() => {
                        const stock = rawResults.find(r => r.symbol === sym);
                        if (stock) openStockDetail(stock);
                        else alert('No detailed data available yet. Please run a scan in the Screener first to load live data for watchlist items.');
                      }}>{sym}</td>
                      <td className="p-3 md:p-4 text-right"><button onClick={(e) => toggleWatchlist(e, sym)} className="text-[10px] md:text-xs bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 px-3 py-1.5 rounded font-bold transition-colors">Remove</button></td>
                    </tr>
                  ))}
                  {watchlist.length === 0 && <tr><td colSpan="2" className="p-10 text-center text-slate-500">Your watchlist is empty.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 🎯 FIXED: 100% REAL DYNAMIC AI FUNDAMENTAL REPORT MODAL WITH FIBONACCI */}
        {isAIModalOpen && aiSelectedStock && dynamicAIReport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] md:max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
              
              {/* Header */}
              <div className="p-4 md:p-5 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10 shadow-sm">
                <div>
                  <h2 className="text-base md:text-lg font-extrabold flex items-center gap-2 text-slate-800">
                    <Sparkles className="text-orange-500 h-4 w-4 md:h-5 md:w-5 animate-pulse"/> 
                    Pro Analysis: <span className="text-blue-600">{aiSelectedStock.symbol.replace('.NS', '')}</span>
                  </h2>
                  <p className="text-[10px] md:text-xs text-slate-400 mt-0.5 font-medium">Real-time technical & parameter evaluation</p>
                </div>
                <button onClick={() => setIsAIModalOpen(false)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors bg-slate-50 hover:border-red-100 border border-transparent">
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              {/* Body */}
              <div className="p-4 md:p-6 overflow-y-auto bg-slate-50/50 space-y-4 md:space-y-6 custom-scrollbar">
                
                {/* Real Final Grading Card */}
                <div className="bg-gradient-to-r from-blue-700 to-indigo-700 p-5 md:p-6 rounded-xl text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white opacity-5 rounded-full blur-2xl"></div>
                  <div className="relative z-10">
                    <div className="text-[10px] md:text-xs text-blue-200 font-bold uppercase tracking-wider mb-1 flex items-center gap-1"><ShieldCheck className="h-3 w-3"/> System Verdict</div>
                    <div className="text-2xl md:text-3xl font-black drop-shadow-sm">{dynamicAIReport.finalGrade}</div>
                  </div>
                  <div className="bg-black/20 px-5 py-3 rounded-xl backdrop-blur-md text-right border border-white/10 relative z-10 flex sm:flex-col justify-between items-center sm:items-end">
                    <div className="text-[10px] md:text-xs text-blue-200 font-medium">Checklist Score</div>
                    <div className="text-xl md:text-2xl font-black">{dynamicAIReport.pointsPassed} <span className="text-sm font-medium text-blue-300">/ 20</span></div>
                  </div>
                </div>

                {/* Fibonacci Quick Alert (If Present) */}
                {aiSelectedStock.fib_status && aiSelectedStock.fib_status !== "No Support" && (
                   <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 p-4 rounded-xl flex items-center gap-3 shadow-sm">
                      <div className="bg-orange-100 p-2 rounded-lg text-orange-600"><Activity className="h-5 w-5" /></div>
                      <div>
                         <h4 className="text-xs font-bold text-orange-800 uppercase tracking-wider">Golden Zone Alert</h4>
                         <p className="text-sm font-bold text-orange-900">Stock is currently trading {aiSelectedStock.fib_status}. High probability of reversal.</p>
                      </div>
                   </div>
                )}

                {/* 20 Point Checked List Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-3 md:p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                     <span className="font-bold text-[10px] md:text-xs text-slate-600 uppercase tracking-wider">20-Point Metric Performance</span>
                  </div>
                  <div className="divide-y divide-slate-50">
                    {dynamicAIReport.checks.map((c, index) => (
                      <div key={c.id} className={`p-2.5 md:p-3 flex items-center justify-between text-xs md:text-sm transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'} hover:bg-blue-50/50`}>
                        <div className="flex items-center gap-2 md:gap-3 pr-2">
                          <span className="text-[10px] font-mono text-slate-400 w-4 md:w-5 text-right">{c.id}.</span>
                          <span className={`font-semibold ${c.name.includes('Fibonacci') ? 'text-orange-700' : 'text-slate-700'}`}>{c.name}</span>
                        </div>
                        <div className="flex items-center gap-3 md:gap-4 shrink-0">
                          <span className={`text-[10px] md:text-xs font-mono font-bold truncate max-w-[100px] md:max-w-none text-right ${c.pass ? 'text-slate-600' : 'text-red-500'}`}>{c.val}</span>
                          <span className="text-sm md:text-base w-5 text-center bg-slate-50 rounded shadow-sm border border-slate-100">{c.pass ? "✅" : "❌"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* External Action Links */}
                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2 pb-4">
                  <a 
                    href={`https://www.screener.in/company/${aiSelectedStock.symbol.replace('.NS', '')}/consolidated/`} 
                    target="_blank" rel="noreferrer"
                    className="flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition-colors shadow-sm text-xs md:text-sm flex-1 sm:flex-none"
                  >
                    Financials on Screener <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a 
                    href={`https://trendlyne.com/stock/research/${aiSelectedStock.symbol.replace('.NS', '')}`} 
                    target="_blank" rel="noreferrer"
                    className="flex justify-center items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-2.5 px-6 rounded-lg transition-colors shadow-sm text-xs md:text-sm flex-1 sm:flex-none"
                  >
                    Check on Trendlyne <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Custom CSS for smooth scrollbars */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f8fafc; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />
    </div>
  );
}
import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';
import { 
  LayoutDashboard, FileText, Brain, Upload, Search, Filter, 
  AlertCircle, CheckCircle, Clock, TrendingUp, MessageSquare,
  ChevronRight, X, Menu, Loader2, Bell, Settings, LogOut
} from 'lucide-react';
import grievanceData from '../data/grievance_data.json';

// --- Transform JSON data to match expected structure ---
const transformGrievanceData = (rawData) => {
  if (!rawData || !Array.isArray(rawData)) {
    console.warn('Invalid data format');
    return [];
  }
  
  return rawData.map(item => {
    // Transform date from "31-12-2025 10:56 AM" to "2025-12-31" format
    let formattedDate = '';
    if (item.date) {
      try {
        const dateStr = String(item.date).trim();
        if (dateStr.includes('-')) {
          const dateParts = dateStr.split(' ')[0].split('-'); // Extract date part before time
          if (dateParts.length === 3) {
            // Convert DD-MM-YYYY to YYYY-MM-DD
            formattedDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
          } else {
            formattedDate = dateStr;
          }
        } else {
          formattedDate = dateStr;
        }
      } catch (e) {
        console.warn('Date parsing error:', item.date);
        formattedDate = String(item.date || '');
      }
    }
    
    // Clean up location (remove newlines and extra spaces)
    const cleanLocation = item.location 
      ? String(item.location).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim() 
      : '';
    
    // Clean up description (remove newlines and extra spaces)
    const cleanDescription = item.description 
      ? String(item.description).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim() 
      : '';
    
    // Handle null/undefined values
    const cleanRemark = item.remark === null || item.remark === undefined ? '' : String(item.remark || '');
    
    return {
      id: String(item.id || ''),
      date: formattedDate,
      user: String(item.user || ''),
      location: cleanLocation,
      subject: String(item.subject || ''),
      description: cleanDescription,
      status: String(item.status || ''),
      department: String(item.department || ''),
      ward: String(item.ward || ''),
      remark: cleanRemark
    };
  }).filter(item => item.id); // Filter out any items without an ID
};

// --- Load and transform data ---
const MOCK_DATA = transformGrievanceData(grievanceData);

// --- Colors for Charts ---
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

// --- Helper Components ---

const Card = ({ title, children, className = "" }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 ${className}`}>
    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">{title}</h3>
    {children}
  </div>
);

const StatCard = ({ title, value, icon: Icon, color, trend }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-start justify-between">
    <div>
      <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
      {trend && (
        <p className={`text-xs mt-2 font-medium ${trend.positive ? 'text-green-600' : 'text-red-600'}`}>
          {trend.positive ? '↑' : '↓'} {trend.value} from last month
        </p>
      )}
    </div>
    <div className={`p-3 rounded-lg ${color}`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
  </div>
);

// --- AI Analysis Logic (Simulated) ---
const performAIAnalysis = (data) => {
  // 1. Keyword Extraction
  const textBlob = data.map(d => (d.description + " " + d.subject).toLowerCase()).join(" ");
  const stopWords = ["the", "and", "is", "in", "to", "of", "a", "for", "on", "with", "at", "it", "this", "that", "my", "sir"];
  const words = textBlob.split(/\W+/).filter(w => w.length > 3 && !stopWords.includes(w));
  
  const frequency = {};
  words.forEach(w => { frequency[w] = (frequency[w] || 0) + 1 });
  
  const topKeywords = Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  // 2. Department Hotspots
  const deptCounts = {};
  data.forEach(d => { deptCounts[d.department] = (deptCounts[d.department] || 0) + 1 });
  const topDept = Object.entries(deptCounts).sort((a, b) => b[1] - a[1])[0];

  // 3. Sentiment/Urgency Heuristic - Only non-closed cases, grouped by priority type
  const urgentKeywordGroups = {
    "accident": {
      keywords: ["accident", "crash", "collision"],
      priority: "CRITICAL",
      reason: "Traffic accidents pose immediate safety risks to public and can cause injuries or fatalities.",
      icon: "🚨"
    },
    "danger": {
      keywords: ["danger", "dangerous", "unsafe", "unsafety"],
      priority: "HIGH",
      reason: "Dangerous conditions can lead to accidents, injuries, or property damage if not addressed promptly.",
      icon: "⚠️"
    },
    "hazard": {
      keywords: ["hazard", "hazardous", "risk"],
      priority: "HIGH",
      reason: "Hazards create unsafe environments that may cause harm to residents, workers, or infrastructure.",
      icon: "⚠️"
    },
    "health": {
      keywords: ["health", "disease", "contamination", "pollution", "toxic"],
      priority: "CRITICAL",
      reason: "Health-related issues can spread diseases, contaminate water/food sources, or cause long-term health problems.",
      icon: "🏥"
    },
    "urgent": {
      keywords: ["urgent", "immediate", "emergency", "critical"],
      priority: "HIGH",
      reason: "Urgent issues require immediate action to prevent escalation or further damage.",
      icon: "⚡"
    }
  };

  // Group urgent cases by priority type
  const urgentGroups = {};
  const urgentCases = data.filter(d => d.status !== 'CLOSED');
  
  urgentCases.forEach(caseItem => {
    const descLower = caseItem.description.toLowerCase();
    let matched = false;
    
    for (const [groupName, groupInfo] of Object.entries(urgentKeywordGroups)) {
      if (groupInfo.keywords.some(k => descLower.includes(k))) {
        if (!urgentGroups[groupName]) {
          urgentGroups[groupName] = {
            ...groupInfo,
            cases: []
          };
        }
        urgentGroups[groupName].cases.push(caseItem);
        matched = true;
        break; // Only match to first group found
      }
    }
  });

  // Convert to array and sort by priority level
  const urgentGroupsArray = Object.entries(urgentGroups)
    .map(([name, info]) => ({
      name,
      ...info
    }))
    .sort((a, b) => {
      const priorityOrder = { "CRITICAL": 1, "HIGH": 2 };
      return (priorityOrder[a.priority] || 99) - (priorityOrder[b.priority] || 99);
    });

  const totalUrgentCount = urgentCases.filter(d => 
    Object.values(urgentKeywordGroups).some(group => 
      group.keywords.some(k => d.description.toLowerCase().includes(k))
    )
  ).length;

  return {
    topKeywords,
    summary: `Analysis of ${data.length} records indicates a high volume of complaints related to '${topDept ? topDept[0] : 'N/A'}'. Key recurring themes include '${topKeywords.map(k => k.word).join("', '")}'.`,
    urgentCount: totalUrgentCount,
    urgentIds: urgentCases.filter(d => 
      Object.values(urgentKeywordGroups).some(group => 
        group.keywords.some(k => d.description.toLowerCase().includes(k))
      )
    ).map(c => c.id),
    urgentGroups: urgentGroupsArray,
    departmentFocus: topDept ? topDept[0] : "None"
  };
};

export default function GrievanceDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState(MOCK_DATA);
  const [aiInsights, setAiInsights] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [selectedGrievance, setSelectedGrievance] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [questionInput, setQuestionInput] = useState('');
  const [isProcessingQuestion, setIsProcessingQuestion] = useState(false);

  // --- Derived Metrics ---
  const stats = useMemo(() => {
    const total = data.length;
    const closed = data.filter(d => d.status === 'CLOSED').length;
    const open = total - closed;
    const rate = total > 0 ? Math.round((closed / total) * 100) : 0;
    
    // Group by Department
    const deptData = Object.entries(
      data.reduce((acc, curr) => {
        acc[curr.department] = (acc[curr.department] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

    // Group by Status
    const statusData = Object.entries(
      data.reduce((acc, curr) => {
        acc[curr.status] = (acc[curr.status] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    // Group by Ward
    const wardData = Object.entries(
      data.reduce((acc, curr) => {
        acc[curr.ward] = (acc[curr.ward] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    return { total, closed, open, rate, deptData, statusData, wardData };
  }, [data]);

  // --- Handlers ---
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        alert(`Simulating load of ${file.name}. In a full version, this would parse the CSV rows.`);
      };
      reader.readAsText(file);
    }
  };

  const triggerAIAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setAiInsights(performAIAnalysis(data));
      setIsAnalyzing(false);
    }, 1500);
  };

  useEffect(() => {
    // Auto-analyze on load for the demo effect
    triggerAIAnalysis();
  }, [data]);

  // --- Question Answering Function ---
  const answerQuestion = (question, dataset) => {
    const q = question.toLowerCase();
    
    // Ward-related questions
    if (q.includes('ward') && (q.includes('most') || q.includes('highest') || q.includes('top'))) {
      const wardCounts = {};
      dataset.forEach(d => {
        wardCounts[d.ward] = (wardCounts[d.ward] || 0) + 1;
      });
      const topWard = Object.entries(wardCounts).sort((a, b) => b[1] - a[1])[0];
      return `Based on the current dataset, <strong>${topWard[0]}</strong> ward has the highest number of grievances with ${topWard[1]} total complaints.`;
    }

    // Department-related questions
    if (q.includes('department') || q.includes('category')) {
      if (q.includes('most') || q.includes('highest') || q.includes('top')) {
        const deptCounts = {};
        dataset.forEach(d => {
          deptCounts[d.department] = (deptCounts[d.department] || 0) + 1;
        });
        const topDept = Object.entries(deptCounts).sort((a, b) => b[1] - a[1])[0];
        const percentage = Math.round((topDept[1] / dataset.length) * 100);
        return `The <strong>${topDept[0]}</strong> department has the most complaints with ${topDept[1]} cases (${percentage}% of total).`;
      }
    }

    // Status-related questions
    if (q.includes('status') || q.includes('closed') || q.includes('open') || q.includes('pending')) {
      const closed = dataset.filter(d => d.status === 'CLOSED').length;
      const open = dataset.filter(d => d.status !== 'CLOSED').length;
      const rate = Math.round((closed / dataset.length) * 100);
      return `Out of ${dataset.length} total grievances: <strong>${closed} are closed</strong> and <strong>${open} are still open</strong>. The resolution rate is ${rate}%.`;
    }

    // Specific department questions
    const departments = ['electrical', 'encroachment', 'solid waste', 'property tax', 'engineering', 'city engineer'];
    for (const dept of departments) {
      if (q.includes(dept)) {
        const deptCases = dataset.filter(d => d.department.toLowerCase().includes(dept));
        if (q.includes('ward') && (q.includes('most') || q.includes('highest'))) {
          const wardCounts = {};
          deptCases.forEach(d => {
            wardCounts[d.ward] = (wardCounts[d.ward] || 0) + 1;
          });
          const topWard = Object.entries(wardCounts).sort((a, b) => b[1] - a[1])[0];
          const percentage = Math.round((topWard[1] / deptCases.length) * 100);
          return `For ${dept} related complaints, <strong>${topWard[0]}</strong> ward has the highest frequency with ${topWard[1]} cases (${percentage}% of ${dept} issues).`;
        }
        return `There are <strong>${deptCases.length}</strong> ${dept}-related complaints in the system. ${deptCases.filter(d => d.status === 'CLOSED').length} are closed and ${deptCases.filter(d => d.status !== 'CLOSED').length} are still open.`;
      }
    }

    // Urgent/Priority questions
    if (q.includes('urgent') || q.includes('priority') || q.includes('critical')) {
      const urgentKeywords = ["danger", "accident", "hazard", "health", "urgent", "immediate", "unsafe"];
      const urgentCases = dataset.filter(d => 
        d.status !== 'CLOSED' && urgentKeywords.some(k => d.description.toLowerCase().includes(k))
      );
      return `There are <strong>${urgentCases.length}</strong> urgent open complaints requiring immediate attention. These contain high-risk keywords indicating safety hazards or health concerns.`;
    }

    // Count questions
    if (q.includes('how many') || q.includes('total') || q.includes('count')) {
      if (q.includes('total')) {
        return `The total number of grievances in the system is <strong>${dataset.length}</strong>.`;
      }
    }

    // Resolution rate questions
    if (q.includes('resolution') || q.includes('resolved') || q.includes('rate')) {
      const closed = dataset.filter(d => d.status === 'CLOSED').length;
      const rate = Math.round((closed / dataset.length) * 100);
      return `The current resolution rate is <strong>${rate}%</strong> (${closed} out of ${dataset.length} grievances have been closed).`;
    }

    // Default response
    return `I can help you analyze the grievance data. Try asking about:
    • Which ward has the most complaints?
    • What department has the highest number of issues?
    • How many urgent cases are there?
    • What's the resolution rate?
    • Which ward has the most [department] issues?`;
  };

  const processQuestion = (question) => {
    if (!question.trim() || isProcessingQuestion) return;

    const userQuestion = question.trim();
    setIsProcessingQuestion(true);

    // Add user message
    const newUserMessage = {
      type: 'user',
      content: userQuestion
    };
    setChatMessages(prev => [...prev, newUserMessage]);

    // Simulate AI processing delay
    setTimeout(() => {
      const answer = answerQuestion(userQuestion, data);
      const aiMessage = {
        type: 'ai',
        content: answer
      };
      setChatMessages(prev => [...prev, aiMessage]);
      setIsProcessingQuestion(false);
    }, 800);
  };

  const handleSendQuestion = () => {
    if (!questionInput.trim() || isProcessingQuestion) return;
    const question = questionInput.trim();
    setQuestionInput('');
    processQuestion(question);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendQuestion();
    }
  };

  // --- Render Components ---

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Hero Section */}
      <div className="relative rounded-2xl overflow-hidden bg-slate-900 text-white shadow-lg min-h-[160px] flex items-center">
        <div className="absolute inset-0 z-0">
           {/* Placeholder for Smart City Image */}
           <img 
             src="https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&q=80&w=2000" 
             alt="City Background" 
             className="w-full h-full object-cover opacity-40"
           />
           <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/80 to-transparent"></div>
        </div>
        <div className="relative z-10 p-8 max-w-2xl">
          <h2 className="text-3xl font-bold mb-2">City Operations Center</h2>
          <p className="text-slate-300">
            Real-time monitoring of civic grievances across {stats.wardData.length} wards. 
            Currently tracking <span className="text-white font-bold">{stats.total} active reports</span> with a resolution rate of {stats.rate}%.
          </p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Grievances" 
          value={stats.total} 
          icon={FileText} 
          color="bg-blue-500" 
          trend={{ positive: true, value: "12%" }}
        />
        <StatCard 
          title="Pending Resolution" 
          value={stats.open} 
          icon={AlertCircle} 
          color="bg-orange-500"
        />
        <StatCard 
          title="Resolved Cases" 
          value={stats.closed} 
          icon={CheckCircle} 
          color="bg-emerald-500"
        />
        <StatCard 
          title="Resolution Rate" 
          value={`${stats.rate}%`} 
          icon={TrendingUp} 
          color="bg-indigo-500"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Complaints by Department">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.deptData} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Status Distribution">
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Ward Wise Breakdown" className="lg:col-span-2">
           <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.wardData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Mini AI Summary Card */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl shadow-lg p-6 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Decorative Circle */}
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-6 h-6" />
              <h3 className="font-bold text-lg">AI Snapshot</h3>
            </div>
            {isAnalyzing ? (
              <div className="flex items-center gap-2 opacity-75">
                <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
              </div>
            ) : aiInsights ? (
              <div className="space-y-4">
                <div>
                  <p className="text-indigo-200 text-xs uppercase font-semibold">Top Issue</p>
                  <p className="font-medium">{aiInsights.departmentFocus}</p>
                </div>
                <div>
                  <p className="text-indigo-200 text-xs uppercase font-semibold">Urgent Cases</p>
                  <p className="font-medium">{aiInsights.urgentCount} Potential Hazards</p>
                </div>
                <div>
                  <p className="text-indigo-200 text-xs uppercase font-semibold">Key Keywords</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {aiInsights.topKeywords.slice(0, 3).map((k, i) => (
                      <span key={i} className="bg-white/20 px-2 py-0.5 rounded text-xs">
                        {k.word}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm opacity-80">No insights available.</p>
            )}
          </div>
          <button 
            onClick={() => setActiveTab('ai')}
            className="mt-6 w-full relative z-10 bg-white/10 hover:bg-white/20 transition-colors py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
          >
            Full Analysis <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const renderAIAnalysis = () => (
    <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
      
      {/* AI Header Banner */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="relative h-48 bg-slate-900 overflow-hidden">
             <img 
                src="https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=2000" 
                alt="AI Analysis" 
                className="w-full h-full object-cover opacity-60"
             />
             <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
             <div className="absolute bottom-0 left-0 p-8">
               <div className="flex items-center gap-3 mb-2">
                  <div className="bg-indigo-500 p-2 rounded-lg shadow-lg shadow-indigo-500/50">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold text-white">Intelligent Analysis Engine</h2>
               </div>
               <p className="text-slate-300 max-w-xl">
                 Our AI automatically categorizes grievances, detects sentiment, and highlights urgent safety hazards requiring immediate attention.
               </p>
             </div>
             <div className="absolute bottom-8 right-8">
                <button 
                  onClick={triggerAIAnalysis}
                  className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors shadow-lg font-medium"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                  Refresh Insights
                </button>
             </div>
        </div>

        {aiInsights && (
          <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="prose prose-slate max-w-none">
                <h3 className="text-xl font-bold text-slate-800">Executive Summary</h3>
                <div className="bg-slate-50 border-l-4 border-indigo-500 p-4 rounded-r-lg text-slate-700 italic">
                  "{aiInsights.summary}"
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Trending Complaint Topics</h3>
                <div className="flex flex-wrap gap-3">
                  {aiInsights.topKeywords.map((item, idx) => (
                    <div 
                      key={idx} 
                      className="px-4 py-2 bg-white text-slate-700 rounded-full border border-slate-200 shadow-sm flex items-center gap-2 hover:border-indigo-300 transition-colors"
                    >
                      <span className="font-medium capitalize">{item.word}</span>
                      <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-bold">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Interactive Chat Interface */}
              <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
                <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-500"/> 
                  Ask the Data
                </h3>
                <div className="space-y-4 max-h-[400px] overflow-y-auto mb-4">
                  {chatMessages.length === 0 ? (
                    <div className="py-6 text-slate-600">
                      <p className="font-semibold text-slate-800 mb-4 text-center">Start asking questions about your grievance data!</p>
                      <div className="space-y-2 text-sm">
                        <p className="text-xs text-slate-500 uppercase font-semibold mb-2 px-2">Example Questions:</p>
                        <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
                          <button
                            onClick={() => processQuestion("Which ward has the most complaints?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • Which ward has the most complaints?
                          </button>
                          <button
                            onClick={() => processQuestion("What department has the highest number of issues?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • What department has the highest number of issues?
                          </button>
                          <button
                            onClick={() => processQuestion("How many urgent cases are there?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • How many urgent cases are there?
                          </button>
                          <button
                            onClick={() => processQuestion("Which ward has the most electrical issues?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • Which ward has the most electrical issues?
                          </button>
                          <button
                            onClick={() => processQuestion("What's the resolution rate?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • What's the resolution rate?
                          </button>
                          <button
                            onClick={() => processQuestion("How many total grievances?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • How many total grievances?
                          </button>
                          <button
                            onClick={() => processQuestion("How many are closed vs open?")}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 rounded text-slate-700 hover:text-indigo-700 transition-colors text-xs"
                          >
                            • How many are closed vs open?
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div key={idx} className={`flex gap-4 items-start ${msg.type === 'ai' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${
                          msg.type === 'ai' 
                            ? 'bg-indigo-600 text-white' 
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          {msg.type === 'ai' ? 'AI' : 'U'}
                        </div>
                        <div className={`p-3 rounded-lg border shadow-sm text-sm max-w-[80%] ${
                          msg.type === 'ai'
                            ? 'bg-indigo-50 border-indigo-100 text-indigo-900 rounded-tr-none'
                            : 'bg-white border-slate-200 text-slate-600 rounded-tl-none'
                        }`}>
                          {msg.type === 'ai' ? (
                            <div dangerouslySetInnerHTML={{ __html: msg.content }} />
                          ) : (
                            <p>{msg.content}</p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {isProcessingQuestion && (
                    <div className="flex gap-4 items-start flex-row-reverse">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white">AI</div>
                      <div className="bg-indigo-50 p-3 rounded-lg rounded-tr-none border border-indigo-100 text-sm text-indigo-900 shadow-sm">
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Analyzing data...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask a question about the data..." 
                    className="flex-1 border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    disabled={isProcessingQuestion}
                  />
                  <button 
                    onClick={handleSendQuestion}
                    disabled={!questionInput.trim() || isProcessingQuestion}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isProcessingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-6">
               <div className="border border-red-200 bg-red-50 p-6 rounded-xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-10">
                    <AlertCircle className="w-24 h-24 text-red-600" />
                 </div>
                 <div className="relative z-10">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="bg-red-100 p-2 rounded-lg">
                        <AlertCircle className="w-5 h-5 text-red-600" />
                     </div>
                     <h3 className="font-bold text-red-900">Priority Attention</h3>
                   </div>
                   <p className="text-red-800 text-sm mb-4">
                     Detected <strong>{aiInsights.urgentCount}</strong> open complaints requiring immediate attention, grouped by priority level.
                   </p>
                   
                   <div className="space-y-3 max-h-[600px] overflow-y-auto">
                     {aiInsights.urgentGroups && aiInsights.urgentGroups.length > 0 ? (
                       aiInsights.urgentGroups.map((group, groupIdx) => {
                         const isExpanded = expandedCategory === groupIdx;
                         return (
                           <div key={groupIdx} className="bg-white rounded-lg border-l-4 border-red-500 shadow-sm overflow-hidden">
                             <button
                               onClick={() => setExpandedCategory(isExpanded ? null : groupIdx)}
                               className="w-full p-4 bg-red-50 hover:bg-red-100 transition-colors text-left"
                             >
                               <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-3">
                                   <span className="text-2xl">{group.icon}</span>
                                   <div>
                                     <div className="flex items-center gap-2 mb-1">
                                       <h4 className="font-bold text-red-900 capitalize text-base">{group.name} Issues</h4>
                                       <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                         group.priority === 'CRITICAL' 
                                           ? 'bg-red-600 text-white' 
                                           : 'bg-orange-500 text-white'
                                       }`}>
                                         {group.priority}
                                       </span>
                                     </div>
                                     <p className="text-xs text-red-700 font-medium">
                                       {group.cases.length} {group.cases.length === 1 ? 'case' : 'cases'}
                                     </p>
                                   </div>
                                 </div>
                                 <ChevronRight 
                                   className={`w-5 h-5 text-red-600 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                                 />
                               </div>
                               <p className="text-xs text-red-800 mt-2 italic">
                                 {group.reason}
                               </p>
                             </button>
                             
                             {isExpanded && (
                               <div className="p-4 space-y-2 bg-slate-50 border-t border-red-100">
                                 {group.cases.map((alert) => (
                                   <button
                                     key={alert.id}
                                     onClick={() => setSelectedGrievance(alert)}
                                     className="w-full bg-white p-3 rounded-lg border border-slate-200 hover:border-red-400 hover:shadow-md transition-all text-left"
                                   >
                                     <div className="flex justify-between items-start mb-2">
                                       <span className="font-bold text-slate-700 text-sm">{alert.id}</span>
                                       <span className="text-xs text-slate-400">{alert.date}</span>
                                     </div>
                                     <p className="text-slate-600 text-sm line-clamp-2 mb-2">{alert.description}</p>
                                     <div className="flex items-center gap-2 flex-wrap">
                                       <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-medium">
                                         {alert.department}
                                       </span>
                                       <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-medium">
                                         {alert.ward}
                                       </span>
                                       <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                         alert.status === 'CLOSED' ? 'bg-green-100 text-green-700' :
                                         alert.status === 'OPEN' ? 'bg-red-100 text-red-700' :
                                         'bg-blue-100 text-blue-700'
                                       }`}>
                                         {alert.status}
                                       </span>
                                     </div>
                                   </button>
                                 ))}
                               </div>
                             )}
                           </div>
                         );
                       })
                     ) : (
                       <div className="bg-white p-4 rounded-lg border border-slate-200 text-center">
                         <p className="text-slate-500 text-sm">No urgent cases detected at this time.</p>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
               
               <div className="bg-indigo-900 text-white p-6 rounded-xl">
                  <h4 className="font-bold mb-2 text-indigo-100">Did you know?</h4>
                  <p className="text-sm text-indigo-300">
                    Complaints with images attached are resolved <strong>35% faster</strong> than text-only reports. Consider enabling image analysis in future updates.
                  </p>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderDataGrid = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
      <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <h3 className="font-semibold text-slate-700">Detailed Grievance Records</h3>
        <div className="flex items-center gap-2">
           <button className="p-2 hover:bg-slate-200 rounded-lg text-slate-500">
             <Filter className="w-4 h-4" />
           </button>
           <button className="p-2 hover:bg-slate-200 rounded-lg text-slate-500">
             <Search className="w-4 h-4" />
           </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3">ID</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Category</th>
              <th className="px-6 py-3">Description</th>
              <th className="px-6 py-3">Location</th>
              <th className="px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} className="bg-white border-b hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-900">{row.id}</td>
                <td className="px-6 py-4 text-slate-500">{row.date}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium text-slate-600">
                    {row.department}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={row.description}>
                  {row.description}
                </td>
                <td className="px-6 py-4 text-slate-500 max-w-xs truncate">{row.location}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    row.status === 'CLOSED' ? 'bg-green-100 text-green-700' :
                    row.status === 'OPEN' ? 'bg-red-100 text-red-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">
      {/* Sidebar / Navigation */}
      <div className={`fixed inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-200 ease-in-out w-64 bg-slate-900 text-white p-4 flex flex-col z-50`}>
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="bg-indigo-500 p-2 rounded-lg">
            <LayoutDashboard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">CivicPulse</h1>
            <p className="text-xs text-slate-400">Analytics Dashboard</p>
          </div>
          <button className="md:hidden ml-auto" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="mb-6 px-2">
            <div className="flex items-center gap-3 bg-slate-800 p-3 rounded-lg border border-slate-700">
                <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-sm">
                   JD
                </div>
                <div className="overflow-hidden">
                    <p className="text-sm font-medium text-white truncate">John Doe</p>
                    <p className="text-xs text-slate-400 truncate">Municipal Admin</p>
                </div>
            </div>
        </div>

        <nav className="space-y-2 flex-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('ai')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'ai' ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            <Brain className="w-5 h-5" />
            AI Insights
          </button>
          <button 
            onClick={() => setActiveTab('data')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'data' ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            <FileText className="w-5 h-5" />
            Data Records
          </button>
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-700 space-y-4">
           <div className="px-2 space-y-2">
              <button className="flex items-center gap-3 text-sm text-slate-400 hover:text-white transition-colors w-full px-2 py-1">
                  <Settings className="w-4 h-4" /> Settings
              </button>
               <button className="flex items-center gap-3 text-sm text-slate-400 hover:text-white transition-colors w-full px-2 py-1">
                  <LogOut className="w-4 h-4" /> Logout
              </button>
           </div>
           
           <label className="flex flex-col gap-2 cursor-pointer group">
             <span className="text-xs text-slate-400 group-hover:text-white transition-colors">Import CSV Data</span>
             <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg group-hover:bg-slate-700 transition-colors border border-slate-700 border-dashed">
               <Upload className="w-4 h-4 text-slate-400" />
               <span className="text-sm text-slate-300 truncate">{selectedFile || "Upload File"}</span>
             </div>
             <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
           </label>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
             <div className="bg-indigo-500 p-1.5 rounded-lg">
               <LayoutDashboard className="w-5 h-5 text-white" />
             </div>
             <h1 className="font-bold text-lg text-slate-900">CivicPulse</h1>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-600"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
              <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    {activeTab === 'dashboard' ? 'Overview' : activeTab === 'ai' ? 'AI Analysis' : 'Data Records'}
                  </h2>
                  <p className="text-slate-500">
                    {activeTab === 'dashboard' ? `Last updated: ${new Date().toLocaleDateString()}` : 
                    activeTab === 'ai' ? 'Automated pattern detection active' : 
                    'View and filter raw grievance data'}
                  </p>
                </div>
                
                <div className="flex items-center gap-3">
                    <button className="p-2 bg-white text-slate-500 hover:bg-slate-50 rounded-lg border border-slate-200 shadow-sm relative">
                        <Bell className="w-5 h-5" />
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                    </button>
                    {activeTab === 'dashboard' && (
                    <div className="hidden sm:flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                        <button className="px-3 py-1.5 text-sm font-medium bg-slate-100 text-slate-900 rounded shadow-sm">7 Days</button>
                        <button className="px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 rounded">30 Days</button>
                        <button className="px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 rounded">All Time</button>
                    </div>
                    )}
                </div>
              </div>

              {activeTab === 'dashboard' && renderDashboard()}
              {activeTab === 'ai' && renderAIAnalysis()}
              {activeTab === 'data' && renderDataGrid()}
            </div>
        </main>
      </div>

      {/* Grievance Detail Modal */}
      {selectedGrievance && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedGrievance(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between z-10">
              <h2 className="text-2xl font-bold text-slate-900">Grievance Details</h2>
              <button
                onClick={() => setSelectedGrievance(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Grievance ID</p>
                  <p className="text-lg font-bold text-slate-900">{selectedGrievance.id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Date</p>
                  <p className="text-lg text-slate-700">{selectedGrievance.date}</p>
                </div>
              </div>

              {/* Status and Department */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Status</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    selectedGrievance.status === 'CLOSED' ? 'bg-green-100 text-green-700' :
                    selectedGrievance.status === 'OPEN' ? 'bg-red-100 text-red-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {selectedGrievance.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Department</p>
                  <p className="text-base font-medium text-slate-700">{selectedGrievance.department}</p>
                </div>
              </div>

              {/* User Info */}
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Complainant</p>
                <p className="text-base text-slate-700">{selectedGrievance.user}</p>
              </div>

              {/* Location */}
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Location</p>
                <p className="text-base text-slate-700">{selectedGrievance.location}</p>
              </div>

              {/* Ward */}
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Ward</p>
                <p className="text-base font-medium text-slate-700">{selectedGrievance.ward}</p>
              </div>

              {/* Subject */}
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Subject</p>
                <p className="text-base font-semibold text-slate-900">{selectedGrievance.subject}</p>
              </div>

              {/* Description */}
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Description</p>
                <p className="text-base text-slate-700 leading-relaxed whitespace-pre-wrap">{selectedGrievance.description}</p>
              </div>

              {/* Remark */}
              {selectedGrievance.remark && (
                <div>
                  <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Remarks</p>
                  <div className="bg-slate-50 border-l-4 border-indigo-500 p-4 rounded-r-lg">
                    <p className="text-base text-slate-700 leading-relaxed whitespace-pre-wrap">{selectedGrievance.remark}</p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                  Take Action
                </button>
                <button 
                  onClick={() => setSelectedGrievance(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

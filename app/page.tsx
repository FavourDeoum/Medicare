"use client"

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Send, Search, Copy, Check, Loader2, Globe, AlertCircle, FileText, MessageSquare, Microscope, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

// Type definitions
type Language = 'en' | 'fr';
type Tab = 'welcome' | 'chat' | 'analyze' | 'research';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface Analysis {
  summary: string;
  key_findings: string[];
  recommendations: string[];
  next_steps: string[];
  disclaimer: string;
}

interface ResearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

const API_BASE = 'https://medical-ai-assistant-yoje.onrender.com';

// Translation object
const translations = {
  en: {
    appName: 'MediCare AI',
    welcome: 'Welcome',
    chat: 'Chat',
    analyze: 'Analyze',
    research: 'Research',
    disclaimer: '⚠️ For informational purposes only. Always consult healthcare professionals.',
    hero: {
      title: 'Your AI Medical Assistant',
      subtitle: 'Get instant medical information, analyze reports, and research health topics',
      getStarted: 'Get Started',
      feature1: '💬 Chat with AI',
      feature1Desc: 'Ask medical questions anytime',
      feature2: '📋 Analyze Reports',
      feature2Desc: 'Upload and analyze medical documents',
      feature3: '🔬 Research',
      feature3Desc: 'Access trusted medical sources'
    },
    chatPlaceholder: 'Type your medical question...',
    suggestedQuestions: ['Symptoms of malaria?', 'What causes headaches?', 'Diabetes management tips'],
    uploadPrompt: 'Drop image here or click to upload',
    cameraCapture: 'Capture with Camera',
    extractedText: 'Extracted Text',
    analyzing: 'Analyzing...',
    summary: 'Summary',
    keyFindings: 'Key Findings',
    recommendations: 'Recommendations',
    nextSteps: 'Next Steps',
    searchPlaceholder: 'Search medical topics...',
    researchTopics: ['Diabetes guidelines', 'Hypertension treatment', 'Malaria prevention'],
    aiSummary: 'AI Summary',
    sources: 'Sources',
    copied: 'Copied!',
    copyToClipboard: 'Copy to clipboard',
    noResults: 'No results found',
    error: 'An error occurred. Please try again.'
  },
  fr: {
    appName: 'MediCare IA',
    welcome: 'Accueil',
    chat: 'Discussion',
    analyze: 'Analyser',
    research: 'Recherche',
    disclaimer: '⚠️ À titre informatif uniquement. Consultez toujours des professionnels de santé.',
    hero: {
      title: 'Votre Assistant Médical IA',
      subtitle: 'Obtenez des informations médicales instantanées, analysez des rapports et recherchez des sujets de santé',
      getStarted: 'Commencer',
      feature1: '💬 Discuter avec IA',
      feature1Desc: 'Posez des questions médicales à tout moment',
      feature2: '📋 Analyser Rapports',
      feature2Desc: 'Téléchargez et analysez des documents médicaux',
      feature3: '🔬 Recherche',
      feature3Desc: 'Accédez à des sources médicales fiables'
    },
    chatPlaceholder: 'Tapez votre question médicale...',
    suggestedQuestions: ['Symptômes du paludisme?', 'Causes des maux de tête?', 'Conseils gestion diabète'],
    uploadPrompt: 'Déposez l\'image ici ou cliquez pour télécharger',
    cameraCapture: 'Capturer avec Caméra',
    extractedText: 'Texte Extrait',
    analyzing: 'Analyse en cours...',
    summary: 'Résumé',
    keyFindings: 'Constatations Clés',
    recommendations: 'Recommandations',
    nextSteps: 'Prochaines Étapes',
    searchPlaceholder: 'Rechercher des sujets médicaux...',
    researchTopics: ['Lignes directrices diabète', 'Traitement hypertension', 'Prévention paludisme'],
    aiSummary: 'Résumé IA',
    sources: 'Sources',
    copied: 'Copié!',
    copyToClipboard: 'Copier dans le presse-papiers',
    noResults: 'Aucun résultat trouvé',
    error: 'Une erreur s\'est produite. Veuillez réessayer.'
  }
};

export default function MedicalAIApp() {
  const [activeTab, setActiveTab] = useState<Tab>('welcome');
  const [language, setLanguage] = useState<Language>('en');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [researchQuery, setResearchQuery] = useState('');
  const [researchResults, setResearchResults] = useState<ResearchResult[]>([]);
  const [researchSummary, setResearchSummary] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['summary']));
  const [toast, setToast] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const t = translations[language];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  };

  const copyToClipboard = async (text: string, index?: number) => {
    try {
      await navigator.clipboard.writeText(text);
      if (index !== undefined) setCopiedIndex(index);
      showToast(t.copied);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      showToast(t.error);
    }
  };

  const handleChat = async (message: string) => {
    if (!message.trim()) return;
    
    const userMessage: Message = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, language })
      });

      if (!res.ok) {
        const text = await res.text().catch(() => 'Unable to read response body');
        console.error('Chat API error', { status: res.status, statusText: res.statusText, body: text });
        showToast(`${t.error} (${res.status} ${res.statusText})`);
        return;
      }

      const data = await res.json();

      const aiMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.error('Chat request failed', err);
      showToast(`${t.error} (network)`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    setIsLoading(true);
    setExtractedText('');
    setAnalysis(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('language', language);
      formData.append('extract_text_only', 'false');

      const res = await fetch(`${API_BASE}/api/analyze-image`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const text = await res.text().catch(() => 'Unable to read response body');
        console.error('Analyze-image API error', { status: res.status, statusText: res.statusText, body: text });
        showToast(`${t.error} (${res.status} ${res.statusText})`);
        return;
      }

      const data = await res.json();
      setExtractedText(data.extracted_text);
      setAnalysis(data.analysis);
    } catch (err) {
      console.error('Analyze-image request failed', err);
      showToast(`${t.error} (network)`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageUpload(file);
  };

  const handleResearch = async (query: string) => {
    if (!query.trim()) return;
    
    setIsLoading(true);
    setResearchResults([]);
    setResearchSummary('');

    try {
      const res = await fetch(`${API_BASE}/api/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, max_results: 5, language })
      });

      if (!res.ok) {
        const text = await res.text().catch(() => 'Unable to read response body');
        console.error('Research API error', { status: res.status, statusText: res.statusText, body: text });
        showToast(`${t.error} (${res.status} ${res.statusText})`);
        return;
      }

      const data = await res.json();
      setResearchResults(data.results);
      setResearchSummary(data.summary);
    } catch (err) {
      console.error('Research request failed', err);
      showToast(`${t.error} (network)`);
    } finally {
      setIsLoading(false);
    }
  };

  const getSourceBadge = (url: string) => {
    if (url.includes('pubmed')) return { text: 'PubMed', color: 'bg-blue-600' };
    if (url.includes('who.int')) return { text: 'WHO', color: 'bg-green-600' };
    if (url.includes('cdc.gov')) return { text: 'CDC', color: 'bg-purple-600' };
    if (url.includes('nih.gov')) return { text: 'NIH', color: 'bg-indigo-600' };
    if (url.includes('mayoclinic')) return { text: 'Mayo Clinic', color: 'bg-teal-600' };
    return { text: 'Source', color: 'bg-gray-600' };
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 bg-blue-800 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-full p-2">
                <Microscope className="w-8 h-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold">{t.appName}</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="bg-white shadow">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {(['welcome', 'chat', 'analyze', 'research'] as Tab[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-4 font-medium whitespace-nowrap transition-colors relative ${
                  activeTab === tab
                    ? 'text-blue-600'
                    : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  {tab === 'welcome' && <BookOpen className="w-4 h-4" />}
                  {tab === 'chat' && <MessageSquare className="w-4 h-4" />}
                  {tab === 'analyze' && <FileText className="w-4 h-4" />}
                  {tab === 'research' && <Search className="w-4 h-4" />}
                  {t[tab]}
                </div>
                {activeTab === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t" />
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Disclaimer */}
        <div className="mb-6 bg-orange-50 border-l-4 border-orange-500 p-4 rounded">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-orange-800">{t.disclaimer}</p>
          </div>
        </div>

        {/* Welcome Tab */}
        {activeTab === 'welcome' && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-8 md:p-12 text-white">
              <h2 className="text-4xl font-bold mb-4">{t.hero.title}</h2>
              <p className="text-xl mb-8 text-blue-100">{t.hero.subtitle}</p>
              <button
                onClick={() => setActiveTab('chat')}
                className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-3 rounded-lg font-medium transition-colors"
              >
                {t.hero.getStarted}
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: '💬', title: t.hero.feature1, desc: t.hero.feature1Desc },
                { icon: '📋', title: t.hero.feature2, desc: t.hero.feature2Desc },
                { icon: '🔬', title: t.hero.feature3, desc: t.hero.feature3Desc }
              ].map((feature, i) => (
                <div key={i} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="text-4xl mb-4">{feature.icon}</div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">{feature.title}</h3>
                  <p className="text-gray-600">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === 'chat' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col" style={{ height: '600px' }}>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 mt-12">
                    <MessageSquare className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg">{t.chatPlaceholder}</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-orange-500 text-white'
                        : 'bg-blue-600 text-white'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-blue-600 text-white rounded-2xl px-4 py-3">
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t p-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {t.suggestedQuestions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => handleChat(q)}
                      className="px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-sm hover:bg-blue-100 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={e => setInputMessage(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleChat(inputMessage)}
                    placeholder={t.chatPlaceholder}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    onClick={() => handleChat(inputMessage)}
                    disabled={!inputMessage.trim() || isLoading}
                    className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analyze Tab */}
        {activeTab === 'analyze' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {!extractedText && !isLoading && (
              <div className="bg-white rounded-xl p-8 shadow-sm">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-blue-600 hover:bg-blue-50 transition-colors"
                >
                  <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-lg text-gray-700 mb-2">{t.uploadPrompt}</p>
                  <p className="text-sm text-gray-500">PNG, JPG, GIF, BMP (max 10MB)</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                
                <div className="mt-4 text-center">
                  <div className="relative inline-block">
                    <button
                      onClick={() => cameraInputRef.current?.click()}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2 mx-auto"
                    >
                      <Camera className="w-5 h-5" />
                      {t.cameraCapture}
                    </button>
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {isLoading && (
              <div className="bg-white rounded-xl p-12 shadow-sm text-center">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-spin" />
                <p className="text-lg text-gray-700">{t.analyzing}</p>
              </div>
            )}

            {extractedText && (
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-gray-900">{t.extractedText}</h3>
                  <button
                    onClick={() => copyToClipboard(extractedText)}
                    className="text-blue-600 hover:text-blue-700 flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    {t.copyToClipboard}
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                  <p className="whitespace-pre-wrap text-gray-700">{extractedText}</p>
                </div>
              </div>
            )}

            {analysis && (
              <div className="space-y-4">
                {(['summary', 'key_findings', 'recommendations', 'next_steps'] as const).map(section => (
                  <div key={section} className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <button
                      onClick={() => toggleSection(section)}
                      className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                      <h3 className="text-lg font-semibold text-gray-900">{t[section === 'key_findings' ? 'keyFindings' : section === 'next_steps' ? 'nextSteps' : section]}</h3>
                      {expandedSections.has(section) ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </button>
                    {expandedSections.has(section) && (
                      <div className="px-6 pb-6">
                        {section === 'summary' ? (
                          <p className="text-gray-700">{analysis[section]}</p>
                        ) : (
                          <ul className="space-y-2">
                            {analysis[section].map((item, i) => (
                              <li key={i} className="flex items-start gap-3">
                                <span className="text-blue-600 mt-1">•</span>
                                <span className="text-gray-700">{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Research Tab */}
        {activeTab === 'research' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={researchQuery}
                  onChange={e => setResearchQuery(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleResearch(researchQuery)}
                  placeholder={t.searchPlaceholder}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  onClick={() => handleResearch(researchQuery)}
                  disabled={!researchQuery.trim() || isLoading}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {t.researchTopics.map((topic, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setResearchQuery(topic);
                      handleResearch(topic);
                    }}
                    className="px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-sm hover:bg-blue-100 transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            {isLoading && (
              <div className="bg-white rounded-xl p-12 shadow-sm text-center">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-spin" />
                <p className="text-lg text-gray-700">Searching medical databases...</p>
              </div>
            )}

            {researchSummary && (
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 shadow-sm border-2 border-blue-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-blue-600 text-white rounded-lg p-2">
                    <Microscope className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">{t.aiSummary}</h3>
                </div>
                <p className="text-gray-800 leading-relaxed">{researchSummary}</p>
              </div>
            )}

            {researchResults.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-gray-900">{t.sources}</h3>
                {researchResults.map((result, i) => {
                  const badge = getSourceBadge(result.url);
                  return (
                    <div key={i} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`${badge.color} text-white text-xs px-3 py-1 rounded-full font-medium`}>
                              {badge.text}
                            </span>
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <div className="w-16 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${result.score * 100}%` }}
                                />
                              </div>
                              <span>{Math.round(result.score * 100)}%</span>
                            </div>
                          </div>
                          <h4 className="text-lg font-semibold text-gray-900 mb-2">{result.title}</h4>
                          <p className="text-gray-600 mb-3">{result.content}</p>
                          <a
                            href={result.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            Read full article →
                          </a>
                        </div>
                        <button
                          onClick={() => copyToClipboard(result.url, i)}
                          className="ml-4 text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          {copiedIndex === i ? (
                            <Check className="w-5 h-5 text-green-600" />
                          ) : (
                            <Copy className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Language Toggle Button */}
      <button
        onClick={() => setLanguage(lang => lang === 'en' ? 'fr' : 'en')}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg transition-colors flex items-center gap-2 z-40"
      >
        <Globe className="w-5 h-5" />
        <span className="text-lg">{language === 'en' ? '🇬🇧' : '🇫🇷'}</span>
      </button>
    </div>
  );
}
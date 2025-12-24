
import React, { useState, useEffect } from 'react';
import { ViewType, Script, Persona, TopicSuggestion, Scene, ScriptSnapshot, ScriptStyle, ScriptDuration, GeneratedVideo } from './types';
import { researchTrendingTopics, generateVideoScript, generateMoreScenes } from './services/geminiService';
import { GoogleGenAI } from "@google/genai";

// --- Boutique UI Components ---

const ElegantButton = ({ children, onClick, variant = 'primary', className = '', disabled = false }: any) => {
  const base = "px-8 py-4 rounded-full font-bold transition-all active:scale-95 disabled:opacity-40 flex items-center justify-center text-sm tracking-[0.1em]";
  const variants: any = {
    primary: "gold-gradient text-white shadow-xl shadow-amber-900/10 hover:brightness-110",
    outline: "border border-[#C5A070] text-[#8D6E63] hover:bg-[#F7F2EE]",
    dark: "bg-[#2D2926] text-[#FDFCFB] hover:bg-black",
    soft: "bg-[#F7F2EE] text-[#8D6E63] hover:bg-[#E8D5CC]"
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const LoadingOverlay = ({ message }: { message: string }) => (
  <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FDFCFB]/90 soft-blur animate-in fade-in duration-500">
    <div className="relative mb-8">
      <div className="w-16 h-16 border-2 border-[#E8D5CC] rounded-full animate-ping absolute inset-0"></div>
      <div className="w-16 h-16 border-t-2 border-[#C5A070] rounded-full animate-spin"></div>
    </div>
    <p className="text-[#2D2926] text-2xl font-elegant font-black tracking-widest">{message}</p>
    <p className="text-[#C5A070] text-[10px] mt-4 uppercase tracking-[0.4em] font-bold">Loom & Atelier / Crafting Magic</p>
  </div>
);

const SegmentedPicker = <T extends string>({ 
  options, 
  value, 
  onChange, 
  label 
}: { 
  options: T[], 
  value: T, 
  onChange: (val: T) => void,
  label: string
}) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.2em] ml-2">{label}</label>
    <div className="flex bg-[#F7F2EE] p-1.5 rounded-full w-full">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`flex-1 py-2 rounded-full text-[11px] font-black transition-all ${value === opt ? 'bg-white shadow-sm text-[#2D2926]' : 'text-[#A38E84] hover:text-[#2D2926]'}`}
        >
          {opt}
        </button>
      ))}
    </div>
  </div>
);

export default function App() {
  const [view, setView] = useState<ViewType>('dashboard');
  const [persona, setPersona] = useState<Persona>({
    name: '小雅',
    ageRange: '35-42',
    keyTraits: ['手工床垫', '马尾毛床垫', '大牌同款床垫', '佛山床垫工厂', '真诚实干', '床垫专家'],
    brandValues: ['百年手工缝制', '高品质马尾毛填充', '经久不衰的支撑感'],
    targetAudience: '追求健康睡眠、尊崇传统手工技艺的高净值家庭'
  });
  
  const [scripts, setScripts] = useState<Script[]>([]);
  const [suggestions, setSuggestions] = useState<TopicSuggestion[]>([]);
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [expandingScenes, setExpandingScenes] = useState(false);
  const [selectedScript, setSelectedScript] = useState<Script | null>(null);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [showVersions, setShowVersions] = useState(false);
  const [sceneConcept, setSceneConcept] = useState('');
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  // Video Generation States
  const [videoPrompt, setVideoPrompt] = useState('');
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('9:16');
  const [videoResolution, setVideoResolution] = useState<'720p' | '1080p'>('1080p');

  const [selectedStyle, setSelectedStyle] = useState<ScriptStyle>('博主口播');
  const [selectedDuration, setSelectedDuration] = useState<ScriptDuration>('60s');

  const STYLES: ScriptStyle[] = ['博主口播', '深度测评', '产品种草', '探店访谈', '生产揭秘'];
  const DURATIONS: ScriptDuration[] = ['30s', '45s', '60s', '90s', '120s'];

  useEffect(() => {
    const savedScripts = localStorage.getItem('mattress_scripts_v6');
    if (savedScripts) setScripts(JSON.parse(savedScripts));
    
    const savedVideos = localStorage.getItem('mattress_videos_v1');
    if (savedVideos) setGeneratedVideos(JSON.parse(savedVideos));
  }, []);

  useEffect(() => {
    localStorage.setItem('mattress_scripts_v6', JSON.stringify(scripts));
  }, [scripts]);

  useEffect(() => {
    localStorage.setItem('mattress_videos_v1', JSON.stringify(generatedVideos));
  }, [generatedVideos]);

  useEffect(() => {
    if (selectedScript) {
      setEditingScript(JSON.parse(JSON.stringify(selectedScript)));
      setShowVersions(false);
    } else {
      setEditingScript(null);
    }
  }, [selectedScript]);

  const handleResearch = async () => {
    setLoading(true);
    setLoadingMessage('正在捕捉全网灵感...');
    try {
      const data = await researchTrendingTopics(JSON.stringify(persona));
      setSuggestions(data);
    } catch (err) { alert('捕捉失败'); } finally { setLoading(false); }
  };

  const createScript = async (topic: string, platform: 'Douyin' | 'Xiaohongshu') => {
    setLoading(true);
    setLoadingMessage(platform === 'Douyin' ? '正在撰写短视频脚本...' : '正在策划爆款笔记...');
    try {
      const scriptData = await generateVideoScript(topic, platform, JSON.stringify(persona), selectedStyle, selectedDuration);
      const newScript: Script = {
        id: Math.random().toString(36).substr(2, 9),
        topic, platform, style: selectedStyle, duration: selectedDuration,
        hook: scriptData.hook, content: scriptData.content, scenes: scriptData.scenes,
        status: 'draft', createdAt: Date.now(),
        versions: [{ timestamp: Date.now(), hook: scriptData.hook, scenes: scriptData.scenes }]
      };
      setScripts([newScript, ...scripts]);
      setView('dashboard');
    } catch (err) { alert('创作失败'); } finally { setLoading(false); }
  };

  const handleUpdateScene = (index: number, field: keyof Scene, value: string) => {
    if (!editingScript) return;
    const updatedScenes = [...editingScript.scenes];
    updatedScenes[index] = { ...updatedScenes[index], [field]: value };
    setEditingScript({ ...editingScript, scenes: updatedScenes });
  };

  const handleAddScenesByConcept = async () => {
    if (!editingScript || !sceneConcept.trim()) return;
    setExpandingScenes(true);
    try {
      const newScenes = await generateMoreScenes(sceneConcept, editingScript.topic, JSON.stringify(persona));
      setEditingScript({ ...editingScript, scenes: [...editingScript.scenes, ...newScenes] });
      setSceneConcept('');
    } catch (err) { alert('扩充失败'); } finally { setExpandingScenes(false); }
  };

  const handleSaveScript = () => {
    if (!editingScript) return;
    const updatedScript: Script = {
      ...editingScript,
      versions: [{ timestamp: Date.now(), hook: editingScript.hook, scenes: editingScript.scenes }, ...(editingScript.versions || [])].slice(0, 15)
    };
    setScripts(scripts.map(s => s.id === updatedScript.id ? updatedScript : s));
    setEditingScript(updatedScript);
    setSelectedScript(updatedScript);
    alert('已收录');
  };

  const restoreVersion = (version: ScriptSnapshot) => {
    if (!editingScript) return;
    setEditingScript({ ...editingScript, hook: version.hook, scenes: version.scenes });
    setShowVersions(false);
  };

  const handleFinalPdfSave = () => {
    if (!editingScript) return;
    const element = document.getElementById('pdf-export-content');
    if (!element) return;
    
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const safeTopic = editingScript.topic.replace(/[\\/:*?"<>|]/g, '').substring(0, 15);
    const filename = `[${editingScript.platform}]_${safeTopic}_${dateStr}.pdf`;

    setLoading(true);
    setLoadingMessage('正在生成精致文档...');

    const opt = {
      margin: 0,
      filename: filename,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true,
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { 
        mode: ['css', 'legacy'],
        before: '.pdf-force-page-break'
      }
    };

    // @ts-ignore
    window.html2pdf().from(element).set(opt).save().then(() => {
      setLoading(false);
      setShowPdfPreview(false);
    }).catch(() => {
      setLoading(false);
      alert('PDF 生成失败');
    });
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) return;

    // @ts-ignore
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
    }

    setLoading(true);
    setLoadingMessage('影棚正在灯光就位...');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: videoPrompt,
        config: {
          numberOfVideos: 1,
          resolution: videoResolution,
          aspectRatio: videoAspectRatio
        }
      });

      const loadingMessages = [
        '正在构思视觉意境...',
        '每一帧都在雕琢匠心...',
        '马尾毛的质感正在生成...',
        '正在渲染光影效果...',
        '工坊的温度正在注入...',
        '即将揭晓视觉奇迹...'
      ];
      let msgIdx = 0;

      while (!operation.done) {
        setLoadingMessage(loadingMessages[msgIdx % loadingMessages.length]);
        msgIdx++;
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({operation: operation});
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await videoResponse.blob();
        const videoUrl = URL.createObjectURL(blob);
        
        const newVideo: GeneratedVideo = {
          id: Math.random().toString(36).substr(2, 9),
          prompt: videoPrompt,
          url: videoUrl,
          aspectRatio: videoAspectRatio,
          createdAt: Date.now()
        };
        
        setGeneratedVideos([newVideo, ...generatedVideos]);
        setVideoPrompt('');
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found.")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      } else {
        alert('视频生成遇到了一点小麻烦，请稍后重试。');
      }
    } finally {
      setLoading(false);
    }
  };

  const isXHS = editingScript?.platform === 'Xiaohongshu';

  return (
    <div className="min-h-screen pb-40">
      {loading && <LoadingOverlay message={loadingMessage} />}
      
      {/* Editorial Navigation */}
      <nav className="sticky top-0 w-full bg-[#FDFCFB]/80 soft-blur z-[60] py-6">
        <div className="max-w-7xl mx-auto px-10 flex items-center justify-between">
          <div className="flex flex-col items-center">
             <h1 className="text-2xl font-elegant font-black tracking-[0.2em] text-[#2D2926]">Loom & Slumber</h1>
             <span className="text-[9px] font-bold text-[#C5A070] uppercase tracking-[0.5em] mt-1">Atelier de Luxe</span>
          </div>
          
          <div className="hidden md:flex items-center space-x-12">
            {(['dashboard', 'research', 'generator', 'studio', 'persona'] as ViewType[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`text-[10px] font-black uppercase tracking-[0.3em] transition-all relative py-2 ${view === v ? 'text-[#2D2926]' : 'text-[#A38E84] hover:text-[#2D2926]'}`}
              >
                {v === 'dashboard' && '作品集'}
                {v === 'research' && '灵感扫描'}
                {v === 'generator' && '创作空间'}
                {v === 'studio' && '视觉影棚'}
                {v === 'persona' && '品牌美学'}
                {view === v && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#C5A070]"></div>}
              </button>
            ))}
          </div>

          <div className="w-10 h-10 rounded-full border border-[#E8D5CC] flex items-center justify-center">
             <div className="w-1.5 h-1.5 rounded-full bg-[#C5A070] animate-pulse"></div>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto px-10 pt-20">
        {/* Editorial Header */}
        <div className="mb-24 flex flex-col md:flex-row md:items-end justify-between border-b border-[#E8D5CC] pb-10">
           <div>
             <p className="text-[#C5A070] text-xs font-black uppercase tracking-[0.5em] mb-4">Current Collection</p>
             <h2 className="text-6xl md:text-8xl font-elegant font-black text-[#2D2926] tracking-tighter leading-none">
               {view === 'dashboard' && 'Portfolio'}
               {view === 'research' && 'Inspiration'}
               {view === 'generator' && 'Atelier'}
               {view === 'studio' && 'Studio'}
               {view === 'persona' && 'Aesthetic'}
             </h2>
           </div>
           <p className="text-[#8D6E63] text-lg italic font-elegant mt-6 md:mt-0 max-w-sm">
             {view === 'dashboard' && '收录了每一份用心打磨的内容作品。'}
             {view === 'research' && '扫描社交媒体趋势，寻找爆破点。'}
             {view === 'generator' && '在这里，将您的每一个灵感瞬间转化为专业内容。'}
             {view === 'studio' && '利用 AI 视觉技术，将脚本构思具象化为绝美画面。'}
             {view === 'persona' && '定义小雅的人设基调，确保品牌输出的统一与高级感。'}
           </p>
        </div>

        <div className="animate-in slide-in-from-bottom-12 duration-700">
          {view === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
              <div 
                onClick={() => setView('research')}
                className="group h-[420px] bg-[#F7F2EE] rounded-[3rem] flex flex-col items-center justify-center cursor-pointer hover:bg-[#E8D5CC] transition-all border border-dashed border-[#C5A070]/30"
              >
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-3xl group-hover:scale-110 transition-all text-[#C5A070]">＋</div>
                <span className="mt-8 font-black text-xs text-[#8D6E63] uppercase tracking-[0.3em]">Start New Creation</span>
              </div>

              {scripts.map(s => (
                <div 
                  key={s.id} 
                  onClick={() => setSelectedScript(s)}
                  className="bg-white rounded-[3rem] p-12 card-shadow hover:-translate-y-2 transition-all cursor-pointer flex flex-col justify-between group h-[420px] border border-[#F7F2EE]"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#C5A070]">{s.platform === 'Douyin' ? 'Douyin Script' : 'XHS Note'}</span>
                      <span className="text-[10px] font-bold text-[#A38E84]">{s.style}</span>
                    </div>
                    <div className="w-10 h-10 rounded-full border border-[#F7F2EE] flex items-center justify-center group-hover:bg-[#2D2926] group-hover:text-white transition-all">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-4xl font-elegant font-black text-[#2D2926] line-clamp-3 leading-[1.1] mb-6">{s.topic}</h3>
                    <p className="text-[#8D6E63] text-sm italic font-elegant line-clamp-2">“{s.hook}”</p>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-[#A38E84] font-black uppercase tracking-[0.2em] pt-6 border-t border-[#F7F2EE]">
                    <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                    <span>{s.duration}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {view === 'research' && (
            <div className="space-y-20">
              <div className="bg-[#2D2926] rounded-[4rem] p-20 text-center shadow-2xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-[#C5A070] opacity-10 rounded-full -mr-32 -mt-32"></div>
                 <h3 className="text-white text-5xl md:text-7xl font-elegant font-black tracking-tighter mb-12">Capture Trends</h3>
                 
                 <div className="max-w-2xl mx-auto space-y-10 mb-16">
                    <SegmentedPicker label="创作风格" options={STYLES} value={selectedStyle} onChange={setSelectedStyle} />
                    <SegmentedPicker label="预估时长 (视频适用)" options={DURATIONS} value={selectedDuration} onChange={setSelectedDuration} />
                 </div>

                 <ElegantButton onClick={handleResearch} className="mx-auto scale-125">
                   {loading ? 'Analyzing...' : 'Scan Inspiration'}
                 </ElegantButton>
              </div>

              <div className="grid grid-cols-1 gap-10">
                {suggestions.map((s, idx) => (
                  <div key={idx} className="bg-white p-16 rounded-[4rem] card-shadow flex flex-col md:flex-row justify-between items-center group hover:bg-[#FDFCFB] transition-all border border-[#F7F2EE]">
                    <div className="flex-1 pr-16 text-center md:text-left">
                      <div className="mb-6">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] ${s.viralPotential === 'High' ? 'bg-[#FF3B30]/5 text-[#FF3B30]' : 'bg-[#34C759]/5 text-[#34C759]'}`}>
                          {s.viralPotential} Impact
                        </span>
                      </div>
                      <h4 className="text-5xl font-elegant font-black text-[#2D2926] mb-4 group-hover:text-[#C5A070] transition-colors leading-tight">{s.title}</h4>
                      <p className="text-[#8D6E63] text-xl italic font-elegant">{s.reason}</p>
                    </div>
                    <div className="shrink-0 flex flex-col space-y-4 mt-12 md:mt-0 w-full md:w-auto">
                      <ElegantButton onClick={() => createScript(s.title, 'Douyin')} variant="dark">生成抖音脚本</ElegantButton>
                      <ElegantButton onClick={() => createScript(s.title, 'Xiaohongshu')}>生成小红书笔记</ElegantButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'generator' && (
            <div className="max-w-5xl mx-auto bg-white p-20 rounded-[4rem] shadow-2xl border border-[#F7F2EE]">
              <div className="mb-16 text-center">
                <span className="text-[#C5A070] text-xs font-black uppercase tracking-[0.5em] mb-4 block">Free Writing</span>
                <h3 className="text-6xl font-elegant font-black mb-6">自由画布</h3>
                <p className="text-[#8D6E83] text-xl font-elegant italic">记录您的每一个瞬间灵感，我们将它转化为专业内容。</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-16">
                <SegmentedPicker label="创作风格" options={STYLES} value={selectedStyle} onChange={setSelectedStyle} />
                <SegmentedPicker label="预估时长 (视频适用)" options={DURATIONS} value={selectedDuration} onChange={setSelectedDuration} />
              </div>

              <textarea 
                id="manual-topic-v6"
                placeholder="在此描绘您的内容选题..."
                className="w-full bg-[#F7F2EE] border-none rounded-[3rem] p-12 text-3xl min-h-[300px] focus:bg-white focus:ring-4 focus:ring-[#C5A070]/5 outline-none transition-all placeholder:text-[#A38E84]/30 font-elegant font-black leading-relaxed italic"
              />
              <div className="flex flex-col md:flex-row justify-center gap-8 mt-16">
                <ElegantButton onClick={() => {
                  const t = (document.getElementById('manual-topic-v6') as HTMLTextAreaElement).value;
                  if(t) createScript(t, 'Douyin');
                }} variant="dark" className="px-16">生成抖音脚本</ElegantButton>
                <ElegantButton onClick={() => {
                  const t = (document.getElementById('manual-topic-v6') as HTMLTextAreaElement).value;
                  if(t) createScript(t, 'Xiaohongshu')
                }} className="px-16">生成小红书笔记</ElegantButton>
              </div>
            </div>
          )}

          {view === 'studio' && (
            <div className="space-y-16">
              <div className="max-w-4xl mx-auto bg-white p-16 rounded-[4rem] shadow-xl border border-[#F7F2EE]">
                <div className="text-center mb-12">
                   <span className="text-[#C5A070] text-[10px] font-black uppercase tracking-[0.5em] mb-4 block">Cinematic Generation</span>
                   <h3 className="text-5xl font-elegant font-black mb-6">视觉影棚</h3>
                   <p className="text-[#8D6E63] text-lg font-elegant italic">利用 Veo 3 技术，为您的品牌打造顶级电影级视效。</p>
                </div>

                <textarea 
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  placeholder="描绘您脑海中的视觉画面... 例如：阳光洒在工坊，老板娘小雅正在细心铺设马尾毛，金色的光芒勾勒出工匠的轮廓。"
                  className="w-full bg-[#F7F2EE] border-none rounded-[2.5rem] p-10 text-xl focus:bg-white focus:ring-4 focus:ring-[#C5A070]/5 outline-none transition-all placeholder:text-[#A38E84]/30 font-elegant italic min-h-[180px] mb-10"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                   <SegmentedPicker label="画幅比例" options={['16:9', '9:16']} value={videoAspectRatio} onChange={(val: any) => setVideoAspectRatio(val)} />
                   <SegmentedPicker label="清晰度" options={['720p', '1080p']} value={videoResolution} onChange={(val: any) => setVideoResolution(val)} />
                </div>

                <div className="flex justify-center">
                   <ElegantButton onClick={handleGenerateVideo} className="px-20 py-5 scale-110">
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                      开启生成
                   </ElegantButton>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                 {generatedVideos.map((video) => (
                   <div key={video.id} className="bg-white rounded-[3rem] overflow-hidden shadow-lg border border-[#F7F2EE] group">
                      <div className={`relative ${video.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'} bg-black flex items-center justify-center`}>
                        <video 
                          src={video.url} 
                          controls 
                          className="w-full h-full object-cover"
                          poster="/placeholder-video.jpg"
                        />
                      </div>
                      <div className="p-8">
                         <div className="flex justify-between items-center mb-4">
                           <span className="text-[10px] font-black text-[#C5A070] uppercase tracking-widest">{video.aspectRatio} Edition</span>
                           <span className="text-[10px] text-[#A38E84] font-black">{new Date(video.createdAt).toLocaleDateString()}</span>
                         </div>
                         <p className="text-[#2D2926] font-elegant italic line-clamp-2">“{video.prompt}”</p>
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}

          {view === 'persona' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="bg-white p-16 rounded-[4rem] card-shadow">
                <h3 className="text-4xl font-elegant font-black mb-12 flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-full gold-gradient flex items-center justify-center text-white text-sm font-black">A</div>
                  <span>Aesthetic Definition</span>
                </h3>
                <div className="space-y-12">
                  <div>
                    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.3em] block mb-4">人设称呼</label>
                    <input className="w-full text-4xl font-elegant font-black bg-[#F7F2EE] border-none rounded-[2rem] p-8 focus:bg-white focus:ring-4 focus:ring-[#C5A070]/5 outline-none" value={persona.name} onChange={e => setPersona({...persona, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.3em] block mb-4">核心标签</label>
                    <div className="flex flex-wrap gap-4">
                      {persona.keyTraits.map((t, idx) => (
                        <span key={idx} className="bg-[#F7F2EE] text-[#8D6E63] px-8 py-4 rounded-full text-xs font-black uppercase tracking-wider border border-[#E8D5CC]/50">{t}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.3em] block mb-4">目标受众</label>
                    <p className="text-[#2D2926] font-elegant font-black text-2xl p-10 bg-[#F7F2EE] rounded-[3rem] italic leading-snug">{persona.targetAudience}</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#2D2926] text-white p-20 rounded-[4rem] shadow-2xl flex flex-col justify-center relative overflow-hidden">
                 <div className="absolute bottom-0 left-0 w-full h-1 bg-[#C5A070]"></div>
                 <h3 className="text-5xl font-elegant font-black mb-10 italic tracking-tighter opacity-20">Philosophie</h3>
                 <p className="text-[#C5A070] font-elegant font-black italic text-4xl md:text-5xl leading-[1.2] mb-16">
                   "手工床垫是对睡眠的最后致敬。<br/>马尾毛的每一次呼吸，都是工坊匠人的温度。"
                 </p>
                 <div className="pt-12 border-t border-white/10">
                   <p className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.5em] mb-8">Base de Conformité / 合规基石</p>
                   <ul className="space-y-6 text-[#A38E84] font-elegant italic text-lg">
                     <li className="flex items-center space-x-6">
                       <span className="w-2 h-2 rounded-full bg-[#C5A070]"></span>
                       <span>远离极限词，专注真实触感</span>
                     </li>
                     <li className="flex items-center space-x-6">
                       <span className="w-2 h-2 rounded-full bg-[#C5A070]"></span>
                       <span>以“精选”之名，行“极致”之实</span>
                     </li>
                     <li className="flex items-center space-x-6">
                       <span className="w-2 h-2 rounded-full bg-[#C5A070]"></span>
                       <span>马尾毛的天然之美，无需修饰</span>
                     </li>
                   </ul>
                 </div>
              </div>
            </div>
          )}
        </div>

        {/* --- Atelier Script Modal --- */}
        {editingScript && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-10 bg-[#2D2926]/60 soft-blur animate-in fade-in duration-500">
            <div className="bg-[#FDFCFB] w-full max-w-7xl h-full md:h-[90vh] rounded-none md:rounded-[4rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-20 duration-700">
              
              {/* Header */}
              <div className="px-16 py-10 border-b border-[#F7F2EE] flex justify-between items-center bg-[#FDFCFB] sticky top-0 z-10">
                 <div className="flex items-center space-x-8">
                   <div className="flex flex-col">
                     <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#C5A070]">{editingScript.platform === 'Douyin' ? 'Douyin Script' : 'XHS Note'}</span>
                     <h3 className="text-4xl font-elegant font-black text-[#2D2926] tracking-tight">{editingScript.topic}</h3>
                   </div>
                   <div className="px-6 py-2 rounded-full bg-[#F7F2EE] text-[10px] font-black uppercase tracking-widest text-[#8D6E63]">
                     {editingScript.style} {editingScript.platform === 'Douyin' ? `· ${editingScript.duration}` : ''}
                   </div>
                 </div>
                 <div className="flex items-center space-x-6">
                    <button onClick={() => setShowVersions(!showVersions)} className={`p-4 rounded-full transition-all ${showVersions ? 'bg-[#2D2926] text-white shadow-xl' : 'bg-[#F7F2EE] text-[#A38E84] hover:text-[#2D2926]'}`}>
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </button>
                    <button onClick={() => setSelectedScript(null)} className="p-4 rounded-full bg-[#F7F2EE] text-[#A38E84] hover:bg-[#E8D5CC] transition-all">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                 </div>
              </div>

              {/* Body */}
              <div className="flex-1 flex overflow-hidden bg-[#FDFCFB]">
                {showVersions && (
                  <div className="w-96 bg-[#F7F2EE] border-r border-[#E8D5CC]/30 overflow-y-auto p-12 animate-in slide-in-from-left duration-500">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.5em] text-[#C5A070] mb-12 text-center">Archive / 历史版本</h4>
                    <div className="space-y-6">
                      {editingScript.versions?.map((v, i) => (
                        <div key={i} onClick={() => restoreVersion(v)} className="p-8 rounded-[2rem] bg-white hover:bg-[#E8D5CC] cursor-pointer transition-all border-2 border-transparent hover:border-[#C5A070]/20 shadow-sm">
                           <div className="flex justify-between items-center mb-4">
                             <span className="text-xs font-black text-[#2D2926]">{new Date(v.timestamp).toLocaleTimeString()}</span>
                             <span className="text-[9px] font-black text-[#C5A070] uppercase">Vers. {editingScript.versions!.length - i}</span>
                           </div>
                           <p className="text-sm text-[#8D6E63] font-elegant italic line-clamp-1">“{v.hook}”</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto px-20 py-16 space-y-24">
                  {/* Hook Editor */}
                  <section>
                    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.6em] block mb-8 text-center">{isXHS ? '标题建议' : 'L\'Ouverture / 开场白'}</label>
                    <textarea 
                      value={editingScript.hook}
                      onChange={e => setEditingScript({...editingScript, hook: e.target.value})}
                      className="w-full text-5xl font-elegant font-black italic text-[#2D2926] bg-transparent border-none outline-none resize-none placeholder:text-[#E8D5CC] leading-tight text-center"
                      rows={2}
                    />
                  </section>

                  {/* Body Content Editor */}
                  <section>
                    <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.6em] block mb-8 text-center">{isXHS ? '笔记正文' : '脚本大纲'}</label>
                    <textarea 
                      value={editingScript.content}
                      onChange={e => setEditingScript({...editingScript, content: e.target.value})}
                      className="w-full text-xl font-elegant bg-[#F7F2EE] rounded-[2rem] p-8 focus:bg-white outline-none min-h-[200px]"
                      rows={6}
                    />
                  </section>

                  {/* AI Refine */}
                  <section className="bg-[#F7F2EE] p-12 rounded-[3.5rem] relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-[8px] font-black uppercase tracking-widest text-[#C5A070] opacity-50">Intelligenz AI</div>
                    <div className="flex flex-col md:flex-row space-y-8 md:space-y-0 md:space-x-8 items-end">
                      <div className="flex-1 space-y-4">
                        <label className="text-[10px] font-black text-[#8D6E63] uppercase tracking-[0.3em] block ml-4">内容扩充灵感</label>
                        <textarea
                          value={sceneConcept}
                          onChange={(e) => setSceneConcept(e.target.value)}
                          placeholder={isXHS ? "想增加什么特别的笔记板块？" : "想增加什么特别的镜头？"}
                          className="w-full bg-white border-none rounded-[2rem] p-8 text-lg focus:ring-4 focus:ring-[#C5A070]/5 outline-none transition-all placeholder:text-[#A38E84]/30 font-elegant italic min-h-[100px] resize-none"
                        />
                      </div>
                      <ElegantButton 
                        onClick={handleAddScenesByConcept}
                        disabled={expandingScenes || !sceneConcept.trim()}
                        className="px-12 py-5"
                      >
                        {expandingScenes ? '构思中...' : (isXHS ? '追加内容' : '追加分镜')}
                      </ElegantButton>
                    </div>
                  </section>

                  {/* Scenes List */}
                  <section>
                    <div className="flex items-center mb-16">
                       <div className="h-px bg-[#E8D5CC] flex-1"></div>
                       <label className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.6em] mx-10">{isXHS ? '配图与重点' : 'Scénario / 脚本分镜'}</label>
                       <div className="h-px bg-[#E8D5CC] flex-1"></div>
                    </div>
                    <div className="space-y-20">
                      {editingScript.scenes.map((s, i) => (
                        <div key={i} className="grid grid-cols-12 gap-12 items-start group">
                           <div className="col-span-1 pt-6 text-center">
                             <input className="text-[#C5A070] font-elegant font-black text-4xl bg-transparent border-none outline-none w-full text-center" value={s.time} onChange={e => handleUpdateScene(i, 'time', e.target.value)} />
                           </div>
                           <div className="col-span-11 grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="space-y-4">
                                <span className="text-[10px] font-black text-[#A38E84] uppercase tracking-[0.3em] ml-4">{isXHS ? '配图建议' : 'Visuel / 画面'}</span>
                                <textarea className="w-full bg-white border border-[#F7F2EE] rounded-[2.5rem] p-10 text-[#2D2926] font-elegant text-xl leading-relaxed outline-none focus:border-[#C5A070]/30 shadow-sm transition-all resize-none min-h-[180px]" value={s.visual} onChange={e => handleUpdateScene(i, 'visual', e.target.value)} />
                              </div>
                              <div className="space-y-4">
                                <span className="text-[10px] font-black text-[#C5A070] uppercase tracking-[0.3em] ml-4">{isXHS ? '重点文案' : 'Audio / 旁白'}</span>
                                <textarea className="w-full bg-[#FDFCFB] border-2 border-[#E8D5CC]/30 rounded-[2.5rem] p-10 text-[#2D2926] font-elegant font-black italic text-2xl leading-snug outline-none focus:border-[#C5A070]/30 shadow-md transition-all resize-none min-h-[180px]" value={s.audio} onChange={e => handleUpdateScene(i, 'audio', e.target.value)} />
                              </div>
                           </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              {/* Footer */}
              <div className="px-16 py-10 border-t border-[#F7F2EE] bg-[#FDFCFB] flex flex-col md:flex-row justify-between items-center gap-8">
                  <ElegantButton onClick={() => setShowPdfPreview(true)} variant="soft" className="w-full md:w-auto px-12">
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                    PDF 预览与导出
                  </ElegantButton>
                  <div className="flex w-full md:w-auto space-x-6">
                    <ElegantButton onClick={() => setSelectedScript(null)} variant="outline" className="flex-1 md:flex-none px-12">取消</ElegantButton>
                    <ElegantButton onClick={handleSaveScript} variant="primary" className="flex-1 md:flex-none px-20">保存当前版本</ElegantButton>
                  </div>
              </div>
            </div>
          </div>
        )}

        {/* --- PDF PREVIEW MODAL --- */}
        {showPdfPreview && (
          <div className="fixed inset-0 z-[150] bg-[#2D2926]/90 flex items-center justify-center p-4 md:p-10 soft-blur animate-in fade-in">
             <div className="bg-white w-full max-w-5xl h-full rounded-[3rem] overflow-hidden flex flex-col shadow-2xl border-4 border-[#C5A070]/20">
                <div className="px-12 py-6 border-b border-gray-100 flex justify-between items-center shrink-0 bg-[#FDFCFB]">
                   <div className="flex flex-col">
                      <h3 className="font-elegant font-black text-xl text-[#2D2926]">PDF 导出预览</h3>
                      <p className="text-[10px] text-[#C5A070] font-black uppercase tracking-widest mt-1">底色已优化为纯白打印模式</p>
                   </div>
                   <div className="flex items-center space-x-4">
                      <ElegantButton onClick={handleFinalPdfSave} className="px-10">确认并保存 PDF</ElegantButton>
                      <button onClick={() => setShowPdfPreview(false)} className="w-12 h-12 rounded-full bg-gray-100 hover:bg-[#E8D5CC] transition-colors flex items-center justify-center text-gray-500 font-bold text-xl">×</button>
                   </div>
                </div>
                
                <div className="flex-1 overflow-y-auto bg-gray-200 p-8 flex justify-center">
                   {/* The Actual PDF Content for Export */}
                   <div id="pdf-export-content" style={{ width: '210mm', minHeight: '297mm', background: '#FFFFFF', color: '#2D2926', padding: '0', boxSizing: 'border-box', boxShadow: '0 0 60px rgba(0,0,0,0.15)' }}>
                      
                      {/* PAGE 1: ELEGANT COVER PAGE */}
                      <div className="pdf-page-container" style={{ minHeight: '297mm', padding: '40mm 20mm 20mm 20mm', background: '#FFFFFF', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                         <div style={{ marginBottom: '40mm' }}>
                            <p style={{ fontSize: '10pt', fontWeight: '900', letterSpacing: '12px', color: '#C5A070', textTransform: 'uppercase', marginBottom: '15px' }}>Atelier de Luxe</p>
                            <h1 style={{ fontSize: '42pt', fontWeight: '900', fontFamily: 'serif', color: '#2D2926', lineHeight: '1.2', margin: '0' }}>{editingScript?.topic}</h1>
                            <div style={{ width: '100px', height: '3px', background: '#C5A070', margin: '30px auto' }}></div>
                         </div>

                         <div style={{ width: '100%', maxWidth: '140mm', padding: '20mm', border: '1px solid #F2F2F2', background: '#FDFCFB', textAlign: 'left' }}>
                            <h3 style={{ fontSize: '11pt', fontWeight: '900', color: '#C5A070', textTransform: 'uppercase', letterSpacing: '4px', marginBottom: '20px', borderBottom: '1px solid #E8D5CC', paddingBottom: '10px' }}>人设详情 / Persona Profile</h3>
                            
                            <div style={{ marginBottom: '15px', display: 'flex' }}>
                               <span style={{ fontWeight: '900', fontSize: '9pt', color: '#8D6E63', width: '30mm', shrink: 0 }}>主理人:</span>
                               <span style={{ fontSize: '10pt', color: '#2D2926', fontWeight: 'bold' }}>{persona.name} ({persona.ageRange}岁)</span>
                            </div>

                            <div style={{ marginBottom: '15px', display: 'flex' }}>
                               <span style={{ fontWeight: '900', fontSize: '9pt', color: '#8D6E63', width: '30mm', shrink: 0 }}>人设标签:</span>
                               <span style={{ fontSize: '9pt', color: '#444' }}>{persona.keyTraits.join(' · ')}</span>
                            </div>

                            <div style={{ marginBottom: '15px', display: 'flex' }}>
                               <span style={{ fontWeight: '900', fontSize: '9pt', color: '#8D6E63', width: '30mm', shrink: 0 }}>品牌价值:</span>
                               <span style={{ fontSize: '9pt', color: '#444' }}>{persona.brandValues.join(' · ')}</span>
                            </div>

                            <div style={{ display: 'flex' }}>
                               <span style={{ fontWeight: '900', fontSize: '9pt', color: '#8D6E63', width: '30mm', shrink: 0 }}>目标受众:</span>
                               <span style={{ fontSize: '9pt', color: '#444' }}>{persona.targetAudience}</span>
                            </div>
                         </div>

                         <div style={{ position: 'absolute', bottom: '20mm', width: '100%', left: 0 }}>
                            <p style={{ fontSize: '9pt', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '8px', color: '#D1D1D6', margin: '0' }}>Loom & Slumber Intelligence · {new Date().toLocaleDateString()}</p>
                         </div>
                      </div>

                      {/* PAGE 2: HOOK & STORYBOARD (Main Script) */}
                      <div className="pdf-force-page-break" style={{ minHeight: '297mm', position: 'relative', background: '#FFFFFF' }}>
                         <div style={{ padding: '30mm 20mm 15mm 20mm', borderBottom: '2px solid #2D2926', marginBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                            <div style={{ textAlign: 'left' }}>
                               <p style={{ fontSize: '10pt', fontWeight: '900', letterSpacing: '6px', color: '#C5A070', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Loom & Slumber Atelier</p>
                               <h1 style={{ fontSize: '26pt', fontWeight: '900', margin: '0', letterSpacing: '-1.5px', fontFamily: 'serif', lineHeight: '1.1' }}>{editingScript?.topic}</h1>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                               <span style={{ fontSize: '10pt', fontWeight: '900', border: '1.5px solid #2D2926', color: '#2D2926', padding: '4px 12px', borderRadius: '4px' }}>{editingScript?.platform === 'Douyin' ? 'DOUYIN SCRIPT' : 'XHS VIRAL NOTE'}</span>
                               <p style={{ fontSize: '10pt', color: '#8D6E63', margin: '8px 0 0 0', fontWeight: '900' }}>{editingScript?.style}</p>
                            </div>
                         </div>

                         <div style={{ padding: '0 20mm 30mm 20mm' }}>
                            <h2 style={{ fontSize: '10pt', fontWeight: '900', color: '#C5A070', textTransform: 'uppercase', letterSpacing: '5px', marginBottom: '15px', borderBottom: '1.5px solid #F2F2F2', paddingBottom: '6px' }}>{isXHS ? '标题建议' : '黄金开场白'}</h2>
                            <div style={{ padding: '25px 30px', border: '2px solid #F2F2F2', borderLeft: '6px solid #C5A070', borderRadius: '2px', background: '#FFFFFF' }}>
                               <p style={{ fontSize: '18pt', fontWeight: '900', fontStyle: 'italic', margin: 0, lineHeight: '1.4', fontFamily: 'serif', color: '#1A1A1A' }}>{editingScript?.hook}</p>
                            </div>
                         </div>

                         <div style={{ padding: '0 20mm 20mm 20mm' }}>
                            <h2 style={{ fontSize: '10pt', fontWeight: '900', color: '#C5A070', textTransform: 'uppercase', letterSpacing: '5px', marginBottom: '15px', borderBottom: '1.5px solid #F2F2F2', paddingBottom: '6px' }}>{isXHS ? '配图建议' : '分镜规划'}</h2>
                            
                            <div style={{ display: 'flex', borderBottom: '2px solid #2D2926', paddingBottom: '10px', marginBottom: '15px' }}>
                               <div style={{ width: '45px', fontSize: '9pt', fontWeight: '900', color: '#8D6E63' }}>ID</div>
                               <div style={{ flex: 1, paddingLeft: '20px', fontSize: '9pt', fontWeight: '900', color: '#8D6E63' }}>{isXHS ? '视觉建议' : '画面描述'}</div>
                               <div style={{ flex: 1.2, paddingLeft: '20px', fontSize: '9pt', fontWeight: '900', color: '#8D6E63' }}>{isXHS ? '对应文字' : '旁白文案'}</div>
                            </div>

                            {editingScript?.scenes.map((s, idx) => (
                               <div key={idx} style={{ display: 'flex', marginBottom: '8px', paddingBottom: '12px', borderBottom: '1px solid #F2F2F2', minHeight: '50px', pageBreakInside: 'avoid' }}>
                                  <div style={{ width: '45px', fontWeight: '900', fontSize: '13pt', color: '#C5A070', fontFamily: 'serif' }}>{s.time}</div>
                                  <div style={{ flex: 1, paddingLeft: '20px', fontSize: '10pt', lineHeight: '1.5', color: '#444' }}>{s.visual}</div>
                                  <div style={{ flex: 1.2, paddingLeft: '20px', fontSize: '9.5pt', color: '#2D2926' }}>{s.audio}</div>
                               </div>
                            ))}
                         </div>

                         <footer style={{ position: 'absolute', bottom: '15mm', width: '100%', textAlign: 'center', left: 0 }}>
                            <p style={{ fontSize: '9pt', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '8px', color: '#D1D1D6', margin: 0 }}>匠心传承 · 马尾毛手工床垫 · PAGE 2</p>
                         </footer>
                      </div>

                      {/* PAGE 3: FULL TEXT */}
                      <div className="pdf-force-page-break" style={{ minHeight: '297mm', padding: '25mm 20mm 20mm 20mm', background: '#FFFFFF', position: 'relative' }}>
                         <div style={{ textAlign: 'center', marginBottom: '50px' }}>
                            <p style={{ fontSize: '9pt', fontWeight: '900', letterSpacing: '10px', color: '#C5A070', textTransform: 'uppercase', marginBottom: '12px' }}>Atelier Full Content</p>
                            <h2 style={{ fontSize: '24pt', fontWeight: '900', fontFamily: 'serif', margin: 0 }}>{isXHS ? '笔记正文' : '脚本大纲'}</h2>
                            <div style={{ width: '80px', height: '2.5px', background: '#2D2926', margin: '25px auto' }}></div>
                         </div>

                         <div style={{ fontSize: '14pt', lineHeight: '1.8', whiteSpace: 'pre-wrap', color: '#1A1A1A', padding: '0 10mm' }}>
                            {editingScript?.content}
                         </div>

                         <footer style={{ position: 'absolute', bottom: '15mm', width: '100%', textAlign: 'center', left: 0 }}>
                            <p style={{ fontSize: '9pt', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '8px', color: '#D1D1D6', margin: '0 0 5px 0' }}>匠心传承 · 马尾毛手工床垫专家 · PAGE 3</p>
                         </footer>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        )}

      </main>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { Session } from '@supabase/supabase-js';
import { 
  Stethoscope, 
  Bell, 
  LogOut, 
  LayoutDashboard, 
  Pill, 
  History, 
  Camera, 
  Info, 
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Edit2,
  Mic,
  Volume2,
  Search,
  User,
  ChevronLeft,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeSymptoms, analyzeMedicineImage } from './services/gemini';
import { Reminder, SymptomAnalysis } from './types';

// --- Components ---

const CameraModal = ({ isOpen, onClose, onCapture }: { isOpen: boolean, onClose: () => void, onCapture: (base64: string) => void }) => {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(s => {
          setStream(s);
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(err => console.error("Camera access denied:", err));
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const base64 = canvas.toDataURL('image/jpeg').split(',')[1];
      onCapture(base64);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-background-dark w-full max-w-lg rounded-2xl overflow-hidden flex flex-col">
        <div className="relative h-96 bg-slate-800 flex items-center justify-center overflow-hidden">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none"></div>
          <div className="absolute inset-12 border-2 border-white/40 rounded-lg pointer-events-none"></div>
          <div className="absolute bottom-6 left-0 right-0 flex justify-center">
            <button onClick={handleCapture} className="size-16 rounded-full border-4 border-white bg-white/20 hover:bg-white/40 transition-all" />
          </div>
        </div>
        <div className="p-4 flex justify-between items-center bg-slate-900">
          <button onClick={onClose} className="text-white px-4 py-2 font-bold hover:bg-white/10 rounded-lg">Cancel</button>
          <p className="text-white text-sm">Align pill bottle with the frame</p>
          <div className="w-20" />
        </div>
      </div>
    </div>
  );
};

const Layout = ({ children, session }: { children: React.ReactNode, session: Session | null }) => {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background-light">
      <header className="bg-white border-b border-primary/10 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 text-primary">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-black tracking-tight">HealthFlow</h1>
          </Link>
          
          <div className="flex items-center gap-4">
            {session && (
              <>
                <button className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-all">
                  <Bell className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 border-2 border-primary/20 overflow-hidden">
                    <img 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${session.user.email}`} 
                      alt="Avatar" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all font-bold text-sm"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-primary/10 py-10 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex gap-4 mb-8">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
            <div className="text-sm text-amber-900">
              <p className="font-bold mb-1 uppercase tracking-wider">Medical Disclaimer</p>
              <p className="leading-relaxed">
                This AI tool is for informational purposes only and does not provide medical advice, diagnosis, or treatment. 
                Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. 
                Never disregard professional medical advice because of something you have read on this application.
              </p>
            </div>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-sm">
            <p>© 2026 Build by Harshith. All rights reserved.</p>
            <div className="flex gap-6 font-medium">
              <Link to="#" className="hover:text-primary transition-colors">Privacy Policy</Link>
              <Link to="#" className="hover:text-primary transition-colors">Terms of Service</Link>
              <Link to="#" className="hover:text-primary transition-colors">Contact Support</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Nav */}
      {session && (
        <nav className="md:hidden sticky bottom-0 bg-white border-t border-primary/10 flex justify-around py-3">
          <Link to="/" className="flex flex-col items-center gap-1 text-primary">
            <LayoutDashboard className="w-6 h-6" />
            <span className="text-[10px] font-bold">Home</span>
          </Link>
          <Link to="/symptoms" className="flex flex-col items-center gap-1 text-slate-400">
            <Stethoscope className="w-6 h-6" />
            <span className="text-[10px] font-bold">Checker</span>
          </Link>
          <Link to="/reminders" className="flex flex-col items-center gap-1 text-slate-400">
            <Pill className="w-6 h-6" />
            <span className="text-[10px] font-bold">Meds</span>
          </Link>
          <button onClick={handleLogout} className="flex flex-col items-center gap-1 text-slate-400">
            <LogOut className="w-6 h-6" />
            <span className="text-[10px] font-bold">Exit</span>
          </button>
        </nav>
      )}
    </div>
  );
};

// --- Pages ---

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    else navigate('/');
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mx-auto mb-4">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-black">Welcome Back</h2>
          <p className="text-slate-500">Log in to your health dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm font-bold text-slate-700">Password</label>
              <button type="button" className="text-xs font-bold text-primary hover:underline">Forgot password?</button>
            </div>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
          <button 
            type="submit" 
            disabled={loading}
            className="btn-primary w-full h-14 text-lg"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="text-center">
          <p className="text-slate-500 text-sm">
            Don't have an account? <Link to="/signup" className="text-primary font-bold hover:underline">Sign Up</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const SignUp = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: { full_name: fullName }
      }
    });
    if (error) setError(error.message);
    else navigate('/');
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mt-12">
      <div className="space-y-8">
        <h2 className="text-4xl font-black leading-tight">Join HealthFlow for personalized care.</h2>
        <p className="text-lg text-slate-600">Your personal health companion, designed to be simple and helpful for everyone.</p>
        
        <div className="space-y-6">
          {[
            { icon: <Info className="w-6 h-6" />, title: 'AI Health Tips', desc: 'Get personalized advice based on your daily health logs.' },
            { icon: <Bell className="w-6 h-6" />, title: 'Medicine Reminders', desc: 'Never miss a dose with clear, easy-to-read reminders.' },
            { icon: <CheckCircle2 className="w-6 h-6" />, title: 'Secure & Private', desc: 'Your health data is encrypted and kept private.' }
          ].map((item, i) => (
            <div key={i} className="flex gap-4 p-5 bg-white rounded-xl border border-primary/5 shadow-sm">
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div>
                <h3 className="font-bold">{item.title}</h3>
                <p className="text-sm text-slate-500">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="card space-y-6"
      >
        <h3 className="text-2xl font-bold">Create Account</h3>
        <form onSubmit={handleSignUp} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Full Name</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
          <button 
            type="submit" 
            disabled={loading}
            className="btn-primary w-full h-14 text-lg mt-4"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-slate-500 text-sm">
          Already have an account? <Link to="/login" className="text-primary font-bold hover:underline">Log In</Link>
        </p>
      </motion.div>
    </div>
  );
};

const Dashboard = ({ session }: { session: Session }) => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .order('time', { ascending: true });
    
    if (data) setReminders(data);
    setLoading(false);
  };

  const toggleReminder = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('reminders')
      .update({ is_completed: !currentStatus })
      .eq('id', id);
    
    if (!error) {
      setReminders(reminders.map(r => r.id === id ? { ...r, is_completed: !currentStatus } : r));
    }
  };

  const userName = session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'User';

  return (
    <div className="space-y-12">
      <div className="space-y-2">
        <h2 className="text-4xl md:text-5xl font-black tracking-tight">Hello, {userName}! 👋</h2>
        <p className="text-lg text-slate-500 font-medium">How can I help you stay healthy today?</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: <Stethoscope className="w-10 h-10" />, title: 'Check Symptoms', sub: 'Talk to our AI assistant', link: '/symptoms' },
          { icon: <Pill className="w-10 h-10" />, title: 'Medicine Reminders', sub: 'View daily schedule', link: '/reminders' },
          { icon: <Camera className="w-10 h-10" />, title: 'Scan Medicine', sub: 'Identify with camera', link: '/reminders' },
          { icon: <History className="w-10 h-10" />, title: 'Health History', sub: 'See past reports', link: '#' }
        ].map((item, i) => (
          <Link 
            key={i} 
            to={item.link}
            className="card flex flex-col items-center text-center p-8 hover:border-primary transition-all group"
          >
            <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-white transition-all">
              {item.icon}
            </div>
            <h3 className="text-xl font-bold mb-2">{item.title}</h3>
            <p className="text-slate-500 font-medium">{item.sub}</p>
          </Link>
        ))}
      </div>

      <section className="card space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-primary" />
            Today's Reminders
          </h3>
          <span className="bg-primary/10 text-primary px-4 py-1 rounded-full text-sm font-bold">
            {reminders.filter(r => !r.is_completed).length} Remaining
          </span>
        </div>

        <div className="space-y-4">
          {loading ? (
            <p className="text-slate-400 italic">Loading reminders...</p>
          ) : reminders.length === 0 ? (
            <p className="text-slate-400 italic">No reminders for today. Add one to get started!</p>
          ) : (
            reminders.map((reminder) => (
              <div 
                key={reminder.id}
                className={`flex items-center gap-6 p-4 rounded-xl border transition-all ${
                  reminder.is_completed 
                    ? 'bg-slate-50 border-slate-200 opacity-60' 
                    : 'bg-background-light border-transparent hover:border-primary/20'
                }`}
              >
                <div className={`w-16 h-16 rounded-lg flex items-center justify-center shrink-0 ${
                  reminder.is_completed ? 'bg-slate-200 text-slate-500' : 'bg-primary/10 text-primary'
                }`}>
                  <Pill className="w-8 h-8" />
                </div>
                <div className="flex-1">
                  <p className={`text-xl font-bold ${reminder.is_completed ? 'line-through text-slate-500' : ''}`}>
                    {reminder.medicine_name}
                  </p>
                  <p className="text-slate-500">
                    Take at {reminder.time} {reminder.dosage ? `(${reminder.dosage})` : ''}
                  </p>
                </div>
                <button 
                  onClick={() => toggleReminder(reminder.id, reminder.is_completed)}
                  className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all ${
                    reminder.is_completed 
                      ? 'bg-primary border-primary text-white' 
                      : 'border-primary/30 text-primary hover:bg-primary/5'
                  }`}
                >
                  {reminder.is_completed && <CheckCircle2 className="w-6 h-6" />}
                </button>
              </div>
            ))
          )}
        </div>
        
        <Link to="/reminders" className="btn-primary w-full py-4 border-2 border-dashed border-primary/30 bg-transparent text-primary hover:bg-primary/5 shadow-none">
          <Plus className="w-5 h-5" />
          Add New Reminder
        </Link>
      </section>
    </div>
  );
};

const SymptomChecker = ({ session }: { session: Session }) => {
  const navigate = useNavigate();
  const [symptoms, setSymptoms] = useState('');
  const [age, setAge] = useState('');
  const [duration, setDuration] = useState('Less than 24 hours');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<SymptomAnalysis | null>(null);
  const [step, setStep] = useState(1);

  const handleAnalyze = async () => {
    if (!symptoms || !age) return;
    setAnalyzing(true);
    try {
      const analysis = await analyzeSymptoms(symptoms, parseInt(age), duration);
      setResult(analysis);
      
      // Save to Supabase
      await supabase.from('symptom_logs').insert({
        user_id: session.user.id,
        symptoms,
        age: parseInt(age),
        duration,
        analysis_result: analysis
      });
    } catch (error) {
      alert('Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-white border border-primary/10 text-slate-600 hover:text-primary transition-all">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="space-y-1">
          <h2 className="text-4xl font-black tracking-tight">AI Symptom Checker</h2>
          <p className="text-lg text-slate-500">Detailed analysis for better health decisions.</p>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-bold text-primary uppercase tracking-widest">Analysis Progress</span>
          <span className="text-sm font-bold">Step {result ? '3' : step} of 3 ({result ? '100' : step === 1 ? '33' : '66'}%)</span>
        </div>
        <div className="w-full bg-primary/10 rounded-full h-3">
          <motion.div 
            className="bg-primary h-3 rounded-full"
            initial={{ width: '33.33%' }}
            animate={{ width: result ? '100%' : step === 1 ? '33.33%' : '66.66%' }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div 
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card space-y-8"
          >
            <div className="space-y-4">
              <label className="block space-y-4">
                <span className="text-xl font-bold flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-sm flex items-center justify-center">1</span>
                  What symptoms are you feeling?
                </span>
                <textarea 
                  className="input-field min-h-[160px] p-4 text-lg"
                  placeholder="Describe your symptoms in detail (e.g., sharp pain in lower back, dry cough for 2 days, mild fever)..."
                  value={symptoms}
                  onChange={(e) => {
                    setSymptoms(e.target.value);
                    if (e.target.value.length > 10) setStep(2);
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <label className="block space-y-4">
                <span className="text-xl font-bold flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-sm flex items-center justify-center">2</span>
                  How old are you?
                </span>
                <input 
                  type="number" 
                  className="input-field h-14" 
                  placeholder="Years"
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (e.target.value) setStep(3);
                  }}
                />
              </label>
              <label className="block space-y-4">
                <span className="text-xl font-bold flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-sm flex items-center justify-center">3</span>
                  How long have you felt this way?
                </span>
                <select 
                  className="input-field h-14"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  <option>Less than 24 hours</option>
                  <option>1-3 days</option>
                  <option>4-7 days</option>
                  <option>Over a week</option>
                  <option>Chronic (months/years)</option>
                </select>
              </label>
            </div>

            <button 
              onClick={handleAnalyze}
              disabled={analyzing || !symptoms || !age}
              className="btn-primary w-full h-16 text-xl"
            >
              {analyzing ? 'Analyzing...' : (
                <>
                  Analyze with AI
                  <span className="text-2xl">🤖</span>
                </>
              )}
            </button>
          </motion.div>
        ) : (
          <motion.div 
            key="results"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-3xl font-bold">Analysis Results</h3>
              <button 
                onClick={() => {
                  setResult(null);
                  setSymptoms('');
                  setAge('');
                  setStep(1);
                }}
                className="text-primary font-bold hover:underline"
              >
                Start New Check
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card space-y-4">
                <div className="flex items-center gap-3 text-primary">
                  <Search className="w-6 h-6" />
                  <h4 className="font-bold">Common Causes</h4>
                </div>
                <ul className="space-y-3 text-slate-600">
                  {result.common_causes.map((cause, i) => (
                    <li key={i} className="flex gap-2 items-start">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                      {cause}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card space-y-4">
                <div className="flex items-center gap-3 text-primary">
                  <CheckCircle2 className="w-6 h-6" />
                  <h4 className="font-bold">Home Care</h4>
                </div>
                <ul className="space-y-3 text-slate-600">
                  {result.home_care.map((tip, i) => (
                    <li key={i} className="flex gap-2 items-start">
                      <CheckCircle2 className="w-4 h-4 text-primary mt-1 shrink-0" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card space-y-4 border-red-100">
                <div className="flex items-center gap-3 text-red-600">
                  <AlertTriangle className="w-6 h-6" />
                  <h4 className="font-bold">See a Doctor</h4>
                </div>
                <ul className="space-y-3 text-slate-600">
                  <li className="font-bold text-slate-900">Seek immediate care if:</li>
                  {result.see_doctor.map((warning, i) => (
                    <li key={i} className="flex gap-2 items-start">
                      <AlertTriangle className="w-4 h-4 text-red-500 mt-1 shrink-0" />
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-primary/5 border-2 border-primary/20 p-8 rounded-2xl text-center space-y-4">
              <div className="flex items-center justify-center gap-3 text-primary">
                <Info className="w-6 h-6" />
                <h5 className="font-black uppercase tracking-widest text-sm">Medical Disclaimer</h5>
              </div>
              <p className="text-slate-800 font-bold text-lg leading-relaxed">
                {result.disclaimer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MedicineReminders = ({ session }: { session: Session }) => {
  const navigate = useNavigate();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [name, setName] = useState('');
  const [time, setTime] = useState('08:00');
  const [days, setDays] = useState('7');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleScan = async (base64: string) => {
    setIsScanning(true);
    try {
      const data = await analyzeMedicineImage(base64);
      if (data.medicine_name) setName(data.medicine_name);
      if (data.time) setTime(data.time);
    } catch (err) {
      alert("Could not read label. Please try again.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.start();
    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setName(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
  };

  const handleSpeakConfirmation = () => {
    if (!name) {
      const utterance = new SpeechSynthesisUtterance("Please enter a medicine name first.");
      window.speechSynthesis.speak(utterance);
      return;
    }
    const text = `Confirming reminder for ${name}. You will take it at ${time} for ${days} days.`;
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const fetchReminders = async () => {
    const { data } = await supabase
      .from('reminders')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setReminders(data);
    setLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    setAdding(true);

    if (editingId) {
      const { data, error } = await supabase
        .from('reminders')
        .update({
          medicine_name: name,
          time,
          days_count: parseInt(days),
        })
        .eq('id', editingId)
        .select();

      if (data) {
        setReminders(reminders.map(r => r.id === editingId ? data[0] : r));
        setEditingId(null);
        setName('');
        setTime('08:00');
        setDays('7');
      }
    } else {
      const { data, error } = await supabase.from('reminders').insert({
        user_id: session.user.id,
        medicine_name: name,
        time,
        days_count: parseInt(days),
        is_completed: false
      }).select();

      if (data) {
        setReminders([data[0], ...reminders]);
        setName('');
        setTime('08:00');
        setDays('7');
      }
    }
    setAdding(false);
  };

  const handleEdit = (reminder: Reminder) => {
    setEditingId(reminder.id);
    setName(reminder.medicine_name);
    setTime(reminder.time);
    setDays(reminder.days_count?.toString() || '7');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setTime('08:00');
    setDays('7');
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('reminders').delete().eq('id', id);
    if (!error) setReminders(reminders.filter(r => r.id !== id));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <CameraModal 
        isOpen={isCameraOpen} 
        onClose={() => setIsCameraOpen(false)} 
        onCapture={handleScan} 
      />

      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-white border border-primary/10 text-slate-600 hover:text-primary transition-all">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="space-y-1">
          <h2 className="text-4xl font-black tracking-tight">{editingId ? 'Edit Reminder ✏️' : 'Add New Reminder 💊'}</h2>
          <p className="text-lg text-slate-500">{editingId ? 'Update your medication details below.' : 'Set up your medication schedule easily with voice or camera.'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button 
          onClick={() => setIsCameraOpen(true)}
          disabled={isScanning}
          className="flex items-center justify-center gap-4 p-8 rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all group disabled:opacity-50"
        >
          {isScanning ? <Loader2 className="w-8 h-8 text-primary animate-spin" /> : <Camera className="w-8 h-8 text-primary" />}
          <span className="text-xl font-bold text-primary">{isScanning ? 'Scanning...' : 'Scan Medicine 📷'}</span>
        </button>
        <button 
          onClick={handleVoiceInput}
          disabled={isListening}
          className="flex items-center justify-center gap-4 p-8 rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all group disabled:opacity-50 relative overflow-hidden"
        >
          {isListening ? <div className="absolute inset-0 bg-primary/20 animate-pulse" /> : null}
          <Mic className={`w-8 h-8 ${isListening ? 'text-primary animate-bounce' : 'text-primary'}`} />
          <span className="text-xl font-bold text-primary">{isListening ? 'Listening...' : 'Voice Input 🎤'}</span>
        </button>
      </div>

      <motion.form 
        onSubmit={handleAdd}
        className="card space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <label className="block space-y-2 md:col-span-2">
            <span className="text-slate-700 font-bold">Medicine Name 🏷️</span>
            <input 
              type="text" 
              className="input-field h-14 text-lg" 
              placeholder="e.g. Paracetamol 500mg"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-2">
            <span className="text-slate-700 font-bold">Time ⏰</span>
            <input 
              type="time" 
              className="input-field h-14 text-lg"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-slate-700 font-bold">Number of Days 📅</span>
            <input 
              type="number" 
              className="input-field h-14 text-lg" 
              placeholder="7"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
        </div>
        <div className="flex flex-col md:flex-row gap-4 pt-4">
          <button 
            type="submit" 
            disabled={adding}
            className="btn-primary flex-1 h-16 text-xl"
          >
            {editingId ? <Edit2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
            {adding ? 'Saving...' : editingId ? 'Update Reminder 💾' : 'Save Reminder 💾'}
          </button>
          {editingId && (
            <button 
              type="button" 
              onClick={cancelEdit}
              className="px-8 h-16 rounded-xl border-2 border-slate-200 text-slate-500 font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
          )}
          <button 
            type="button" 
            onClick={handleSpeakConfirmation}
            className="px-8 h-16 rounded-xl border-2 border-primary text-primary font-bold flex items-center justify-center gap-2 hover:bg-primary/5 transition-all"
          >
            <Volume2 className="w-6 h-6" />
            Speak Confirmation 🗣️
          </button>
        </div>
      </motion.form>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold">My Reminders 📋</h3>
          <span className="bg-primary/10 text-primary px-4 py-1 rounded-full text-sm font-bold">
            {reminders.length} Active
          </span>
        </div>

        <div className="space-y-4">
          {loading ? (
            <p className="text-slate-400 italic">Loading...</p>
          ) : reminders.map((reminder) => (
            <motion.div 
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              key={reminder.id}
              className="flex items-center justify-between p-6 bg-white rounded-2xl border border-primary/10 hover:border-primary/30 transition-all shadow-sm group"
            >
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Pill className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-black text-xl">{reminder.medicine_name} 💊</p>
                  <p className="text-slate-500 font-medium">{reminder.time} • {reminder.days_count} days left</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => handleEdit(reminder)}
                  className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${
                    editingId === reminder.id ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:text-primary'
                  }`}
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => handleDelete(reminder.id)}
                  className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:text-red-500 transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background-light">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-primary font-bold">HealthFlow AI</p>
      </div>
    </div>
  );

  return (
    <Router>
      <Layout session={session}>
        <Routes>
          <Route path="/" element={session ? <Dashboard session={session} /> : <Navigate to="/login" />} />
          <Route path="/symptoms" element={session ? <SymptomChecker session={session} /> : <Navigate to="/login" />} />
          <Route path="/reminders" element={session ? <MedicineReminders session={session} /> : <Navigate to="/login" />} />
          <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
          <Route path="/signup" element={!session ? <SignUp /> : <Navigate to="/" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

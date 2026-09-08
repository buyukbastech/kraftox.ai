import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff, Loader2, X, Mic, Globe } from "lucide-react";
import { RetellWebClient } from "retell-client-js-sdk";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGE_AGENTS, DEFAULT_LANGUAGE, type Language } from "@/config/languages";

type Status = "idle" | "connecting" | "connected";

interface IPhoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const IPhoneDialog = ({ open, onOpenChange }: IPhoneDialogProps) => {
  const [status, setStatus] = useState<Status>("idle");
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(DEFAULT_LANGUAGE);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [selectedMic, setSelectedMic] = useState<string>("default");
  const [isMuted, setIsMuted] = useState(false);
  const { toast } = useToast();
  const retellClientRef = useRef<RetellWebClient | null>(null);

  const [volume, setVolume] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === "connected" && retellClientRef.current) {
      interval = setInterval(() => {
        if (retellClientRef.current?.analyzerComponent) {
          const vol = retellClientRef.current.analyzerComponent.calculateVolume();
          setVolume(vol);
        }
      }, 100);
    } else {
      setVolume(0);
    }
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    if (open) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        const audioInputs = devices.filter((d) => d.kind === "audioinput");
        setMicrophones(audioInputs);
      }).catch(console.error);
    }
  }, [open]);

  useEffect(() => {
    const client = retellClientRef.current || new RetellWebClient();
    if (!retellClientRef.current) {
      retellClientRef.current = client;
    }

    const handleCallStarted = () => {
      console.log("Retell Call started");
      setStatus("connected");
      toast({
        title: "Bağlantı Başarılı 🟢",
        description: "Asistan dinliyor. Konuşabilirsiniz!",
        duration: 3000,
      });
    };

    const handleCallEnded = () => {
      console.log("Retell Call ended");
      setStatus("idle");
    };

    const handleError = (error: any) => {
      console.error("Retell SDK error:", error);
      toast({
        variant: "destructive",
        title: "Bağlantı Hatası",
        description: "Yapay zeka platformu bir hata verdi. Lütfen tekrar deneyin.",
      });
      setStatus("idle");
    };

    client.on("call_started", handleCallStarted);
    client.on("call_ended", handleCallEnded);
    client.on("error", handleError);

    return () => {
      client.off("call_started", handleCallStarted);
      client.off("call_ended", handleCallEnded);
      client.off("error", handleError);
    };
  }, [toast]);

  const handleCall = useCallback(async () => {
    if (status === "idle") {
      setStatus("connecting");

      toast({
        title: "Bağlanıyor...",
        description: `${selectedLanguage} asistanına bağlanılıyor...`,
      });

      try {
        console.log("Requesting mic permission...");
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
        
        if (!LANGUAGE_AGENTS[selectedLanguage]) {
          throw new Error("Dil seçimi geçersiz.");
        }

        const agentId = LANGUAGE_AGENTS[selectedLanguage];
        console.log("Starting call with agent:", agentId, "Language:", selectedLanguage);

        console.log("Calling Retell API for agent:", agentId);
        let data: any = null;
        let functionError: any = null;

        const RETELL_API_KEY = import.meta.env.VITE_RETELL_API_KEY || "key_bdf392e2ad240b391fb5189e24df";

        // Try using local development proxy first if we are running in Vite dev mode
        const isDev = import.meta.env.DEV;
        if (isDev) {
          console.log("Local development detected, attempting to use Vite proxy...");
          try {
            const proxyResponse = await fetch('/api-proxy/v2/create-web-call', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ agent_id: agentId }),
            });

            if (proxyResponse.ok) {
              data = await proxyResponse.json();
              console.log("Successfully fetched access token via local Vite proxy:", data);
            } else {
              const errText = await proxyResponse.text();
              console.warn("Vite proxy request failed:", proxyResponse.status, errText);
              functionError = new Error(`Proxy error: ${proxyResponse.status} - ${errText}`);
            }
          } catch (proxyError: any) {
            console.warn("Error calling Vite proxy, falling back to direct Retell API:", proxyError);
            functionError = proxyError;
          }
        }

        // If proxy failed or not in dev, call Retell API directly
        if (!data) {
          console.log("Calling Retell API directly...");
          try {
            const retellResponse = await fetch('https://api.retellai.com/v2/create-web-call', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${RETELL_API_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ agent_id: agentId }),
            });

            if (retellResponse.ok) {
              data = await retellResponse.json();
              console.log("Successfully fetched access token via direct Retell API:", data);
            } else {
              const errText = await retellResponse.text();
              console.warn("Direct Retell API request failed:", retellResponse.status, errText);
              functionError = new Error(`Retell API error: ${retellResponse.status} - ${errText}`);
            }
          } catch (directError: any) {
            console.error("Direct Retell API call failed:", directError);
            functionError = directError;
          }
        }

        if (functionError && !data) {
          console.error("Both Vite proxy and Supabase function failed. Error:", functionError);
          throw new Error(`Bağlantı Hatası: ${functionError.message || "Sunucuya ulaşılamadı"}`);
        }

        console.log("Received data:", data);

        if (data?.error) {
          throw new Error(data.error);
        }

        if (!data?.access_token) {
          throw new Error("Sunucudan erişim tokenı alınamadı.");
        }

        const callConfig: any = { 
          accessToken: data.access_token,
        };
        
        if (selectedMic && selectedMic !== "default") {
          callConfig.captureDeviceId = selectedMic;
        }

        console.log("Starting SDK call with config:", callConfig);
        await retellClientRef.current?.startCall(callConfig);
        await retellClientRef.current?.startAudioPlayback();
        retellClientRef.current?.unmute();

      } catch (error: any) {
        console.error("Critical Call Initialization Error:", error);
        setStatus("idle");
        
        let errorMsg = error.message;
        if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
          errorMsg = "Mikrofon izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.";
        } else if (errorMsg.includes("RETELL_API_KEY")) {
          errorMsg = "Sistem yapılandırma hatası (API Key eksik).";
        }
        
        toast({
          variant: "destructive",
          title: "Bağlantı Başarılı Olamadı",
          description: errorMsg || "Sunucuyla iletişim kurulurken bir hata oluştu.",
        });
      }
    } else {
      retellClientRef.current?.stopCall();
      setStatus("idle");
    }
  }, [status, selectedLanguage, selectedMic, toast]);

  const handleClose = () => {
    if (status === "connected") {
      retellClientRef.current?.stopCall();
    }
    onOpenChange(false);
  };

  const isActive = status === "connected";
  const isConnecting = status === "connecting";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="p-0 bg-transparent border-none shadow-none max-w-[320px] sm:max-w-[360px]">
        <DialogTitle className="sr-only">iPhone 17 Pro - AI Asistan</DialogTitle>

        <motion.div
          className="relative mx-auto"
          initial={{ scale: 0.8, opacity: 1 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
        >
          <div className="relative w-[300px] sm:w-[340px] h-[620px] sm:h-[700px] bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-[50px] p-[3px] shadow-2xl">
            <div className="absolute inset-0 rounded-[50px] bg-gradient-to-br from-zinc-600 via-zinc-800 to-zinc-700 opacity-50" />
            <div className="relative w-full h-full bg-black rounded-[47px] overflow-hidden">
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20">
                <motion.div
                  className="bg-black rounded-full flex items-center justify-center"
                  animate={{
                    width: isActive ? 120 : 100,
                    height: isActive ? 36 : 32,
                  }}
                  transition={{ type: "spring", damping: 20 }}
                >
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        className="flex items-center gap-2"
                      >
                        <motion.div
                          className="w-2 h-2 bg-green-500 rounded-full"
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                        />
                        <span className="text-[10px] text-green-500 font-medium">CANLI</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>

              <div className="absolute inset-[8px] bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 rounded-[40px] overflow-hidden">
                <div className="flex justify-between items-center px-8 pt-14 pb-4 text-white text-xs">
                  <span className="font-medium">12:00</span>
                  <div className="flex items-center gap-1">
                    <div className="flex gap-[2px]">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-[3px] bg-white rounded-sm" style={{ height: `${8 + i * 2}px` }} />
                      ))}
                    </div>
                    <span className="ml-1 text-[10px]">5G</span>
                    <div className="ml-2 w-6 h-3 border border-white rounded-sm relative">
                      <div className="absolute inset-[1px] right-[2px] bg-white rounded-sm" />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center h-[calc(100%-120px)] px-6">
                  <motion.div
                    className="relative mb-6"
                    animate={isActive ? { scale: [1, 1.05, 1] } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary via-cyan-400 to-primary flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full bg-zinc-900 flex items-center justify-center">
                        <span className="text-3xl font-bold text-primary">AI</span>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isActive && (
                        <>
                          {[...Array(3)].map((_, i) => (
                            <motion.div
                              key={i}
                              className="absolute inset-0 rounded-full border-2 border-primary/50"
                              initial={{ scale: 1, opacity: 0.6 }}
                              animate={{ 
                                scale: 1 + (volume * 2) + (i * 0.2), 
                                opacity: Math.max(0, 0.6 - (volume * 0.5)) 
                              }}
                              transition={{
                                duration: 0.2,
                                ease: "easeOut"
                               }}
                            />
                          ))}
                        </>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  <h3 className="text-white text-xl font-semibold mb-1">Kraftox AI</h3>
                  <p className="text-zinc-400 text-sm mb-6">
                    {isConnecting ? "Bağlanıyor..." : isActive ? "Konuşuluyor" : "AI Asistan"}
                  </p>

                  {!isActive && !isConnecting && (
                    <div className="mb-6 relative z-30">
                      <Select
                        value={selectedLanguage}
                        onValueChange={(value: Language) => setSelectedLanguage(value)}
                      >
                        <SelectTrigger className="w-[140px] bg-zinc-800/80 border-zinc-700 text-white rounded-full h-8 px-3 text-xs focus:ring-offset-0 focus:ring-0">
                          <Globe className="w-3 h-3 mr-2 text-zinc-400" />
                          <SelectValue placeholder="Dil Seçin" />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-800 border-zinc-700 text-white min-w-[140px]">
                          {Object.keys(LANGUAGE_AGENTS).map((lang) => (
                            <SelectItem
                              key={`lang-${lang}`}
                              value={lang}
                              className="text-white hover:bg-zinc-700 hover:text-white focus:bg-zinc-700 focus:text-white cursor-pointer text-xs"
                            >
                              {lang}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {!isActive && !isConnecting && microphones.length > 0 && (
                    <div className="mb-6 relative z-30">
                      <Select
                        value={selectedMic}
                        onValueChange={(value: string) => setSelectedMic(value)}
                      >
                        <SelectTrigger className="w-[140px] bg-zinc-800/80 border-zinc-700 text-white rounded-full h-8 px-3 text-xs focus:ring-offset-0 focus:ring-0">
                          <Mic className="w-3 h-3 mr-2 text-zinc-400" />
                          <SelectValue placeholder="Mikrofon Seçin" />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-800 border-zinc-700 text-white min-w-[140px]">
                          <SelectItem value="default" className="text-white hover:bg-zinc-700 cursor-pointer text-[10px]">
                            Varsayılan Mikrofon
                          </SelectItem>
                          {microphones
                            .filter(mic => mic.deviceId && mic.deviceId !== "")
                            .map((mic) => (
                              <SelectItem
                                key={`mic-${mic.deviceId}`}
                                value={mic.deviceId}
                                className="text-white hover:bg-zinc-700 hover:text-white focus:bg-zinc-700 focus:text-white cursor-pointer text-[10px]"
                              >
                                {mic.label || "Bilinmeyen Mikrofon"}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mb-6"
                      >
                        <CallTimer />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="absolute bottom-8 left-0 right-0 px-8">
                  <div className="flex justify-center items-center gap-8">
                    <button 
                      onClick={() => {
                        if (isMuted) {
                          retellClientRef.current?.unmute();
                          setIsMuted(false);
                        } else {
                          retellClientRef.current?.mute();
                          setIsMuted(true);
                        }
                      }}
                      className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-red-500/20 text-red-500' : 'bg-zinc-800 text-white'}`}
                    >
                      {isMuted ? <PhoneOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                    </button>

                    <motion.button
                      onClick={handleCall}
                      disabled={isConnecting}
                      className={`w-16 h-16 rounded-full flex items-center justify-center ${isActive
                        ? "bg-red-500"
                        : "bg-green-500"
                        }`}
                      whileTap={{ scale: 0.95 }}
                    >
                      {isConnecting ? (
                        <Loader2 className="w-7 h-7 text-white animate-spin" />
                      ) : isActive ? (
                        <PhoneOff className="w-7 h-7 text-white" />
                      ) : (
                        <Phone className="w-7 h-7 text-white" />
                      )}
                    </motion.button>

                    <button
                      onClick={handleClose}
                      className="w-14 h-14 rounded-full bg-zinc-800 flex items-center justify-center"
                    >
                      <X className="w-6 h-6 text-white" />
                    </button>
                  </div>
                </div>

                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full" />
              </div>
            </div>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

const CallTimer = () => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <span className="text-green-400 text-lg font-mono">{formatTime(seconds)}</span>
  );
};

export default IPhoneDialog;

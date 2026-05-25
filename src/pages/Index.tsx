import { motion } from "framer-motion";
import VoiceButton from "@/components/VoiceButton";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-radial flex flex-col items-center justify-center relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <motion.div
        className="relative z-10 flex flex-col items-center gap-12"
        initial={{ opacity: 1, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Title */}
        <motion.div
          className="text-center space-y-3"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          <p className="text-sm uppercase tracking-widest text-muted-foreground">
            Kraftox AI Team
          </p>
          <h1 className="text-4xl md:text-5xl font-light tracking-tight text-foreground">
            <span className="text-primary glow-text">AI</span> Asistan
          </h1>
          <p className="text-muted-foreground text-lg font-light">
            Konuşmaya başlamak için tıklayın
          </p>
        </motion.div>

        {/* Voice Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <VoiceButton />
        </motion.div>

        {/* Status indicator */}
        <motion.div
          className="flex items-center gap-2 text-muted-foreground text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          <div className="w-2 h-2 rounded-full bg-primary/50 animate-pulse" />
          <span>Hazır</span>
        </motion.div>
      </motion.div>

      {/* Decorative grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(hsl(var(--primary)) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
        }}
      />
    </div>
  );
};

export default Index;

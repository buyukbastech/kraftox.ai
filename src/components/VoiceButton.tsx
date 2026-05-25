import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone } from "lucide-react";
import IPhoneDialog from "./IPhoneDialog";

const VoiceButton = () => {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <div className="relative flex items-center justify-center">
        {/* Glow background */}
        <motion.div
          className="absolute w-40 h-40 rounded-full bg-primary/20 blur-3xl"
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Main button */}
        <motion.button
          onClick={() => setDialogOpen(true)}
          className="relative z-10 w-28 h-28 rounded-full flex items-center justify-center
            transition-all duration-300 bg-secondary hover:bg-secondary/80
            cursor-pointer border-2 border-primary/30"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Phone className="w-12 h-12 text-primary" />
        </motion.button>
      </div>

      <IPhoneDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
};

export default VoiceButton;

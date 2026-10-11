import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-state";

/**
 * Browser text-to-speech (kn-IN / en-IN when a voice is available).
 * Falls back to a disabled-looking hint when speech synthesis is missing.
 */
export function SpeakButton({ text, className }: { text: string; className?: string }) {
  const { lang, t } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        window.speechSynthesis.cancel();
    };
  }, []);

  const speak = () => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "kn" ? "kn-IN" : "en-IN";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={speak}
      disabled={!supported}
      className={className}
      aria-label={speaking ? t("common.stop") : t("common.listen")}
    >
      {speaking ? (
        <Square className="size-4" aria-hidden="true" />
      ) : (
        <Volume2 className="size-4" aria-hidden="true" />
      )}
      <span>{speaking ? t("common.stop") : t("common.listen")}</span>
    </Button>
  );
}

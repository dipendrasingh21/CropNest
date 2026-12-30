import { AnimatePresence, motion } from "framer-motion";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";

const dotTone = {
  success: "bg-success",
  info: "bg-info",
  warning: "bg-accent",
  danger: "bg-danger",
} as const;

export function ToastStack() {
  const { toasts } = useStore();

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[86px] z-40 flex flex-col items-center gap-2 px-5 lg:bottom-8">
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            role="status"
            className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-[12.5px] font-semibold text-brandInk shadow-lift"
          >
            <span className={cn("h-2 w-2 shrink-0 rounded-full", dotTone[item.tone])} />
            {item.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

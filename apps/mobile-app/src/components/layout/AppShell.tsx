import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ToastStack } from "../feedback/ToastStack";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh bg-bg lg:h-dvh lg:overflow-hidden">
      <Sidebar />
      <div className="relative flex min-h-dvh min-w-0 flex-1 flex-col lg:min-h-0">
        <TopBar />
        <main ref={mainRef} className="no-scrollbar relative flex-1 lg:overflow-y-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4 lg:px-8 lg:pb-14 lg:pt-6"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
        <BottomNav />
        <div id="sheet-root" className="pointer-events-none fixed inset-0 z-40" />
        <ToastStack />
      </div>
    </div>
  );
}

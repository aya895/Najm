"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="top-center"
      toastOptions={{
        style: {
          background: "#171a38",
          color: "#f7f2ee",
          borderRadius: "16px",
          boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
        },
        className: "font-sans",
      }}
    />
  );
}

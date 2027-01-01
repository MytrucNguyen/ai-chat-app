"use client";

import { useEffect } from "react";

// The chat page keeps the chosen theme in localStorage and puts a "dark" class on <html>.
// This page has no theme button, so it only reads that choice and applies it.
export function ThemeSync() {
  useEffect(() => {
    const dark = localStorage.getItem("chat-theme") === "dark";
    document.documentElement.classList.toggle("dark", dark);
  }, []);
  return null;
}

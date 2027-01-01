"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Sun, Moon, Trash2 } from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

// An error whose message is safe and meant to be shown to the visitor.
class ChatError extends Error {}

function WukoAvatar({
  size = 32,
  className = "",
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full bg-teal-50 ring-1 ring-teal-200 dark:bg-teal-950 dark:ring-teal-800 ${
        animated ? "wuko-bob" : ""
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src="/images/vex.png"
        alt="Wuko"
        width={size}
        height={size}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  // Read out by screen readers: "Wuko is replying" on send, then the whole reply once it has
  // finished streaming. Announcing every streamed chunk would talk over itself.
  const [announcement, setAnnouncement] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("chat-messages");
    if (saved) setMessages(JSON.parse(saved));
    const savedTheme = localStorage.getItem("chat-theme");
    if (savedTheme === "dark") setDarkMode(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("chat-messages", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("chat-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("chat-theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    setAnnouncement("Wuko is replying.");
    // Sending empties the box, which disables the Send button: keep focus in the message box.
    inputRef.current?.focus();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      // The server answers with a short message when it refuses or fails: show that message.
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new ChatError(
          typeof data?.error === "string"
            ? data.error
            : "Something went wrong. Please try again.",
        );
      }
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      setMessages([...newMessages, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter((line) => line.startsWith("data: "));

        for (const line of lines) {
          try {
            const data = JSON.parse(line.replace("data: ", ""));
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
            assistantContent += text;
            setMessages([
              ...newMessages,
              { role: "assistant", content: assistantContent },
            ]);
          } catch {
            // ignore malformed chunks
          }
        }
      }
      // A reply with nothing in it is a failure: say so instead of leaving an empty bubble.
      if (!assistantContent) throw new Error("Empty reply");
      setAnnouncement(`Wuko said: ${assistantContent}`);
    } catch (error) {
      console.error("Error:", error);
      const text =
        error instanceof ChatError
          ? error.message
          : "Something went wrong. Please try again.";
      setAnnouncement(text);
      setMessages([...newMessages, { role: "assistant", content: text }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setAnnouncement("Chat cleared.");
    inputRef.current?.focus();
  };

  return (
    <main className="flex min-h-screen flex-col bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100 transition-colors">
      <div className="flex flex-1 flex-col max-w-3xl w-full mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <WukoAvatar size={32} />
            <h1 className="text-2xl font-bold tracking-tight">
              Wuko<span className="text-teal-700 dark:text-teal-400"> AI</span> Chat
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                onClick={handleClear}
                className="flex items-center gap-1.5 rounded-full border border-gray-300 dark:border-gray-600 px-3 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                <Trash2 size={14} aria-hidden="true" />
                Clear Chat
              </button>
            )}
            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              {darkMode ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 mb-4 overflow-y-auto">
          {messages.length === 0 && !isLoading && (
            <div className="flex h-full flex-col items-center justify-center text-center py-20">
              <WukoAvatar size={112} className="mb-4 shadow-lg" animated />
              <h2 className="text-2xl font-semibold mb-2">
                Hi, I&apos;m Wuko!
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                Your nine-tailed kitsune companion. Ask me anything to get started.
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-2 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && <WukoAvatar size={32} />}
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                  message.role === "user"
                    ? "bg-gray-800 text-white dark:bg-gray-700"
                    : "bg-gray-200 text-gray-900 dark:bg-gray-800 dark:text-gray-100"
                }`}
              >
                {message.role === "assistant" ? (
                  <div className="space-y-2 [&_ul]:list-disc [&_ul]:ml-4 [&_ol]:list-decimal [&_ol]:ml-4 [&_strong]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_a]:decoration-2">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <>
                    <span className="sr-only">You: </span>
                    {message.content}
                  </>
                )}
              </div>
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
            <div className="flex gap-2 justify-start">
              <WukoAvatar size={32} animated />
              <div className="flex items-center gap-1 rounded-2xl bg-gray-200 dark:bg-gray-800 px-4 py-3">
                <span
                  className="wuko-dot inline-block h-1.5 w-1.5 rounded-full bg-gray-500 dark:bg-gray-400"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="wuko-dot inline-block h-1.5 w-1.5 rounded-full bg-gray-500 dark:bg-gray-400"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="wuko-dot inline-block h-1.5 w-1.5 rounded-full bg-gray-500 dark:bg-gray-400"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Always in the page, so its text is announced when it changes. */}
        <p role="status" className="sr-only">
          {announcement}
        </p>

        {/* The border is the only edge of the message box, so it is dark enough to see (3 to 1),
            and the whole box shows a ring when the field inside has focus. */}
        <div className="flex items-end gap-2 rounded-3xl border border-gray-500 dark:border-gray-400 bg-white dark:bg-gray-800 px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-teal-700 dark:focus-within:ring-teal-400">
          <label htmlFor="chat-message" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-message"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message..."
            maxLength={4000}
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none max-h-32 py-1 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="rounded-full bg-gray-800 dark:bg-gray-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-gray-700 dark:hover:bg-gray-500 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>

        {/* Said where the message is typed, not only on the privacy page: messages leave this site. */}
        <p className="mt-2 text-center text-xs text-gray-600 dark:text-gray-400">
          Messages go to Google&apos;s Gemini to write replies, and Google may
          review them. Don&apos;t share personal details. For adults only.{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-2 hover:decoration-2"
          >
            Privacy and terms
          </Link>
        </p>
      </div>
    </main>
  );
}

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { DemoChat } from "./DemoChat"
import { Medicines } from "./Medicines"
import { Review } from "./Review"
import "./style.css"

const rootElement = document.getElementById("root")!

const isMedicinesRoute = /^\/medicines(?:\/\d+)?\/?$/.test(location.pathname)
const isDemoChatRoute = new URLSearchParams(location.search).has("demo-chat")
const isMainAiReview =
  (import.meta as ImportMeta & { env: { VITE_MAIN_AI?: string } }).env.VITE_MAIN_AI === "1"

createRoot(rootElement).render(
  <StrictMode>
    {isMedicinesRoute ? (
      <Medicines />
    ) : isDemoChatRoute ? (
      <DemoChat />
    ) : isMainAiReview ? (
      <Review />
    ) : (
      <App />
    )}
  </StrictMode>
)

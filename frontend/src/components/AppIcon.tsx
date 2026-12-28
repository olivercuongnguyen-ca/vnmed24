export type AppIconName =
  | "home"
  | "order-clipboard"
  | "ai-robot"
  | "chat"
  | "profile"
  | "queue"
  | "return"
  | "camera"
  | "upload-pdf"
  | "bell"

export type AppIconVariant = "default" | "white" | "muted"

const ICON_SRC: Record<AppIconName, string> = {
  home: "/assets/icons/home.png",
  "order-clipboard": "/assets/icons/order-clipboard.png",
  "ai-robot": "/assets/icons/ai-robot.png",
  chat: "/assets/icons/chat.png",
  profile: "/assets/icons/profile.png",
  queue: "/assets/icons/queue.png",
  return: "/assets/icons/return.png",
  camera: "/assets/icons/camera.png",
  "upload-pdf": "/assets/icons/upload-pdf.png",
  bell: "/assets/icons/bell.png",
}

const VARIANT_CLASS: Record<AppIconVariant, string> = {
  default: "",
  white: "brightness-0 invert",
  muted: "opacity-55 grayscale",
}

interface AppIconProps {
  name: AppIconName
  size?: number
  variant?: AppIconVariant
  className?: string
  alt?: string
}

export function AppIcon({
  name,
  size = 24,
  variant = "default",
  className = "",
  alt = "",
}: AppIconProps) {
  return (
    <img
      src={ICON_SRC[name]}
      alt={alt}
      aria-hidden={alt === ""}
      style={{ width: size, height: size }}
      className={`object-contain shrink-0 select-none pointer-events-none ${VARIANT_CLASS[variant]} ${className}`.trim()}
    />
  )
}

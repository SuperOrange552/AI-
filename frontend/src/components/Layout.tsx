import { NavLink, Outlet } from "react-router-dom"
import AuroraBackground from "./AuroraBackground"

const navItems = [
  { to: "/", label: "首页", icon: "H" },
  { to: "/avatars", label: "形象管理", icon: "A" },
  { to: "/voices", label: "声音管理", icon: "V" },
  { to: "/media-assets", label: "素材工作台", icon: "M" },
  { to: "/douyin-hot-topics", label: "抖音热点", icon: "D" },
  { to: "/publish-assistant", label: "发布助手", icon: "P" },
  { to: "/create", label: "视频创作", icon: "C" },
  { to: "/videos", label: "视频管理", icon: "R" },
]

export default function Layout() {
  return (
    <div className="min-h-screen">
      <AuroraBackground />
      <div className="app-shell flex min-h-screen w-full overflow-hidden">
        <aside
          className="flex w-[340px] flex-shrink-0 flex-col p-7"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.72), rgba(228,244,255,0.58))",
            borderRight: "1px solid var(--color-glass-border)",
          }}
        >
          <div
            className="mb-9 rounded-md p-6"
            style={{
              background: "rgba(255,255,255,0.45)",
              border: "1px solid rgba(136, 215, 249, 0.2)",
            }}
          >
            <h1 className="text-[28px] font-black" style={{ color: "var(--color-heading)" }}>
              Digital Human
            </h1>
            <p className="mt-2 text-[11px] uppercase tracking-[0.28em]" style={{ color: "var(--color-primary-dark)" }}>
              Creation Studio
            </p>
          </div>

          <nav className="flex flex-1 flex-col gap-3">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className="flex items-center gap-5 rounded-md px-6 py-4 text-base font-bold transition-all duration-200"
                style={({ isActive }) => ({
                  background: isActive
                    ? "linear-gradient(135deg, rgba(255,255,255,0.82), rgba(221,244,255,0.76))"
                    : "rgba(255,255,255,0.12)",
                  color: isActive ? "var(--color-primary-dark)" : "var(--color-body)",
                  border: isActive ? "1px solid rgba(126, 209, 246, 0.28)" : "1px solid transparent",
                  boxShadow: isActive ? "0 12px 24px rgba(137, 204, 235, 0.16)" : "none",
                })}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black" style={{ background: "rgba(255,255,255,0.62)" }}>
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 overflow-auto p-7 md:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

